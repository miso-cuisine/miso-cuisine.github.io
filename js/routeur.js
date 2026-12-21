/* MISO : Navigation entre écrans et boutons */
/* ---------- Routeur et événements ---------- */
function route(){
  const h=decodeURIComponent(location.hash.slice(1)),prev=S.view;
  if(prev==='cat')S.catY=scrollY;
  if(!stepEl.hidden&&!h.startsWith('r-'))closeStep();
  $$('[data-nav]').forEach(a=>a.removeAttribute('aria-current'));
  if(h.startsWith('recette=')||h.startsWith('famille=')){openReceived(h);return}
  if(h.startsWith('r-'))renderRecipe(h.slice(2));
  else if(h==='importer'){renderImport();$('[data-nav=add]').setAttribute('aria-current','page')}
  else if(h==='semaine'){renderPlan();$('[data-nav=semaine]').setAttribute('aria-current','page')}
  else if(h==='courses'){renderCourses();$('[data-nav=courses]').setAttribute('aria-current','page')}
  else if(h==='reglages'){renderSettings();$('[data-nav=reglages]').setAttribute('aria-current','page')}
  else if(h==='frigo'){renderFrigo();$('[data-nav=frigo]').setAttribute('aria-current','page')}
  else if(h==='nouvelle'){renderForm(S.draft);S.draft=null;$('[data-nav=add]').setAttribute('aria-current','page')}
  else if(h.startsWith('modifier-'))renderForm(S.mine[h.slice(9)]);
  else{renderCatalogue();$('[data-nav=cat]').setAttribute('aria-current','page')}
  if(S.view==='cat'&&prev!=='cat')scrollTo(0,S.catY);else if(S.view!=='cat')scrollTo(0,0);
}
addEventListener('hashchange',route);
document.addEventListener('change',e=>{
  const cs=e.target.closest('[data-cs]');if(cs){const x=S.courses.find(o=>o.id===cs.dataset.cs);if(x){cs.checked=!cs.checked;cSnap();cs.checked=!cs.checked;x.done=cs.checked;saveCourses();setTimeout(drawCourses,250)}return}
  const c=e.target.closest('[data-ck]');if(!c)return;
  const id=!stepEl.hidden?S.stepId:S.cur,set=S.checked[id]||(S.checked[id]=new Set()),i=+c.dataset.ck;
  c.checked?set.add(i):set.delete(i);$$(`[data-ck="${i}"]`).forEach(x=>x.checked=c.checked);
});
document.addEventListener('click',async e=>{
  const t=e.target.closest('button,[data-f]');if(!t||t.closest('#modal'))return;
  const d=t.dataset,ctx=get(!stepEl.hidden?S.stepId:S.cur);
  if(d.f){const[k,v]=d.f.split(':');if(k==='src')S.src=v;else if(k==='robot'){S.robotOnly=!S.robotOnly;S.noRobot=false}else if(k==='norobot'){S.noRobot=!S.noRobot;S.robotOnly=false}else if(k==='healthy')S.healthy=!S.healthy;else if(k==='airfryer')S.airfryer=!S.airfryer;else S[k]=S[k]===v?null:v;if(t.classList.contains('lnk'))S.sea='now';updateGrid();return}
  if(d.fav){e.preventDefault();const fav=!(S.meta[d.fav]||{}).fav;saveMeta(d.fav,{fav});$$('[data-fav]').forEach(b=>{if(b.dataset.fav===d.fav)b.setAttribute('aria-pressed',String(fav))});toast(fav?'Ajoutée aux favoris':'Retirée des favoris');if(S.view==='cat'&&S.src==='fav')updateGrid();return}
  if(d.star){const v=rating(d.id)===+d.star?0:+d.star;saveMeta(d.id,{rating:v});$$('.stars [data-star]').forEach(b=>{if(b.dataset.id===d.id)b.classList.toggle('on',+b.dataset.star<=v)});toast(v?`Ta note : ${v}/5`:'Note retirée');return}
  if(d.d&&ctx){setServ(ctx,servOf(ctx)+ +d.d);return}
  if(d.sv&&ctx){setServ(ctx,+d.sv);return}
  if(d.robot){S.robot=d.robot;lsSet('robot',d.robot);$$('[data-robot]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.robot===S.robot)));if(S.view==='rec'){const r=get(S.cur);$('#stl').innerHTML=stepsHTML(r);$('#mn').innerHTML=S.robot==='mambo'?MNOTE:S.robot==='casserole'?CNOTE:''}if(!stepEl.hidden)renderStep();return}
  if(d.timer){startTimer(+d.timer,d.lab||'Minuteur');return}
  if(d.tp){const tm=S.timers.find(x=>x.id===d.tp);if(tm){if(tm.paused){tm.end=Date.now()+tm.left;tm.paused=false}else tm.paused=true;tick();saveTimers()}return}
  if(d.tx){const tm=S.timers.find(x=>x.id===d.tx);if(tm)clearInterval(tm.iv);S.timers=S.timers.filter(x=>x.id!==d.tx);tick();saveTimers();return}
  if(d.add!==undefined){if(S.fridge.some(f=>norm(f)===norm(d.add))){S.fridge=S.fridge.filter(f=>norm(f)!==norm(d.add));lsSet('fridge',JSON.stringify(S.fridge));renderFrigoResults()}else addFridge(d.add);return}
  if(d.rm!==undefined){S.fridge=d.rm==='all'?[]:S.fridge.filter((_,i)=>i!==+d.rm);lsSet('fridge',JSON.stringify(S.fridge));renderFrigoResults();return}
  if(d.idea!==undefined){S.draft={...S.aiIdeas[+d.idea],fromImport:true};location.hash='nouvelle';return}
  if(d.p){if(d.p==='auto')autoFill();else if(d.p==='shop')planToCourses();else if(d.p==='prev'){S.planOff=Math.max(0,(S.planOff||0)-1);renderPlan()}else if(d.p==='next'){S.planOff=(S.planOff||0)+1;renderPlan()}return}
  if(d.pa){const[k,m]=d.pa.split(':');const ex=new Set(S.plan.filter(x=>weekKeys().includes(x.d)).map(x=>x.rid));pickRecipe(id=>{const r=get(id);S.plan.push({id:uid('p'),d:k,m,rid:id,serv:servFor(r)});savePlan();renderPlan()},(m==='midi'?'Midi':'Soir')+' · '+kd(k).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric'}),()=>suggest(m,ex));return}
  if(d.pw){const x=S.plan.find(o=>o.id===d.pw);if(!x)return;const ex=new Set(S.plan.filter(o=>weekKeys().includes(o.d)).map(o=>o.rid));const old=get(x.rid);pickRecipe(id=>{const r=get(id);x.rid=id;x.serv=servFor(r);savePlan();renderPlan();toast('Remplacé par '+r.title)},'Remplacer '+(old?old.title:'ce plat'),()=>suggest(x.m,ex));return}
  if(d.ps){const[id,s]=d.ps.split(':');const x=S.plan.find(o=>o.id===id);if(x){x.serv=Math.max(1,Math.min(40,x.serv+ +s));savePlan();renderPlan()}return}
  if(d.px){S.plan=S.plan.filter(o=>o.id!==d.px);savePlan();renderPlan();return}
  if(d.cx){if(await ask('Supprimer ce passage de ton historique ?','Supprimer')){delete S.cooks[d.cx];removeDoc(d.cx);if(S.view==='rec')renderRecipe(S.cur,true)}return}
  if(d.k){if(d.k==='copy'){try{await navigator.clipboard.writeText(coursesText()||'Liste vide');toast('Liste copiée')}catch(err){toast('Copie impossible ici')}}else if(d.k==='clean'){if(!S.courses.some(x=>x.done)){toast('Aucun article coché');return}cSnap();S.courses=S.courses.filter(x=>!x.done);saveCourses();drawCourses();toast('Articles cochés retirés · « Annuler » pour revenir')}else if(d.k==='all'){if(await ask('Vider toute la liste de courses ?','Vider')){cSnap();S.courses=[];saveCourses();drawCourses();toast('Liste vidée · « Annuler » pour revenir')}}else if(d.k==='undo')cUndo();else if(d.k==='export')exportData();else if(d.k==='shareapp')sendInvite(false);else if(d.k==='unhide'){BASE.forEach(r=>{if((S.meta[r.id]||{}).hide)saveMeta(r.id,{hide:false})});toast('Recettes remises dans le catalogue');route()}return}
  if(d.fam){famAction(d.fam);return}
  switch(d.a){
    case'cook':cookDialog(ctx);break;
    case'menu':addToPlanDialog(ctx);break;
    case'shop':{cSnap();const n=addIngredients(ctx,factor(ctx),ctx.title);saveCourses();toast(n+' ingrédients ajoutés aux courses');break}
    case'send':sendRecipe(ctx);break;
    case'print':printRecipe(ctx);break;
    case'img':{const b=await recipeImage(ctx);if(!b)break;if(PWA&&navigator.canShare){const f=new File([b],slug(ctx.title)+'.png',{type:'image/png'});if(navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:ctx.title});break}catch(err){if(err&&err.name==='AbortError')break}}}saveFile(slug(ctx.title)+'.png',b);break}
    case'steps':openStep(S.cur);break;
    case'next':go(1);break;case'prev':go(-1);break;
    case'sxclose':closeStep();break;
    case'ingr':openSheet();break;
    case'mic':toggleMic();break;
    case'read':S.read=!S.read;lsSet('read',S.read?'1':'0');if(S.read){if(S.listening&&S.dict){S.micOff=false;S.dict.stop().catch(()=>{})}}else{try{S.tts?S.tts.stop():speechSynthesis.cancel()}catch(e){}}renderStep();break;
    case'cam':if(G.on){camStop();renderStepHead()}else camStart();break;
    case'swinv':lsSet('swinv',lsGet('swinv')==='1'?'0':'1');toast('Sens du balayage inversé');break;case'shclose':sheet.hidden=true;break;
    case'copy':try{await navigator.clipboard.writeText(recipeText(ctx));toast('Recette copiée, prête à coller')}catch(err){toast('Copie impossible ici')}break;
    case'edit':if(canEdit(ctx))location.hash='modifier-'+ctx.id;else{const{id,src,_rb,...c}=ctx;S.draft={...c,title:ctx.title+' (ma version)'};location.hash='nouvelle'}break;
    case'hide':{const h=!(S.meta[ctx.id]||{}).hide;saveMeta(ctx.id,{hide:h});toast(h?'Recette retirée du catalogue (Réglages pour la remettre)':'Recette remise dans le catalogue');if(h)location.hash='';else renderRecipe(ctx.id,true)}break;
    case'del':if(!canEdit(ctx)){toast('Seuls '+(ctx.by||'son auteur')+' et l\'admin peuvent supprimer cette recette.');break}if(await ask(`Supprimer « ${ctx.title} » de ton catalogue ?`,'Supprimer')){const id=ctx.id;delete S.mine[id];delete S.meta[id];removeDoc(id);removeDoc('m-'+id);toast('Recette supprimée');location.hash=''}break;
  }
});

setSync();route();initDB();
(async()=>{if(!window.claude||!window.claude.use)return;
  try{const d=await claude.use('dictation');if(d){S.dict=d;d.onFinal(({text})=>voiceCmd(text));d.onPartial(({text})=>voiceCmd(text));d.onState(({state,reason})=>{const was=S.listening;S.listening=state==='listening';S.micOff=!S.listening&&was&&!/stopped/.test(reason||'');if(!stepEl.hidden)renderStepHead()})}}catch(e){}
  try{const t=await claude.use('tts');if(t)S.tts=t}catch(e){}
  try{const dl=await claude.use('downloads');if(dl){S.dl=dl;if(S.view==='rec')renderRecipe(S.cur,true);const b=$('[data-k=export]');if(b)b.hidden=false}}catch(e){}
  if(!stepEl.hidden)renderStep();
  try{const s=await claude.use('sample');if(s){S.sample=s;const b=$('#i-ai');if(b)b.hidden=false;const f=$('#fai');if(f)f.hidden=false;const st=$('#i-st');if(st&&S.view==='imp')st.textContent=''}}catch(e){}})();
