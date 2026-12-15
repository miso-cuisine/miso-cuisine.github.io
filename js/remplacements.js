/* MISO : Dates, remplacements d'ingrédients, mode casserole */
/* ---------- Dates ---------- */
const dkey=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const kd=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c)};
const dayLab=k=>kd(k).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function dlg(html,cls=''){modal.innerHTML=`<div class="mc ${cls}" role="dialog" aria-modal="true">${html}</div>`;modal.hidden=false;modal.onclick=e=>{if(e.target===modal||e.target.closest('[data-close]'))modal.hidden=true};return modal.firstElementChild}
const savePlan=()=>write('plan',{kind:'plan',items:S.plan});
const saveCourses=()=>write('courses',{kind:'courses',items:S.courses});

/* ---------- Remplacements ---------- */
const SUBS=[
[/creme (fraiche|epaisse)/,'Crème fraîche','yaourt grec ou fromage blanc (plats froids), mascarpone allongé d\'un peu de lait, ou crème de soja (sans lactose)'],
[/creme liquide|creme entiere/,'Crème liquide','lait + beurre fondu (20 cl de lait + 50 g de beurre pour 25 cl de crème), ou crème d\'avoine (sans lactose)'],
[/beurre/,'Beurre','en gâteau : huile neutre (80 g pour 100 g) ou compote (même poids) ; sans lactose : margarine'],
[/\boeufs?\b/,'Œufs','en gâteau, pour 1 œuf : 50 g de compote, ½ banane écrasée, ou 1 c. à soupe de graines de lin moulues + 3 c. à soupe d\'eau'],
[/^lait( entier| demi)?\b|^lait$/,'Lait','lait végétal (avoine, soja, amande) en même quantité'],
[/farine a levure/,'Farine à levure incorporée','farine classique + 1 sachet de levure chimique pour 250 g'],
[/levure chimique/,'Levure chimique','½ c. à café de bicarbonate + 1 c. à soupe de jus de citron'],
[/sucre (roux|brun)|cassonade|vergeoise/,'Sucre roux','sucre blanc en même quantité (un peu moins de goût caramel)'],
[/sucre vanille/,'Sucre vanillé','1 c. à café de sucre + quelques gouttes d\'extrait de vanille'],
[/maizena|fecule/,'Maïzena','farine (en mettre deux fois plus) pour épaissir une sauce'],
[/^farine\b/,'Farine (sans gluten)','mélange farine de riz + maïzena (⅔ / ⅓)'],
[/vin blanc/,'Vin blanc','bouillon + un filet de jus de citron ou de vinaigre de cidre'],
[/vin rouge/,'Vin rouge','bouillon de bœuf + 1 c. à soupe de vinaigre de vin (+ un peu de jus de raisin)'],
[/rhum|amaretto|cognac/,'Alcool','arôme (rhum…) ou jus d\'orange, pour les enfants'],
[/parmesan|pecorino/,'Parmesan','comté, grana padano ou emmental bien affiné'],
[/mascarpone/,'Mascarpone','ricotta + un peu de crème, ou fromage frais type St Môret'],
[/echalote/,'Échalote','½ oignon émincé finement'],
[/\bail\b/,'Ail','¼ c. à café d\'ail semoule par gousse'],
[/bouillon/,'Bouillon (cube)','eau + sel + herbes, ou eau de cuisson des légumes'],
[/citron(?! vert)/,'Citron','vinaigre de cidre (moitié de la quantité) ou citron vert'],
[/lardons?/,'Lardons','dés de jambon ou bacon ; version végé : tofu fumé'],
[/guanciale|pancetta/,'Guanciale ou pancetta','lardons fumés'],
[/chocolat noir/,'Chocolat noir','pour 30 g : 3 c. à soupe de cacao + 1 c. à soupe de beurre'],
[/tahini/,'Tahini','beurre de cacahuète ou purée d\'amande'],
[/lait de coco/,'Lait de coco','crème liquide + un peu de lait'],
[/reblochon/,'Reblochon','fromage à raclette, camembert ou morbier'],
[/mozzarella/,'Mozzarella','burrata, scamorza ou emmental'],
[/pois chiches/,'Pois chiches','haricots blancs'],
[/riz arborio|riz rond/,'Riz à risotto','riz rond (carnaroli) ; à défaut, petites pâtes type orzo'],
[/pate (brisee|sablee|feuilletee)/,'Pâte à tarte','les pâtes brisée, sablée et feuilletée s\'échangent (feuilletée = plus croustillant)'],
[/biscuits? a la cuillere/,'Biscuits à la cuillère','boudoirs ou génoise coupée en bâtonnets'],
[/creme de cassis|miel/,'Miel','sirop d\'érable ou sirop d\'agave']];
function subsFor(r){const seen=new Set(),out=[];for(const l of r.ing||[]){const p=parseIng(l);if(p.h)continue;const n=norm(p.n);for(const[re,lab,txt]of SUBS){if(re.test(n)&&!seen.has(lab)){seen.add(lab);out.push([lab,txt])}}}return out}
const subsHTML=r=>{const s=subsFor(r);return s.length?`<details class="subs"><summary>Il te manque quelque chose ? Remplacements possibles (${s.length})</summary><ul>${s.map(([a,b])=>`<li><b>${esc(a)}</b> → ${esc(b)}</li>`).join('')}</ul></details>`:''};

/* ---------- Mode casserole (sans robot) ---------- */
function classicRobot(g){
  const tm=g[0]?num(g[0])+' '+(/^min/i.test(g[1])?'min':'s'):'',sec=g[0]&&!/^min/i.test(g[1]);
  const T=g[3]?'v':g[2]?+g[2]:null,v=(g[5]||'').toLowerCase().replace(/\s+/g,''),n=parseFloat(v.replace(',','.'));
  const add=x=>x+(tm&&!sec?' · '+tm:'');
  if(g[6])return'pétrir à la main 8 à 10 min, jusqu\'à une pâte lisse';
  if(T==='v')return add('cuire à la vapeur');
  if(T!=null){if(T>=115)return add('à la poêle, feu moyen-vif, en remuant');if(T>=95)return add('à feu moyen, à frémissement, '+((g[4]||g[7]||v==='mijotage')?'en remuant doucement':'en remuant de temps en temps'));if(T>=60)return add('à feu doux sans bouillir, en remuant');return add('à feu très doux (tiède)')}
  if(/-/.test(v))return'mixer au mixeur plongeant jusqu\'à ce que ce soit bien lisse';
  if(v==='turbo'||n>=7)return'mixer finement au mixeur';
  if(n>=4)return'hacher au mixeur ou finement au couteau';
  return'mélanger à la spatule';
}
