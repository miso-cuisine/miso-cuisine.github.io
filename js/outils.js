/* MISO : Petits outils communs (raccourcis, icônes, dessins des catégories) */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const norm=s=>String(s||'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[̀-ͯ]/g,'');
const num=v=>String(v).replace('.',',');
const lsGet=k=>{try{return localStorage.getItem('rtop.'+k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem('rtop.'+k,v)}catch(e){}};
const app=$('#app'),stepEl=$('#step'),sheet=$('#sheet'),modal=$('#modal');

const CATS={apero:['Apéritif','#7cc6e6'],entree:['Entrée','#f5a623'],soupe:['Soupe','#f39a2b'],plat:['Plat','#e2452a'],accomp:['Accompagnement','#dcbc8c'],dessert:['Dessert','#f4a7c3'],base:['Bases & sauces','#b9d46b']};
const PROT={boeuf:'Bœuf',porc:'Porc',volaille:'Volaille',agneau:'Agneau',veau:'Veau',poisson:'Poisson',veggie:'Végétarien',vegan:'Vegan'};
const MEAT=['boeuf','porc','volaille','agneau','veau'];
const SEAS={1:'Hiver',2:'Printemps',3:'Été',4:'Automne'};
const NOW=(m=>m===11||m<2?1:m<5?2:m<8?3:4)(new Date().getMonth());
const SADJ={1:'cet hiver',2:'ce printemps',3:'cet été',4:'cet automne'};
const BUD={1:'€',2:'€€',3:'€€€'},BUDL={1:'Bon marché',2:'Moyen',3:'Plus cher'};
const DIFF=['','Facile','Moyen','Élaboré'];
const SEASONAL={1:['poireau','potiron','chou','carotte','pomme de terre','endive','céleri','navet','champignon','pomme','poire','orange','clémentine','citron','kiwi','oignon'],2:['asperge','petits pois','radis','épinard','carotte nouvelle','artichaut','rhubarbe','fraise','navet nouveau','agneau','ail nouveau'],3:['tomate','courgette','aubergine','poivron','concombre','haricot vert','melon','pêche','abricot','cerise','fraise','basilic'],4:['potiron','courge','champignon','chou-fleur','brocoli','poireau','betterave','pomme','poire','raisin','figue','châtaigne']};

const ICONS={send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',clock:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3L2 6M19 3l3 3"/>',print:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/>',back:'<path d="M15 18l-6-6 6-6"/>',next:'<path d="M9 18l6-6-6-6"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',x:'<path d="M18 6L6 18M6 6l12 12"/>',timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',pause:'<path d="M7 4v16M17 4v16"/>',robot:'<rect x="5" y="8" width="14" height="12" rx="3"/><path d="M9 4h6M12 4v4M9 13h.01M15 13h.01"/>',spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',check:'<path d="M20 6L9 17l-5-5"/>',plus:'<path d="M12 5v14M5 12h14"/>',undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',swap:'<path d="M7 7h13l-3-3M17 17H4l3 3"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h12l2-8H6.5"/>',dl:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',pot:'<path d="M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM2 10h2M20 10h2M9 6h6"/>',cam:'<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/>',hand:'<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/>',spk:'<path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'};
const I=(n,c='ico')=>`<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const W='rgba(255,255,255,.6)';
const ART={
plat:`<path d="M18 36v26a12 12 0 0 0 12 12h60a12 12 0 0 0 12-12V36z" fill="${W}"/><ellipse cx="60" cy="36" rx="44" ry="7" fill="${W}"/><path d="M18 46H7M102 46h11M50 28h20M44 20c-5-6 5-9 0-15M60 20c-5-6 5-9 0-15M76 20c-5-6 5-9 0-15"/>`,
soupe:`<path d="M12 42h96a48 32 0 0 1-96 0z" fill="${W}"/><path d="M40 76h40M74 32l24-24"/><path d="M40 32c-4-5 4-8 0-14M56 32c-4-5 4-8 0-14"/>`,
dessert:`<path d="M14 72h92V42L14 60z" fill="${W}"/><path d="M14 60v12M14 66h92"/><circle cx="92" cy="30" r="8" fill="#e2452a"/><path d="M92 22c2-7 8-10 14-10"/>`,
entree:`<ellipse cx="60" cy="58" rx="52" ry="18" fill="${W}"/><ellipse cx="60" cy="56" rx="32" ry="10"/><path d="M44 52c6-15 22-15 28 0-9 6-19 6-28 0z" fill="#6aa84f"/><circle cx="80" cy="50" r="6" fill="#e2452a"/>`,
apero:`<path d="M38 10h36l-5 34a13 13 0 0 1-26 0z" fill="${W}"/><path d="M56 57v20M44 78h24M74 16l20-9"/><circle cx="94" cy="62" r="9" fill="#6aa84f"/><circle cx="24" cy="66" r="7" fill="#e2452a"/>`,
accomp:`<path d="M22 82l46-46"/><ellipse cx="80" cy="24" rx="12" ry="18" transform="rotate(45 80 24)" fill="${W}"/><path d="M12 64c12-8 26-8 38 0"/>`,
base:`<path d="M18 84l28-28"/><path d="M46 56c-6-22 10-48 32-48 20 0 22 18 8 34-12 14-32 18-40 14z" fill="${W}"/><path d="M50 52c4-16 16-32 28-40M56 56c10-10 22-24 26-40"/>`};
const art=(cat,cls='art')=>`<svg class="${cls}" viewBox="0 0 120 90" fill="none" stroke="#0f3036" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART[cat]||ART.plat}</svg>`;
