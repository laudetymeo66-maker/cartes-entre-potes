let account='',accountName=''
const stateKey=()=> 'collection:'+account
const clockKey=()=> 'clock:'+account
function readLocal(key){
 return new Promise((resolve,reject)=>{
 const r=db.transaction('studio').objectStore('studio').get(key)
 r.onsuccess=()=>resolve(r.result)
 r.onerror=()=>reject(r.error)
 })
}
function randomBytes(){return crypto.getRandomValues(new Uint8Array(16))}
async function verifier(password,salt){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits'])
 return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,256))
}
async function authScreen(register=false){
 $('header').innerHTML='<span class="brand"><i>ϟ</i> MSTA</span>'
 const legacy=register&&await readLocal('state')
 main.innerHTML=`<section class="login panel">
 <small>✦ J’VAIS LE NIKER MUSTAFA</small>
 <h2>${register?'Créer un compte':'Connexion'}</h2>
 <form id="auth">
 <label>Identifiant local<input name="login" required maxlength="30" autocomplete="username" autocapitalize="none"></label>
 <label>Mot de passe<input name="password" type="password" required minlength="8" maxlength="256" placeholder="8 caractères minimum" autocomplete="${register?'new-password':'current-password'}"></label>
 ${register?'<label>Confirme ton mot de passe<input name="confirm" required type="password" autocomplete="new-password"></label>':''}
 ${legacy?'<label class="recover"><input name="recover" type="checkbox"> Récupérer la collection de ce navigateur sans compte ('+legacy.owned.length+' cartes classées). Ce transfert est unique.</label>':''}
 <p role="alert"></p>
 <button class="primary">${register?'Créer mon compte':'Se connecter'}</button>
 </form>
 <button type="button" class="link" id="switchAuth">${register?'J’ai déjà un compte':'Créer un compte'}</button>
 <p>Compte local à ce navigateur. Aucune synchronisation ni récupération du mot de passe. Exporte tes cartes depuis Profil avant d’effacer les données du site.</p></section>`
 const form=$('#auth'),switcher=$('#switchAuth')
 switcher.onclick=()=>authScreen(!register)
 form.onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const fields=new FormData(form),name=fields.get('login').trim().normalize('NFC')
 const id=name.toLocaleLowerCase('fr'),password=fields.get('password')
 const error=form.querySelector('[role=alert]')
 if(!name){error.textContent='Choisis un identifiant.';return}
 if(register&&password!==fields.get('confirm')){error.textContent='Les mots de passe diffèrent.';return}
 busy=true
 switcher.disabled=form.querySelector('button').disabled=true
 try{
 const record=await readLocal('login:'+id)
 if(register&&record){error.textContent='Identifiant déjà utilisé.';return}
 const salt=record?.salt||randomBytes(),hash=await verifier(password,salt)
 if(!register&&(!record||!hash.every((v,i)=>v===record.hash[i]))){error.textContent='Identifiant ou mot de passe incorrect.';return}
 if(register)await createLocal(id,{name,salt,hash},fields.has('recover'))
 account=id
 accountName=record?.name||name
 form.reset()
 const [data,clock]=await Promise.all([readLocal(stateKey()),readLocal(clockKey())])
 nextOpening=clock||Date.now()
 if(!clock){
 const tx=db.transaction('studio','readwrite')
 tx.objectStore('studio').put(nextOpening,clockKey())
 }
 await boot(data)
 }catch(err){
 account='';accountName='';s=null
 error.textContent=err.message==='transfer'?'Cette collection a déjà été récupérée.':'Impossible de charger le compte. Vérifie le stockage local.'
 }finally{busy=false;switcher.disabled=form.querySelector('button').disabled=false}
 }
}
function createLocal(id,record,recover){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('studio','readwrite'),store=tx.objectStore('studio')
 tx.oncomplete=()=>resolve()
 tx.onabort=()=>reject(tx.error||Error('transfer'))
 store.add(record,'login:'+id)
 if(!recover){
 const data=initial()
 data.user=record.name
 store.add(data,'collection:'+id)
 store.put(Date.now(),'clock:'+id)
 return
 }
 const old=store.get('state')
 old.onsuccess=()=>{
 if(!old.result){tx.abort();return}
 store.add(old.result,'collection:'+id)
 store.delete('state')
 const previous=store.get('nextOpening')
 previous.onsuccess=()=>{
 store.put(previous.result||Date.now(),'clock:'+id)
 store.delete('nextOpening')
 }
 }
 })
}
function logout(){
 clearTimeout(clockTimer);clearTimeout(timer)
 account=accountName='';s=null;nextOpening=0;page=0;filter={};sequence=[]
 modal.close();modal.replaceChildren();$('output').textContent=''
 authScreen()
}
