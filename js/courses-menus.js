/* MISO : Liste de courses et menus de la semaine */
/* ---------- Rayons et courses ---------- */
const RAY=[['Boulangerie',/(\bpain\b|baguette|brioche|pate (brisee|feuilletee|sablee|a pizza)|pain de mie)/],['Boissons & alcools',/(\bvin\b|rhum|biere|cidre|cognac|amaretto|alcool|\bjus d'orange\b)/],['Boucherie & poisson',/(boeuf|veau|porc|agneau|poulet|dinde|canard|lardon|jambon|saucisse|chorizo|bacon|pancetta|guanciale|viande|hache|steak|paleron|plat de cotes|os a moelle|saumon|thon|cabillaud|poisson|crevette|moule|anchois|\blieu\b|colin|merlu|cuisses?)/],['Épicerie salée',/(pates|spaghetti|lasagne|\briz\b|lentille|pois chiche|haricots rouges|semoule|quinoa|boite|conserve|concassees|concentre|passata|sauce tomate|bouillon|huile|vinaigre|moutarde|mayonnaise|olive|curry|cumin|paprika|curcuma|piment|muscade|cannelle|origan|herbes de provence|girofle|\bpoivre\b|\bsel\b|tahini|lait de coco|pate de curry|grains)/],['Crèmerie',/(lait|beurre|creme|oeuf|yaourt|fromage|gruyere|emmental|parmesan|pecorino|comte|mozzarella|reblochon|mascarpone|ricotta|feta|chevre|camembert)/],['Épicerie sucrée',/(sucre|farine|chocolat|cacao|levure|vanill|miel|confiture|biscuit|amande|noix|noisette|pepites|maizena|fecule|cassonade|cafe|feve)/],['Fruits & légumes',/(pomme|poire|banane|citron|orange|clementine|tomate|courgette|aubergine|poivron|carotte|oignon|echalote|\bail\b|poireau|potiron|courge|butternut|champignon|salade|laitue|epinard|chou|brocoli|navet|celeri|concombre|haricots? verts|petits pois|radis|asperge|artichaut|fenouil|avocat|fraise|cerise|framboise|abricot|peche|melon|kiwi|raisin|figue|persil|basilic|coriandre|ciboulette|aneth|menthe|thym|laurier|gingembre|patate|betterave|rhubarbe|chataigne|bouquet garni|grelots)/]];
const RAY_ORDER=['Fruits & légumes','Boucherie & poisson','Crèmerie','Boulangerie','Épicerie salée','Épicerie sucrée','Boissons & alcools','Autres'];
const rayOf=n=>{const t=norm(n);for(const[r,re]of RAY)if(re.test(t))return r;return'Autres'};
/* mots qui ne changent pas l'article à acheter : « oignon émincé » = « oignon » */
const KEY_STOP=new Set('de d du des la le les l emince eminces emincee emincees cisele ciseles ciselee ciselees epluche epluches epluchee epluchees jaune jaunes mou fondu ramolli moyen moyens moyenne moyennes'.split(' '));
/* « gousse » et « gousses » : la même unité, au pluriel à partir de 2 */
const PLUR=/^(sachet|tranche|gousse|brin|feuille|boîte|botte|branche|verre|tasse|pot|cube|poignée|pincée|filet|morceau|zeste)(s|x)?$/;
const unit1=u=>{const m=String(u||'').match(PLUR);return m?m[1]:u||''};
const unitN=(u,q)=>PLUR.test(u||'')?unit1(u)+(q>=2?(unit1(u)==='morceau'?'x':'s'):''):u;
const ckey=n=>norm(n).replace(/\(.*?\)/g,' ').replace(/[^a-z ]+/g,' ').split(/\s+/).filter(w=>w&&!KEY_STOP.has(w)).map(w=>w.replace(/(s|x)$/,'')).join(' ');
function baseUnit(q,u){if(q==null)return[q,u];if(u==='kg')return[q*1000,'g'];if(u==='mg')return[q/1000,'g'];if(u==='l')return[q*1000,'ml'];if(u==='cl')return[q*10,'ml'];if(u==='dl')return[q*100,'ml'];return[q,u]}
function addIngredients(r,f,label){
  let n=0;
  for(const l of r.ing||[]){
    const p=parseIng(l);if(p.h)continue;const nn=norm(p.n);if(/^eau\b|^eau (froide|tiede|chaude)/.test(nn))continue;
    let[q,u]=baseUnit(p.q!=null&&!isNaN(p.q)?p.q*f:null,p.u);const key=ckey(p.n);
    const ex=S.courses.find(x=>!x.done&&(x.key===key||ckey(x.n)===key)&&(unit1(x.u)===unit1(u)||x.q==null&&!x.u||q==null&&!u));
    if(ex){if(q!=null){ex.q=(ex.q||0)+q;ex.u=unitN(u||ex.u,ex.q)}if(!ex.src.includes(label))ex.src.push(label)}
    else S.courses.push({id:uid('k'),n:p.n,key,q,u,ray:rayOf(p.n),done:false,src:[label]});
    n++;
  }
  return n;
}
function qtyTxt(x){if(x.q==null)return'';if(!/^(g|mg|kg|ml|cl|dl|l|cm|c\. à soupe|c\. à café)$/.test(x.u))return fmtQ(Math.ceil(x.q-0.05),x.u,1);return fmtQ(x.q,x.u,1.0000001)}
function cSnap(){S.cUndo=(S.cUndo||[]).slice(-29);S.cUndo.push(JSON.stringify(S.courses));updUndo()}
function updUndo(){const b=$('#cundo');if(b)b.disabled=!(S.cUndo&&S.cUndo.length)}
function cUndo(){if(!S.cUndo||!S.cUndo.length)return;S.courses=JSON.parse(S.cUndo.pop());saveCourses();drawCourses();updUndo();toast('Dernière action annulée')}
function renderCourses(){
  S.view='courses';
  app.innerHTML=`<section class="ph"><div class="wrap"><a class="back" href="#">${I('back')} Catalogue</a><h1>Liste de courses</h1><p>Rangée par rayon. Coche au fur et à mesure dans le magasin.</p></div></section>
<div class="wrap form" style="gap:14px">
<form class="fin" id="cf"><input id="c-add" placeholder="Ajouter un article (ex. 6 œufs, papier cuisson)" aria-label="Ajouter un article" autocomplete="off"><button class="btn aub" type="submit">${I('plus')} Ajouter</button></form>
<div class="bt"><button class="btn sun" data-k="undo" id="cundo" disabled>${I('undo')} Annuler</button><button class="btn" data-k="copy">${I('copy')} Copier la liste</button><button class="btn" data-k="clean">Retirer les cochés</button><button class="btn ghost" data-k="all">Tout vider</button><a class="btn ghost" href="#semaine">${I('cal')} Depuis mes menus</a></div>
<div id="cl"></div></div>`;
  $('#cf').addEventListener('submit',e=>{e.preventDefault();const v=$('#c-add').value.trim();if(!v)return;cSnap();const p=parseIng(v);const[q,u]=baseUnit(p.q!=null&&!isNaN(p.q)?p.q:null,p.u);S.courses.push({id:uid('k'),n:p.n,key:ckey(p.n),q,u,ray:rayOf(p.n),done:false,src:[]});saveCourses();$('#c-add').value='';drawCourses();$('#c-add').focus()});
  drawCourses();updUndo();
}
function drawCourses(){
  const box=$('#cl');if(!box)return;
  if(!S.courses.length){box.innerHTML=`<div class="empty"><p>Ta liste est vide.</p><p class="hint">Ajoute une recette depuis sa fiche (bouton « Courses ») ou fais la liste depuis tes menus de la semaine.</p></div>`;return}
  const left=S.courses.filter(x=>!x.done).length;
  box.innerHTML=`<p class="hint">${left} article${left>1?'s':''} à acheter</p>`+RAY_ORDER.map(r=>{const it=S.courses.filter(x=>(x.ray||'Autres')===r).sort((a,b)=>a.done-b.done||a.n.localeCompare(b.n,'fr'));if(!it.length)return'';return `<h3 class="rayh">${esc(r)}</h3><ul class="ings cl">${it.map(x=>`<li><label><input type="checkbox" data-cs="${x.id}" ${x.done?'checked':''}><span><b>${esc(qtyTxt(x))}</b>${esc(x.n)}${x.src.length?`<small> · ${esc(x.src.join(', '))}</small>`:''}</span></label></li>`).join('')}</ul>`}).join('');
}
function coursesText(){return RAY_ORDER.map(r=>{const it=S.courses.filter(x=>!x.done&&(x.ray||'Autres')===r);return it.length?r.toUpperCase()+'\n'+it.map(x=>'- '+(qtyTxt(x)?qtyTxt(x)+' ':'')+x.n).join('\n'):''}).filter(Boolean).join('\n\n')}

/* ---------- Menus de la semaine ---------- */
const autoSlots=()=>{const v=lsGet('autoslots');return v==null?['midi','soir']:v.split(',').filter(Boolean)};
const foyer=()=>Math.max(1,+lsGet('foyer')||4);
const servFor=r=>(r.yu||'pers.')==='pers.'?foyer():r.serv;
function weekKeys(){const o=(S.planOff||0)*7;return[...Array(7)].map((_,i)=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+o+i);return dkey(d)})}
function renderPlan(){
  S.view='plan';const days=weekKeys();
  app.innerHTML=`<section class="ph"><div class="wrap"><a class="back" href="#">${I('back')} Catalogue</a><h1>Menus de la semaine</h1><p>Prévois tes repas, puis fais la liste de courses en un clic.</p></div></section>
<div class="wrap form" style="gap:14px">
<div class="bt"><label class="fy">Nous sommes <input id="foyer" type="number" min="1" max="20" value="${foyer()}"> à table</label></div>
<div class="fs"><span>Remplir automatiquement</span><div class="chk">${[["midi","Les midis"],["soir","Les soirs"]].map(([k,l])=>`<label><input type="checkbox" class="aslot" value="${k}" ${autoSlots().includes(k)?"checked":""}>${l}</label>`).join("")}</div></div>
<div class="bt"><button class="btn sun" data-p="auto">${I('spark')} ${(s=>s.length===2?'Remplir les repas vides':s[0]==='midi'?'Remplir les midis vides':s[0]==='soir'?'Remplir les soirs vides':'Choisis midi et/ou soir')(autoSlots())}</button><button class="btn tom" data-p="shop">${I('cart')} Faire la liste de courses</button></div>
<div class="bt"><button class="btn ghost" data-p="prev" ${S.planOff>0?'':'disabled'}>${I('back')} Semaine d'avant</button><button class="btn ghost" data-p="next">Semaine suivante ${I('next')}</button></div>
<div class="days">${days.map(k=>`<section class="day"><h3>${esc(dayLab(k))}</h3>${['midi','soir'].map(m=>{const it=S.plan.filter(x=>x.d===k&&x.m===m);return `<div class="slot"><span class="sl">${m==='midi'?'Midi':'Soir'}</span><div class="sitems">${it.map(x=>{const r=get(x.rid);return r?`<span class="pi"><a href="#r-${esc(r.id)}">${esc(r.title)}</a><button data-pw="${x.id}" aria-label="Changer de plat" title="Changer">${I('swap')}</button><button data-ps="${x.id}:-1" aria-label="Moins">−</button><b>${x.serv}</b><button data-ps="${x.id}:1" aria-label="Plus">+</button><button data-px="${x.id}" aria-label="Retirer">${I('x')}</button></span>`:''}).join('')}<button class="addp" data-pa="${k}:${m}" aria-label="Ajouter un plat">${I('plus')}</button></div></div>`}).join('')}</section>`).join('')}</div></div>`;
  $$('.aslot').forEach(c=>c.addEventListener('change',()=>{const s=$$('.aslot').filter(x=>x.checked).map(x=>x.value);lsSet('autoslots',s.join(','));const b=$('[data-p=auto]');b.disabled=!s.length;b.lastChild.textContent=s.length===2?' Remplir les repas vides':s[0]==='midi'?' Remplir les midis vides':s[0]==='soir'?' Remplir les soirs vides':' Choisis midi et/ou soir'}));
  $('#foyer').addEventListener('change',e=>{lsSet('foyer',String(Math.max(1,+e.target.value||4)))});
}
function pickRecipe(onPick,title,sug){
  const box=dlg(`<div class="shh"><h2>${esc(title)}</h2><button class="ib" data-close aria-label="Fermer">${I('x')}</button></div>${sug?`<div class="sth" style="margin:12px 0 6px"><h3>Idées pour ce repas</h3><button class="lnk" id="pk-more">Autres idées</button></div><div class="pkl" id="pks"></div><h3 style="margin:16px 0 0">Ou cherche dans le catalogue</h3>`:''}<input id="pk" class="pkq" placeholder="Chercher une recette, un ingrédient…" aria-label="Chercher"><div class="pkl" id="pkl"></div>`,'wide');
  const row=r=>`<button data-pick="${esc(r.id)}"><i style="background:${(CATS[r.cat]||CATS.plat)[1]}"></i><span>${esc(r.title)}<small>${esc((CATS[r.cat]||CATS.plat)[0])} · ${fmtTime(total(r))} · ${BUD[r.bud]||'€'}${inSeason(r)?' · de saison':''}${rating(r.id)?' · '+'★'.repeat(rating(r.id)):''}</small></span></button>`;
  if(sug){const drawS=()=>{$('#pks').innerHTML=sug().map(row).join('')||'<p class="hint">Plus d\'idées disponibles.</p>'};drawS();$('#pk-more').addEventListener('click',drawS)}
  const draw=()=>{const w=norm($('#pk').value).split(/\s+/).filter(Boolean);const list=all().filter(r=>!w.length||w.every(x=>norm(r.title+' '+r.ing.join(' ')).includes(x))).sort((a,b)=>(inSeason(b)-inSeason(a))||(b.cat==='plat')-(a.cat==='plat')||rating(b.id)-rating(a.id)||a.title.localeCompare(b.title,'fr')).slice(0,60);
    $('#pkl').innerHTML=(sug&&!w.length?'':list.map(row).join(''))||(w.length?'<p class="hint">Aucune recette.</p>':'')};
  $('#pk').addEventListener('input',draw);draw();
  box.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b){modal.hidden=true;onPick(b.dataset.pick)}});
}
function suggest(m,exclude,n=4){
  const pool=all().filter(r=>(r.cat==='plat'||(r.cat==='soupe'&&NOW!==3))&&!exclude.has(r.id));
  return pool.map(r=>({r,s:Math.random()*1.6+(inSeason(r)?1.2:(r.seasons||[]).length?-1.5:0)+rating(r.id)*.3-(r.bud||1)*.15+(m==='soir'&&total(r)<=45?.4:0)})).sort((a,b)=>b.s-a.s).slice(0,n).map(x=>x.r);
}
function autoFill(){
  const days=weekKeys(),used=new Set(S.plan.filter(x=>days.includes(x.d)).map(x=>x.rid));
  const pool=all().filter(r=>r.cat==='plat'||(r.cat==='soupe'&&NOW!==3));
  let last=null,n=0;
  const slots=autoSlots();if(!slots.length){toast('Coche midi et/ou soir.');return}
  for(const k of days)for(const m of slots){
    if(S.plan.some(x=>x.d===k&&x.m===m))continue;
    const cand=pool.filter(r=>!used.has(r.id)&&r.prot!==last).map(r=>({r,s:Math.random()+(inSeason(r)?1.2:(r.seasons||[]).length?-1.5:0)+rating(r.id)*.3-(r.bud||1)*.15+(m==='soir'&&total(r)<=45?.4:0)})).sort((a,b)=>b.s-a.s);
    const r=cand[0]&&cand[0].r;if(!r)continue;used.add(r.id);last=r.prot;n++;
    S.plan.push({id:uid('p'),d:k,m,rid:r.id,serv:servFor(r)});
  }
  savePlan();renderPlan();toast(n?`${n} repas ajoutés : remplace ceux qui ne te tentent pas.`:'Tous les repas sont déjà prévus.');
}
function planToCourses(){
  const days=weekKeys(),today=dkey(new Date());let n=0;cSnap();
  for(const x of S.plan.filter(x=>days.includes(x.d)&&x.d>=today)){const r=get(x.rid);if(!r)continue;n+=addIngredients(r,x.serv/(r.serv||4),r.title)}
  if(!n){toast('Aucun repas prévu cette semaine.');return}
  saveCourses();location.hash='courses';toast('Liste de courses mise à jour');
}
function addToPlanDialog(r){
  const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+i);return dkey(d)});
  const box=dlg(`<div class="shh"><h2>Ajouter au menu</h2><button class="ib" data-close aria-label="Fermer">${I('x')}</button></div><p class="hint">${esc(r.title)} · ${servOf(r)} ${esc(r.yu||'pers.')}</p><div class="pgrid">${days.map(k=>`<span>${esc(kd(k).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric'}))}</span><button data-to="${k}:midi">Midi</button><button data-to="${k}:soir">Soir</button>`).join('')}</div>`);
  box.addEventListener('click',e=>{const b=e.target.closest('[data-to]');if(!b)return;const[d,m]=b.dataset.to.split(':');S.plan.push({id:uid('p'),d,m,rid:r.id,serv:servOf(r)});savePlan();modal.hidden=true;toast('Ajouté au menu du '+kd(d).toLocaleDateString('fr-FR',{weekday:'long'})+' '+m)});
}
