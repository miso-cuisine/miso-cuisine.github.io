/* MISO : Réglages robot (Thermomix → Mambo) et lecture des ingrédients */
/* ---------- Robot : notation Thermomix → Mambo ---------- */
const TMS=String.raw`(?:(\d+(?:[.,]\d+)?)\s*(min|sec|s)\b\s*\/\s*)?(?:(\d{2,3})\s*°\s*C?|(varoma))?\s*\/?\s*(?:(sens inverse)\s*\/\s*)?(?:(?<![a-zà-ÿ])vit(?:esse|\.)?\s*(\d+(?:[.,]5)?(?:\s*-\s*\d+(?:[.,]5)?)?|mijotage|turbo)(?![a-zà-ÿ])|(?<![a-zà-ÿ])(mode pétrin|pétrin)(?![a-zà-ÿ]))(?:\s*\/\s*(sens inverse))?`;
const isRobot=r=>r._rb??=(r.steps||[]).some(s=>new RegExp(TMS,'i').test(s));
function fmtRobot(g,mode){
  if(mode==='casserole')return classicRobot(g);
  const o=[];
  if(g[0])o.push(num(g[0])+' '+(/^min/i.test(g[1])?'min':'s'));
  if(g[3])o.push(mode==='mambo'?'120 °C vapeur':'Varoma');
  else if(g[2]){const t=+g[2];o.push(mode==='mambo'&&t>120?'120 °C (max)':t+' °C')}
  if(g[4]||g[7])o.push('sens inverse');
  if(g[6])o.push(mode==='mambo'?'pétrissage':'mode pétrin');
  else if(g[5]){const v=g[5].toLowerCase().replace(/\s+/g,'');o.push(v==='mijotage'?(mode==='mambo'?'vit. 1 lente':'vit. mijotage'):v==='turbo'?'Turbo':'vit. '+num(v))}
  return o.join(' · ');
}
const stepText=s=>esc(s).replace(new RegExp(TMS,'gi'),(m,...g)=>(m.match(/^\s*/)[0])+`<span class="rb">${I(S.robot==='casserole'?'pot':'robot','rbi')}${esc(fmtRobot(g,S.robot))}</span>`);
const stepPlain=s=>String(s).replace(new RegExp(TMS,'gi'),(m,...g)=>(m.match(/^\s*/)[0])+'['+fmtRobot(g,S.robot)+']');

/* ---------- Ingrédients ---------- */
const UNIT=String.raw`(kg|kilos?|kilogrammes?|grammes?|gr|g|mg|litres?|l|dl|cl|centilitres?|ml|millilitres?|cm|gobelets?(?:\s+doseurs?)?|c\.?\s*à\s*s(?:oupe|\.)?|c\.?\s*à\s*c(?:afé|\.)?|cuill?(?:ère|\.)?s?\s*à\s*(?:soupe|café)|càs|càc|cs|cc|pincées?|sachets?|tranches?|gousses?|brins?|feuilles?|boîtes?|bottes?|branches?|verres?|tasses?|pots?|cubes?|poignées?|filets?|morceaux?|noix|zestes?)(?=[\s.]|$)\.?\s*`;
const QTY=String.raw`^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?|[½¼¾⅓⅔])\s*(?:(?:à|-)\s*\d+(?:[.,]\d+)?\s*)?`;
const FR={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3};
function parseQ(s){s=s.trim();if(FR[s])return FR[s];let m=s.match(/^(\d+)\s+(\d+)\/(\d+)$/);if(m)return +m[1]+m[2]/m[3];m=s.match(/^(\d+)\/(\d+)$/);if(m)return m[1]/m[2];return parseFloat(s.replace(',','.'))}
function parseIng(line){
  let l=String(line).replace(/^[\s\-•*·–]+/,'').trim();
  if(/^#/.test(l))return{h:1,n:l.replace(/^#+\s*/,'')};
  const m=l.match(new RegExp(QTY+'(?:'+UNIT+')?(?:de |d\'|d’|des )?(.*)$','i'));
  if(!m||!m[1])return{q:null,u:'',n:l};
  let u=(m[2]||'').toLowerCase().replace(/\.$/,'');
  if(/^(cs|càs|c\.?\s*à\s*s|cuill?)/.test(u)&&!/caf|c\.?\s*à\s*c|càc/.test(u))u='c. à soupe';
  if(/^(cc|càc|c\.?\s*à\s*c)|café/.test(u))u='c. à café';
  let q=parseQ(m[1]);
  if(/^gram/.test(u)||u==='gr')u='g';else if(/^kilo/.test(u))u='kg';else if(/^litre/.test(u))u='l';else if(/^centi/.test(u))u='cl';else if(/^milli/.test(u))u='ml';else if(/^gobelet/.test(u)){q*=10;u='cl'}
  return{q,u,n:(m[3]||'').trim()||l};
}
function frac(v){const w=Math.floor(v+1e-9),r=v-w;let g='',W=w;if(r>=.875)W++;else if(r>=.6)g='¾';else if(r>=.4)g='½';else if(r>=.2)g='¼';return(W?String(W):'')+g||'¼'}
function fmtQ(q,u,f){
  let v=q*f,U=u;
  if(S.units==='ml'&&/^(cl|dl|l)$/.test(U)){v*={cl:10,dl:100,l:1000}[U];U='ml'}
  else if(S.units==='cl'&&/^(ml|dl)$/.test(U)){v*=U==='ml'?.1:10;U='cl'}
  if(U==='kg'&&v<1){v*=1000;U='g'}else if(U==='g'&&v>=1000){v/=1000;U='kg'}
  if(U==='ml'&&v>=1000&&S.units!=='ml'){v/=1000;U='l'}else if(U==='l'&&v<1){v*=100;U='cl'}else if(U==='cl'&&v>=100&&S.units!=='cl'){v/=100;U='l'}
  let s;
  if(Math.abs(f-1)<1e-9&&U===u&&/^(g|mg|kg|ml|cl|dl|l|cm)$/.test(U))s=Math.round(v*100)/100;
  else if(U==='g'||U==='ml'||U==='mg')s=v<20?Math.round(v*2)/2:v<100?Math.round(v/5)*5:Math.round(v/10)*10;
  else if(U==='kg'||U==='l')s=Math.round(v*100)/100;
  else if(U==='cl'||U==='dl'||U==='cm')s=Math.max(.5,Math.round(v*2)/2);
  else s=frac(v>=5?Math.round(v*2)/2:Math.max(.25,Math.round(v*4)/4));
  return num(s)+(U?' '+U:'');
}
const STOP=new Set(['de','des','du','les','la','le','pour','avec','une','bien','frais','fraiche','gros','petits','petit','belle','tres']);
function keyOf(name){const w=norm(name).replace(/\(.*?\)/g,' ').split(/[^a-z]+/).filter(x=>x.length>=3&&!STOP.has(x))[0];return w?w.replace(/(es|s|x)$/,''):''}

function durations(s){
  const re=/(\d+)\s*(?:heures?|h)(?![a-zà-ÿ])(?:\s*(\d{2}))?|(\d+)(?:\s*(?:à|-)\s*\d+)?\s*min(?:utes?)?(?![a-zà-ÿ])/gi;const out=[];let m;
  while((m=re.exec(s))){const v=m[1]?(+m[1]*60+(+m[2]||0)):+m[3];if(v>0&&!out.includes(v))out.push(v)}
  return out.slice(0,3);
}
const fmtTime=m=>{m=+m||0;if(!m)return'—';if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h+' h'+(r?' '+String(r).padStart(2,'0'):'')};
const total=r=>(+r.prep||0)+(+r.cook||0);
