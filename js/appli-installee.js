/* MISO : Appli installée : caméra, voix, import par adresse, photos, scan papier */
/* ---------- Version installée (PWA) : caméra, voix, adresse, scan ---------- */
const PWA=!(window.claude&&window.claude.use);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const canSR=PWA&&!!SR,canSpeak=PWA&&'speechSynthesis' in window,canCam=PWA&&!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
/* voix : reconnaissance en continu */
function srStart(){
  if(!SR)return;const r=new SR();r.lang='fr-FR';r.continuous=true;r.interimResults=true;S.srDone=new Set();
  r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){const k=S.srRun+':'+i;if(S.srDone.has(k))continue;if(voiceCmd(e.results[i][0].transcript))S.srDone.add(k)}};
  r.onend=()=>{S.srRun=(S.srRun||0)+1;if(S.srOn&&!S.speaking&&!stepEl.hidden){try{r.start()}catch(e){}}else if(!S.srOn){S.listening=false;if(!stepEl.hidden)renderStepHead()}};
  r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){S.srOn=false;S.listening=false;toast('Micro refusé : autorise-le dans les réglages du navigateur.');renderStepHead()}};
  S.sr=r;S.srOn=true;S.listening=true;try{r.start()}catch(e){}renderStepHead();
}
function srStop(){S.srOn=false;S.listening=false;try{S.sr&&S.sr.stop()}catch(e){}}
/* voix : lecture */
function speakLocal(txt){
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang='fr-FR';const v=speechSynthesis.getVoices().find(v=>/^fr/i.test(v.lang));if(v)u.voice=v;
    S.speaking=true;if(S.srOn)try{S.sr.stop()}catch(e){}
    S.utt=u;u.onend=u.onerror=()=>{if(S.utt!==u)return;S.speaking=false;if(S.srOn&&!stepEl.hidden)try{S.sr.start()}catch(e){}};speechSynthesis.speak(u)}catch(e){}
}
/* caméra : balayage de la main */
const G={on:false};
async function camStart(){
  try{G.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:160},height:{ideal:120}},audio:false})}
  catch(e){toast('Caméra refusée ou indisponible');return}
  G.v=document.createElement('video');G.v.playsInline=true;G.v.muted=true;G.v.srcObject=G.stream;
  try{await G.v.play()}catch(e){}
  G.c=document.createElement('canvas');G.c.width=48;G.c.height=36;G.x=G.c.getContext('2d',{willReadFrequently:true});
  G.prev=null;G.hist=[];G.last=0;G.on=true;renderStepHead();camLoop();
}
function camStop(){G.on=false;try{G.stream&&G.stream.getTracks().forEach(t=>t.stop())}catch(e){}G.stream=null}
function camLoop(){
  if(!G.on)return;
  try{
    G.x.drawImage(G.v,0,0,48,36);const d=G.x.getImageData(0,0,48,36).data,N=48*36,g=new Uint8Array(N);
    for(let i=0;i<N;i++)g[i]=(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10|0;
    if(G.prev){let n=0,sx=0;for(let i=0;i<N;i++)if(Math.abs(g[i]-G.prev[i])>28){n++;sx+=i%48}
      const now=performance.now();
      if(n>N*.04&&n<N*.85)G.hist.push({t:now,x:sx/n/48});
      G.hist=G.hist.filter(h=>now-h.t<750);
      if(G.hist.length>=4&&now-G.last>1300){const dx=G.hist[G.hist.length-1].x-G.hist[0].x;
        if(Math.abs(dx)>.33){G.last=now;G.hist=[];const dir=(dx>0?1:-1)*(lsGet('swinv')==='1'?-1:1);go(dir);const b=stepEl.querySelector('.vbar.cam');if(b){b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),400)}}}}
    G.prev=g;
  }catch(e){}
  setTimeout(()=>requestAnimationFrame(camLoop),55);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.on){camStop();G.resume=true}else if(!document.hidden&&G.resume&&!stepEl.hidden){G.resume=false;camStart()}});
/* import par adresse : fiche recette cachée dans la page */
const proxy=()=>(lsGet('proxy')||'https://miso-relais.g-laveau.workers.dev/').trim();
function isoMin(s){const m=String(s||'').match(/P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?/i);return m?(+m[1]||0)*60+(+m[2]||0):0}
/* ---- pages sans données « Recette » : extensions de recettes des blogs, microdonnées, listes ---- */
const txtOf=e=>(e?e.textContent:'').replace(/[ \s]+/g,' ').trim();
const PLUGINS=[
  ['.wprm-recipe-ingredient','.wprm-recipe-instruction-text,.wprm-recipe-instruction','.wprm-recipe-group-name','.wprm-recipe-name'],
  ['.tasty-recipes-ingredients li','.tasty-recipes-instructions li,.tasty-recipes-instructions p','.tasty-recipes-ingredients h4','.tasty-recipes-title'],
  ['.mv-create-ingredients li','.mv-create-instructions li','.mv-create-ingredients h3,.mv-create-ingredients h4','.mv-create-title'],
  ['#zlrecipe-ingredients-list li,.zrdn-ingredients li','#zlrecipe-instructions-list li,.zrdn-instructions li','',''],
  ['.cooked-single-ingredient','.cooked-dir-content','.cooked-heading',''],
  ['.ERSIngredients li','.ERSInstructions li','',''],
  ['.wpurp-recipe-ingredient','.wpurp-recipe-instruction-text','',''],
  ['.recipe-ingredients li,.ingredients-list li,.recipe__ingredients li,.liste-ingredients li','.recipe-instructions li,.recipe-steps li,.recipe__steps li,.instructions li,.preparation li,.etapes li','',''],
  ['.hrecipe .ingredient,.h-recipe .p-ingredient','.hrecipe .instructions li,.h-recipe .e-instructions li','',''],
];
function pagePick(doc,main){
  // 1. extensions de recettes connues (WordPress, etc.)
  for(const[si,ss,sg,st] of PLUGINS){
    const ie=[...doc.querySelectorAll(si)];if(ie.length<2)continue;
    const ing=[];if(sg){const all=[...doc.querySelectorAll(si+','+sg)];all.forEach(e=>{const t=txtOf(e);if(!t)return;if(e.matches(sg))ing.push('# '+t.replace(/\s*:$/,''));else ing.push(t)})}else ie.forEach(e=>{const t=txtOf(e);if(t)ing.push(t)});
    const steps=[...doc.querySelectorAll(ss)].map(txtOf).filter(t=>t.length>3);
    return{ing:ing.filter((x,i,a)=>!/^#/.test(x)||(a[i+1]&&!/^#/.test(a[i+1]))),steps:[...new Set(steps)],title:st?txtOf(doc.querySelector(st)):''};
  }
  // 2. microdonnées schema.org
  const md=doc.querySelector('[itemtype*="schema.org/Recipe" i]');
  if(md){const ing=[...md.querySelectorAll('[itemprop="recipeIngredient"],[itemprop="ingredients"]')].map(txtOf).filter(Boolean);
    let steps=[];md.querySelectorAll('[itemprop="recipeInstructions"]').forEach(e=>{const li=e.querySelectorAll('li,p,[itemprop="text"]');if(li.length)li.forEach(x=>{const t=txtOf(x);if(t.length>3)steps.push(t)});else{const t=txtOf(e);if(t)steps.push(...t.split(/(?<=\.)\s+(?=[A-ZÉÈÀ])/))}});
    const im=md.querySelector('[itemprop="image"]');const img=im?(im.getAttribute('src')||im.getAttribute('content')||im.getAttribute('href')||''):'';
    if(ing.length>=2)return{ing,steps:[...new Set(steps)],title:txtOf(md.querySelector('[itemprop="name"]')),img};}
  // 3. listes de l'article : une liste de quantités = ingrédients, les listes ou paragraphes qui suivent = étapes
  if(!main)return null;
  const lists=[...main.querySelectorAll('ul,ol')].map(el=>({el,items:[...el.children].filter(c=>c.tagName==='LI').map(txtOf).filter(Boolean)})).filter(x=>x.items.length>=2);
  const isQ=t=>QSTART.test(t)&&t.length<110;
  const ingL=lists.filter(x=>x.items.filter(isQ).length>=Math.max(2,Math.ceil(x.items.length*.6)));
  if(!ingL.length)return null;
  const head=el=>{let e=el.previousElementSibling,n=0;while(e&&n<3){const t=txtOf(e);if(t&&t.length<70&&(/^H[2-6]$/.test(e.tagName)||/:$/.test(t)||e.querySelector('b,strong')&&t.length<50))return t.replace(/\s*:$/,'');if(t.length>=70)return'';e=e.previousElementSibling;n++}return''};
  const ing=[];ingL.forEach(x=>{const h=head(x.el);if(ingL.length>1&&h&&!H_ING.test(h))ing.push('# '+h);ing.push(...x.items)});
  const last=ingL[ingL.length-1].el,after=e=>!!(last.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)&&!last.contains(e);
  let steps=[];
  lists.filter(x=>!ingL.includes(x)&&after(x.el)&&x.items.filter(t=>t.length>=20).length>=Math.ceil(x.items.length*.6)).slice(0,4).forEach(x=>steps.push(...x.items));
  if(!steps.length){for(const e of main.querySelectorAll('p,h2,h3,h4,div')){if(!after(e)||e.querySelector('p,div,ul,ol'))continue;const t=txtOf(e);if(!t)continue;
    if(steps.length&&isStop(t))break;if(t.length<20||JUNK.test(t)||JUNK2.test(t)||H_STEP.test(t))continue;steps.push(t.replace(/^(?:[ée]tape\s*\d+\s*[:.\-–]?\s*|\d+\s*[.)\-–]\s+)/i,''));if(steps.length>=30)break}}
  return{ing,steps:mergeWrapped(steps),title:'',img:''};
}
function fromHTML(html,url){
  const doc=new DOMParser().parseFromString(html,'text/html');
  const dec=s=>{const t=doc.createElement('textarea');t.innerHTML=String(s??'');return t.value.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()};
  let rec=null;const find=o=>{if(!o||rec)return;if(Array.isArray(o)){o.forEach(find);return}if(typeof o!=='object')return;const t=[].concat(o['@type']||[]);if(t.some(x=>/recipe/i.test(x))){rec=o;return}if(o['@graph'])find(o['@graph']);if(o.mainEntity)find(o.mainEntity)};
  for(const s of doc.querySelectorAll('script[type="application/ld+json"]')){try{find(JSON.parse(s.textContent))}catch(e){}}
  if(rec){
    const steps=[];const walk=x=>{if(!x)return;if(typeof x==='string'){x.replace(/<\/(?:p|li|div|h\d)>|<br\s*\/?>/gi,'\n').split(/\n+/).map(dec).filter(Boolean).forEach(s=>steps.push(s));return}if(Array.isArray(x)){x.forEach(walk);return}if(x.itemListElement)walk(x.itemListElement);else if(x.text)walk(String(x.text));else if(x.name)steps.push(dec(x.name))};
    walk(rec.recipeInstructions);
    const steps2=steps.flatMap(s=>s.replace(/(\d)([A-ZÉÈÀÂ][a-zéèàâ])/g,'$1.\n$2').split('\n')).map(s=>s.trim()).filter(s=>s&&!/^ajoutez? le couvercle( avec le gobelet doseur)?\.?$/i.test(s));steps.length=0;steps.push(...steps2);
    const ing=[].concat(rec.recipeIngredient||rec.ingredients||[]).map(dec).filter(Boolean).map(s=>{const m=s.match(/^(.*?\S)\s+[-–:]\s+([\d½¼¾].*)$/);return m?m[2]+' '+m[1].charAt(0).toLowerCase()+m[1].slice(1):s});
    const y=[].concat(rec.recipeYield||[]).map(String).join(' ');const serv=+((y.match(/\d+/)||[])[0])||4;
    const title=dec(rec.name||'Ma recette').replace(/\s+(?:au|avec le|avec la|pour)\s+(?:thermomix|cookeo|robot|monsieur cuisine|companion|mambo).*$/i,'');const cats=norm([].concat(rec.recipeCategory||[]).join(' '));
    const cat=/dessert|patiss|gateau|gouter|sucre/.test(cats)?'dessert':/entree/.test(cats)?'entree':/apero|aperitif/.test(cats)?'apero':/soupe|potage|veloute/.test(cats)?'soupe':/accomp/.test(cats)?'accomp':/sauce/.test(cats)?'base':cats?'plat':guessCat(title+' '+ing.join(' '));
    const prep=isoMin(rec.prepTime),tot=isoMin(rec.totalTime);let cook=isoMin(rec.cookTime);if(!cook&&tot>prep)cook=tot-prep;
    const warn=[];if(!steps.length)warn.push('La page ne donnait pas les étapes : ajoute-les ci-dessous.');
    const im=[].concat(rec.image||[])[0];let img=typeof im==='string'?im:(im&&(im.url||im.contentUrl))||'';if(!img)img=(doc.querySelector('meta[property="og:image"]')||{}).content||'';try{img=new URL(img,url).href}catch(e){img=''}if(!/^https:\/\//.test(img))img='';
    return{img,title,serv,yu:cat==='dessert'&&/part|portion/i.test(y)?'parts':'pers.',cat,prot:cat==='dessert'?'veggie':guessProt(title+' '+ing.join(' ')),seasons:[],prep,cook,diff:1,bud:1,ing,steps,tips:'',url,fromImport:true,warn};
  }
  /* pas de données Recette : on lit le texte de l'article (blogs…) */
  const meta=n=>(doc.querySelector(`meta[property="${n}"],meta[name="${n}"]`)||{}).content||'';
  const ogT=meta('og:title'),ogI=meta('og:image')||meta('twitter:image');
  doc.querySelectorAll('script,style,noscript,svg,nav,footer,aside,form,iframe,.comments,#comments,.sidebar,#sidebar,.sidebar-container,.widget:not(.Blog):not(.Blog1),.related-posts,.share-buttons').forEach(e=>e.remove());
  const main=[...doc.querySelectorAll('.post-body,.entry-content,[itemprop="articleBody"],.post-content,.article-content,article,main')].sort((a,b)=>b.textContent.length-a.textContent.length)[0]||doc.body;
  let img=ogI;if(!img){const im=[...(main||doc).querySelectorAll('img')].find(i=>{const w=+i.getAttribute('width')||0;return!w||w>=250});if(im)img=im.getAttribute('src')||im.getAttribute('data-src')||''}
  try{img=img?new URL(img,url).href:''}catch(e){img=''}
  const h1=(doc.querySelector('.post-title,.entry-title,h1')||{}).textContent||(doc.querySelector('title')||{}).textContent||'';
  main.querySelectorAll('br,p,div,li,h1,h2,h3,h4,h5,tr,section,article,dt,dd,b,strong').forEach(e=>{if(/^(br|p|div|li|h\d|tr|section|article|dt|dd)$/i.test(e.tagName))e.append('\n')});
  const d=localParse((main?main.textContent:''),url);
  const pk=pagePick(doc,main);
  if(pk){if(pk.ing.length>=2)d.ing=pk.ing;if(pk.steps.length)d.steps=pk.steps;if(pk.title&&!ogT)d.title=pk.title;if(pk.img&&!ogI)try{img=new URL(pk.img,url).href}catch(e){}
    d.warn=(d.warn||[]).filter(w=>!(pk.ing.length>=2&&/ingr[ée]dient/i.test(w))&&!(pk.steps.length&&/[ée]tapes/i.test(w)))}
  const t=(ogT||h1).replace(/\s+/g,' ').trim().replace(/\s*[-|–]\s*[^-|–]{2,40}$/,'');
  if(t&&t.length<120)d.title=t.charAt(0).toUpperCase()+t.slice(1);
  d.img=/^https:\/\//.test(img||'')?img:'';
  return d;
}
async function importURL(u,st){
  if(!/^https?:\/\//i.test(u)){st.textContent='Colle une adresse qui commence par https://';return}
  if(!proxy()){st.textContent='Le relais n\'est pas encore réglé (Réglages, roue dentée en haut).';return}
  st.textContent='Je vais chercher la recette…';
  try{const r=await fetch(proxy()+(proxy().includes('?')?'&':'?')+'url='+encodeURIComponent(u));if(!r.ok)throw new Error(r.status);const html=await r.text();
    const d=fromHTML(html,u);if(!d.ing.length&&!d.steps.length){st.textContent='Je n\'ai pas trouvé de recette sur cette page. Essaie le copier-coller.';return}
    S.draft=d;location.hash='nouvelle'}
  catch(e){st.textContent='La page n\'a pas pu être lue ('+(e.message||'erreur')+'). Vérifie l\'adresse ou essaie le copier-coller.'}
}
/* photos des recettes importées : copie réduite gardée dans MISO */
async function copyImg(u,W=560,MAX=90000){
  if(!PWA||!proxy()||!/^https:\/\//.test(u||''))return '';
  try{
    let res=null;try{res=await fetch(u,{referrerPolicy:'no-referrer'})}catch(e){}
    if(!res||!res.ok||!/^image\//i.test(res.headers.get('content-type')||'')){res=await fetch(proxy()+(proxy().includes('?')?'&':'?')+'img=1&url='+encodeURIComponent(u));if(!res.ok||!/^image\//i.test(res.headers.get('content-type')||''))return ''}
    const bm=await createImageBitmap(await res.blob());const w=Math.min(W,bm.width),h=Math.max(1,Math.round(bm.height*w/bm.width));
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(bm,0,0,w,h);
    let q=.72,d=c.toDataURL('image/jpeg',q);while(d.length>MAX&&q>.35){q-=.12;d=c.toDataURL('image/jpeg',q)}
    return d.length<=MAX*1.35?d:'';
  }catch(e){return ''}
}
let imgRun=false;
async function backfillImgs(){
  if(imgRun||!PWA||!proxy())return;imgRun=true;
  try{
    const todo=Object.values(S.mine).filter(r=>(!r.img&&!r.imgTried&&/^https:\/\//.test(r.url||''))||(/^https:\/\//.test(r.img||'')&&!r.imgCopyTried)).slice(0,10);
    let n=0;
    for(const r of todo){
      let img=r.img||'';
      if(!img){try{const res=await fetch(proxy()+(proxy().includes('?')?'&':'?')+'url='+encodeURIComponent(r.url));if(res.ok){const d=fromHTML(await res.text(),r.url);img=d.img||''}}catch(e){}}
      const data=img?await copyImg(img):'';
      const cur=S.mine[r.id];if(!cur)continue;const{src,_rb,...o}=cur;
      if(!img){saveRecipe({...o,imgTried:true});continue}
      if(data){delete o.imgCopyTried;saveRecipe({...o,img:data,imgUrl:img});n++}
      else saveRecipe({...o,img,imgCopyTried:true});
    }
    if(todo.length&&S.view==='cat')updateGrid();
    if(n&&S.view==='rec'&&S.cur)try{renderRecipe(S.cur,true)}catch(e){}
  }finally{imgRun=false}
}
setTimeout(backfillImgs,5000);
/* photos du catalogue : la recette la mieux classée sur Marmiton, photo gardée sur l'appareil */
const pdb=(()=>{let p=null;const open=()=>p||(p=new Promise((res,rej)=>{try{const q=indexedDB.open('miso-photos',2);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('p'))q.result.createObjectStore('p')};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}catch(e){rej(e)}}));
  const tx=(m,f)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction('p',m),st=t.objectStore('p');const r=f(st);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)}));
  return{all:()=>open().then(db=>new Promise((res,rej)=>{const o={},c=db.transaction('p').objectStore('p').openCursor();c.onsuccess=()=>{const x=c.result;if(x){o[x.key]=x.value;x.continue()}else res(o)};c.onerror=()=>rej(c.error)})),put:(k,v)=>tx('readwrite',st=>st.put(v,k))}})();
const simpl=t=>norm(t).replace(/\(.*?\)/g,' ').replace(/\b(au|a la|aux|du|de la|des|de|la|le|les|et|en|thermomix|mambo|robot|maison|facile|air|fryer|l)\b/g,' ').split(/[^a-z0-9]+/).filter(w=>w.length>2);
async function findBasePhoto(r){
  const P=proxy()+(proxy().includes('?')?'&':'?')+'url=';
  const h=await (await fetch(P+encodeURIComponent('https://www.marmiton.org/recettes/recherche.aspx?aqt='+encodeURIComponent(r.title.replace(/\s*\(.*?\)/g,'').replace(/^(.*?) à l'air fryer$/i,'$1 air fryer'))))).text();
  const links=[...new Set(h.match(/https:\/\/www\.marmiton\.org\/recettes\/recette_[a-z0-9-]+_\d+\.aspx/g)||[])].slice(0,8);if(!links.length)return null;
  const w=simpl(r.title);const sc=l=>{const sl=l.replace(/^.*recette_|_\d+\.aspx$/g,'').split('-');return w.filter(x=>sl.some(y=>y.startsWith(x.slice(0,5)))).length};
  const ex=l=>l.replace(/^.*recette_|_\d+\.aspx$/g,'').split('-').filter(y=>y.length>2&&!/^(facile|maison|rapide|recette|traditionnelle|meilleure|grand|mere|express|leger|legere|classique|simple|aux|les|des|une|pour)$/.test(y)&&!w.some(x=>y.startsWith(x.slice(0,5)))).length;const cands=links.map((l,i)=>({l,s:sc(l)*10-ex(l)*4-i})).sort((a,b)=>b.s-a.s).filter(c=>sc(c.l)>=Math.min(2,w.length)).slice(0,4);
  for(const c of cands){  // on passe à la suivante si la recette n'a pas de vraie photo
    const page=await (await fetch(P+encodeURIComponent(c.l))).text();const d=fromHTML(page,c.l);
    if(!d.img||/default-recipe-picture|placeholder/i.test(d.img))continue;
    const img=await copyImg(d.img,REGLAGES.photoLargeur||480,REGLAGES.photoPoidsMax||60000);
    if(img)return{img,src:c.l,title:d.title.replace(/\s*:\s*la meilleure recette\s*$/i,'').replace(/\s*:\s*recette[^:]*$/i,'')};
  }
  return null;
}
let bRun=false,gT=0;const gridSoon=()=>{clearTimeout(gT);gT=setTimeout(()=>{if(S.view==='cat')updateGrid()},700)};
async function basePhotos(first){
  if(!PWA||!proxy())return;if(bRun){if(first)setTimeout(()=>basePhotos(first),3000);return}bRun=true;
  try{
    const now=Date.now(),need=r=>{const b=S.bimg[r.id];return!b||(!b.img&&now-(b.at||0)>30*864e5)};
    let list=BASE.filter(need);if(first){const f=list.find(r=>r.id===first);list=f?[f]:[]}const one=async r=>{
      let v=null;try{v=await findBasePhoto(r)}catch(e){}
      const rec={...(v||{}),at:Date.now()};S.bimg[r.id]=rec;try{await pdb.put(r.id,rec)}catch(e){}
      if(v){if(S.view==='rec'&&S.cur===r.id)try{renderRecipe(r.id,true)}catch(e){}else if(S.view==='cat')gridSoon()}
    };
    let k=0;await Promise.all(Array.from({length:Math.min(4,list.length)},async()=>{while(k<list.length)await one(list[k++])}));
  }finally{bRun=false}
}
if(PWA)pdb.all().then(o=>{S.bimg=o||{};if(lsGet('phv')!=='3'){for(const k in S.bimg)if(!S.bimg[k].img)delete S.bimg[k];lsSet('phv','3')}if(S.view==='cat')updateGrid();if(S.imgMode==='photo')setTimeout(basePhotos,8000)}).catch(()=>{});
/* scan d'une recette papier */
let tessP=null;
function loadTess(){return tessP||(tessP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=()=>res(window.Tesseract);s.onerror=()=>{tessP=null;rej()};document.head.append(s)}))}
/* prépare la photo : bon sens (EXIF), taille raisonnable, gris, contraste renforcé */
async function prepScan(file,rot){
  const bm=await createImageBitmap(file,{imageOrientation:'from-image'});
  const k=Math.min(1,2400/Math.max(bm.width,bm.height)),w=Math.round(bm.width*k),h=Math.round(bm.height*k);
  const sw=rot%180?h:w,sh=rot%180?w:h,c=document.createElement('canvas');c.width=sw;c.height=sh;const x=c.getContext('2d',{willReadFrequently:true});
  x.translate(sw/2,sh/2);x.rotate(rot*Math.PI/180);x.drawImage(bm,-w/2,-h/2,w,h);
  const im=x.getImageData(0,0,sw,sh),d=im.data,hist=new Uint32Array(256),g=new Uint8ClampedArray(sw*sh);
  for(let p=0,q=0;p<d.length;p+=4,q++){const v=(d[p]*299+d[p+1]*587+d[p+2]*114)/1000|0;g[q]=v;hist[v]++}
  {/* éclairage inégal : on divise par le fond flouté (ombres, coin sombre) */
    const W=sw+1,I=new Float64Array(W*(sh+1)),r=Math.max(8,Math.round(Math.max(sw,sh)/40));
    for(let y=0;y<sh;y++){let row=0;for(let x=0;x<sw;x++){row+=g[y*sw+x];I[(y+1)*W+x+1]=I[y*W+x+1]+row}}
    const o=new Uint8ClampedArray(sw*sh);hist.fill(0);
    for(let y=0;y<sh;y++){const y0=Math.max(0,y-r),y1=Math.min(sh,y+r+1);for(let x=0;x<sw;x++){const x0=Math.max(0,x-r),x1=Math.min(sw,x+r+1);
      const m=(I[y1*W+x1]-I[y0*W+x1]-I[y1*W+x0]+I[y0*W+x0])/((y1-y0)*(x1-x0));const v=Math.min(255,g[y*sw+x]*235/Math.max(m,1));o[y*sw+x]=v;hist[v|0]++}}
    g.set(o)}
  const n=g.length;let lo=0,hi=255,a=0;while(a<n*.02&&lo<255)a+=hist[lo++];a=0;while(a<n*.02&&hi>0)a+=hist[hi--];if(hi<=lo){lo=0;hi=255}
  for(let p=0,q=0;q<n;p+=4,q++){const v=Math.max(0,Math.min(255,(g[q]-lo)*255/(hi-lo)));d[p]=d[p+1]=d[p+2]=v}
  x.setTransform(1,0,0,1,0,0);x.putImageData(im,0,0);return c;
}
async function scanPhoto(file,st){
  st.textContent='Lecture de la photo… (la première fois, l\'appli télécharge le lecteur de texte : patiente un peu)';
  let wk=null;
  try{const T=await loadTess();let pass='';
    wk=await T.createWorker('fra',1,{logger:m=>{if(m.status==='recognizing text')st.textContent='Lecture du texte'+pass+' : '+Math.round(m.progress*100)+' %'}});
    let best=null;
    for(const [rot,lab] of [[0,''],[90,' (photo tournée)'],[270,' (photo tournée)'],[180,' (photo à l\'envers)']]){
      pass=lab;const c=await prepScan(file,rot);const r=await wk.recognize(c);const conf=r.data.confidence||0;
      if(!best||conf>best.conf)best={conf,txt:r.data.text||''};if(conf>=60)break;
    }
    const txt=best.txt;const ta=$('#i-txt');if(ta){ta.value=txt;ta.dispatchEvent(new Event('input'));const dt=ta.closest('details');if(dt)dt.open=true}
    if(best.conf<45){st.textContent='La photo est difficile à lire. Reprends-la bien à plat, de face, avec beaucoup de lumière et sans reflet, en cadrant juste la recette.';return}
    const d=localParse(txt,'');if(!d.ing.length&&!d.steps.length){st.textContent='Texte lu, mais je n\'y trouve pas de recette claire : vérifie-le dans le champ ci-dessous.';return}
    S.draft=d;location.hash='nouvelle'}
  catch(e){st.textContent='Impossible de lire la photo (connexion internet nécessaire la première fois).'}
  finally{try{wk&&wk.terminate()}catch(e){}}
}
/* partage Android vers l'appli */
(()=>{if(!PWA)return;const q=new URLSearchParams(location.search);const raw=[q.get('url'),q.get('text'),q.get('title')].filter(Boolean).join(' ');if(!raw)return;const m=raw.match(/https?:\/\/\S+/);if(!m)return;S.shareUrl=m[0];history.replaceState(null,'',location.pathname+'#importer')})();
