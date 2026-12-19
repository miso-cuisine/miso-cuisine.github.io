// Vérification automatique de MISO (onglet Actions de GitHub).
// En cas d'erreur rouge : lire le message, il dit quel fichier corriger.
import fs from 'fs';import vm from 'vm';import {execFileSync} from 'child_process';
let err=0;const ko=m=>{console.log('❌ '+m);err++};const ok=m=>console.log('✅ '+m);
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
const charges=[...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map(m=>m[1]);
const presents=fs.readdirSync('js').filter(f=>f.endsWith('.js')).map(f=>'js/'+f);
// 1. chaque fichier est lisible par le navigateur (pas de faute de frappe)
for(const f of [...presents,'sw.js']){try{execFileSync('node',['--check',f],{stdio:'pipe'})}catch(e){ko(f+' contient une erreur de syntaxe :\n'+String(e.stderr).split('\n').slice(0,6).join('\n'))}}
// 2. fichiers chargés par la page et gardés hors connexion
for(const f of presents){if(!charges.includes(f))ko(f+" n'est pas chargé dans index.html (ajouter <script src=\""+f+"\"></script>)");if(!sw.includes("'./"+f+"'"))ko(f+" manque dans la liste CORE de sw.js")}
for(const f of charges)if(!fs.existsSync(f))ko('index.html charge '+f+' qui n\'existe pas');
// 3. toutes les parties ensemble démarrent sans erreur de nom en double
const code=charges.map(f=>fs.readFileSync(f,'utf8')).join('\n');
try{new vm.Script('{'+code+'\n}')}catch(e){ko('Les fichiers js ensemble ne se lisent pas : '+e.message)}
// 4. catalogue de recettes
try{const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/recettes.js','utf8')+'\n;this.__B=BASE',ctx);
  const B=ctx.__B,ids=new Set(),cats='apero entree soupe plat accomp dessert base'.split(' '),prots='boeuf porc volaille agneau veau poisson veggie vegan'.split(' ');
  for(const r of B){const q='recette « '+(r.title||r.id)+' » ('+r.id+') : ';
    if(!/^[a-z0-9-]+$/.test(r.id||''))ko(q+"identifiant : minuscules, chiffres et tirets seulement");
    if(ids.has(r.id))ko(q+'identifiant déjà utilisé par une autre recette');ids.add(r.id);
    if(!cats.includes(r.cat))ko(q+'catégorie inconnue « '+r.cat+' » (possible : '+cats.join(', ')+')');
    if(!prots.includes(r.prot))ko(q+'base inconnue « '+r.prot+' » (possible : '+prots.join(', ')+')');
    if(r.seasons.some(n=>!(n>=1&&n<=4)))ko(q+"saisons : '0' ou des chiffres de 1 à 4");
    for(const k of ['serv','prep','cook','diff','bud'])if(typeof r[k]!=='number')ko(q+k+' doit être un nombre');
    if(!Array.isArray(r.ing)||!r.ing.length)ko(q+'liste des ingrédients vide ou mal écrite');
    if(!Array.isArray(r.steps)||!r.steps.length)ko(q+'liste des étapes vide ou mal écrite');}
  ok(B.length+' recettes dans le catalogue');
}catch(e){ko('js/recettes.js : '+e.message)}
// 5. version
if(!/const V='miso-v\d+'/.test(sw))ko("sw.js : la ligne const V='miso-vNN' est introuvable");
if(err){console.log('\n'+err+' problème(s) à corriger.');process.exit(1)}else ok('Tout est bon');
