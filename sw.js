// VERSION : à augmenter après chaque modification (miso-v19 -> miso-v20…)
const V='miso-v39';
const CORE=['./','./index.html','./miso.css','./logo.png','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png',
  './js/ajout-recette.js','./js/appli-installee.js','./js/catalogue.js','./js/courses-menus.js','./js/donnees.js','./js/envoyer.js','./js/reglages-ecran.js','./js/famille.js','./js/profil.js','./js/fiche-recette.js','./js/frigo.js','./js/minuteurs.js','./js/outils.js','./js/partage-sauvegarde.js','./js/recettes.js','./js/reglages.js','./js/remplacements.js','./js/robot-ingredients.js','./js/routeur.js'];
let lent=0; // réseau trop lent : toute la page vient de la copie gardée (jamais un mélange de versions)
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(u.search&&r.mode==='navigate'){e.respondWith(caches.match('./index.html').then(m=>m||fetch(r)));return}
    // réseau d'abord pour avoir les mises à jour ; copie gardée si hors ligne ou si le réseau met plus de 3 s (magasin…)
    e.respondWith(caches.match(r).then(m=>{
      if(m&&Date.now()<lent)return m;
      const net=fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res});
      if(!m)return net.catch(()=>caches.match('./index.html'));
      if(r.mode!=='navigate')return net.catch(()=>m);
      return Promise.race([net,new Promise(ok=>setTimeout(()=>{lent=Date.now()+15000;ok(m)},3000))]).catch(()=>m);
    }));
  }else if(/fonts\.(googleapis|gstatic)\.com$|cdn\.jsdelivr\.net$|www\.gstatic\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res})));
  }
});
