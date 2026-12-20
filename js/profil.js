/* MISO : profils (prénom, admin ou invité) et auteur des recettes partagées en famille */
const ME=(()=>{let m=lsGet('me');if(!m){m=Math.random().toString(36).slice(2,10)+Date.now().toString(36);lsSet('me',m)}return m})();
const myName=()=>(lsGet('nom')||'').trim();
const famAdmin=()=>Object.values(S.members||{}).find(u=>u.role==='admin');
const myRole=()=>!famCode()?'admin':((S.members||{})[ME]||{}).role||'invite';
const isAdmin=()=>myRole()==='admin';
/* modifier ou supprimer : l'auteur, l'admin, ou tout le monde hors famille */
const canEdit=r=>r&&r.src==='mine'&&(!famCode()||!r.byId||r.byId===ME||isAdmin());
const byName=r=>r.by?(r.byId===ME?(r.by+' (toi)'):r.by):'';
function saveMember(){
  if(S.store!=='family')return;
  const old=(S.members||{})[ME],role=old?old.role:(lsGet('famrole')||(famAdmin()?'invite':'admin'));
  const u={kind:'u',id:ME,name:myName()||'Sans prénom',role,at:Date.now()};S.members[ME]=u;write('u-'+ME,u);lsSet('famrole','');
}
const nameTaken=n=>Object.values(S.members||{}).some(u=>u.id!==ME&&norm(u.name)===norm(n));
let nameAsking=false;
function ensureMember(){if(S.store!=='family')return;
  if(myName()&&nameTaken(myName())&&!nameAsking){nameAsking=true;const old=myName();lsSet('nom','');askName('« '+old+' » est déjà pris dans la famille : choisis un autre prénom ou pseudo').then(()=>{nameAsking=false;ensureMember()});return}
  const u=S.members[ME];if(!u||(myName()&&u.name!==myName()))saveMember()}
function setName(n){
  n=String(n||'').trim().slice(0,30);if(!n)return false;
  if(nameTaken(n)){toast('« '+n+' » est déjà pris dans la famille : ajoute une initiale ou choisis un pseudo.');return false}
  lsSet('nom',n);
  // les recettes déjà là sans auteur sont celles de l'admin (ou les miennes hors famille)
  if(isAdmin())for(const r of Object.values(S.mine))if(!r.byId){const{src,_rb,...o}=r;saveRecipe({...o,by:n,byId:ME})}
  ensureMember();toast('Bonjour '+n+' !');return true;
}
function askName(msg){return new Promise(res=>{
  modal.innerHTML=`<div class="mc" role="dialog" aria-modal="true"><p><b>${esc(msg||'Ton prénom ou pseudo ?')}</b></p><p class="hint">Pas de compte à créer : il s'affiche juste sur les recettes que tu ajoutes, pour la famille.</p><input id="nm-in" class="pkq" style="margin:8px 0" maxlength="30" autocomplete="given-name" value="${esc(myName())}" placeholder="Prénom ou pseudo"><p id="nm-err" class="hint" style="color:var(--tom);margin:0 0 6px" hidden></p><div class="mca"><button class="btn" data-m="0">Plus tard</button><button class="btn tom" data-m="1">Valider</button></div></div>`;
  modal.hidden=false;const inp=$('#nm-in');setTimeout(()=>inp.focus(),50);
  const done=ok=>{if(ok&&inp.value.trim()){if(nameTaken(inp.value.trim())){const e=$('#nm-err');e.textContent='« '+inp.value.trim()+' » est déjà pris dans la famille.';e.hidden=false;return}setName(inp.value)}modal.hidden=true;res(myName())};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')done(true)});
  modal.onclick=e=>{const b=e.target.closest('[data-m]');if(!b&&e.target!==modal)return;done(b&&b.dataset.m==='1')};
})}
function membersHTML(){
  const L=Object.values(S.members||{}).sort((a,b)=>(a.role==='admin'?-1:1)-(b.role==='admin'?-1:1)||String(a.name).localeCompare(b.name));
  if(!L.length)return'';
  return`<p class="lb">Membres</p><ul class="mbr">${L.map(u=>`<li><b>${esc(u.name)}</b>${u.id===ME?' (toi)':''} <span class="tag ${u.role==='admin'?'r':''}">${u.role==='admin'?'Admin':'Invité'}</span></li>`).join('')}</ul>`;
}
const authors=()=>[...new Set(Object.values(S.mine).map(r=>r.by).filter(Boolean))].sort();
