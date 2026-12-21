/* MISO : Écran Catalogue (accueil, filtres, tri, cartes) */
/* ---------- Catalogue ---------- */
const FILTERS=()=>`
<div class="fbar"><div class="seg" role="group" aria-label="Origine">${[['all','Tout'],['base','Classiques'],['mine','Mes recettes'],...(famCode()?[['fam','Famille']]:[]),['fav','Favoris']].map(([k,l])=>`<button data-f="src:${k}">${l}</button>`).join('')}</div>
<label style="display:flex;gap:8px;align-items:center;font-weight:700">Trier <select class="sel" id="sort">${[['saison','De saison d\'abord'],['note','Ma note'],['total','Temps total'],['prep','Temps de préparation'],['budget','Budget'],['nom','Nom'],['oubli','Pas faites depuis longtemps'],['recent','Ajoutées récemment']].map(([k,l])=>`<option value="${k}" ${S.sort===k?'selected':''}>${l}</option>`).join('')}</select></label></div>
${famCode()&&authors().length?`<div class="chips" role="group" aria-label="Ajoutées par"><b>Par</b>${authors().map(n=>`<button class="chip" data-f="by:${esc(n)}">${esc(n)}</button>`).join('')}</div>`:''}
<div class="chips" role="group" aria-label="Catégorie"><b>Type</b>${Object.entries(CATS).map(([k,[l,c]])=>`<button class="chip" data-f="cat:${k}" style="--c:${c}"><i></i>${esc(l)}</button>`).join('')}</div>
<div class="chips" role="group" aria-label="Viande ou poisson"><b>Base</b><button class="chip" data-f="prot:viandes">Viandes</button>${Object.entries(PROT).map(([k,l])=>`<button class="chip" data-f="prot:${k}">${l}</button>`).join('')}</div>
<div class="chips" role="group" aria-label="Saison, temps et budget"><b>Filtres</b><button class="chip hl" data-f="healthy">🥗 Healthy</button><button class="chip" data-f="airfryer">Air fryer</button><button class="chip" data-f="sea:now">De saison (${SEAS[NOW]})</button>${[1,2,3,4].filter(s=>s!==NOW).map(s=>`<button class="chip" data-f="sea:${s}">${SEAS[s]}</button>`).join('')}<button class="chip" data-f="time:30">≤ 30 min</button><button class="chip" data-f="time:60">≤ 1 h</button>${[1,2,3].map(b=>`<button class="chip" data-f="bud:${b}">${BUD[b]} ${BUDL[b]}</button>`).join('')}<button class="chip" data-f="robot:1">Robot cuiseur</button><button class="chip" data-f="norobot:1">Sans robot</button></div>`;
function renderCatalogue(){
  S.view='cat';
  app.innerHTML=`<section class="hero"><div class="wrap hg"><div><h1>Ce soir, on cuisine quoi&nbsp;?</h1></div>${art('plat','hart')}<div class="sr"><input id="q" type="search" placeholder="Une recette, un ingrédient…" aria-label="Rechercher" value="${esc(S.q)}"><a class="btn sun" href="#frigo">Que faire avec mon frigo&nbsp;?</a></div></div></section>
<section class="wrap fl" id="fl">${FILTERS()}</section>
<section class="wrap" id="seaS"><div class="sth"><h2>De saison ${SADJ[NOW]}</h2><button class="lnk" data-f="sea:now">Tout voir</button></div><div class="row" id="seaRow"></div></section>
<section class="wrap" id="oldS" hidden><div class="sth"><h2>Ça fait longtemps</h2><span>tes recettes pas refaites depuis 3 semaines</span></div><div class="row" id="oldRow"></div></section>
<section class="wrap"><div class="sth"><h2 id="gT">Toutes les recettes</h2><span id="cnt"></span></div><p class="mk">Catalogue de base : classiques parmi les plus plébiscités des grands sites français, textes réécrits. Note-les toi-même avec les étoiles.</p><div class="grid" id="grid"></div></section>
<section class="wrap"><p class="hint" style="text-align:center;margin:20px 0 30px"><a href="#reglages">Réglages : famille, partage, sauvegarde, unités…</a></p></section>`;
  $('#q').addEventListener('input',e=>{S.q=e.target.value;updateGrid()});
  $('#sort').addEventListener('change',e=>{S.sort=e.target.value;updateGrid()});
  updateGrid();
}
const isOn=(k,v)=>k==='by'?S.by===v:k==='src'?S.src===v:k==='cat'?S.cat===v:k==='prot'?S.prot===v:k==='sea'?String(S.sea)===v:k==='bud'?String(S.bud)===v:k==='time'?String(S.time)===v:k==='robot'?S.robotOnly:k==='norobot'?!!S.noRobot:k==='healthy'?!!S.healthy:k==='airfryer'?!!S.airfryer:false;
function sorter(a,b){
  const t=(a.title||'').localeCompare(b.title||'','fr');
  switch(S.sort){
    case'note':return rating(b.id)-rating(a.id)||t;
    case'total':return total(a)-total(b)||t;
    case'prep':return(+a.prep||0)-(+b.prep||0)||t;
    case'budget':return(a.bud||1)-(b.bud||1)||total(a)-total(b);
    case'nom':return t;
    case'recent':return(b.created||0)-(a.created||0)||t;
    case'oubli':return(lastCook(a.id)||9e15)-(lastCook(b.id)||9e15)||rating(b.id)-rating(a.id)||t;
    default:return(inSeason(b)-inSeason(a))||rating(b.id)-rating(a.id)||t;
  }
}
/* « Healthy » : calcul automatique (réglable dans js/reglages.js : healthyAjouter / healthyRetirer) */
const H_BAD=/friture|frire|feuillet|brisee|pate sablee|lardons?|chorizo|saucisse|saucisson|merguez|bacon|lard\b|reblochon|raclette|mascarpone|chantilly|mayonnaise|chocolat|caramel|confit|pate a choux|creme fraiche epaisse|beignet|brioche|sucre glace|cassonade|pain d'epices|crozets|gnocchi|ravioles|cheddar|frites|pain de mie/;
const H_VEG=/tomate|courgette|aubergine|poivron|carotte|epinard|brocoli|chou|haricot|lentille|pois chiche|petits pois|salade|concombre|poireau|oignon|potiron|butternut|courge|patate douce|champignon|fenouil|celeri|avocat|quinoa|boulgour|roquette|asperge|betterave|radis|navet|cresson|persil|coriandre|basilic|menthe|citron|pomme|poire|fruits? rouges|mangue|myrtille|kiwi|orange|tofu|pousses|gingembre|ail\b/;
const hCache={};
const isAirFryer=r=>/air ?fryer|friteuse sans huile/i.test((r.steps||[]).join(' ')+' '+(r.title||''));
function isHealthy(r){
  if((REGLAGES.healthyAjouter||[]).includes(r.id))return true;
  if((REGLAGES.healthyRetirer||[]).includes(r.id))return false;
  const key=r.id+'|'+(r.ing||[]).length+'|'+(r.title||'');if(key in hCache)return hCache[key];
  const nz=s=>norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const ing=(r.ing||[]).filter(l=>!String(l).startsWith('#')).map(nz);
  let ok=!ing.some(l=>H_BAD.test(l));
  if(ok){let fat=0,sug=0,che=0;
    for(const l of ing){const m=l.match(/^(\d+(?:[.,]\d+)?)\s*(g|cl|ml|c\. ?a soupe)?/),v=m?+m[1].replace(',','.'):0,u=m?m[2]||'':'';
      if(/\bbeurre\b(?! de cacahuete)/.test(l))fat+=u==='g'?v:/soupe/.test(u)?v*15:20;
      if(/\bcreme\b(?! de coco)/.test(l))fat+=u==='cl'?v*3.5:u==='g'?v*.35:10;
      if(/\bsucre\b|\bmiel\b|sirop/.test(l))sug+=u==='g'?v:/soupe/.test(u)?v*15:10;
      if(/fromage|parmesan|comte|emmental|mozzarella|feta|gruyere|chevre|ricotta|halloumi/.test(l))che+=u==='g'?v:/boule/.test(l)?v*125:50}
    const n=r.serv||4;ok=fat/n<=15&&sug/n<=20&&che/n<=40;
    if(ok){const veg=ing.filter(l=>H_VEG.test(l)).length;ok=r.cat==='dessert'?false:veg>=3||(r.prot==='poisson'&&veg>=2)}}
  return hCache[key]=ok;
}
function filtered(){
  const words=norm(S.q).split(/\s+/).filter(Boolean);
  return all().filter(r=>{
    const m=S.meta[r.id]||{};
    if(S.src==='base'&&r.src!=='base'||S.src==='mine'&&(r.src!=='mine'||famCode()&&r.byId&&r.byId!==ME)||S.src==='fam'&&r.src!=='mine'||S.src==='fav'&&!m.fav)return false;
    if(S.by&&r.by!==S.by)return false;
    if(S.cat&&r.cat!==S.cat)return false;
    if(S.prot&&(S.prot==='viandes'?!MEAT.includes(r.prot):S.prot==='veggie'?!['veggie','vegan'].includes(r.prot):r.prot!==S.prot))return false;
    if(S.sea&&!(r.seasons||[]).includes(S.sea==='now'?NOW:+S.sea))return false;
    if(S.bud&&(r.bud||1)!==+S.bud)return false;
    if(S.time&&total(r)>+S.time)return false;
    if(S.robotOnly&&!isRobot(r))return false;
    if(S.healthy&&!isHealthy(r))return false;
    if(S.airfryer&&!isAirFryer(r))return false;
    if(S.noRobot&&isRobot(r))return false;
    if(words.length){const h=norm(r.title+' '+(r.ing||[]).join(' '));if(!words.every(w=>h.includes(w)))return false}
    return true}).sort(sorter);
}
function updateGrid(){
  if(S.view!=='cat')return;
  $$('[data-f]').forEach(b=>{const[k,v]=b.dataset.f.split(':');b.setAttribute('aria-pressed',String(isOn(k,v)))});
  const list=filtered(),any=S.airfryer||S.healthy||S.by||S.cat||S.prot||S.sea||S.bud||S.time||S.robotOnly||S.noRobot||S.q.trim()||S.src!=='all';
  $('#seaS').hidden=!!any;
  const old=all().filter(r=>{const l=lastCook(r.id);return l&&Date.now()-l>21*864e5}).sort((a,b)=>rating(b.id)-rating(a.id)||lastCook(a.id)-lastCook(b.id)).slice(0,12);
  $('#oldS').hidden=!!any||!old.length;if(old.length&&!any)$('#oldRow').innerHTML=old.map(card).join('');
  if(!any)$('#seaRow').innerHTML=all().filter(inSeason).sort((a,b)=>rating(b.id)-rating(a.id)||(a.bud||1)-(b.bud||1)).slice(0,12).map(card).join('');
  $('#gT').textContent={all:any?'Résultats':'Toutes les recettes',base:'Classiques',mine:'Mes recettes',fav:'Mes favoris'}[S.src];
  $('#cnt').textContent=list.length+(list.length>1?' recettes':' recette');
  $('#grid').innerHTML=list.map(card).join('')||`<div class="empty">${S.src==='mine'&&!Object.keys(S.mine).length?'<p>Tu n\'as pas encore ajouté de recette.</p><a class="btn sun" href="#importer">Ajouter ma première recette</a>':S.src==='fav'?'<p>Aucun favori pour l\'instant : touche le cœur d\'une recette.</p>':'<p>Aucune recette ne correspond. Retire un filtre ou essaie l\'outil frigo.</p>'}</div>`;
}
