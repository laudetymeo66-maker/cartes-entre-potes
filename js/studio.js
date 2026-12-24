document.addEventListener('pointermove',e=>{
 const el=e.target.closest('.tilt')
 if(!el||e.pointerType==='touch')return
 const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height
 el.style.setProperty('--tilt',`perspective(850px) rotateY(${(x-.5)*24}deg) rotateX(${(.5-y)*24}deg) scale(1.035)`)
 el.style.setProperty('--x',x*100+'%');el.style.setProperty('--y',y*100+'%')
 el.onmouseleave=()=>el.removeAttribute('style')
})
document.addEventListener('input',e=>{
 const t=e.target
 if(t.closest('.tools')&&$('#results')){filter[t.id]=t.value;results()}
})
function restoreCatalogue(v){
 cleanTitles(removeDefaults(v))
 return location.protocol==='file:'?v:addCatalogue(v)
}
function validate(v){
 const str=(t,n)=>typeof t==='string'&&t.trim()&&t.length<=n
 const pics=[placeholder,...editions.map((_,i)=>portrait(i))]
 const image=t=>typeof t==='string'&&(pics.includes(t)||/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(t))
 const ids=a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(id=>Number.isSafeInteger(id)&&find(v.cards,id))
 const between=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
 const all=[...v.cols,...v.cards,...v.packs]
 if(v.version!==1)throw Error('check 0')
 if(!Number.isSafeInteger(v.next))throw Error('check 1')
 if(!str(v.user,30))throw Error('check 2')
 if(typeof v.sound!=='boolean')throw Error('check 3')
 if(!v.cols.length)throw Error('check 4')
 if(![v.cols,v.cards,v.packs].every(Array.isArray))throw Error('check 5')
 if([v.cols,v.cards,v.packs].some(list=>new Set(list.map(x=>x.id)).size!==list.length))throw Error('check 6')
 if(!all.every(x=>Number.isSafeInteger(x.id)&&x.id>0&&x.id<v.next&&str(x.name,255)))throw Error('check 7')
 if(![...v.cards,...v.packs].every(x=>Number.isInteger(x.col)&&find(v.cols,x.col)&&image(x.photo)))throw Error('check 8')
 if(!v.cards.every(x=>str(x.first,18)&&Number.isInteger(x.edition)&&between(x.edition,0,6)&&between(x.x,0,100)&&between(x.y,0,100)&&between(x.z,1,5)&&typeof x.desc==='string'&&x.desc.length<=500))throw Error('check 9')
 if(!v.packs.every(p=>ids(p.ids)&&p.ids.length&&typeof p.color==='string'&&/^#[a-f0-9]{6}$/i.test(p.color)))throw Error('check 10')
 if(!ids(v.favs))throw Error('check 11')
 if(!ids(v.owned))throw Error('check 12')
}
document.addEventListener('change',async e=>{
 const t=e.target,f=t.files?.[0]
 if(!f)return
 if(t.id==='restore'){
 try{
 const owner=account
 const v=JSON.parse(await f.text());if(!owner||owner!==account)return;validate(v)
 if(confirm('Remplacer les cartes et la progression de ce compte par cette sauvegarde de '+v.cards.length+' cartes ?'))await commit(o=>Object.assign(o,restoreCatalogue(v),{localBatch:2}),'Sauvegarde restaurée')
 }catch{alert('Sauvegarde invalide. Données conservées.')}
 t.value=''
 }
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.id!=='profile')return
 const form=e.target,name=form.elements.name.value.trim()
 if(!name)return alert('Indique un nom.')
 if(form.id==='profile')return commit(o=>o.user=name)
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]')
 if(!b||busy)return
 const id=+b.dataset.id,a=b.dataset.a
 switch(a){
 case 'logout':logout();break
 case 'importPhotos':page=6;render();$('details').open=true;break
 case 'nav':case 'collection':
 page=a==='nav'?id:3;filter=a==='nav'?{}:{col:id};modal.close();render();scrollTo(0,0);break

 case 'sound':commit(o=>o.sound=!o.sound,s.sound?'Son coupé':'Son actif');break
 case 'view':details(card(id));break
 case 'close':modal.close();break
 case 'fav':case 'own':{
 if(a==='own'&&!s.owned.includes(id))break
 const key=a==='fav'?'favs':'owned'
 commit(o=>o[key]=a==='own'?o.owned.filter(cardId=>cardId!==id):toggle(o[key],id),'Sélection mise à jour');break}
 case 'pack':{
 if(!id){openFive(0);break}
 const p=find(s.packs,id)
 show('<div class="detail"><div class="tilt">'+pack(p)+'</div><section><h2>'+esc(p.name)+'</h2>'+announced(currentBatch(p))+btn('start','Ouvrir le booster →',id,'primary')+'</section></div>')
 break}
 case 'start':openFive(id);break
 case 'prev':pos--;slide();break
 case 'next':pos++;slide();break
 case 'export':{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}))
 link.download='sauvegarde-mustafa.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
 }
 }
})


// Le délai et les cartes sont enregistrés ensemble, même avec deux onglets.
function openFive(id){
 if(busy||!reserve().count)return
 const p=id?find(s.packs,id):null
 sequence=currentBatch(p)
 if(!sequence.length)return
 busy=true
 const tx=db.transaction('studio','readwrite')
 const store=tx.objectStore('studio')
 const check=store.get(clockKey())
 let saved,deadline
 tx.onabort=()=>{busy=false;toast('Ouverture impossible. Réessaie.')}
 tx.oncomplete=()=>{
 busy=false
 nextOpening=deadline
 if(!saved){updateClock();return}
 s=saved
 modal.close();render();pos=0;slide()
 }
 check.onsuccess=()=>{
 deadline=check.result||0
 const now=Date.now()
 const stock=reserve(deadline,now)
 if(!stock.count)return
 const read=store.get(stateKey())
 read.onsuccess=()=>{
 const data=read.result
 const target=id?find(data.packs,id):data
 if(!target||sequence.some(c=>!find(data.cards,c.id))){tx.abort();return}
 const offset=Number.isSafeInteger(target.offset)&&target.offset>=0?target.offset:0
 target.offset=offset+sequence.length
 data.owned=[...new Set([...data.owned,...sequence.map(c=>c.id)])]
 deadline=stock.count===packLimit?now-(packLimit-2)*delayBetweenPacks:(deadline||now)+delayBetweenPacks
 store.put(deadline,clockKey())
 store.put(data,stateKey())
 saved=data
 }
 }
}
