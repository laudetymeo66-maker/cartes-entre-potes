const $=q=>document.querySelector(q), main=$('main'), modal=$('dialog')
const pages=['Accueil','Séries','Classeur','Catalogue','Collections','Favoris','Profil']
let db,s,page=0,filter={},sequence=[],pos,ctx,timer,busy=false
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const find=(list,id)=>list.find(x=>x.id===+id), card=id=>find(s.cards,id), collection=id=>find(s.cols,id).name
const toggle=(a,id)=>a.includes(id)?a.filter(x=>x!==id):[...a,id]
const btn=(a,t,id='',cls='')=>`<button type="button" class="${cls}" data-a="${a}" data-id="${id}">${t}</button>`
const num=id=>'#'+String(id).padStart(3,'0')
function toast(t){clearTimeout(timer);$('output').textContent=t;timer=setTimeout(()=>$('output').textContent='',3500)}
function save(data){
 return new Promise((ok,no)=>{
 const tx=db.transaction('studio','readwrite')
 tx.oncomplete=()=>ok(data)
 tx.onabort=()=>no(tx.error)
 tx.objectStore('studio').put(data,stateKey())
 })
}
async function commit(change,message='Enregistré'){
 if(busy)return
 busy=true
 try{
 const copy=structuredClone(s)
 change(copy)
 s=await save(copy)
 modal.close();render();if(message)toast(message);return true
 }catch(e){alert('Enregistrement impossible. '+e.message)}
 finally{busy=false}
}
const delayBetweenPacks=300000
let nextOpening=0,clockTimer
// nextOpening indique quand le premier booster non consommé devient disponible.
const packLimit=10
function reserve(first=nextOpening,now=Date.now()){
 const count=first?Math.min(packLimit,Math.max(0,1+Math.floor((now-first)/delayBetweenPacks))):1
 const next=count===packLimit?0:(first||now)+count*delayBetweenPacks
 return {count,next}
}
function updateClock(){
 clearTimeout(clockTimer)
 const now=Date.now()
 const {count,next}=reserve(nextOpening,now)
 const left=Math.max(0,Math.ceil((next-now)/1000))
 const time=[Math.floor(left/60),left%60].map(n=>String(n).padStart(2,'0')).join(':')
 for(const button of document.querySelectorAll('.booster [data-a=pack],dialog [data-a=start]')){
 button.disabled=!count
 if(button.classList.contains('primary')){
 let badge=button.previousElementSibling
 if(!badge?.classList.contains('stock')){
 badge=document.createElement('div')
 badge.className='stock'
 button.before(badge)
 }
 badge.innerHTML='<b>ϟ '+count+' / '+packLimit+' boosters</b><span>'+(next?'Prochain dans '+time:'Réserve pleine')+'</span>'
 }
 if(button.classList.contains('primary')){
 button.textContent=count?'Ouvrir le booster →':'En attente de recharge'
 }
 }
 if(left)clockTimer=setTimeout(updateClock,Math.min(1000,next-Date.now()+10))
}
function syncClock(){
 if(!db||!account)return
 const owner=account
 const request=db.transaction('studio').objectStore('studio').get(clockKey())
 request.onsuccess=()=>{if(owner!==account)return;nextOpening=request.result||0;updateClock()}
}
window.addEventListener('focus',syncClock)
document.addEventListener('visibilitychange',syncClock)

const openDB=indexedDB.open('mustafa-studio',1)
openDB.onupgradeneeded=()=>openDB.result.createObjectStore('studio')
openDB.onerror=()=>main.textContent='Active le stockage local pour accéder au studio.'
openDB.onsuccess=()=>{
 db=openDB.result
 authScreen()
}
function frame(c){
 return `<article class="card e${c.edition}" style="--c:${colors[c.edition]}">
 <div class="rim"><div class="meta"><b>ϟ MSTA</b><span>${num(c.id)}</span></div>
 <div class="photo"><img draggable="false" alt="" src="${publicPhotos.get(c.source)||c.photo}" style="object-position:${c.x}% ${c.y}%;transform-origin:${c.x}% ${c.y}%;transform:scale(${c.z})"></div>
 <div class="info"><small>✦ ${editions[c.edition]}${c.first==='À préciser'?'':' · '+esc(c.first)}</small><strong style="font-size:${Math.min(10,159/c.name.length)}cqw">${esc(c.name)}</strong><footer>${esc(collection(c.col))} <b>${'★'.repeat(ranks.indexOf(c.edition)+1)}</b></footer></div></div></article>`
}
function tile(c){
 return `<div class="tile">${btn('view',frame(c),c.id,'flat tilt')}<div class="row">${(s.owned.includes(c.id)?'<span>✓ Classée</span>':'')+btn('fav',s.favs.includes(c.id)?'♥':'♡',c.id,'heart')}</div></div>`
}
function pack(p){
 return `<article class="pack" style="--c:${p.color}"><b>ϟ MSTA</b><img alt="" src="${p.photo}"><strong>${esc(p.name)}</strong><small>${Math.min(5,p.ids.length)} CARTES · ${esc(collection(p.col))}</small></article>`
}
function series(){
 return '<div class="grid">'+s.packs.map(p=>`<div class="tile">${btn('pack',pack(p),p.id,'flat tilt')}<div class="row">${btn('pack','Voir le contenu →',p.id)}</div></div>`).join('')+'</div>'
}
function progress(col){
 const a=s.cards.filter(c=>!col||c.col===col),n=a.filter(c=>s.owned.includes(c.id)).length
 return `<div class="progress">${n} / ${a.length} cartes classées<progress value="${n}" max="${a.length||1}"></progress></div>`
}
// Espacer les cartes de chaque rareté sur un cycle complet, sans hasard.
const frequencies=[42,30,19,8,1]
function batch(cards,offset=0){
 const groups=ranks.map((edition,i)=>({cards:cards.filter(c=>c.edition===edition),weight:frequencies[i]})).filter(g=>g.cards.length)
 const slots=groups.flatMap(g=>Array.from({length:g.weight},(_,i)=>({g,i,at:(i+.5)/g.weight}))).sort((a,b)=>a.at-b.at)
 const result=[]
 for(let j=0;j<Math.min(5,cards.length);j++){
 const n=offset+j,{g,i}=slots[n%slots.length]
 const start=Math.floor(n/slots.length)*g.weight+i
 const unused=group=>group.cards.map((_,k)=>group.cards[(start+k)%group.cards.length]).find(c=>!result.includes(c))
 result.push(unused(g)||groups.map(unused).find(Boolean))
 }
 return result.sort((a,b)=>a.edition-b.edition)
}
function currentBatch(p){
 const offset=p?p.offset:s.offset
 return batch(p?p.ids.map(card):s.cards,Number.isSafeInteger(offset)&&offset>=0?offset:0)
}
function announced(cards){
 return '<ol class="announced">'+cards.map(c=>'<li style="--c:'+colors[c.edition]+'"><b>'+esc(c.name)+'</b><span>'+editions[c.edition]+' '+'★'.repeat(ranks.indexOf(c.edition)+1)+'</span></li>').join('')+'</ol>'
}
function home(){
 if(!s.cards.length)return btn('importPhotos','Importer un dossier','','primary')
 const cards=currentBatch()
 return '<section class="booster">'+btn('pack','<article class="foil"><small>ϟ MSTA &nbsp; / &nbsp; SÉRIE 01</small><strong>J’VAIS LE NIKER<br><em>MUSTAFA</em></strong><i>ϟ</i><b>'+cards.length+' CARTES</b></article>',0,'flat tilt')+
 '<section><small>✦ &nbsp; BOOSTER GRATUIT</small><h2>La bande au complet</h2>'+announced(cards)+btn('pack','Ouvrir le booster →',0,'primary')+'<details style="margin-top:16px"><summary>Fréquence des raretés</summary><p>Sur 100 cartes présentées, dans un ordre fixe, avec les cinq raretés disponibles.</p>'+ranks.map((r,i)=>'<div style="color:'+colors[r]+'">'+editions[r]+' · '+frequencies[i]+' %</div>').join('')+'</details>'+'</section></section>'
}
function rarityOptions(){return ranks.map(id=>({id,name:editions[id]}))}
function library(){
 return (page===2?progress():'')+`<div class="tools">
 <input id="q" placeholder="Carte ou prénom…" value="${esc(filter.q||'')}">
 <select id="ed"><option value="">Toutes les raretés</option>${options(rarityOptions(),filter.ed??-1)}</select>
 <select id="col"><option value="">Toutes les collections</option>${options(s.cols,filter.col)}</select>
 <select id="sort">${options(['Plus récentes','Nom A–Z','Édition','Prénom','Numéro'].map((name,id)=>({name,id})),filter.sort)}</select></div><div id="results"></div>`
}
function results(){
 const clean=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const a=s.cards.filter(c=>(page!==2||s.owned.includes(c.id))&&(page!==5||s.favs.includes(c.id))&&(!filter.col||c.col==filter.col)&&(!filter.ed||c.edition==filter.ed)&&clean(c.name+' '+c.first).includes(clean(filter.q||'')))
 a.sort((a,b)=>[b.id-a.id,a.name.localeCompare(b.name,'fr'),b.edition-a.edition,a.first.localeCompare(b.first,'fr'),a.id-b.id][filter.sort||0])
 $('#results').innerHTML=a.length?'<div class="grid">'+a.map(c=>tile(c)).join('')+'</div>':'<p>Aucune carte ici.</p>'+btn('nav','Voir tout le catalogue',3)
}
function collections(){
 return '<div class="grid">'+s.cols.map(o=>`<section class="panel"><h3>${esc(o.name)}</h3>${progress(o.id)}${btn('collection','Parcourir →',o.id)}</section>`).join('')+'</div>'
}
function render(){
 $('header').innerHTML=btn('nav','<i>ϟ</i> MSTA',0,'brand')+'<nav>'+pages.map((t,i)=>btn('nav',t,i,page===i?'active':'')).join('')+'</nav>'+btn('sound',s.sound?'Son actif':'Son coupé','','sound')
 main.innerHTML=(page?'<h2>'+pages[page]+'</h2>':'')+[home,()=>'<p>Contenu annoncé, accès gratuit. Cinq cartes maximum par ouverture.</p>'+series(),library,library,collections,library,()=>`<section class="panel"><div class="row spread"><b>Compte · ${esc(accountName)}</b>${btn("logout","Se déconnecter")}</div><form id="profile"><label>Pseudo affiché<input name="name" required maxlength="30" value="${esc(s.user)}"></label><button class="primary">Enregistrer</button></form><h3>${esc(s.user)} · ${s.favs.length} favoris</h3>${progress()}${btn('nav','Mon classeur',2)} ${btn('sound',s.sound?'Couper le son':'Activer le son')}</section><details><summary>Importer et sauvegarder</summary><section class="panel"><h3>Importer les photos JPG, PNG ou WebP</h3><label>Choisis le dossier image contenant les éditions<input type="file" id="photosDirectory" webkitdirectory multiple></label><p id="scanStatus">Les photos restent sur cet appareil. Les doublons sont ignorés.</p><h3>Sauvegarde locale</h3><p>Les photos restent dans ce navigateur sur cet appareil. Exporte régulièrement tes créations avant d’effacer les données du navigateur. Le fichier contient toutes tes photos en clair. Garde-le privé.</p>${btn('export','Exporter en JSON','','primary')}<label>Restaurer une sauvegarde<input type="file" id="restore" accept=".json"></label></section></details>`][page]()
 if($('#results'))results()
 updateClock()
}
function show(html,cls=''){
 modal.style.background="";modal.className=cls
 modal.innerHTML=btn('close','×','','close')+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;updateClock()
}
function details(c){
 show(`<div class="detail"><div class="tilt">${frame(c)}</div><section><small>${editions[c.edition]} · ${num(c.id)}</small><h2>${esc(c.name)}</h2><b>${esc(c.first)} · ${esc(collection(c.col))}</b><p>${esc(c.desc)}</p><div class="row">${s.owned.includes(c.id)?btn('own','Retirer du classeur',c.id,'primary'):''}${btn('fav',s.favs.includes(c.id)?'♥ Favori':'♡ Favori',c.id)}</div></section></div>`)
}
function tone(n){
 if(!s.sound||!window.AudioContext)return
 ctx??=new AudioContext()
 const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
 osc.frequency.value=330*2**(n/12)
 gain.gain.setValueAtTime(.065,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.55)
 osc.connect(gain).connect(ctx.destination);osc.start();osc.stop(t+.6)
}
function slide(){
 const c=sequence[pos]
 tone(c?c.edition:12)
 if(!c)return show('<h2>Récapitulatif</h2>'+'<p>Cartes enregistrées dans ton classeur.</p>'+btn('nav','Voir mon classeur',2,'primary')+'<div class="grid">'+sequence.map(c=>tile(c)).join('')+'</div>','full')
 show(`<div class="stage"><small style="color:${colors[c.edition]}">CARTE ${pos+1} / ${sequence.length} · ${editions[c.edition]}</small><div class="tilt">${frame(c)}</div><div class="row">${pos?btn('prev','←'):''}${btn('next',pos+1===sequence.length?'Récapitulatif':'Suivante →','','primary')}</div></div>`,'full')
 modal.style.background="radial-gradient(ellipse,"+colors[c.edition]+"55,#090910 70%),#090910"
 for(let j=0;j<16+8*ranks.indexOf(c.edition);j++){
 let spark=document.createElement('i');spark.className='spark';spark.style.background=colors[c.edition];modal.append(spark)
 spark.animate([{transform:'scale(2)'},{transform:'rotate('+j*10+'deg) translateX('+(28+j%6*5)+'vmax)',opacity:0}],{duration:900+j*22,fill:'forwards'})
 }
}
function options(items,value){
 return items.map(o=>'<option value="'+o.id+'" '+(o.id==value?'selected':'')+'>'+esc(o.name)+'</option>').join('')
}
