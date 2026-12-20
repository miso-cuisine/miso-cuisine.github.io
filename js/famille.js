/* MISO : Partage en famille (Firebase) */
/* ---------- Partage en famille (version installée, Firebase) ---------- */
const FB_CONFIG={apiKey:"AIzaSyBJuXukgggKGw_XS4AzOSKcFKzrQ3A52JQ",authDomain:"miso-famille.firebaseapp.com",projectId:"miso-famille",storageBucket:"miso-famille.firebasestorage.app",messagingSenderId:"1073960831341",appId:"1:1073960831341:web:a296d197654953b1a9b264"};
const FB_V='10.14.1';
let FB=null;
async function famDB(code){
  if(!FB){const [app,au,fs]=await Promise.all([import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-app.js`),import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-auth.js`),import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-firestore.js`)]);
    const a=app.initializeApp(FB_CONFIG);await au.signInAnonymously(au.getAuth(a));
    let f;try{f=fs.initializeFirestore(a,{localCache:fs.persistentLocalCache()})}catch(e){f=fs.getFirestore(a)}
    FB={fs,f}}
  const {fs,f}=FB,base=`familles/${code}/items`,map=p=>p.replace(/^data\/users\/[^/]+/,base),pure=o=>JSON.parse(JSON.stringify(o));
  return{collection:p=>({onSnapshot:(cb,err)=>fs.onSnapshot(fs.collection(f,map(p)),s=>cb({docs:s.docs.map(d=>({id:d.id,data:()=>d.data()}))}),err)}),
    doc:p=>({set:o=>fs.setDoc(fs.doc(f,map(p)),pure(o)),delete:()=>fs.deleteDoc(fs.doc(f,map(p)))})};
}
const famCode=()=>(lsGet('fam')||'').trim();
function newFamCode(){const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789',b=new Uint8Array(12);crypto.getRandomValues(b);const s=[...b].map(x=>A[x%A.length]).join('');return s.slice(0,4)+'-'+s.slice(4,8)+'-'+s.slice(8,12)}
async function famStart(code,merge){
  const local=merge?{mine:{...S.mine},meta:{...S.meta},plan:[...S.plan],courses:[...S.courses],cooks:{...S.cooks}}:null;
  const db=await famDB(code);S.db=db;S.uid='famille';let first=true;
  db.collection('data/users/famille').onSnapshot(snap=>{
    applySnap(snap);S.store='family';setSync();ensureMember();
    if(first&&local){first=false;
      for(const[id,r]of Object.entries(local.mine))if(!S.mine[id])saveRecipe(r);
      for(const[id,m]of Object.entries(local.meta))if(!S.meta[id])saveMeta(id,m);
      for(const[id,c]of Object.entries(local.cooks))if(!S.cooks[id]){S.cooks[id]=c;write(id,{...c,kind:'c'})}
      const pi=new Set(S.plan.map(x=>x.id)),ci=new Set(S.courses.map(x=>x.id));
      const np=local.plan.filter(x=>!pi.has(x.id)),nc=local.courses.filter(x=>!ci.has(x.id));
      if(np.length){S.plan.push(...np);savePlan()}if(nc.length){S.courses.push(...nc);saveCourses()}
      toast('Tes recettes sont maintenant partagées avec la famille');
    }
    refresh();
  },()=>{toast('Partage famille injoignable : tes données restent sur ce téléphone.');S.db=null;useLocal()});
}
function famHTML(){
  if(!PWA||!FB_CONFIG)return'';
  const c=famCode();
  return c?`<div class="how" style="margin-top:8px"><h2>Partage en famille</h2><p>Code de la famille : <b style="font-size:20px;letter-spacing:1px">${esc(c)}</b></p><p class="hint">Recettes ajoutées, notes, menus de la semaine, liste de courses et historique sont partagés entre tous les téléphones qui ont ce code.</p>${membersHTML()}<div class="bt"><button class="btn aub" data-fam="invite">${I('send')} Inviter quelqu'un</button><button class="btn" data-fam="copy">${I('copy')} Copier le code</button><button class="btn ghost" data-fam="leave">Quitter la famille</button></div></div>`
  :`<div class="how" style="margin-top:8px"><h2>Partage en famille</h2><p class="hint">Partage tes recettes, menus et liste de courses avec ton foyer : chacun installe MISO, puis entre le même code.</p><div class="bt"><button class="btn aub" data-fam="new">Créer une famille</button></div><div class="fin" style="margin-top:10px"><input id="famIn" placeholder="Code reçu (ex. ABCD-EFGH-JKLM)" aria-label="Code de la famille" autocomplete="off" style="text-transform:uppercase"><button class="btn" data-fam="join">Rejoindre</button></div></div>`;
}
async function famAction(a){
  if(a==='invite'){sendInvite();return}
  if(a==='copy'){try{await navigator.clipboard.writeText(famCode());toast('Code copié : envoie-le par message')}catch(e){toast('Code : '+famCode())}return}
  if(a==='leave'){if(!await ask('Quitter la famille ? Ce téléphone gardera une copie des recettes actuelles, mais ne recevra plus les nouveautés.','Quitter'))return;saveLocal();lsSet('fam','');location.reload();return}
  let code=a==='new'?newFamCode():(($('#famIn')||{}).value||'').trim().toUpperCase().replace(/\s+/g,'');
  if(a==='join'&&!/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)){toast('Le code doit ressembler à ABCD-EFGH-JKLM');return}
  if(a==='new'&&!await ask('Créer une famille ? Tes recettes ajoutées, notes, menus et courses seront partagés avec les téléphones qui auront le code.','Créer'))return;
  if(!myName())await askName(a==='new'?'Ton prénom (tu seras l\'admin de la famille)':'Ton prénom, pour la famille');
  lsSet('famrole',a==='new'?'admin':'invite');
  toast('Connexion…');
  try{saveLocal();await famStart(code,true);lsSet('fam',code);route()}
  catch(e){toast('Connexion impossible. Vérifie internet et réessaie.')}
}
