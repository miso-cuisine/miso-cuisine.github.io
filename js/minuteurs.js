/* MISO : Minuteurs */
/* ---------- Minuteurs ---------- */
function ensureAudio(){try{S.ac=S.ac||new(window.AudioContext||window.webkitAudioContext)();S.ac.resume?.()}catch(e){}}
function beep(){try{const a=S.ac;if(!a)return;for(let k=0;k<3;k++){const o=a.createOscillator(),g=a.createGain();o.frequency.value=880;o.connect(g);g.connect(a.destination);const t=a.currentTime+k*.35;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.35,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.28);o.start(t);o.stop(t+.3)}}catch(e){}}
function startTimer(min,label){ensureAudio();wake();S.timers.push({id:'t'+Date.now()+Math.random().toString(36).slice(2,5),label,end:Date.now()+min*60000,left:min*60000,paused:false,done:false});tick();saveTimers();toast('Minuteur lancé : '+fmtTime(min))}
function tick(){
  const now=Date.now(),box=$('#timers');
  for(const t of S.timers){if(!t.paused&&!t.done){t.left=t.end-now;if(t.left<=0){t.left=0;t.done=true;saveTimers();beep();try{navigator.vibrate?.([300,150,300,150,300])}catch(e){}toast('Minuteur terminé : '+t.label);let k=0;t.iv=setInterval(()=>{if(!S.timers.includes(t)||++k>6)return clearInterval(t.iv);beep()},2500)}}}
  for(const el of $$('.tm',box))if(!S.timers.find(t=>t.id===el.dataset.t))el.remove();
  for(const t of S.timers){
    let el=box.querySelector(`[data-t="${t.id}"]`);
    if(!el){el=document.createElement('div');el.className='tm';el.dataset.t=t.id;el.innerHTML=`<span class="tl"></span><b></b><button data-tp="${t.id}" aria-label="Pause"></button><button data-tx="${t.id}" aria-label="Arrêter">${I('x')}</button>`;el.querySelector('.tl').textContent=t.label;box.append(el)}
    const s=Math.ceil(t.left/1000);el.querySelector('b').textContent=t.done?'Prêt !':String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
    el.classList.toggle('done',t.done);const p=el.querySelector('[data-tp]');p.hidden=t.done;const ic=t.paused?'play':'pause';if(p.dataset.ic!==ic){p.dataset.ic=ic;p.innerHTML=I(ic);p.setAttribute('aria-label',t.paused?'Reprendre':'Pause')}
  }
}
function saveTimers(){lsSet('timers',JSON.stringify(S.timers.map(({iv,...t})=>t)))}
(()=>{try{const now=Date.now(),a=JSON.parse(lsGet('timers')||'[]').filter(t=>t&&t.id&&t.label&&(t.paused||!t.done||now-t.end<2*3600e3));
  if(!a.length)return;let fin=[];
  for(const t of a){if(!t.paused&&!t.done&&t.end<=now){t.done=true;t.left=0;fin.push(t.label)}}
  S.timers=a;saveTimers();tick();
  if(fin.length)setTimeout(()=>{toast('Minuteur terminé pendant que MISO était fermé : '+fin.join(', '));try{navigator.vibrate?.([300,150,300])}catch(e){}},800);
  else if(a.some(t=>!t.done&&!t.paused))wake();
}catch(e){}})();
setInterval(()=>{if(S.timers.length)tick()},500);
