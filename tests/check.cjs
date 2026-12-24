const login=require('./login.cjs')
﻿const {chromium}=require('playwright-core'),assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 for(const width of [1366,390]){
 const p=await b.newPage({viewport:{width,height:850}})
 p.setDefaultTimeout(3500)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e);console.error(e)})
 p.on('dialog',d=>{console.log(d.message());d.accept()})
 const click=(a,id)=>p.locator('[data-a="'+a+'"]'+(id==null?'':'[data-id="'+id+'"]')).first().click()
 const nav=i=>click('nav',i)
 await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href+"?test")
 await p.waitForSelector('#auth')
 await p.evaluate(()=>new Promise(resolve=>{
 const tx=db.transaction('studio','readwrite')
 const store=tx.objectStore('studio')
 const old=initial();old.user='Ancien'
 store.put(old,'state');store.put(Date.now()+300000,'nextOpening')
 tx.oncomplete=()=>resolve()
 }))
 await login(p,true,'Joueur',true)
 assert(await p.evaluate(async()=>s.user==='Ancien'&&nextOpening>Date.now()&&!(await readLocal('state'))))
 await nav(6);await click('logout')
 await p.click('#switchAuth')
 await p.waitForSelector('[name=confirm]')
 assert.equal(await p.locator('[name=recover]').count(),0)
 await p.click('#switchAuth')
 await login(p)
 await p.waitForSelector('[data-a=importPhotos]')
 assert.equal(await p.locator('nav button').count(),7)
 assert.equal(await p.getByText('Administration').count(),0)
 for(let i=0;i<7;i++){await nav(i);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+i)}
 await p.fill('#profile input','Test');await p.click('#profile button');await p.waitForFunction(()=>s.user==='Test')
 await p.click('summary')
 const download=p.waitForEvent('download');await click('export')
 const file=await (await download).path()
 await p.setInputFiles('#restore',file);await p.waitForSelector('details:not([open])')
 await p.reload();await login(p);await nav(6);assert.equal(await p.inputValue('#profile input'),'Test')
 assert.equal(errors.length,0);console.log(width,'OK');await p.close()
 }
 }finally{await b.close()}
})()