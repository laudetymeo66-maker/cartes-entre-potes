module.exports=async function login(p,create=false,user='Joueur',recover=false){
 await p.waitForSelector('#auth')
 if(create)await p.click('#switchAuth')
 const password='Exemple-temporaire-42'
 if(create)await p.fill('[name=confirm]',password)
 if(recover)await p.check('[name=recover]')
 await p.fill('[name=login]',user)
 await p.fill('[name=password]',password)
 await p.click('#auth button')
 await p.waitForSelector('nav')
}
