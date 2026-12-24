const editions=['PNJ','En roue libre','Masterclass',null,'Monument national','Légende du groupe',null]
const ranks=[0,1,2,4,5]
const colors=['#c1cbd2','#15efa2','#409aff','#ff454d','#ffbf32','#b580ff','#ffe189']
function portrait(i){
 const skin=['#ec995d','#995135','#ffc38d','#cd7548','#773c31','#efa079','#ae5736'][i], c=colors[i], ink='#151224'
 const rays=Array.from({length:24},(_,j)=>'<path fill="white" opacity=".19" transform="rotate('+15*j+' 200 210)" d="M200 210L180 -100H220Z"/>').join('')
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 400 400">
 <defs><pattern id="dots" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2" opacity=".23"/></pattern></defs>
 <rect width="400" height="400" fill="${c}"/>${rays}<rect width="400" height="400" fill="url(#dots)"/>
 <g stroke="${ink}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
 <path fill="${ink}" d="M22 420Q26 308 104 309Q56 222 205 232T310 304Q382 310 384 420"/>
 <path fill="${c}" d="M45 410Q56 318 111 328L180 390L131 311L259 310L218 389L307 322Q354 333 361 410"/>
 <g transform="rotate(${i%2?8:-7} 200 200)">
 <path fill="${skin}" d="M100 188C38 143 54 255 110 247Q130 307 208 325Q286 312 302 239C352 252 369 149 305 183L289 100H115Z"/>
 <path fill="#500631" opacity=".24" stroke="none" d="M104 150L125 248L204 320L156 305L104 256Z"/>
 <path fill="${ink}" d="M93 184Q45 57 142 72Q219 -18 302 80Q359 99 302 195L275 130L246 151L256 117L171 149L180 122L119 144L110 202Z"/>
 ${i%3===0?`<path fill="${c}" d="M82 130Q76 18 201 29Q312 26 321 134Z"/><path fill="#fff" d="M73 109H326V153H73Z"/><path d="M176 131h49"/>`:i%3===1?`<path fill="#ffe44b" d="M116 112L76 23L159 64L199 9L239 61L321 19L283 112Z"/><path fill="white" d="M198 50L214 72L198 95L182 72Z"/>`:`<path fill="${c}" d="M84 135Q89 28 203 32Q304 37 318 132L379 159L217 147Z"/><path fill="white" d="M184 52L139 91H167L143 118L212 78H179Z"/>`}
 ${i%2||i===2?`<path fill="${ink}" d="M95 172H307L289 222Q238 251 213 193H190Q162 250 112 218Z"/><path stroke="white" d="M130 206L151 185M245 207L267 185M265 207L278 193"/>`:`<path d="M131 168L178 180M232 180L277 164"/><path stroke-width="19" d="M159 203v7M251 203v7"/>`}
 <path d="M202 211L190 231H210" fill="none"/>
 <path fill="white" d="${i%3===0?'M164 258Q212 275 253 247Q210 324 164 258Z':'M155 255Q217 262 256 241Q248 302 181 282Z'}"/>
 <circle cx="301" cy="247" r="11" fill="#ffdb44"/>
 </g><path stroke="white" d="M104 324L142 371M305 326L260 373"/>
 </g><path fill="white" d="M52 202L59 236L86 242L59 248L52 282L45 248L18 242L45 236ZM345 50L350 70L370 75L350 80L345 100L340 80L320 75L340 70Z"/></svg>`
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
const placeholder='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#201934"/><path fill="#c0fa42" d="M350 60L130 340H270L230 540L470 240H330Z"/></svg>')
function initial(){
 return {version:1,next:9,user:'La bande',sound:true,cols:[{id:1,name:'La bande'}],cards:[],favs:[],owned:[],packs:[]}
}
// Reconnaissance des anciens portraits dans les sauvegardes.
function removeDefaults(o){
 const removed=new Set(o.cards.filter(c=>c.id<=7&&!c.source&&c.photo===portrait(c.id-1)).map(c=>c.id))
 o.cards=o.cards.filter(c=>!removed.has(c.id))
 for(const c of o.cards){
 if(c.edition===3)c.edition=4
 if(c.edition===6)c.edition=5
 }
 for(const key of ['owned','favs'])o[key]=o[key].filter(id=>!removed.has(id))
 for(const p of o.packs){
 p.ids=p.ids.filter(id=>!removed.has(id))
 if(p.photo===portrait(6))p.photo=placeholder
 }
 o.packs=o.packs.filter(p=>p.ids.length)
 const base=o.cols.find(c=>c.id===1&&c.name==='Les classiques')
 if(base)base.name='La bande'
 o.cleaned=true
 return o
}