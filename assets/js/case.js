/* Depth for a case page: pinch, buttons or keys unfold every element with data-l="1..3".
   The page sets window.CASE before this file loads:
   home: where pinching out past the first level leads; top: where the title starts (share of the screen height);
   camera(depth): moves the picture, called on every frame of a pinch; level(n): called when a level is reached. */
const $=i=>document.getElementById(i), $$=(s,r=document)=>[...r.querySelectorAll(s)], root=document.documentElement, still=matchMedia('(prefers-reduced-motion:reduce)').matches;
root.classList.add('js');
const MAX=3, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, small=()=>innerWidth<=820, CASE=window.CASE||{};

/* ---------- depth ---------- */
const q=new URLSearchParams(location.search), pieces=$$('[data-l]'), images=$$('.flip');
const blocks=$$('#case :is(h1,h2,h3,p,figure,dl,.tbl,.block)').filter(b=>!b.parentElement.closest('figure,.block'));
let raw=0, base=clamp(+q.get('depth')||0,0,MAX), level=-1, anim=0, idle=0, pinchFrom=null, near=blocks, pointer={x:innerWidth*.25,y:innerHeight*.5};
function order(){ // what you are looking at unfolds first
  const seen=b=>b.getClientRects().length>0, at=pieces.map(e=>{let n=e;while(n&&!seen(n))n=n.previousElementSibling||n.parentElement;const r=(n||e).getBoundingClientRect();return Math.abs((n===e||!n?r.top:r.bottom)-pointer.y)});
  for(let l=1;l<=MAX;l++){const g=pieces.map((e,i)=>[e,at[i]]).filter(([e])=>+e.dataset.l===l).sort((a,b)=>a[1]-b[1]);g.forEach(([e],i)=>e._at=l-.78+.6*(i/Math.max(1,g.length)))}
}

const opening=d=>{$('col').style.paddingTop=small()?'34px':lerp(innerHeight*(CASE.top||.62),innerHeight*.15,clamp(d,0,1))+'px'};
const shown=e=>e.getClientRects().length>0;

function render(first){
  const flips=pieces.filter(e=>(base>=Math.min(e._at,+e.dataset.l-.05))!==e.classList.contains('in')), lv=clamp(Math.floor(base+.5),0,MAX), turn=lv!==level;
  opening(base);
  if(flips.length||turn||first){
    const view=r=>r.bottom>-160&&r.top<innerHeight+160, was=new Map();
    if(!first&&!still)[...blocks,...images].forEach(b=>{if(shown(b)){const r=b.getBoundingClientRect();if(view(r))was.set(b,r)}});
    [...blocks,...images].forEach(b=>{if(b._fly){b._fly.cancel();b._fly=null}});
    const hold=near.slice(0,30).filter(shown).map(b=>[b,b.getBoundingClientRect().top]);
    flips.forEach(e=>{const on=e.classList.toggle('in');e.classList.toggle('new',on&&!first&&!still)});
    if(turn){level=lv;document.body.dataset.level=lv}
    if(turn||first)CASE.level?.(lv);
    // the line being read stays where it is; everything else makes room
    const kept=hold.find(([b])=>shown(b));
    if(!first&&kept&&!$('top').contains(kept[0])){const dy=kept[0].getBoundingClientRect().top-kept[1];if(Math.abs(dy)>.5)scrollBy({top:dy,behavior:'instant'})}
    was.forEach((a,b)=>{if(!shown(b))return;const z=b.getBoundingClientRect();if(!view(z))return;const dx=a.left-z.left,dy=a.top-z.top,s=b.classList.contains('flip')?a.width/z.width:1;
      if(b.classList.contains('flip')?Math.abs(s-1)<.01:Math.abs(dy)<1&&Math.abs(dx)<1)return;
      if(b.classList.contains('flip')){const p=b.closest('figure');b._fly=b.animate([{transform:`translate(${dx}px,${dy}px) scale(${s})`,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'})}
      else if(!b.querySelector('.flip'))b._fly=b.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:440,easing:'cubic-bezier(.2,.8,.2,1)'})});
  }
  CASE.camera?.(base); document.body.classList.toggle('deep',base>.4); dial(base);
}
function dial(d){
  const b=$$('button',$('stops')), k=clamp(d,0,MAX), i=Math.min(MAX-1,Math.floor(k)), t=k-i, n=Math.round(k);
  $('knob').style.cssText=`transform:translateX(${lerp(b[i].offsetLeft,b[i+1].offsetLeft,t)}px);width:${lerp(b[i].offsetWidth,b[i+1].offsetWidth,t)}px`;
  b.forEach((x,j)=>x.setAttribute('aria-pressed',j===n));
}

const set=d=>{base=d;render()};
function go(target){ cancelAnimationFrame(anim); const from=base, t0=performance.now(), ms=still?0:260+240*Math.abs(target-from);
  const tick=now=>{const t=ms?clamp((now-t0)/ms,0,1):1; set(lerp(from,target,1-Math.pow(1-t,3))); if(t<1)anim=requestAnimationFrame(tick)}; anim=requestAnimationFrame(tick) }
function aim(){ // the blocks closest to the fingers, nearest first
  const far=b=>{const r=b.getBoundingClientRect();return (pointer.y<r.top?r.top-pointer.y:pointer.y>r.bottom?pointer.y-r.bottom:0)+(pointer.x<r.left||pointer.x>r.right?40:0)};
  near=blocks.filter(shown).map(b=>[b,far(b)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]); order() }
function begin(){ if(pinchFrom!==null)return; cancelAnimationFrame(anim); aim(); pinchFrom=raw=base; $('hint').classList.add('off') }
function move(d){ if(d<0)d=d*.25; if(d>MAX)d=MAX+(d-MAX)*.25; set(clamp(d,-.18,MAX+.18)) }
function end(){ if(pinchFrom===null)return; if(pinchFrom<.2&&base<-.08){pinchFrom=null;location.href=CASE.home;return} // pinching out past the first level leads home
  const d=base, dir=Math.sign(d-pinchFrom), target=clamp(Math.round(d+dir*.22),0,MAX); pinchFrom=null; go(target) }

const area=$('case'); let gesture=false;
addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY}},{passive:true});
// Trackpad pinch: Chrome, Edge and Firefox send it as a wheel event with ctrlKey. Plain scrolling is untouched.
const born=performance.now(); // the pinch that opened this page from home may still be running; let it finish first
area.addEventListener('wheel',e=>{ if(!e.ctrlKey||gesture)return; e.preventDefault(); if(performance.now()-born<700)return; pointer={x:e.clientX,y:e.clientY}; begin();
  raw-=clamp(e.deltaY,-24,24)*.015; move(raw); clearTimeout(idle); idle=setTimeout(end,170) },{passive:false});
// Safari has its own gesture events.
let g0=0;
area.addEventListener('gesturestart',e=>{e.preventDefault();gesture=true;pointer={x:e.clientX,y:e.clientY};begin();g0=base});
area.addEventListener('gesturechange',e=>{e.preventDefault();move(g0+Math.log2(e.scale)*1.5)});
area.addEventListener('gestureend',e=>{e.preventDefault();gesture=false;end()});
// Two fingers on a touch screen.
let t0=0; const gap=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
area.addEventListener('touchstart',e=>{if(e.touches.length!==2||gesture)return;pointer={x:(e.touches[0].clientX+e.touches[1].clientX)/2,y:(e.touches[0].clientY+e.touches[1].clientY)/2};begin();t0=gap(e.touches);g0=base},{passive:true});
area.addEventListener('touchmove',e=>{if(e.touches.length!==2||gesture||!t0)return;e.preventDefault();move(g0+Math.log2(gap(e.touches)/t0)*1.5)},{passive:false});
area.addEventListener('touchend',e=>{if(e.touches.length<2&&t0){t0=0;end()}});
// Buttons and keys do the same thing, around the middle of the screen. Cmd/Ctrl with + or − stays the browser's own zoom.
const jump=d=>{$('hint').classList.add('off');pointer={x:innerWidth*.25,y:innerHeight*.35};aim();go(clamp(d,0,MAX))};
$('stops').addEventListener('click',e=>{const b=e.target.closest('button');if(b)jump(+b.dataset.d)});
$$('.step').forEach(b=>b.addEventListener('click',()=>jump(Math.round(base)+ +b.dataset.step)));
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='+'||e.key==='=')jump(Math.round(base)+1);if(e.key==='-')jump(Math.round(base)-1)});
let width=0; const settle=()=>{if(innerWidth===width&&small())return;width=innerWidth;render(true)};
addEventListener('resize',settle);

$$('#case video:not([controls])').forEach(v=>new IntersectionObserver(([e])=>{if(still)return;e.isIntersecting?v.play().catch(()=>{}):v.pause()},{threshold:.3}).observe(v));
addEventListener('load',async()=>{for(const i of document.images){const p=new Image();p.src=i.src;await p.decode().catch(()=>{})}});
order(); document.fonts.ready.then(settle); settle();
