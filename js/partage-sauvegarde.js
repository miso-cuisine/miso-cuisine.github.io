/* MISO : Je l'ai faite, fiche image, sauvegarde */
/* ---------- Je l'ai faite ---------- */
const cooksOf=id=>Object.values(S.cooks).filter(c=>c.rid===id).sort((a,b)=>b.d-a.d);
const lastCook=id=>{const c=cooksOf(id)[0];return c?c.d:0};
function resizePhoto(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const k=Math.min(1,720/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);let q=.75,d=c.toDataURL('image/jpeg',q);while(d.length>220000&&q>.35){q-=.1;d=c.toDataURL('image/jpeg',q)}res(d)};img.onerror=()=>{URL.revokeObjectURL(url);rej()};img.src=url})}
function cookDialog(r){
  let photo='';const today=dkey(new Date());
  const box=dlg(`<div class="shh"><h2>Je l'ai faite !</h2><button class="ib" data-close aria-label="Fermer">${I('x')}</button></div>
<div class="form" style="padding:8px 0 0;gap:12px"><label>Date<input id="ck-d" type="date" value="${today}" max="${today}"></label>
<div class="fs"><span>Ma note</span>${starsHTML(r.id,rating(r.id))}</div>
<label>Un mot pour la prochaine fois<textarea id="ck-n" style="min-height:90px" placeholder="Ex. : parfait, ou un peu trop salé, cuire 5 min de plus…"></textarea></label>
<label class="phl">${I('cam')} Ajouter une photo du plat<input id="ck-p" type="file" accept="image/*" hidden></label><img id="ck-i" alt="" hidden>
<button class="btn tom" id="ck-s">${I('check')} Enregistrer</button></div>`,'wide');
  box.querySelector('.stars').addEventListener('click',e=>{const b=e.target.closest('[data-star]');if(!b)return;const v=rating(r.id)===+b.dataset.star?0:+b.dataset.star;saveMeta(r.id,{rating:v});$$('.stars [data-star]').forEach(x=>{if(x.dataset.id===r.id)x.classList.toggle('on',+x.dataset.star<=v)})});
  $('#ck-p').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{photo=await resizePhoto(f);const i=$('#ck-i');i.src=photo;i.hidden=false}catch(err){toast('Photo illisible')}});
  $('#ck-s').addEventListener('click',()=>{const dv=$('#ck-d').value||today;const c={id:uid('c-'),rid:r.id,d:kd(dv).getTime()+12*3600e3,note:$('#ck-n').value.trim(),photo};S.cooks[c.id]=c;write(c.id,{...c,kind:'c'});modal.hidden=true;toast('Ajouté à ton historique');if(S.view==='rec')renderRecipe(r.id,true)});
}
const histHTML=r=>{const cs=cooksOf(r.id);return cs.length?`<section class="hist"><h2>Mon historique <small>· faite ${cs.length} fois</small></h2>${cs.map(c=>`<div class="hc">${c.photo&&/^data:image\/jpeg;base64,/.test(c.photo)?`<img src="${c.photo}" alt="Photo du plat">`:''}<div><b>${esc(new Date(c.d).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}))}</b>${c.note?`<p>${esc(c.note)}</p>`:''}</div><button class="ib sm" data-cx="${c.id}" aria-label="Supprimer">${I('x')}</button></div>`).join('')}</section>`:''};

/* ---------- Fiche image à partager ---------- */
async function recipeImage(r){
  const W=1080,P=64,c=document.createElement('canvas'),x=c.getContext('2d'),f=factor(r);
  try{await document.fonts.ready}catch(e){}
  const F1='"Fraunces",Georgia,serif',F2='"Figtree",system-ui,sans-serif';
  const wrap=(t,font,w)=>{x.font=font;const out=[];let line='';for(const word of String(t).split(' ')){const tst=line?line+' '+word:word;if(x.measureText(tst).width>w&&line){out.push(line);line=word}else line=tst}if(line)out.push(line);return out};
  const ings=(r.ing||[]).map(l=>{const p=parseIng(l);return p.h?{h:p.n}:{t:(p.q!=null&&!isNaN(p.q)?fmtQ(p.q,p.u,f)+'  ':'')+p.n}});
  const steps=(r.steps||[]).map((s,i)=>wrap(`${i+1}. ${stepPlain(s)}`,`28px ${F2}`,W-2*P));
  const tl=wrap(r.title,`800 64px ${F1}`,W-2*P);
  const H=60+tl.length*72+120+60+ings.length*44+80+steps.reduce((a,s)=>a+s.length*40+14,0)+130;
  c.width=W;c.height=H;
  x.fillStyle='#ffffff';x.fillRect(0,0,W,H);
  const top=60+tl.length*72+110;x.fillStyle=(CATS[r.cat]||CATS.plat)[1];x.fillRect(0,0,W,top);
  x.fillStyle='#12282c';x.font=`800 64px ${F1}`;tl.forEach((l,i)=>x.fillText(l,P,110+i*72));
  x.font=`600 28px ${F2}`;x.fillText(`${servOf(r)} ${r.yu||'pers.'}  ·  préparation ${fmtTime(r.prep)}  ·  cuisson ${fmtTime(r.cook)}`,P,top-40);
  let y=top+70;x.font=`800 40px ${F1}`;x.fillStyle='#e0521d';x.fillText('Ingrédients',P,y);y+=24;
  for(const it of ings){y+=44;if(it.h){x.font=`800 30px ${F1}`;x.fillStyle='#e0521d';x.fillText(it.h,P,y)}else{x.font=`28px ${F2}`;x.fillStyle='#12282c';x.fillText('•  '+it.t,P,y)}}
  y+=80;x.font=`800 40px ${F1}`;x.fillStyle='#e0521d';x.fillText('Préparation',P,y);y+=20;
  x.font=`28px ${F2}`;x.fillStyle='#12282c';for(const s of steps){for(const l of s){y+=40;x.fillText(l,P,y)}y+=14}
  x.fillStyle='#0f3036';x.fillRect(0,H-80,W,80);x.fillStyle='#f5a623';x.font=`800 32px ${F1}`;x.fillText('MISO',P,H-28);
  return new Promise(res=>c.toBlob(res,'image/png'));
}
async function saveFile(name,data){
  if(!S.dl&&PWA){try{const b=data instanceof Blob?data:new Blob([data]);const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast('Fichier enregistré dans Téléchargements');return true}catch(e){toast('Enregistrement impossible');return false}}
  if(!S.dl){toast('Enregistrement de fichiers impossible ici : ouvre l\'appli dans le navigateur.');return false}
  try{await S.dl.save({filename:name,data});toast('Fichier enregistré');return true}
  catch(e){const c=e&&e.code;toast(c==='declined'?'Enregistrement annulé':c==='host_unavailable'?'L\'appli Claude ne sait pas enregistrer de fichier : ouvre le lien dans Chrome.':c==='rate_limited'?'Patiente un instant puis réessaie.':'Enregistrement impossible ici.');return false}
}
const slug=t=>norm(t).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'recette';

/* ---------- Sauvegarde ---------- */
function exportData(){const data={app:'MISO',version:1,date:new Date().toISOString(),mine:Object.values(S.mine).map(clean),meta:S.meta,plan:S.plan,courses:S.courses,cooks:Object.values(S.cooks)};saveFile(`miso-sauvegarde-${dkey(new Date())}.json`,JSON.stringify(data))}
async function importData(file){
  let d;try{d=JSON.parse(await file.text())}catch(e){toast('Fichier illisible');return}
  if(!d||!['MISO','Recettes Top'].includes(d.app)){toast('Ce fichier n\'est pas une sauvegarde MISO');return}
  const n=(d.mine||[]).length;
  if(!await ask(`Importer ${n} recette${n>1?'s':''}, tes notes, menus, courses et historique ? Les recettes déjà présentes seront mises à jour.`,'Importer'))return;
  for(const r of d.mine||[])if(r&&r.id&&r.title)saveRecipe({...r});
  for(const[id,m]of Object.entries(d.meta||{}))saveMeta(id,m);
  for(const c of d.cooks||[])if(c&&c.id&&c.rid){S.cooks[c.id]=c;write(c.id,{...c,kind:'c'})}
  if(Array.isArray(d.plan)){const ids=new Set(S.plan.map(x=>x.id));S.plan.push(...d.plan.filter(x=>x&&!ids.has(x.id)));savePlan()}
  if(Array.isArray(d.courses)){const ids=new Set(S.courses.map(x=>x.id));S.courses.push(...d.courses.filter(x=>x&&!ids.has(x.id)));saveCourses()}
  toast('Sauvegarde importée');refresh();
}
