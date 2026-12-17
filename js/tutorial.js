import {showPanel, panelClosed, isSmall} from './sidepanel.js';
/* Tutorial window: draws small fretboard diagrams from data attributes, tracks finished lessons, and floats over the player.
   <svg class="fb" data-root="9" data-sc="0,3,5,7,10" data-lo="4" data-hi="8" data-chord="9,0,4" data-only="home" data-blue="6">
   - data-root: pitch class of the home note (C=0 … B=11)
   - data-sc: scale intervals from the home note
   - data-lo / data-hi: fret window to draw (0 = include open strings)
   - data-chord: pitch classes of the chord playing now, drawn gold
   - data-only="home": draw only home notes
   - data-blue: intervals to draw as the spicy "careful" note
   - data-box: "lo-hi" fret range to outline (for whole-neck diagrams) */
const NAMES=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const OPEN=[64,59,55,50,45,40], SN=['e','B','G','D','A','E'];

function draw(svg){
  const d=svg.dataset, root=+d.root, sc=d.sc.split(',').map(Number), lo=+d.lo, hi=+d.hi;
  const chord=new Set((d.chord||'').split(',').filter(Boolean).map(Number));
  const blue=new Set((d.blue||'').split(',').filter(Boolean).map(Number));
  const box=d.box?d.box.split('-').map(Number):null;
  const n=hi-lo+1, FW=n>8?44:58, SG=26, L=34, TOP=26, W=L+FW*n+14, BH=SG*5, H=TOP+BH+30;
  const x=f=>L+(f-lo+.5)*FW, y=s=>TOP+s*SG;
  let h=`<rect x="${L}" y="${TOP-12}" width="${FW*n}" height="${BH+24}" rx="6" class="wood"/>`;
  if(box){const x0=L+(Math.max(box[0],lo)-lo)*FW+2, x1=L+(Math.min(box[1],hi)-lo+1)*FW-2;
    h+=`<rect x="${x0}" y="${TOP-16}" width="${x1-x0}" height="${BH+32}" rx="9" class="boxr"/>`;}
  for(const f of [3,5,7,9,15]) if(f>=lo&&f<=hi) h+=`<circle cx="${x(f)}" cy="${TOP+BH/2}" r="3.5" class="inlay"/>`;
  if(12>=lo&&12<=hi) h+=`<circle cx="${x(12)}" cy="${TOP+SG*1.5}" r="3.5" class="inlay"/><circle cx="${x(12)}" cy="${TOP+SG*3.5}" r="3.5" class="inlay"/>`;
  for(let i=0;i<=n;i++){const nut=lo===0&&i===1; h+=`<rect x="${L+i*FW-(nut?3:1.2)}" y="${TOP-12}" width="${nut?6:2.4}" height="${BH+24}" class="${nut?'nut':'fret'}"/>`;}
  for(let s=0;s<6;s++){h+=`<line x1="${L}" x2="${L+FW*n}" y1="${y(s)}" y2="${y(s)}" class="str" stroke-width="${.9+s*.35}"/><text x="14" y="${y(s)}" class="sn">${SN[s]}</text>`;}
  for(let f=lo;f<=hi;f++) h+=`<text x="${x(f)}" y="${TOP+BH+25}" class="fn">${f===0?'open':f}</text>`;
  for(let s=0;s<6;s++) for(let f=lo;f<=hi;f++){
    const pc=(OPEN[s]+f)%12, iv=(pc-root+12)%12; if(!sc.includes(iv)) continue;
    const home=iv===0; if(d.only==='home'&&!home) continue;
    const cls=home?'home':blue.has(iv)?'blue':chord.has(pc)?'chord':'scale';
    const shape=home?`<rect x="${x(f)-11}" y="${y(s)-11}" width="22" height="22" rx="5"/>`:`<circle cx="${x(f)}" cy="${y(s)}" r="${cls==='blue'?10:11}"/>`;
    h+=`<g class="dot ${cls}">${shape}<text x="${x(f)}" y="${y(s)+.5}">${NAMES[pc]}</text></g>`;
  }
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`); svg.setAttribute('width',W); svg.innerHTML=h;
}
/* ---------- the tutorial panel (layout handled by sidepanel.js) ---------- */
const $=id=>document.getElementById(id);
const DONE_KEY='guibana-tutorial-done';
let done={}; try{done=JSON.parse(localStorage.getItem(DONE_KEY)||'{}')||{};}catch(e){}
let drawn=false, opener=null;

function renderProgress(){
  const boxes=[...document.querySelectorAll('#tut .done input')], n=boxes.filter(b=>b.checked).length;
  $('progTxt').textContent=`${n} of ${boxes.length} lessons done`;
  $('progBar').style.width=(100*n/boxes.length)+'%';
  document.querySelectorAll('#tut .toc a').forEach(a=>a.classList.toggle('ok',!!done[a.getAttribute('href').slice(1)]));
}
const hide=()=>{$('tut').hidden=true; $('tutOpen').setAttribute('aria-expanded','false');};
export function openTutorial(){
  if(!drawn){document.querySelectorAll('#tut svg.fb').forEach(draw); drawn=true;}
  opener=document.activeElement; showPanel($('tut'),hide); $('tut').hidden=false; $('tutOpen').setAttribute('aria-expanded','true'); $('tutX').focus();
}
export function closeTutorial(){hide(); panelClosed($('tut')); if(opener&&opener.focus) opener.focus();}

export function initTutorial({loadExercise}){
  const w=$('tut');
  $('tutOpen').onclick=()=>w.hidden?openTutorial():closeTutorial();
  $('tutX').onclick=closeTutorial;
  w.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation(); closeTutorial();}});
  // lesson menu scrolls inside the window instead of jumping the page
  w.querySelector('.toc').addEventListener('click',e=>{const a=e.target.closest('a'); if(!a) return; e.preventDefault();
    const t=$(a.getAttribute('href').slice(1)), body=$('tutBody'); body.scrollTo({top:body.scrollTop+t.getBoundingClientRect().top-body.getBoundingClientRect().top-body.querySelector('.toc').offsetHeight-4,behavior:'smooth'});});
  w.addEventListener('click',e=>{const b=e.target.closest('[data-ex]'); if(!b) return;
    loadExercise(new URLSearchParams(b.dataset.ex));
    if(isSmall()) closeTutorial(); // on a phone, get out of the way so the fretboard is visible
  });
  document.querySelectorAll('#tut .done input').forEach(cb=>{
    const id=cb.closest('.lesson').id; cb.checked=!!done[id];
    cb.onchange=()=>{done[id]=cb.checked; try{localStorage.setItem(DONE_KEY,JSON.stringify(done));}catch(e){} renderProgress();};
  });
  renderProgress();
  if(location.hash==='#tutorial') openTutorial();
}
