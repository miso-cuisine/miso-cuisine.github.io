/* MISO : Fiche d'une recette et mode pas à pas */
/* ---------- Fiche recette ---------- */
const MNOTE=`<p class="mnote">${I('robot')}<span>Réglages convertis pour le <b>Cecotec Mambo</b> (10 vitesses, 37 à 120 °C) depuis la notation Thermomix. « Vitesse mijotage » devient la vitesse 1 et le Varoma une cuisson vapeur à 120 °C. Ce sont des équivalences approchées, à ajuster à l'œil.</span></p>`;
const CNOTE=`<p class="mnote">${I('pot')}<span><b>Mode casserole</b> : les réglages robot sont traduits pour une cuisson classique (poêle, casserole, mixeur). Quand le texte parle du « bol », utilise une casserole ou un saladier. Traduction automatique : garde un œil sur la cuisson.</span></p>`;
const robotSeg=()=>`<div class="seg" role="group" aria-label="Réglages pour">${[['mambo','Mambo'],['thermomix','Thermomix'],['casserole','Casserole']].map(([k,l])=>`<button data-robot="${k}" aria-pressed="${S.robot===k}">${l}</button>`).join('')}</div>`;
function porHTML(r){
  const n=servOf(r),pre=(r.yu||'pers.')==='pers.'?[1,2,4,6,8,10]:[...new Set([Math.max(1,Math.round(r.serv/2)),r.serv,r.serv*2,r.serv*3])];
  return `<div class="por"><button data-d="-1" aria-label="Une portion de moins">−</button><output aria-live="polite">${n}</output><span>${esc(r.yu||'pers.')}</span><button data-d="1" aria-label="Une portion de plus">+</button></div><div class="pre">${pre.map(p=>`<button data-sv="${p}" aria-pressed="${n===p}">${p}</button>`).join('')}${n!==r.serv?`<button data-sv="${r.serv}">Origine (${r.serv})</button>`:''}</div>`;
}
function ingHTML(r,idx){
  const f=factor(r),ck=S.checked[r.id]||(S.checked[r.id]=new Set());
  return `<ul class="ings">${(r.ing||[]).map((l,i)=>{const p=parseIng(l);if(idx&&!idx.includes(i))return'';if(p.h)return idx?'':`<li class="ih">${esc(p.n)}</li>`;const q=p.q!=null&&!isNaN(p.q)?fmtQ(p.q,p.u,f):'';return `<li><label><input type="checkbox" data-ck="${i}" ${ck.has(i)?'checked':''}><span><b>${esc(q)}</b>${esc(p.n)}</span></label></li>`}).join('')}</ul>`;
}
const timerBtns=(s,r,i)=>{const d=durations(s);return d.length?`<div class="tbs">${d.map(m=>`<button class="tbtn" data-timer="${m}" data-lab="${esc(r.title+' · étape '+(i+1))}">${I('timer')} Minuteur ${fmtTime(m)}</button>`).join('')}</div>`:''};
const stepsHTML=r=>(r.steps||[]).map((s,i)=>`<li><span class="n">${i+1}</span><div><p>${stepText(s)}</p>${timerBtns(s,r,i)}</div></li>`).join('');
function sourceHTML(r){
  if(r.src==='base')return `Classique de la cuisine familiale, parmi les recettes les plus plébiscitées des grands sites français, texte réécrit pour MISO. <a href="https://www.marmiton.org/recettes/recherche.aspx?aqt=${encodeURIComponent(r.title)}" target="_blank" rel="noopener">Voir les avis sur Marmiton ↗</a>${(b=>b&&b.img&&b.src?` · Photo : <a href="${esc(b.src)}" target="_blank" rel="noopener">${esc(b.title||'recette Marmiton')} ↗</a>`:'')(S.bimg[r.id])}`;
  let h='';try{if(r.url&&/^https:\/\//.test(r.url))h=` · Source : <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(new URL(r.url).hostname.replace(/^www\./,''))}</a>`}catch(e){}
  return (r.ai?'Idée proposée par Claude':'Ajoutée par toi')+(r.created?' le '+new Date(r.created).toLocaleDateString('fr-FR'):'')+h;
}
function renderRecipe(id,keep){
  const r=get(id);
  if(!r){app.innerHTML=`<div class="wrap empty"><p>Recette introuvable.</p><a class="btn sun" href="#">Retour au catalogue</a></div>`;S.view='';return}
  S.view='rec';S.cur=id;
  if(PWA&&S.imgMode==='photo'&&r.src==='base'&&!S.bimg[id])setTimeout(()=>basePhotos(id),300);
  const[cl,col]=CATS[r.cat]||CATS.plat,m=S.meta[id]||{},rb=isRobot(r),mine=r.src==='mine';
  const seas=(r.seasons||[]).length?r.seasons.map(s=>SEAS[s]).join(', '):'Toute l\'année';
  app.innerHTML=`<section class="rh" style="--c:${col}"><div class="wrap"><a class="back" href="#">${I('back')} Catalogue</a>
<div class="rhg"><div><p class="kick">${esc(cl)} · ${esc(PROT[r.prot]||'')} · ${esc(seas)}${mine?(famCode()&&r.by?' · Ajoutée par '+esc(byName(r)):' · Ma recette'):''}</p><h1>${esc(r.title)}</h1>
<ul class="facts"><li>Préparation<b>${fmtTime(r.prep)}</b></li><li>Cuisson<b>${fmtTime(r.cook)}</b></li><li>Total<b>${fmtTime(total(r))}</b></li><li>Budget<b>${BUD[r.bud]||'€'}</b></li><li>Difficulté<b>${DIFF[r.diff]||'Facile'}</b></li></ul>
<div class="acts"><button class="btn aub" data-a="steps">${I('play')} Pas à pas</button>${starsHTML(id,m.rating||0)}<button class="btn ic" data-fav="${esc(id)}" aria-pressed="${!!m.fav}" aria-label="Favori">${I('heart')}</button><button class="btn" data-a="cook">${I('check')} Je l'ai faite</button><button class="btn" data-a="menu">${I('cal')} Au menu</button><button class="btn" data-a="shop">${I('cart')} Courses</button><details class="plus"><summary class="btn">Plus…</summary><div class="acts"><button class="btn" data-a="send">${I('send')} Envoyer</button><button class="btn" data-a="copy">${I('copy')} Copier</button>${(S.dl||PWA)?`<button class="btn" data-a="img">${I('dl')} Fiche image</button><button class="btn" data-a="print">${I('print')} Imprimer</button>`:''}<button class="btn" data-a="edit">${I('edit')} ${canEdit(r)?'Modifier':'Ma version'}</button>${mine?(canEdit(r)?`<button class="btn ic" data-a="del" aria-label="Supprimer">${I('trash')}</button>`:''):`<button class="btn ghost" data-a="hide">${m.hide?'Remettre dans le catalogue':'Retirer du catalogue'}</button>`}</div></details></div></div>${(u=>u?imgTag(u,'rimg'):art(r.cat,'rart'))(photoOf(r))}</div></div></section>
<div class="wrap rbody"><aside class="ingc"><h2>Ingrédients</h2><div id="porw">${porHTML(r)}</div><div id="ingl">${ingHTML(r)}</div>${subsHTML(r)}</aside>
<div><div class="sh"><h2>Préparation</h2>${rb?robotSeg():''}</div><div id="mn">${rb?(S.robot==='mambo'?MNOTE:S.robot==='casserole'?CNOTE:''):''}</div><ol class="steps" id="stl">${stepsHTML(r)}</ol>
${r.tips?`<div class="tips"><h3>Astuce</h3><p>${esc(r.tips)}</p></div>`:''}
${histHTML(r)}<label class="pnote"><span>Mes notes perso</span><textarea id="pnote" placeholder="Ex. : un peu moins de sucre, 5 min de cuisson en plus…">${esc(m.note||'')}</textarea></label>
<p class="src">${sourceHTML(r)}</p></div></div>`;
  $('#pnote').addEventListener('change',e=>{saveMeta(id,{note:e.target.value});toast('Note enregistrée')});
}
function setServ(r,n){
  n=Math.max(1,Math.min(60,Math.round(n)));S.serv[r.id]=n;
  if(S.view==='rec'&&S.cur===r.id){$('#porw').innerHTML=porHTML(r);$('#ingl').innerHTML=ingHTML(r)}
  if(!stepEl.hidden)renderStep();
  if(!sheet.hidden)openSheet();
}
/* impression dans un cadre séparé : l'aperçu ne contient que la fiche (plus rapide et plus fiable) */
const PRINT_CSS=`@page{margin:14mm}body{font-family:Figtree,system-ui,Arial,sans-serif;color:#111;background:#fff;margin:0}
h1{font-family:Fraunces,Georgia,serif;font-size:24pt;margin:0 0 4px;line-height:1.1}.pk{font-size:10pt;color:#555;margin:0 0 10px}
.pf{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:10.5pt;margin:0 0 12px;padding:8px 0;border-top:1.5px solid #111;border-bottom:1px solid #bbb}
.pg{display:grid;grid-template-columns:34% 1fr;gap:20px;align-items:start}h2{font-family:Fraunces,Georgia,serif;font-size:14pt;margin:0 0 6px}
ul{list-style:none;padding:0;margin:0;font-size:11pt}ul li{padding:3px 0;border-bottom:1px dotted #ccc;break-inside:avoid}ul li.ih{font-weight:700;border:0;padding-top:8px}ul b{margin-right:4px}
ol{padding-left:20px;margin:0;font-size:11pt;line-height:1.45}ol li{margin:0 0 7px;break-inside:avoid}.rb{font-weight:700}.rb svg{display:none}
img{width:100%;max-height:150px;object-fit:cover;border-radius:6px;margin:0 0 10px}.pt{margin-top:12px;padding:8px 10px;border:1px solid #bbb;border-radius:6px;font-size:10.5pt;break-inside:avoid}
.ps{margin-top:14px;font-size:8.5pt;color:#666}`;
function printFrame(html,title){
  if(!PWA)return false;
  try{
    const old=$('#printf');if(old)old.remove();
    const fr=document.createElement('iframe');fr.id='printf';fr.setAttribute('aria-hidden','true');
    fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(fr);
    const d=fr.contentDocument;d.open();d.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${PRINT_CSS}</style></head><body>${html}</body></html>`);d.close();
    let gone=false;const go=()=>{if(gone)return;gone=true;try{fr.contentWindow.focus();fr.contentWindow.print()}catch(e){toast('Impression impossible sur cet appareil.')}setTimeout(()=>fr.remove(),60000)};
    const im=d.querySelector('img');if(im&&!im.complete){im.onload=im.onerror=()=>setTimeout(go,50);setTimeout(go,2500)}else setTimeout(go,100);
    return true;
  }catch(e){return false}
}
function printRecipe(r){
  const f=factor(r),m=S.meta[r.id]||{},ph=photoOf(r),pv=$('#printv');
  const ing=(r.ing||[]).map(l=>{const p=parseIng(l);if(p.h)return`<li class="ih">${esc(p.n)}</li>`;const q=p.q!=null&&!isNaN(p.q)?fmtQ(p.q,p.u,f):'';return`<li>${q?`<b>${esc(q)}</b>`:''}${esc(p.n)}</li>`}).join('');
  let src='';try{src=r.src==='base'?'Recette MISO':(r.url?new URL(r.url).hostname.replace(/^www\./,''):'Ma recette')}catch(e){}
  pv.innerHTML=`<h1>${esc(r.title)}</h1><p class="pk">${esc((CATS[r.cat]||CATS.plat)[0])}${isRobot(r)?' · '+(S.robot==='casserole'?'à la casserole':S.robot==='mambo'?'Cecotec Mambo':'Thermomix'):''}</p>
<div class="pf"><span>Pour <b>${servOf(r)} ${esc(r.yu||'pers.')}</b></span><span>Préparation <b>${fmtTime(r.prep)}</b></span><span>Cuisson <b>${fmtTime(r.cook)}</b></span><span>Total <b>${fmtTime(total(r))}</b></span></div>
<div class="pg"><div>${ph?`<img src="${esc(ph)}" alt="">`:''}<h2>Ingrédients</h2><ul>${ing}</ul></div>
<div><h2>Préparation</h2><ol>${(r.steps||[]).map(x=>`<li>${stepText(x)}</li>`).join('')}</ol>
${r.tips?`<div class="pt"><b>Astuce :</b> ${esc(r.tips)}</div>`:''}${m.note?`<div class="pt"><b>Mes notes :</b> ${esc(m.note)}</div>`:''}</div></div>
<p class="ps">${esc(src)} · imprimé depuis MISO le ${new Date().toLocaleDateString('fr-FR')}</p>`;
  if(printFrame(pv.innerHTML,r.title)){pv.innerHTML='';return}
  pv.hidden=false;document.body.classList.add('printing');
  const done=()=>{document.body.classList.remove('printing');pv.hidden=true;pv.innerHTML=''};
  window.addEventListener('afterprint',done,{once:true});
  let gone=false;const go=()=>{if(gone)return;gone=true;try{window.print()}catch(e){toast('Impression impossible ici : ouvre l\'appli installée.');done()}};
  const im=pv.querySelector('img');if(im&&!im.complete){im.onload=im.onerror=()=>setTimeout(go,50);setTimeout(()=>{if(document.body.classList.contains('printing'))go()},2500)}else setTimeout(go,50);
}
function recipeText(r){
  const f=factor(r),L=[r.title,`Pour ${servOf(r)} ${r.yu||'pers.'} · préparation ${fmtTime(r.prep)} · cuisson ${fmtTime(r.cook)}`,'','INGRÉDIENTS'];
  for(const l of r.ing){const p=parseIng(l);L.push(p.h?'\n'+p.n:'- '+(p.q!=null&&!isNaN(p.q)?fmtQ(p.q,p.u,f)+' ':'')+p.n)}
  L.push('','PRÉPARATION');r.steps.forEach((s,i)=>L.push(`${i+1}. ${stepPlain(s)}`));
  if(r.tips)L.push('','Astuce : '+r.tips);return L.join('\n');
}

/* ---------- Pas à pas ---------- */
function matchIngs(r,s){const t=norm(s);return(r.ing||[]).map((l,i)=>{const p=parseIng(l);if(p.h)return-1;const k=keyOf(p.n);return k.length>=3&&t.includes(k)?i:-1}).filter(i=>i>=0)}
async function wake(){try{S.wl=await navigator.wakeLock?.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(S.timers||[]).some(t=>!t.done&&!t.paused))wake()});
function openStep(id){S.stepId=id;S.si=-1;stepEl.hidden=false;document.body.classList.add('stepping');document.body.style.overflow='hidden';renderStep();wake()}
function closeStep(){camStop();if(S.srOn)srStop();try{canSpeak&&speechSynthesis.cancel()}catch(e){}try{if(S.listening)S.dict.stop()}catch(e){}try{S.tts&&S.tts.stop()}catch(e){}S.micOff=false;stepEl.hidden=true;sheet.hidden=true;document.body.classList.remove('stepping');document.body.style.overflow='';try{S.wl?.release()}catch(e){}S.wl=null;if(S.view==='rec')renderRecipe(S.cur,true)}
function renderStep(){
  const r=get(S.stepId);if(!r)return closeStep();
  const n=r.steps.length,i=S.si;let body;
  if(i<0)body=`<p class="eyb">Avant de commencer</p><h2 style="font-size:clamp(26px,5vw,38px);margin-bottom:6px">Prépare tes ingrédients</h2>${porHTML(r)}${ingHTML(r)}`;
  else if(i>=n)body=`<div style="text-align:center;padding-top:6vh"><p class="eyb">C'est prêt</p><h2 style="font-size:clamp(34px,7vw,56px);margin-bottom:22px">Bon appétit&nbsp;!</h2><p>Ta note pour cette recette :</p>${starsHTML(r.id,rating(r.id))}<p style="margin-top:26px"><button class="ingb" data-a="sxclose">Revenir à la recette</button></p></div>`;
  else{const s=r.steps[i],idx=matchIngs(r,s);body=`<p class="eyb">Étape ${i+1} sur ${n}</p><p class="big">${stepText(s)}</p>${timerBtns(s,r,i)}${idx.length?`<div class="here"><h3>Dans cette étape</h3>${ingHTML(r,idx)}</div>`:''}<p class="taph">Mains sales ? Touche l'écran n'importe où, même du coude : à droite pour avancer, à gauche pour revenir.</p>`}
  stepEl.innerHTML=`<div class="sxh"><button class="ib" data-a="sxclose" aria-label="Quitter le pas à pas">${I('x')}</button><div class="ti"><small>${esc(r.title)}</small><b>${i<0?'Mise en place':i>=n?'Terminé':`Étape ${i+1} / ${n}`}</b></div>${canCam?`<button class="ib" data-a="cam" aria-pressed="${G.on}" aria-label="Balayage de la main devant la caméra">${I('hand')}</button>`:''}${(S.dict||canSR)?`<button class="ib" data-a="mic" aria-pressed="${!!S.listening}" aria-label="Commandes vocales">${I('mic')}</button>`:''}${(S.tts||canSpeak)?`<button class="ib" data-a="read" aria-pressed="${S.read}" aria-label="Lire les étapes à voix haute">${I('spk')}</button>`:''}<button class="ingb" data-a="ingr" aria-label="Ingrédients">${I('list')} <span class="lbl">Ingrédients</span></button></div>
${G.on?`<div class="vbar cam">${I('hand')} Passe la main devant la caméra : vers la gauche pour avancer, vers la droite pour revenir. <button class="lnk" data-a="swinv" style="min-height:32px;color:inherit">Inverser</button></div>`:''}${S.listening?`<div class="vbar">${I('mic')} J'écoute : dis « suivant », « retour », « ingrédients » ou « minuteur ».</div>`:S.micOff?`<div class="vbar off">${I('mic')} Micro coupé. Touche le micro pour le relancer.</div>`:''}
<div class="prog"><i style="width:${Math.max(0,Math.min(100,(i+1)/n*100))}%"></i></div>
<div class="sxm"><div>${body}</div></div>
${i>=n?'':`<div class="sxf"><button class="pv" data-a="prev" ${i<0?'disabled':''}>${I('back')} Précédent</button><button class="nx" data-a="next">${i<0?'Commencer':i===n-1?'Terminer':'Suivant'} ${I('next')}</button></div>`}`;
  stepEl.querySelector('.sxm').scrollTop=0;
  if(S.read&&(S.tts?!S.listening:canSpeak))sayStep();
}
function renderStepHead(){const keep=S.read;S.read=false;const y=stepEl.querySelector('.sxm')?.scrollTop||0;renderStep();S.read=keep;const m=stepEl.querySelector('.sxm');if(m)m.scrollTop=y}
function go(d){const r=get(S.stepId);S.si=Math.max(-1,Math.min(r.steps.length,S.si+d));renderStep()}
function openSheet(){const r=get(S.stepId||S.cur);sheet.innerHTML=`<div class="shc" role="dialog" aria-label="Ingrédients"><div class="shh"><h2>Ingrédients</h2><button class="ib" data-a="shclose" aria-label="Fermer">${I('x')}</button></div><p class="hint">Pour ${servOf(r)} ${esc(r.yu||'pers.')} · coche au fur et à mesure</p>${ingHTML(r)}</div>`;sheet.hidden=false;sheet.querySelector('[data-a=shclose]').focus()}
function speakable(s){return stepPlain(s).replace(/\[(.*?)\]/g,', $1,').replace(/ · /g,', ').replace(/vit\. 1 lente/g,'vitesse 1').replace(/vit\./g,'vitesse').replace(/°\s*C?/g,' degrés').replace(/(\d+) s\b/g,'$1 secondes').replace(/c\. à soupe/g,'cuillère à soupe').replace(/c\. à café/g,'cuillère à café').replace(/(\d+) min\b/g,'$1 minutes').replace(/(\d),(\d)/g,'$1 virgule $2').replace(/\s+,/g,',').replace(/,\s*\./g,'.').replace(/\s{2,}/g,' ')}
function sayStep(){const r=get(S.stepId);if(!r||!(S.tts||canSpeak))return;const n=r.steps.length,i=S.si;const txt=i<0?'Prépare tes ingrédients.':i>=n?'Bon appétit !':`Étape ${i+1}. `+speakable(r.steps[i]);if(!S.tts){speakLocal(txt);return}S.tts.speak(txt.slice(0,1990)).catch(e=>{if(e&&e.code==='not_granted'){S.tts=null;renderStep()}})}
function voiceCmd(text){
  if(stepEl.hidden)return false;const t=' '+norm(text)+' ',now=Date.now();if(now-(S.lastCmd||0)<1400)return false;
  let ok=true;
  if(/ (suivant|suivante|apres|ensuite|continue|next|avance|en avant) /.test(t))go(1);
  else if(/ (precedent|precedente|retour|reviens|recule|arriere) /.test(t))go(-1);
  else if(/ (ferme|fermer|cache) /.test(t)){if(!sheet.hidden)sheet.hidden=true}
  else if(/ (ingredients?|liste) /.test(t))openSheet();
  else if(/ (minuteur|chrono|chronometre|timer) /.test(t)){const r=get(S.stepId),d=r&&S.si>=0&&r.steps[S.si]?durations(r.steps[S.si]):[];if(d.length)startTimer(d[0],r.title+' · étape '+(S.si+1));else ok=false}
  else ok=false;
  if(ok)S.lastCmd=now;return ok;
}
function toggleMic(){
  if(!S.dict){if(!canSR)return;if(S.srOn){srStop();renderStepHead()}else srStart();return}
  if(S.listening){S.micOff=false;S.dict.stop().catch(()=>{});return}
  if(S.read){S.read=false;lsSet('read','0');try{S.tts&&S.tts.stop()}catch(e){}}
  S.dict.start().catch(e=>{if(e&&e.code==='not_granted'){S.dict=null;toast('Micro refusé : touche l\'écran pour avancer.')}else toast('Le micro n\'a pas pu démarrer, réessaie.');if(!stepEl.hidden)renderStep()});
}
let tx=null;
stepEl.addEventListener('click',e=>{if(e.target.closest('button,a,input,label,.ings,.here,.por,.pre,.stars'))return;if(!e.target.closest('.sxm'))return;const r=get(S.stepId);if(!r||S.si>=r.steps.length)return;go(e.clientX>innerWidth*.35?1:-1)});
stepEl.addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});
stepEl.addEventListener('touchend',e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(dx)>70&&sheet.hidden)go(dx<0?1:-1)});
sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.hidden=true});
document.addEventListener('keydown',e=>{
  if(!modal.hidden)return;
  if(!sheet.hidden&&e.key==='Escape'){sheet.hidden=true;return}
  if(stepEl.hidden)return;
  if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1);else if(e.key==='Escape')closeStep();
});
