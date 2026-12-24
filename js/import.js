function cardTitle(name){
 return name.replace(/(?:\.jpg\s*)+$/i,'').trimEnd() || 'Sans titre'
}
function cleanTitles(data){
 for(const card of data.cards)card.name=cardTitle(card.name)
 return data
}
function editionOf(folder){
 const clean=name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const key=clean(folder.replace(/^\s*\d+\s*/,'').split(/\s+[—–-]\s+/)[0])
 return ranks.find(i=>clean(editions[i])===key)??-1
}
async function scanPhotos(files,report){
 const entries=[],seen=new Set()
 let failed=0
 for(const file of [...files].sort((a,b)=>a.webkitRelativePath.localeCompare(b.webkitRelativePath,'fr',{numeric:true}))){
 const edition=editionOf(file.webkitRelativePath.split('/').at(-2)||'')
 if(edition<0||!/^.+\.(?:jpe?g|png|webp)$/i.test(file.name))continue
 try{
 const source=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('')
 if(seen.has(source))continue
 const img=await createImageBitmap(file)
 const canvas=document.createElement('canvas'),k=Math.min(1,1200/Math.max(img.width,img.height))
 canvas.width=Math.max(1,img.width*k);canvas.height=Math.max(1,img.height*k)
 const context=canvas.getContext('2d');context.fillStyle='#15141b';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(img,0,0,canvas.width,canvas.height);img.close()
 entries.push({name:cardTitle(file.name.slice(0,file.name.lastIndexOf('.'))),edition,source,photo:canvas.toDataURL('image/jpeg',.88)})
 seen.add(source);report?.(entries.length)
 }catch{failed++}
 }
 return {entries,failed}
}
function mergePhotos(o,entries){
 const known=new Set(o.cards.map(c=>c.source))
 let pack=o.packs.find(p=>p.groupPack)||o.packs.find(p=>p.id===8&&p.name==='La bande au complet')
 let count=0
 for(const entry of entries){
 if(known.has(entry.source))continue
 const c={...entry,id:o.next++,first:'À préciser',col:o.cols[0].id,desc:'',x:50,y:50,z:1}
 o.cards.push(c);known.add(entry.source);count++
 if(!pack){
 pack={id:o.next++,name:'La bande au complet',color:'#bcfa42',photo:placeholder,col:c.col,ids:[]}
 o.packs.push(pack)
 }
 pack.groupPack=true
 pack.ids.push(c.id)
 }
 return count
}
const publicPhotos=new Map()
function addCatalogue(data){
 const entries=[]
 for(const [number,name,edition,file] of catalogue){
 const source='public-'+number
 if(file)publicPhotos.set(source,'images-public/'+encodeURIComponent(file))
 const existing=data.cards.find(c=>c.source===source)
 if(existing){
 existing.name=name
 existing.edition=edition
 }else if(!data.cards.some(c=>c.name===name&&c.edition===edition)){
 entries.push({name,edition,source,photo:placeholder})
 }
 }
 mergePhotos(data,entries)
 return data
}
async function boot(saved){
 s=saved||initial()
 if(!s.cleaned||s.cards.some(c=>cardTitle(c.name)!==c.name))await save(cleanTitles(s.cleaned?s:removeDefaults(s)))
 if(location.protocol==='file:'&&!location.search&& s.localBatch!==2){
 main.textContent='Préparation du catalogue local…'
 await new Promise(done=>{
 const script=document.createElement('script')
 script.onload=script.onerror=done
 script.src='image/catalogue.private.js'
 document.head.append(script)
 })
 if(window.localPhotos?.length){
 mergePhotos(s,window.localPhotos)
 window.localPhotos=null
 s.localBatch=2
 await save(s)
 }
 }
 if(location.protocol!=='file:')s=await save(addCatalogue(s))
 render()
}
document.addEventListener('change',async e=>{
 const input=e.target
 if(input.id!=='photosDirectory'||busy)return
 busy=true
 const status=$('#scanStatus')
 try{
 const {entries,failed}=await scanPhotos(input.files,n=>status.textContent=n+' photos lues…')
 const copy=structuredClone(s)
 const n=mergePhotos(copy,entries)
 if(n){s=await save(copy);render()}
 const message=n+' carte(s) ajoutée(s) · '+(entries.length-n)+' déjà présentes · '+failed+' illisible(s)'
 if($('#scanStatus'))$('#scanStatus').textContent=message
 toast(message)
 }catch{alert('Import impossible. Vérifie l’espace disponible et utilise HTTPS ou le fichier local.')}
 finally{busy=false;input.value=''}
})

