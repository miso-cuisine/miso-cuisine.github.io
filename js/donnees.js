/* MISO : État de l'appli, enregistrement des données, petits composants */
/* ---------- État ---------- */
const S={uid:null,db:null,store:'loading',mine:{},meta:{},robot:lsGet('robot')||'mambo',units:lsGet('units')||'auto',members:{},by:null,healthy:false,airfryer:false,q:'',src:'all',cat:null,prot:null,sea:null,bud:null,time:null,robotOnly:false,sort:'saison',serv:{},checked:{},view:'',cur:null,stepId:null,si:-1,timers:[],catY:0,sample:null,fridge:[],basics:true,aiIdeas:[],read:lsGet('read')==='1',dict:null,tts:null,listening:false,micOff:false,plan:[],courses:[],cooks:{},planOff:0,dl:null,bimg:{},imgMode:'photo'};
try{S.fridge=JSON.parse(lsGet('fridge')||'[]')}catch(e){}
const all=()=>[...BASE.filter(r=>!(S.meta[r.id]||{}).hide),...Object.values(S.mine)];
const get=id=>BASE.find(r=>r.id===id)||S.mine[id];
const servOf=r=>S.serv[r.id]||(+lsGet('pers')&&/^pers/.test(r.yu||'pers.')?+lsGet('pers'):0)||r.serv||4;
const factor=r=>servOf(r)/(r.serv||4);
const rating=id=>(S.meta[id]||{}).rating||0;
const inSeason=r=>(r.seasons||[]).includes(NOW);

/* ---------- Stockage ---------- */
function setSync(){const el=$('#sync');const t={cloud:['Enregistré dans ton compte','#f5a623'],family:['Partagé en famille','#5b8c2a'],local:['Enregistré sur ce téléphone','#f4a7c3'],loading:['Chargement…','#999']}[S.store]||['','#999'];el.style.setProperty('--sync',t[1]);el.title=t[0];el.querySelector('span').textContent=t[0]}
function saveLocal(){try{localStorage.setItem('rtop.data',JSON.stringify({mine:S.mine,meta:S.meta,plan:S.plan,courses:S.courses,cooks:S.cooks}))}catch(e){toast('Mémoire du téléphone pleine : fais une sauvegarde.')}}
function useLocal(){if(S.store==='cloud'||S.store==='family')return;S.store='local';try{const d=JSON.parse(localStorage.getItem('rtop.data')||'{}');S.mine={};for(const[k,v]of Object.entries(d.mine||{}))S.mine[k]={...v,src:'mine'};S.meta=d.meta||{};S.plan=d.plan||[];S.courses=d.courses||[];S.cooks=d.cooks||{}}catch(e){}setSync();refresh()}
const clean=o=>{const{src,_rb,...x}=o;return x};
async function write(docId,data){
  if((S.store==='cloud'||S.store==='family')&&S.db){try{await S.db.doc(`data/users/${S.uid}/${docId}`).set(clean(data))}catch(e){toast("L'enregistrement a échoué, réessaie.")}}
  else saveLocal();
}
async function removeDoc(docId){if((S.store==='cloud'||S.store==='family')&&S.db){try{await S.db.doc(`data/users/${S.uid}/${docId}`).delete()}catch(e){toast('La suppression a échoué.')}}else saveLocal()}
function saveMeta(id,patch){const m={...(S.meta[id]||{}),...patch,kind:'m',rid:id};S.meta[id]=m;write('m-'+id,m)}
function saveRecipe(o){if(!S.mine[o.id]&&!o.byId&&typeof ME!=='undefined'&&myName())o={...o,by:myName(),byId:ME};S.mine[o.id]={...o,src:'mine'};write(o.id,{...o,kind:'r'})}
function applySnap(snap){const mine={},meta={},cooks={},members={};let plan=[],courses=[];
  for(const d of snap.docs){const x=d.data();if(x.kind==='r')mine[d.id]={...x,id:d.id,src:'mine'};else if(x.kind==='m')meta[x.rid]=x;else if(x.kind==='plan')plan=[...(x.items||[])].map(o=>({...o}));else if(x.kind==='courses')courses=[...(x.items||[])].map(o=>({...o,src:[...(o.src||[])]}));else if(x.kind==='c')cooks[d.id]={...x,id:d.id};else if(x.kind==='u')members[x.id]=x}
  S.mine=mine;S.meta=meta;S.plan=plan;S.courses=courses;S.cooks=cooks;S.members=members}
async function initDB(){
  if(!window.claude||!window.claude.use){useLocal();if(famCode()&&FB_CONFIG){famStart(famCode(),false).catch(()=>toast('Partage famille injoignable pour le moment'))}return}
  const to=setTimeout(useLocal,10000);
  try{
    const db=await claude.use('db'),user=await claude.use('user');
    if(!db||!user)throw 0;
    const uid=await user.id();if(!uid)throw 0;
    S.db=db;S.uid=uid;
    db.collection(`data/users/${uid}`).onSnapshot(snap=>{
      clearTimeout(to);applySnap(snap);S.store='cloud';setSync();refresh();
    },()=>{clearTimeout(to);useLocal()});
  }catch(e){clearTimeout(to);useLocal()}
}
function refresh(){
  if(S.view==='cat')updateGrid();
  else if(S.view==='rec'){const a=document.activeElement;if(!(a&&a.id==='pnote'))renderRecipe(S.cur,true)}
  else if(S.view==='frigo')renderFrigoResults();
  else if(S.view==='courses')drawCourses();
  else if(S.view==='plan'){const a=document.activeElement;if(!(a&&a.id==='foyer'))renderPlan()}
}

/* ---------- Petits composants ---------- */
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2600)}
function ask(msg,ok){return new Promise(res=>{modal.innerHTML=`<div class="mc" role="dialog" aria-modal="true"><p>${esc(msg)}</p><div class="mca"><button class="btn" data-m="0">Annuler</button><button class="btn tom" data-m="1">${esc(ok)}</button></div></div>`;modal.hidden=false;modal.onclick=e=>{const b=e.target.closest('[data-m]');if(!b&&e.target!==modal)return;modal.hidden=true;res(b?.dataset.m==='1')};modal.querySelector('[data-m="1"]').focus()})}
const starsHTML=(id,v)=>`<div class="stars" role="group" aria-label="Ma note">${[1,2,3,4,5].map(n=>`<button data-star="${n}" data-id="${esc(id)}" aria-label="${n} sur 5" class="${n<=v?'on':''}">★</button>`).join('')}</div>`;
const okImg=u=>typeof u==='string'&&(/^data:image\/(jpeg|png|webp);base64,/.test(u)||(PWA&&/^https:\/\/[^\s"'<>]+$/.test(u)));
function photoOf(r){if(S.imgMode==='schema')return'';const c=Object.values(S.cooks||{}).filter(x=>x.rid===r.id&&x.photo).sort((a,b)=>b.d-a.d)[0];if(c&&okImg(c.photo))return c.photo;if(okImg(r.img))return r.img;const b=S.bimg[r.id];return b&&okImg(b.img)?b.img:''}
const imgTag=(u,cls)=>`<img class="${cls}" src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`;
function card(r){
  const m=S.meta[r.id]||{},[cl,col]=CATS[r.cat]||CATS.plat,rt=m.rating||0;
  return `<article class="card"><a class="ct" href="#r-${esc(r.id)}" style="--c:${col}" tabindex="-1" aria-hidden="true">${art(r.cat)}${(u=>u?imgTag(u,'cimg'):'')(photoOf(r))}<span class="tt">${fmtTime(total(r))}</span></a>
<div class="cb"><h3><a href="#r-${esc(r.id)}">${esc(r.title)}</a></h3><p class="cm">${esc(cl)} · ${esc(PROT[r.prot]||'')} · ${BUD[r.bud]||'€'}</p>
<div class="cf">${rt?`<span class="st" aria-label="Ma note ${rt} sur 5">${'★'.repeat(rt)}</span>`:''}${inSeason(r)?'<span class="tag s">De saison</span>':''}${isHealthy(r)?'<span class="tag h">Healthy</span>':''}${isAirFryer(r)?'<span class="tag r">Air fryer</span>':''}${isRobot(r)?'<span class="tag r">Robot</span>':''}${r.src==='mine'?(famCode()&&r.by?`<span class="tag m">${esc(r.by)}</span>`:'<span class="tag m">Ma recette</span>'):''}${(n=>n?`<span class="tag">Faite ${n}×</span>`:'')(cooksOf(r.id).length)}</div></div>
<button class="fav" data-fav="${esc(r.id)}" aria-pressed="${!!m.fav}" aria-label="Favori">${I('heart')}</button></article>`;
}
