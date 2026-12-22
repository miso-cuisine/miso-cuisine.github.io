/* MISO : Ajouter ou modifier une recette (formulaire, import par adresse ou texte) */
/* ---------- Formulaire ---------- */
function renderForm(d){
  S.view='form';
  const editing=d&&d.id&&S.mine[d.id];
  d=d||{title:'',serv:4,yu:'pers.',cat:'plat',prot:'veggie',seasons:[],prep:'',cook:'',diff:1,bud:1,ing:[],steps:[],tips:'',url:''};
  const opt=(o,v)=>Object.entries(o).map(([k,l])=>`<option value="${k}" ${String(v)===k?'selected':''}>${esc(Array.isArray(l)?l[0]:l)}</option>`).join('');
  app.innerHTML=`<section class="ph"><div class="wrap"><a class="back" href="${editing?'#r-'+esc(d.id):'#'}">${I('back')} Retour</a><h1>${editing?'Modifier la recette':'Vérifier et enregistrer'}</h1><p>${d.fromImport?'Voici la recette remise au propre. Relis, corrige si besoin, puis enregistre-la dans ton catalogue.':'Remplis les champs : les quantités s\'adapteront ensuite au nombre de portions.'}</p></div></section>
<form class="wrap form" id="rf" novalidate>${(d.warn||[]).length?`<div class="how" style="border-inline-start:5px solid var(--tom)">${d.warn.map(w=>`<p style="margin:4px 0">${esc(w)}</p>`).join('')}</div>`:''}
<label>Titre<input id="f-title" required value="${esc(d.title)}" placeholder="Ex. : Gratin de courge"></label>
<div class="g3"><label>Portions<input id="f-serv" type="number" min="1" max="60" value="${esc(d.serv||4)}"></label><label>Unité<input id="f-yu" value="${esc(d.yu||'pers.')}" placeholder="pers., parts, cookies…"></label><label>Préparation (min)<input id="f-prep" type="number" min="0" value="${esc(d.prep)}"></label><label>Cuisson (min)<input id="f-cook" type="number" min="0" value="${esc(d.cook)}"></label></div>
<div class="g3"><label>Type<select id="f-cat">${opt(CATS,d.cat)}</select></label><label>Base<select id="f-prot">${opt(PROT,d.prot)}</select></label><label>Budget<select id="f-bud">${opt({1:'€ Bon marché',2:'€€ Moyen',3:'€€€ Plus cher'},d.bud||1)}</select></label><label>Difficulté<select id="f-diff">${opt({1:'Facile',2:'Moyen',3:'Élaboré'},d.diff||1)}</select></label></div>
<div class="fs"><span>Saisons <span class="hint">(aucune = toute l'année)</span></span><div class="chk">${[1,2,3,4].map(s=>`<label><input type="checkbox" name="sea" value="${s}" ${(d.seasons||[]).includes(s)?'checked':''}>${SEAS[s]}</label>`).join('')}</div></div>
<label>Ingrédients<span class="hint">Une ligne par ingrédient : « 200 g farine », « 3 œufs », « 2 c. à soupe huile d'olive ». Une ligne commençant par # crée un sous-titre.</span><textarea id="f-ing">${esc((d.ing||[]).join('\n'))}</textarea></label>
<label>Étapes<span class="hint">Une étape par ligne. Les réglages robot du type « 5 min / 100°C / vitesse 1 » sont reconnus et convertis pour le Mambo.</span><textarea id="f-steps" style="min-height:260px">${esc((d.steps||[]).join('\n'))}</textarea></label>
<label>Astuce<textarea id="f-tips" style="min-height:80px">${esc(d.tips||'')}</textarea></label>
<label>Adresse de la source<input id="f-url" type="url" value="${esc(d.url||'')}" placeholder="https://…"></label>
<label>Photo (adresse de l'image)<span class="hint">Remplie toute seule à l'import par adresse. Ta photo « Je l'ai faite » passe devant.</span><input id="f-img" type="url" value="${esc(/^data:/.test(d.img||'')?(d.imgUrl||''):(d.img||''))}" placeholder="https://…/photo.jpg"></label>
<p id="f-err" class="hint" style="color:var(--tom)" aria-live="polite"></p>
<div class="bt"><button class="btn tom" type="submit">${I('check')} Enregistrer</button><a class="btn ghost" href="${editing?'#r-'+esc(d.id):'#'}">Annuler</a></div></form>`;
  $('#rf').addEventListener('submit',e=>{
    e.preventDefault();
    const v=id=>$('#'+id).value.trim(),lines=id=>$('#'+id).value.split('\n').map(x=>x.trim()).filter(Boolean);
    const o={title:v('f-title'),serv:Math.max(1,+v('f-serv')||4),yu:v('f-yu')||'pers.',prep:+v('f-prep')||0,cook:+v('f-cook')||0,cat:v('f-cat'),prot:v('f-prot'),bud:+v('f-bud')||1,diff:+v('f-diff')||1,seasons:$$('input[name=sea]:checked').map(x=>+x.value),ing:lines('f-ing'),steps:lines('f-steps').filter(s=>!/^(?:[ée]tape\s*)?\d+\s*[:.)]?$/i.test(s)).map(s=>s.replace(/^(?:[ée]tape\s*\d+\s*[:.\-]?\s*|\d+\s*[.)]\s+)/i,'')),tips:v('f-tips'),url:v('f-url'),img:/^https:\/\//.test(v('f-img'))?v('f-img'):''};if(o.img&&o.img===d.imgUrl&&/^data:/.test(d.img||'')){o.img=d.img;o.imgUrl=d.imgUrl}else if(!o.img&&!v('f-img')&&/^data:/.test(d.img||'')&&!d.imgUrl){o.img=d.img}
    if(!o.title||!o.ing.length||!o.steps.length){$('#f-err').textContent='Il faut au moins un titre, un ingrédient et une étape (colle les étapes dans le champ Étapes).';return}
    o.id=editing?d.id:'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    o.created=editing?(d.created||Date.now()):Date.now();o.updated=Date.now();if(d.ai)o.ai=true;
    saveRecipe(o);setTimeout(backfillImgs,1500);toast(editing?'Recette mise à jour':'Recette ajoutée à ton catalogue');location.hash='r-'+o.id;
  });
}

/* ---------- Import ---------- */
const AIP=txt=>`Tu extrais une recette de cuisine depuis le texte brut copié d'une page web (qui contient publicités, menus, commentaires, anecdotes…). Ne garde que la recette elle-même, sans rien inventer.
Réponds UNIQUEMENT avec un objet JSON :
{"title":string,"servings":number,"yieldUnit":"pers." ou une unité comme "parts" ou "cookies","category":"apero"|"entree"|"soupe"|"plat"|"accomp"|"dessert"|"base","protein":"boeuf"|"porc"|"volaille"|"agneau"|"veau"|"poisson"|"veggie"|"vegan","seasons":[nombres, 1=hiver 2=printemps 3=été 4=automne, vide si toute l'année],"prep":minutes,"cook":minutes,"difficulty":1|2|3,"budget":1|2|3,"ingredients":[string],"steps":[string],"tips":string}
Règles :
- ingredients : une ligne par ingrédient, au format « quantité unité nom » (ex. "200 g farine", "2 c. à soupe huile d'olive", "3 œufs", "sel, poivre"). Les sous-parties en ligne commençant par "# " (ex. "# Pâte").
- steps : une étape par élément, sans numéro, en français, phrases claires et complètes.
- Si la recette est pour Thermomix ou un robot cuiseur, écris chaque réglage exactement ainsi : "durée / température / sens inverse / vitesse" (ex. "5 min / 100°C / sens inverse / vitesse 1", "10 s / vitesse 7", "2 min / mode pétrin", "vitesse mijotage", "Varoma").
- budget : 1 bon marché, 2 moyen, 3 cher. Si une valeur manque, mets une estimation prudente.
- Si le texte ne contient aucune recette, réponds {"error":"explication courte"}.
Texte :
"""
${txt}
"""`;
async function askJSON(prompt){
  try{return await S.sample.json(prompt,{modelTier:'default'})}
  catch(e){if(e&&e.code)throw e;const r=await S.sample(prompt,{modelTier:'default'});const m=String(r.text||'').match(/[\[{][\s\S]*[\]}]/);if(!m)throw{code:'parse'};return JSON.parse(m[0])}
}
function fromAI(o,url){
  const n=x=>Math.max(0,Math.round(+x||0));
  return{title:String(o.title||'').trim(),serv:Math.max(1,n(o.servings)||4),yu:String(o.yieldUnit||'pers.'),cat:CATS[o.category]?o.category:'plat',prot:PROT[o.protein]?o.protein:'veggie',seasons:(Array.isArray(o.seasons)?o.seasons:[]).map(Number).filter(s=>s>=1&&s<=4),prep:n(o.prep),cook:n(o.cook),diff:[1,2,3].includes(+o.difficulty)?+o.difficulty:1,bud:[1,2,3].includes(+o.budget)?+o.budget:1,ing:(o.ingredients||[]).map(String),steps:(o.steps||[]).map(String),tips:String(o.tips||''),url:url||'',fromImport:true};
}
const JUNK=/(publicit|cookie|partager|imprimer|newsletter|abonne|commentaire|connexion|inscri|pinterest|facebook|instagram|whatsapp|twitter|ajouter (à|a) |voir (aussi|plus|la recette)|recettes? (similaire|associ)|j'aime|signaler|©|sponsoris|vid[ée]o|lire la suite|accueil|menu|rechercher|t[ée]l[ée]charger|application|votez|noter cette|envoyer|mentions l[ée]gales|politique|^avis|\bavis\b.*\d|note :|sur \d+ avis)/i;
function guessCat(t){t=norm(t);if(/(soupe|veloute|potage|gaspacho|minestrone)/.test(t))return'soupe';if(/(gateau|tarte aux? (pomme|poire|citron|chocolat|fraise|abricot)|cookie|mousse au chocolat|creme brulee|crepe|muffin|brownie|clafoutis|crumble|tiramisu|biscuit|flan|glace|sorbet|compote|fondant|moelleux|madeleine|cheesecake|panna cotta|riz au lait|galette des rois|banana bread|pepites de chocolat|cake (aux? |a la |au )?(banane|citron|chocolat|marbre|pomme|yaourt|orange|fruits))/.test(t))return'dessert';if(/(aperitif|tapenade|houmous|hummus|dip|tapas|toast|amuse|guacamole)/.test(t))return'apero';if(/(salade|terrine|verrine|tartare|carpaccio|oeufs mimosa)/.test(t))return'entree';if(/(puree|gratin dauphinois|riz pilaf|frites|legumes rotis|poelee de)/.test(t))return'accomp';if(/(sauce|pate brisee|pate feuilletee|bechamel|mayonnaise|vinaigrette|pate a |pesto)/.test(t))return'base';return'plat'}
function guessProt(t){t=norm(t);const R=[['poisson',/(saumon|thon|cabillaud|colin|merlu|crevette|moule|poisson|sardine|lieu |truite|dorade|saint-jacques|crabe|calamar|anchois|maquereau)/],['volaille',/(poulet|dinde|canard|volaille|pintade|caille)/],['veau',/\bveau\b/],['agneau',/(agneau|mouton)/],['boeuf',/(boeuf|steak|bavette|paleron|hache)/],['porc',/(porc|lardon|jambon|saucisse|chorizo|bacon|pancetta|guanciale|poitrine fumee|filet mignon)/]];for(const[k,re]of R)if(re.test(t))return k;return'veggie'}
const CMT=/\ba (?:noté|répondu|commenté)\b|^illustration du profil|^photo de /i;
const H_ING=/^(?:(?:les |liste des |la liste des )?ingr[ée]dients?\b|il (?:vous )?faut\s*:?$|vous aurez besoin|pour (?:\d+|une?|deux|quatre|six|huit) (?:personnes?|parts?|gourmands?|pers)\b.{0,25}:$)/i;
const H_STEP=/^(?:les |la )?(?:[ée]tapes?|pr[ée]paration|instructions|r[ée]alisation|d[ée]roul[ée]|m[ée]thode|recette|marche [àa] suivre|mode op[ée]ratoire|proc[ée]d[ée]|progression|comment (?:faire|la r[ée]aliser))(?: de la recette| pas [àa] pas)?\s*:?$/i;
const H_TIP=/^(?:astuces?|conseils?|le petit plus|le conseil du chef|notes? de l'auteur)\s*:?$/i;
const H_STOP=/^(?:ingr[ée]dients?|[ée]tapes?|pr[ée]paration|instructions|astuces?|conseils?|ustensiles?|mat[ée]riel|co[uû]t|calories|valeurs nutritionnelles|recette pour|vous (?:pourriez|aimerez)|recommand|plus r[ée]cents|commentaires?|avis\b|questions|partager|bon app[ée]tit|[àa] d[ée]couvrir|recettes? (?:similaires|associ)|d'autres recettes)/i;
const isStop=x=>x.length<45&&H_STOP.test(x);
const JUNK2=/(connecter|connectez|réagir|copier le lien|j[’']ai testé|une question|^mémo$|s[’']ouvre dans|google play|app store|amazon|économisez|rejoignez|tous droits|publié par|^démarrer|^imprimer|^partager|^\d+[,.]?\d*\s*k?$|^\d[\d\s]*notes?$|^(j'aime|miam|love|wow|haha|merci)$)/i;
const QONLY=new RegExp(QTY+'(?:'+UNIT+')?$','i');
const QSTART=new RegExp(QTY,'i');
function mins(s){s=String(s||'');const h=s.match(/(\d+)\s*h(?![a-z])/i),m=s.match(/(\d+)\s*(?:min|mn)/i);let v=(h?+h[1]*60:0)+(m?+m[1]:0);if(!h&&!m&&/^\d+$/.test(s.trim()))v=+s.trim();return v}
/* recolle les phrases coupées en fin de ligne (« ajouter le sucre » + « pour faire une meringue. ») */
const OPEN_END=t=>!/[.!?…:;]\s*$/.test(t);
function mergeWrapped(a){const out=[];for(const x of a){const p=out[out.length-1];if(p&&OPEN_END(p)&&/^[a-zà-ÿœ(«"'0-9]/.test(x))out[out.length-1]=p+' '+x;else out.push(x)}return out}
function sectionParse(J,clean1,okStep){
  const isHead=l=>/:\s*$/.test(l)&&l.length<70&&!QSTART.test(l)&&!/^(pour|temps|dur[ée]e|cuisson|pr[ée]paration|portions?|difficult|co[uû]t)\b/i.test(l)&&!JUNK.test(l);
  const END=/^(commentaires?|\d+ commentaires?|partager|vous (pourriez|aimerez)|recettes? similaires|d'autres recettes|libell[ée]s|publi[ée] par|articles? (plus|similaires|r[ée]cents))/i;
  let cur='',label='',secs=0,nI=0,hasStep=false;const ing=[],steps=[];
  for(let i=0;i<J.length;i++){const l=J[i];
    if(secs&&END.test(l))break;
    if(JUNK.test(l)||JUNK2.test(l))continue;
    if(isHead(l)){
      let h=l.replace(/\s*:\s*$/,'');
      // titre coupé sur deux lignes (« Biscuit » / « à la noix de coco : »)
      const pv=J[i-1]||'';if(pv&&pv.length<30&&!QSTART.test(pv)&&!/[.!?,;:)]$/.test(pv)&&pv.split(/\s+/).length<=3&&/^[a-zà-ÿ]/.test(h)){h=pv+' '+h;if(ing[ing.length-1]===pv)ing.pop();if(steps[steps.length-1]&&steps[steps.length-1].endsWith(pv)){const t=steps.pop().slice(0,-pv.length).trim();if(t)steps.push(t)}}
      cur=h.charAt(0).toUpperCase()+h.slice(1);label=cur;secs++;hasStep=false;ing.push('# '+cur);continue}
    if(!cur)continue;
    const last=steps[steps.length-1];
    if(hasStep&&last&&OPEN_END(last)&&(/^[a-zà-ÿœ(]/.test(l)||QSTART.test(l))){steps[steps.length-1]=last+' '+l;continue}
    if(!hasStep&&QSTART.test(l)&&l.length<90){ing.push(l);nI++;continue}
    const s=clean1(l);
    if(!hasStep&&l.length<45&&!/[.!?]$/.test(l)&&!/^(m[ée]langer|ajouter|mettre|verser|faire|cuire|pr[ée]chauffer|monter|fouetter|battre|couper|laisser|porter|incorporer|r[ée]server|d[ée]poser|[ée]taler)\b/i.test(l)){ing.push(l);continue}
    if(okStep(s)||(hasStep&&s.length>3)){steps.push((label?label+' : ':'')+s);label='';hasStep=true}
  }
  const clean=ing.filter((x,i)=>!(/^#/.test(x)&&(i===ing.length-1||/^#/.test(ing[i+1]))));
  return secs&&nI>=3?{ing:clean,steps}:null;
}
function localParse(txt,url){
  const raw=String(txt).split(/\r?\n/).map(l=>l.replace(/[ \s]+/g,' ').trim());
  /* 1. on enlève les commentaires des lecteurs */
  const L=[];let inC=false;
  for(const l of raw){if(!l||l.length>900)continue;if(CMT.test(l)){inC=true;continue}if(inC){if(H_ING.test(l)||H_STEP.test(l)||H_TIP.test(l))inC=false;else continue}L.push(l)}
  /* 2. on recolle « 100 grammes » + « Sucre roux » */
  const J=[];
  for(let i=0;i<L.length;i++){const l=L[i],n=L[i+1];if(QONLY.test(l)&&n&&!/\d/.test(n)&&n.length<60&&!isStop(n)&&!JUNK.test(n)&&!JUNK2.test(n)){J.push(l+' '+n.charAt(0).toLowerCase()+n.slice(1));i++}else J.push(l)}
  const val=re=>{for(let i=0;i<J.length;i++){if(re.test(J[i])&&J[i].length<40){const rest=J[i].replace(re,'').replace(/^[\s:]+/,'');const c=rest||J[i+1]||'';return c.length<30?c:''}}return''};
  /* 3. titre : la ligne du haut la plus répétée dans la page */
  const low=norm(txt);
  const head=J.slice(0,30).map(l=>l.replace(/\s[-|–]\s.*$/,'')).filter(l=>!QSTART.test(l)&&l.length>5&&l.length<100&&!/\d{2,}/.test(l)&&!JUNK.test(l)&&!JUNK2.test(l)&&!isStop(l)&&!H_TIP.test(l)&&!/[.!?…]$/.test(l)&&!/^(difficult|dur[ée]e|temps|nombre|cuisson|portions?|pour \d)/i.test(l)&&!/^(tr[eè]s )?(facile|moyen(ne)?|difficile|bon march[ée]|co[uû]t moyen|assez cher|cher)$/i.test(l)&&/\S\s+\S/.test(l));
  let title=(head.map(x=>({x,c:low.split(norm(x)).length-1})).sort((a,b)=>b.c-a.c)[0]||{}).x||'Ma recette';
  title=title.replace(/^recette\s+(?:de la |de l'|du |des |de |d')/i,'').replace(/\s+(?:au|avec le|avec la|pour)\s+(?:thermomix|cookeo|robot|monsieur cuisine|companion|mambo).*$/i,'');
  title=title.charAt(0).toUpperCase()+title.slice(1);
  /* 4. ingrédients : la section la plus fournie en quantités */
  let ing=[],best=0;
  J.forEach((l,i)=>{if(!H_ING.test(l)||l.length>40)return;const out=[];
    for(let k=i+1;k<J.length;k++){const x=J[k];if(isStop(x)&&!H_ING.test(x))break;if(x.length>90)break;if(JUNK.test(x)||JUNK2.test(x)||H_ING.test(x))continue;if(/^(?:pour )?\d+\s*(?:personnes?|parts?|portions?|pers)/i.test(x))continue;if(/:$/.test(x)&&x.length<40){out.push('# '+x.replace(/\s*:$/,''));continue}out.push(x)}
    while(out.length&&/^#/.test(out[out.length-1]))out.pop();
    const sc=out.filter(x=>QSTART.test(x)).length;if(sc>best){best=sc;ing=out}});
  if(!best)ing=J.filter(l=>QSTART.test(l)&&l.length<80&&/[a-zà-ÿ]{3}/i.test(l)&&!/\b(min|mn|notes?|portions?|personnes?|parts?|kcal|ans|mois)\b|€/i.test(l));
  /* 5. étapes */
  const clean1=x=>x.replace(/^(?:[ée]tape\s*\d+\s*[:.\-–]?\s*|\d+\s*[.)\-–]\s+)/i,'').trim();
  const okStep=s=>s.length>=15&&/\S+\s+\S+\s+\S+/.test(s)&&!JUNK.test(s)&&!JUNK2.test(s);
  let steps=[];
  J.forEach((l,i)=>{if(steps.length||!H_STEP.test(l))return;const nx=J[i+1]||'';if(nx.length<20&&/\d+\s*(?:min|mn|h)\b/i.test(nx))return;
    const out=[];for(let k=i+1;k<J.length;k++){const x=J[k];if(isStop(x)||H_ING.test(x))break;const s=clean1(x);if(okStep(s))out.push(s)}
    if(out.length)steps=out});
  if(!steps.length){for(let i=0;i<J.length;i++){const l=J[i];if(/^[ée]tape\s*\d+\s*:?$/i.test(l)&&J[i+1]){const s=clean1(J[i+1]);if(okStep(s))steps.push(s);i++}else if(/^(?:[ée]tape\s*\d+\s*[:.\-–]?\s*\S|\d{1,2}[.)]\s+\D)/i.test(l)){const s=clean1(l);if(okStep(s))steps.push(s)}}}
  /* 5 bis. recettes de blog en plusieurs parties (« Biscuit : », « Crème : »…) sans titres Ingrédients / Préparation */
  if(!J.some(l=>H_ING.test(l)&&l.length<40)||!steps.length){const sp=sectionParse(J,clean1,okStep);if(sp&&(sp.steps.length>steps.length||!J.some(l=>H_ING.test(l)&&l.length<40))){ing=sp.ing;if(sp.steps.length)steps=sp.steps}}
  steps=mergeWrapped(steps);
  /* 6. astuce */
  let tips='';J.forEach((l,i)=>{if(tips||!H_TIP.test(l))return;const t=[];for(let k=i+1;k<J.length&&t.length<3;k++){const x=J[k];if(isStop(x)||H_ING.test(x)||H_STEP.test(x))break;if(JUNK.test(x)||JUNK2.test(x))continue;t.push(x)}tips=t.join(' ')});
  /* 7. infos */
  const prep=mins(val(/^(?:temps de )?pr[ée]paration\b/i)),total=mins(val(/^(?:dur[ée]e|temps) total[e]?\b/i));
  let cook=mins(val(/^(?:temps de )?cuisson\b/i));if(!cook&&total>prep)cook=total-prep;
  const sv=val(/^(?:nombre de (?:parts|personnes|portions|couverts)|portions?|pour)\b/i);
  const sm=(sv.match(/\d+/)||[])[0]||(J.join('\n').match(/(\d+)\s*(?:personnes?|pers\b|portions?|parts?|couverts?)/i)||[])[1];
  const serv=Math.max(1,Math.min(60,+sm||4));
  const dv=norm(val(/^difficult[ée]\b/i)||J.find(l=>/^(tr[eè]s )?(facile|moyen(ne)?|difficile)$/i.test(l))||'');const diff=/difficile|elabor|expert/.test(dv)?3:/moyen|interm/.test(dv)?2:1;
  let bud=1;const ci=J.findIndex(l=>/^co[uû]t/i.test(l));if(ci>=0){const s=J.slice(ci,ci+3).join(' ');const e=s.match(/(\d+(?:[.,]\d+)?)\s*€/);if(e){const v=parseFloat(e[1].replace(',','.'));bud=/portion|part|pers/i.test(s)?(v<1.5?1:v<3?2:3):(v<8?1:v<18?2:3)}else if(/cher|[ée]lev/i.test(s))bud=3;else if(/moyen/i.test(s))bud=2}
  if(ci<0){const bl=norm(J.find(l=>/^(bon march[ée]|co[uû]t moyen|assez cher|cher)$/i.test(l))||'');if(bl)bud=/bon/.test(bl)?1:/moyen/.test(bl)?2:3}
  const cw=norm(J.find(l=>/^(desserts?|entr[ée]es?|plats? principa(l|ux)|plats?|ap[ée]ritifs?|soupes?|accompagnements?|sauces?|p[âa]tisseries?|g[âa]teaux?|go[uû]ters?)$/i.test(l))||'');
  const cat=cw?(/dessert|patiss|gateau|gouter/.test(cw)?'dessert':/entree/.test(cw)?'entree':/aperitif/.test(cw)?'apero':/soupe/.test(cw)?'soupe':/accomp/.test(cw)?'accomp':/sauce/.test(cw)?'base':'plat'):guessCat(title+' '+ing.join(' '));
  const yu=cat==='dessert'&&/parts?|portions?/i.test(sv+' '+(J.join(' ').match(/\d+\s*(parts?|portions?)/i)||[''])[0])?'parts':'pers.';
  const warn=[];
  if(!ing.length)warn.push('Aucun ingrédient trouvé dans le texte copié : ajoute-les ci-dessous.');
  if(!steps.length)warn.push('Les étapes ne sont pas dans le texte copié. Sur certains sites (Cookomix…), elles ne s\'affichent qu\'après avoir touché « Étapes » ou « Démarrer la recette » : affiche-les, copie-les, puis colle-les dans le champ Étapes ci-dessous.');
  return{title,serv,yu,cat,prot:cat==='dessert'?'veggie':guessProt(title+' '+ing.join(' ')),seasons:[],prep,cook,diff,bud,ing,steps,tips,url:url||'',fromImport:true,warn};
}
function renderImport(){
  S.view='imp';const U=PWA&&proxy();
  const urlBox=U?`<div class="how" style="background:var(--sun);color:#12282c;padding:20px"><h2 style="font-size:24px">Colle l'adresse de la recette</h2><p style="margin:6px 0 12px">Marmiton, Cookomix, 750g, Cuisine AZ… L'appli récupère les ingrédients et toutes les étapes, sans les pubs.</p><div class="fin"><input id="u-url" type="url" inputmode="url" style="background:#fff;color:#12282c;border-color:#fff" placeholder="https://www.marmiton.org/…" value="${esc(S.shareUrl||'')}" aria-label="Adresse de la recette"><button class="btn aub" id="u-go">${I('dl')} Importer</button></div><div class="bt" style="margin-top:10px">${navigator.clipboard&&navigator.clipboard.readText?`<button class="btn" id="u-paste" style="background:#fff;color:#12282c">${I('copy')} Coller l'adresse copiée</button>`:''}</div><p id="u-st" class="hint" style="color:#12282c;font-weight:600" aria-live="polite"></p><p class="hint" style="color:#12282c">Astuce : depuis la page de la recette dans Chrome, touche Partager puis MISO.</p></div>`:'';
  const textPart=`${PWA?`<div class="bt"><label class="btn ghost" style="cursor:pointer">${I('cam')} Scanner une recette papier<input type="file" id="i-scan" accept="image/*" capture="environment" hidden></label></div>`:''}
<label>Adresse de la page (facultatif, gardée comme source)<input id="i-url" type="url" placeholder="https://…"></label>
<label>Texte de la recette<textarea id="i-txt" placeholder="Colle ici tout le texte de la page…"></textarea></label>
<div class="bt"><button class="btn tom" id="i-loc">${I('spark')} Nettoyer la recette</button><a class="btn ghost" href="#nouvelle">Saisir à la main</a></div>
<p id="i-st" class="hint" aria-live="polite"></p>`;
  app.innerHTML=`<section class="ph"><div class="wrap"><a class="back" href="#">${I('back')} Catalogue</a><h1>Ajouter une recette</h1>${U?'':'<p>Colle le texte d\'une page de recette : l\'appli enlève pubs, menus, histoires et commentaires, et garde la recette au propre.</p>'}</div></section>
<div class="wrap form imp">${urlBox}${U?`<details class="subs" style="background:var(--soft)"><summary>Autres façons : copier-coller le texte, scanner une recette papier, saisir à la main</summary><div class="form" style="padding:12px 0 0">${textPart}</div></details>`:textPart}</div>`;
  if($('#u-paste'))$('#u-paste').onclick=async()=>{try{const t=(await navigator.clipboard.readText()||'').trim();const m=t.match(/https?:\/\/\S+/);if(!m){$('#u-st').textContent='Aucune adresse dans le presse-papiers : copie d\'abord l\'adresse de la recette.';return}$('#u-url').value=m[0];importURL(m[0],$('#u-st'))}catch(err){$('#u-st').textContent='Le téléphone n\'a pas autorisé la lecture : colle l\'adresse dans le champ (appui long, Coller).'}};
  if($('#u-url')&&!S.shareUrl)setTimeout(()=>{try{$('#u-url').focus()}catch(e){}},50);
  if($('#u-url'))$('#u-url').addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();$('#u-go').click()}});
  const st=$('#i-st'),ta=$('#i-txt');
  if($('#u-go')){const go2=()=>importURL($('#u-url').value.trim(),$('#u-st'));$('#u-go').onclick=go2;if(S.shareUrl){S.shareUrl='';go2()}}
  if($('#i-scan'))$('#i-scan').addEventListener('change',e=>{const f=e.target.files[0];if(f)scanPhoto(f,st);e.target.value=''});
  const count=()=>{const n=ta.value.length;st.textContent=n?n.toLocaleString('fr-FR')+' caractères collés.'+(n>=19990&&n<=20010?' Le téléphone a coupé le texte à 20 000 caractères. Copie la fin de la page (à partir de « Ingrédients ») et colle-la à la suite, sans effacer.':''):''};
  ta.addEventListener('paste',e=>{const t=e.clipboardData&&e.clipboardData.getData('text/plain');if(t){e.preventDefault();const s=ta.selectionStart,en=ta.selectionEnd,v=ta.value;ta.value=v.slice(0,s)+(s&&v[s-1]!=='\n'?'\n':'')+t+'\n'+v.slice(en);ta.selectionStart=ta.selectionEnd=ta.value.length;count()}});
  ta.addEventListener('input',count);
  $('#i-loc').onclick=()=>{const t=$('#i-txt').value;if(!t.trim()){st.textContent='Colle d\'abord le texte de la recette.';return}const d=localParse(t,$('#i-url').value.trim());if(!d.ing.length&&!d.steps.length){st.textContent='Je n\'ai trouvé ni ingrédients ni étapes dans ce texte. Vérifie que tu as bien copié toute la page, ou saisis la recette à la main.';return}S.draft=d;location.hash='nouvelle'};
}
