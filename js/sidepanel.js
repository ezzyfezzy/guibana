/* ---------- side panels (tutorial, arrangement editor) ----------
   On desktop the open panel docks on the right and the player shrinks into the rest of the screen;
   the divider can be dragged (30–70%). On phones the panel is full screen. Only one panel is open at a time. */
const SPLIT_KEY='guibana-side-split';
const small=()=>matchMedia('(max-width:720px)').matches;
export const isSmall=small;
let split=+(localStorage.getItem(SPLIT_KEY)||.5)||.5, current=null, hideCurrent=null;

function setSplit(f,keep){
  split=Math.max(.3,Math.min(.7,f));
  document.documentElement.style.setProperty('--sidew',(split*100).toFixed(1)+'vw');
  document.querySelectorAll('.sidesplitter').forEach(s=>s.setAttribute('aria-valuenow',Math.round(split*100)));
  if(keep) try{localStorage.setItem(SPLIT_KEY,split.toFixed(3));}catch(e){}
}
function layout(){
  const open=!!current;
  document.body.classList.toggle('sidesplit',open&&!small());
  document.body.classList.toggle('sidefull',open&&small());
}
/* show `el` as the side panel; `hide` closes it quietly when another panel takes its place */
export function showPanel(el,hide){
  if(current&&current!==el){const h=hideCurrent; current=null; hideCurrent=null; if(h) h();}
  current=el; hideCurrent=hide; setSplit(split); layout();
}
/* call when a panel closes itself */
export function panelClosed(el){ if(current===el){current=null; hideCurrent=null; layout();} }

function wireSplitter(sp){
  let dragging=false;
  sp.addEventListener('pointerdown',e=>{ if(e.button!==0) return; dragging=true; sp.setPointerCapture(e.pointerId); document.body.classList.add('sidedrag'); e.preventDefault();});
  sp.addEventListener('pointermove',e=>{ if(dragging) setSplit(1-e.clientX/innerWidth);});
  const end=()=>{ if(!dragging) return; dragging=false; document.body.classList.remove('sidedrag'); setSplit(split,true);};
  sp.addEventListener('pointerup',end); sp.addEventListener('pointercancel',end);
  sp.addEventListener('dblclick',()=>setSplit(.5,true));
  sp.addEventListener('keydown',e=>{const d=e.key==='ArrowLeft'?.05:e.key==='ArrowRight'?-.05:0; if(d){setSplit(split+d,true); e.preventDefault();}});
}
document.querySelectorAll('.sidesplitter').forEach(wireSplitter);
addEventListener('resize',layout);
setSplit(split);
