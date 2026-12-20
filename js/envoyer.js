/* MISO : envoyer une recette ou une invitation (WhatsApp, e-mail, SMS…) */
const SITE='https://miso-cuisine.github.io/';
const b64u={enc:u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  dec:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))};
const streamBytes=async(bytes,T)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(T)).arrayBuffer());
/* une recette perso tient entière dans le lien (compressée) */
async function packRecipe(r){
  const img=/^https:\/\//.test(r.img||'')?r.img:(/^https:\/\//.test(r.imgUrl||'')?r.imgUrl:'');
  const o={t:r.title,s:r.serv,y:r.yu,c:r.cat,p:r.prot,se:r.seasons,pr:r.prep,co:r.cook,d:r.diff,b:r.bud,i:r.ing,st:r.steps,ti:r.tips,u:r.url,im:img};
  const raw=new TextEncoder().encode(JSON.stringify(o));
  if(typeof CompressionStream==='function')return 'z'+b64u.enc(await streamBytes(raw,new CompressionStream('deflate-raw')));
  return 'j'+b64u.enc(raw);
}
async function unpackRecipe(s){
  let bytes=b64u.dec(s.slice(1));if(s[0]==='z')bytes=await streamBytes(bytes,new DecompressionStream('deflate-raw'));
  const o=JSON.parse(new TextDecoder().decode(bytes));
  return{title:String(o.t||'Recette reçue'),serv:+o.s||4,yu:o.y||'pers.',cat:CATS[o.c]?o.c:'plat',prot:PROT[o.p]?o.p:'veggie',seasons:Array.isArray(o.se)?o.se.map(Number).filter(n=>n>=1&&n<=4):[],
    prep:+o.pr||0,cook:+o.co||0,diff:+o.d||1,bud:+o.b||1,ing:(o.i||[]).map(String),steps:(o.st||[]).map(String),tips:String(o.ti||''),url:/^https?:\/\//.test(o.u||'')?o.u:'',img:/^https:\/\//.test(o.im||'')?o.im:''};
}
/* fenêtre de partage : celle du téléphone si possible, sinon WhatsApp / e-mail / copier */
async function sendLink(title,text,url){
  if(PWA&&navigator.share){try{await navigator.share({title,text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
  const msg=text+'\n'+url;
  modal.innerHTML=`<div class="mc" role="dialog" aria-modal="true"><p><b>${esc(title)}</b></p><p class="hint">Choisis comment l'envoyer :</p><div class="mca" style="flex-wrap:wrap">
<a class="btn aub" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">WhatsApp</a>
<a class="btn" href="mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(msg)}">E-mail</a>
<a class="btn" href="sms:?&body=${encodeURIComponent(msg)}">SMS</a>
<button class="btn" data-m="copy">${I('copy')} Copier le lien</button><button class="btn ghost" data-m="0">Fermer</button></div></div>`;
  modal.hidden=false;
  modal.onclick=async e=>{const b=e.target.closest('[data-m],a');if(!b&&e.target!==modal)return;
    if(b&&b.dataset.m==='copy'){try{await navigator.clipboard.writeText(msg);toast('Lien copié : colle-le dans ton message')}catch(err){toast(url)}}
    modal.hidden=true};
}
async function sendRecipe(r){
  try{
    const url=r.src==='base'?SITE+'#r-'+encodeURIComponent(r.id):SITE+'#recette='+await packRecipe(r);
    await sendLink(r.title,'Une recette pour toi sur MISO : « '+r.title+' »',url);
  }catch(e){toast('Envoi impossible sur cet appareil')}
}
async function sendInvite(fam=true){
  const c=fam&&famCode();
  if(c)await sendLink('Rejoins notre famille sur MISO','Rejoins notre famille sur MISO, l\'appli de recettes : nos recettes, nos menus et la liste de courses en commun. Ouvre ce lien puis installe l\'appli (menu du navigateur → « Installer » ou « Ajouter à l\'écran d\'accueil ») :',SITE+'#famille='+c);
  else await sendLink('MISO, l\'appli de recettes','Essaie MISO, une appli de recettes gratuite et sans pub. Ouvre ce lien puis installe-la (menu du navigateur → « Installer » ou « Ajouter à l\'écran d\'accueil ») :',SITE);
}
/* liens reçus : #recette=… et #famille=CODE */
async function openReceived(h){
  if(h.startsWith('recette=')){
    try{const d=await unpackRecipe(h.slice(8));d.fromImport=true;d.warn=['Recette reçue par lien : vérifie-la, puis appuie sur « Enregistrer » pour la garder dans tes recettes.'];S.draft=d;history.replaceState(null,'','#nouvelle');route()}
    catch(e){toast('Ce lien de recette est abîmé ou incomplet.');location.hash=''}
    return true}
  if(h.startsWith('famille=')){
    const code=h.slice(8).toUpperCase();history.replaceState(null,'',location.pathname+location.search);route();
    if(!/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)){toast('Ce lien d\'invitation est incomplet.');return true}
    if(famCode()===code){toast('Tu fais déjà partie de cette famille.');return true}
    if(!PWA){toast('Le partage en famille se fait dans l\'appli installée (miso-cuisine.github.io).');return true}
    if(await ask('Rejoindre la famille '+code+' ? Tu partageras les recettes, les menus et la liste de courses avec elle.','Rejoindre')){
      if(!myName())await askName('Ton prénom, pour la famille');lsSet('famrole','invite');
      toast('Connexion…');try{saveLocal();await famStart(code,true);lsSet('fam',code);route();toast('Bienvenue dans la famille !')}catch(e){toast('Connexion impossible. Vérifie internet et réessaie.')}}
    return true}
  return false;
}
