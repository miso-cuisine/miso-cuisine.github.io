/* MISO : écran Réglages (bouton roue dentée en haut) */
const PERS=[0,1,2,3,4,5,6,8,10];
function renderSettings(){
  S.view='set';const np=BASE.filter(r=>(S.meta[r.id]||{}).hide).length;
  const box=(t,inner,hint)=>`<div class="how set"><h2>${t}</h2>${hint?`<p class="hint">${hint}</p>`:''}${inner}</div>`;
  const seg=(attr,list,cur)=>`<div class="seg" role="group">${list.map(([k,l])=>`<button ${attr}="${k}" aria-pressed="${String(cur)===String(k)}">${l}</button>`).join('')}</div>`;
  app.innerHTML=`<section class="ph"><div class="wrap"><h1>Réglages</h1></div></section><div class="wrap form">
${box('Mon profil',`<label class="lb" for="nm">Prénom ou pseudo</label><input id="nm" class="pkq" style="margin:0;max-width:320px" maxlength="30" autocomplete="given-name" placeholder="Prénom ou pseudo" value="${esc(myName())}">${famCode()?`<p class="hint" style="margin-top:8px">Dans la famille : <b>${isAdmin()?'Admin':'Invité'}</b>${isAdmin()?' (tu peux modifier ou supprimer toutes les recettes de la famille)':' (tu peux modifier tes recettes ; celles des autres : « Ma version »)'}</p>`:''}`,'Pas de compte à créer : ton prénom ou pseudo s\'affiche sur les recettes que tu ajoutes.')}
${box('Partager MISO',`<div class="bt"><button class="btn aub" data-k="shareapp">${I('send')} Envoyer MISO à quelqu'un</button></div>`,'Envoie le lien de l\'appli par WhatsApp, e-mail ou SMS, avec l\'explication pour l\'installer.')}
${famHTML().replace('class="how" style="margin-top:8px"','class="how set"')}
${box('Cuisine',`<p class="lb">Réglages robot affichés par défaut</p>${seg('data-robot',[['mambo','Cecotec Mambo'],['thermomix','Thermomix'],['casserole','Casserole (sans robot)']],S.robot)}
<p class="lb">Nombre de personnes à l'ouverture d'une recette</p><select id="set-pers" aria-label="Nombre de personnes à l'ouverture d'une recette" class="pkq">${PERS.map(n=>`<option value="${n}" ${(+lsGet('pers')||0)===n?'selected':''}>${n?n+' personne'+(n>1?'s':''):'Comme dans la recette'}</option>`).join('')}</select>
<p class="lb">Unité des liquides</p>${seg('data-units',[['auto','Comme dans la recette'],['ml','Millilitres (ml)'],['cl','Centilitres (cl)']],S.units)}
<p class="hint">Les cuillères, pincées et grammes restent tels quels.</p>`)}
${box('Catalogue',np?`<p>${np} recette${np>1?'s':''} retirée${np>1?'s':''} du catalogue.</p><div class="bt"><button class="btn" data-k="unhide">Tout remettre</button></div>`:'<p class="hint" style="margin:0">Aucune recette retirée. Pour retirer une recette fournie que tu n\'aimes pas : bouton « Retirer du catalogue » sur sa fiche.</p>')}
${box('Sauvegarde',`<div class="bt"><button class="btn aub" data-k="export" ${(S.dl||PWA)?'':'hidden'}>${I('dl')} Sauvegarder dans un fichier</button><label class="btn ghost" style="cursor:pointer">Importer une sauvegarde<input type="file" id="imp-f" accept=".json,application/json" hidden></label></div>`,'Garde une copie de tes recettes, notes, menus et historique dans un fichier, pour la remettre plus tard ou sur un autre appareil.')}
${PWA?box('Avancé',`<label class="lb" for="px">Adresse du relais (import par adresse, photos, idées Gemini)</label><input id="px" class="pkq" style="margin:0" placeholder="${esc(REGLAGES.relais)}" value="${esc(proxy())}">`):''}
<p class="hint" style="text-align:center;margin:18px 0 30px">MISO · <span id="set-ver">version installée</span></p></div>`;
  $('#nm').addEventListener('change',e=>{if(setName(e.target.value))renderSettings();else e.target.value=myName()});
  $('#imp-f').addEventListener('change',e=>{const f=e.target.files[0];if(f)importData(f);e.target.value=''});
  if($('#px'))$('#px').addEventListener('change',e=>{lsSet('proxy',e.target.value.trim());toast('Relais enregistré')});
  $('#set-pers').addEventListener('change',e=>{lsSet('pers',e.target.value);toast(+e.target.value?'Les recettes s\'ouvriront pour '+e.target.value+' pers.':'Portions comme dans la recette')});
  if(window.caches)caches.keys().then(k=>{const v=k.find(x=>/^miso-v\d+/.test(x));if(v&&$('#set-ver'))$('#set-ver').textContent=v.replace('miso-v','version ')}).catch(()=>{});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-units]');if(!b)return;S.units=b.dataset.units;lsSet('units',S.units);$$('[data-units]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.units===S.units)));toast('Unités enregistrées')});
