// VERSION : à augmenter après chaque modification (miso-v19 -> miso-v20…)
const V='miso-v34';
const CORE=['./','./index.html','./miso.css','./logo.png','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png',
  './js/ajout-recette.js','./js/appli-installee.js','./js/catalogue.js','./js/courses-menus.js','./js/donnees.js','./js/envoyer.js','./js/reglages-ecran.js','./js/famille.js','./js/profil.js','./js/fiche-recette.js','./js/frigo.js','./js/minuteurs.js','./js/outils.js','./js/partage-sauvegarde.js','./js/recettes.js','./js/reglages.js','./js/remplacements.js','./js/robot-ingredients.js','./js/routeur.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(u.search&&r.mode==='navigate'){e.respondWith(caches.match('./index.html').then(m=>m||fetch(r)));return}
    // réseau d'abord pour avoir les mises à jour, cache si hors ligne
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));
  }else if(/fonts\.(googleapis|gstatic)\.com$|cdn\.jsdelivr\.net$|www\.gstatic\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res})));
  }
});
