/* MISO : Mon frigo (idées à partir des ingrédients) */
/* ---------- Mon frigo ---------- */
const BASICS=['sel','poivre','huile','beurre','farine','sucre','eau','lait','oeuf','ail','oignon','moutarde','vinaigre','bouillon','herbes','muscade','levure','thym','laurier','persil'];
function frigoScore(r){
  const keys=(r.ing||[]).map(l=>parseIng(l)).filter(p=>!p.h).map(p=>({n:p.n,k:keyOf(p.n),nn:norm(p.n)}));
  const mine=S.fridge.map(f=>({f,k:keyOf(f)||norm(f)}));
  const have=new Set(),used=[];
  for(const m of mine){let hit=false;keys.forEach((x,i)=>{if(m.k&&(x.nn.includes(m.k)||x.k===m.k)){have.add(i);hit=true}});if(hit)used.push(m.f)}
  const basic=x=>S.basics&&BASICS.some(b=>x.k===b||x.nn.startsWith(b)||x.nn.startsWith('sel,'));
  const missing=keys.filter((x,i)=>!have.has(i)&&!basic(x)).map(x=>x.n);
  const cover=keys.length?(keys.length-missing.length)/keys.length:0;
  return{used,missing,cover,score:used.length*2+cover*3+(inSeason(r)?1.2:0)+rating(r.id)*.2};
}
function renderFrigo(){
  S.view='frigo';
  app.innerHTML=`<section class="ph"><div class="wrap"><a class="back" href="#">${I('back')} Catalogue</a><h1>Que faire avec mon frigo&nbsp;?</h1><p>Indique ce que tu as sous la main : les recettes qui en utilisent le plus remontent, celles de saison en priorité.</p></div></section>
<div class="wrap form fridge">
<form class="fin" id="ff"><input id="fi" placeholder="Ex. : poireau, lardons, crème…" aria-label="Ajouter un ingrédient" autocomplete="off"><button class="btn aub" type="submit">${I('plus')} Ajouter</button></form>
<div class="mine-ing" id="fl2"></div>
<div><p class="hint" style="margin-bottom:8px">De saison ${SADJ[NOW]} : touche pour ajouter</p><div class="chips">${SEASONAL[NOW].map(x=>`<button class="chip" data-add="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
<label class="chk" style="font-weight:600"><label><input type="checkbox" id="fb" ${S.basics?'checked':''}>J'ai les basiques (sel, poivre, huile, beurre, farine, sucre, lait, œufs, ail, oignon…)</label></label>
<div class="sth" style="margin:6px 0 0"><h2>Recettes possibles</h2><span id="fc"></span></div>
<div class="res" id="fr"></div>
<div class="ai" id="fai" ${(S.sample||(PWA&&proxy()))?'':'hidden'}><h2>Pas d'inspiration&nbsp;?</h2><p style="margin:0;color:#d3e3e0">${S.sample?'Claude':'L\'IA'} invente des recettes de saison avec tes ingrédients. Tu peux enregistrer celles qui te plaisent.</p><div class="bt"><button class="btn sun" id="fgo">${I('spark')} Proposer 3 idées</button></div><p id="fst" class="hint" style="color:#d3e3e0" aria-live="polite"></p><div id="fideas" style="display:grid;gap:10px"></div></div>
</div>`;
  $('#ff').addEventListener('submit',e=>{e.preventDefault();const v=$('#fi').value;v.split(/[,;]+/).map(x=>x.trim()).filter(Boolean).forEach(addFridge);$('#fi').value='';$('#fi').focus()});
  $('#fb').addEventListener('change',e=>{S.basics=e.target.checked;renderFrigoResults()});
  $('#fgo').addEventListener('click',aiIdeas);
  renderFrigoResults();renderIdeas();
}
function addFridge(x){x=x.toLowerCase();if(!S.fridge.some(f=>norm(f)===norm(x)))S.fridge.push(x);lsSet('fridge',JSON.stringify(S.fridge));renderFrigoResults()}
function renderFrigoResults(){
  if(S.view!=='frigo')return;
  $('#fl2').innerHTML=S.fridge.length?S.fridge.map((f,i)=>`<button data-rm="${i}" aria-label="Retirer ${esc(f)}">${esc(f)} ${I('x')}</button>`).join('')+`<button data-rm="all" style="background:var(--soft);color:var(--ink)">Tout effacer</button>`:'<span class="hint">Aucun ingrédient pour l\'instant.</span>';
  $$('[data-add]').forEach(b=>b.setAttribute('aria-pressed',String(S.fridge.some(f=>norm(f)===norm(b.dataset.add)))));
  if(!S.fridge.length){$('#fr').innerHTML='<p class="hint">Ajoute au moins un ingrédient pour voir les recettes possibles.</p>';$('#fc').textContent='';return}
  const list=all().map(r=>({r,...frigoScore(r)})).filter(x=>x.used.length).sort((a,b)=>b.score-a.score).slice(0,24);
  $('#fc').textContent=list.length+' trouvée'+(list.length>1?'s':'');
  $('#fr').innerHTML=list.map(({r,used,missing,cover})=>{const[cl,col]=CATS[r.cat]||CATS.plat;return `<article class="ri"><div class="sw" style="--c:${col}">${art(r.cat)}</div><div><h3><a href="#r-${esc(r.id)}">${esc(r.title)}</a></h3><p class="ok">Avec : <b>${esc(used.join(', '))}</b></p><p>${missing.length?'Il manque : '+esc(missing.slice(0,5).join(', '))+(missing.length>5?'…':''):'Tu as tout !'}</p><p>${esc(cl)} · ${fmtTime(total(r))} · ${BUD[r.bud]||'€'}${inSeason(r)?' · de saison':''}</p></div><div class="pct">${Math.round(cover*100)}%<small>des ingrédients</small></div></article>`}).join('')||'<p class="hint">Aucune recette du catalogue n\'utilise ces ingrédients. Demande des idées à Claude ci-dessous.</p>';
}
async function askGemini(prompt){
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),150000);let r;
  try{r=await fetch(proxy(),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt}),signal:ac.signal})}catch(e){throw{code:'timeout'}}finally{clearTimeout(tm)}
  if(r.status===501)throw{code:'nokey'};if(r.status===429)throw{code:'rate_limited'};
  const t=await r.text();if(!r.ok)throw{code:'http',message:t};
  const m=t.match(/[\[{][\s\S]*[\]}]/);if(!m)throw{code:'parse'};const o=JSON.parse(m[0]);if(o&&o.error&&!Array.isArray(o))throw{code:'api',message:o.error};return o;
}
async function aiIdeas(){
  const st=$('#fst'),b=$('#fgo');
  if(!S.fridge.length){st.textContent='Ajoute d\'abord quelques ingrédients.';return}
  b.disabled=true;st.textContent=(S.sample?'Claude réfléchit à des recettes…':'L\'IA réfléchit à des recettes… (cela peut prendre jusqu\'à une minute)');
  const p=`Propose 3 recettes de cuisine familiale françaises ou du monde, réalistes et bien éprouvées, qui utilisent au mieux ces ingrédients : ${S.fridge.join(', ')}. On est en ${SEAS[NOW].toLowerCase()} en France : privilégie les produits de saison. On suppose disponibles sel, poivre, huile, beurre, farine, sucre, lait, œufs, ail, oignon. Varie les types (au moins un plat).
Réponds UNIQUEMENT avec un tableau JSON de 3 objets :
[{"title":string,"pitch":"une phrase qui donne envie","servings":4,"category":"apero"|"entree"|"soupe"|"plat"|"accomp"|"dessert","protein":"boeuf"|"porc"|"volaille"|"agneau"|"veau"|"poisson"|"veggie"|"vegan","seasons":[1-4],"prep":minutes,"cook":minutes,"difficulty":1|2|3,"budget":1|2|3,"ingredients":["200 g farine",…],"steps":["…"],"tips":string}]
Ingrédients au format « quantité unité nom », étapes claires sans numéro, en français.`;
  try{const o=S.sample?await askJSON(p):await askGemini(p);S.aiIdeas=(Array.isArray(o)?o:o?.recipes||[]).slice(0,3).map(x=>({...fromAI(x),pitch:String(x.pitch||''),fromImport:false,ai:true}));st.textContent=S.aiIdeas.length?'':'Pas d\'idée cette fois, réessaie.';renderIdeas()}
  catch(err){if(err?.code==='not_granted'){$('#fai').hidden=true}else if(err?.code==='timeout')st.textContent='L\'IA met trop de temps à répondre, réessaie un peu plus tard.';else if(err?.code==='nokey')st.textContent='Les idées IA ne sont pas encore activées (clé Gemini à ajouter dans le relais).';else st.textContent=err?.code==='rate_limited'?'Trop de demandes, réessaie dans une minute.':'Ça n\'a pas marché, réessaie.'}
  finally{b.disabled=false}
}
function renderIdeas(){
  const box=$('#fideas');if(!box)return;
  box.innerHTML=S.aiIdeas.map((d,i)=>`<div class="aic"><h3>${esc(d.title)}</h3><p>${esc(d.pitch)}</p><p>${esc((CATS[d.cat]||CATS.plat)[0])} · ${fmtTime(d.prep+d.cook)} · ${BUD[d.bud]} · ${d.ing.length} ingrédients</p><button class="btn sun" data-idea="${i}">${I('check')} Voir et enregistrer</button></div>`).join('');
}
