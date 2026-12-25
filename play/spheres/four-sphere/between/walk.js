(function(){
'use strict';
const $=id=>document.getElementById(id);
const {events,step,toX,toTime,sliceAt}=Strip;
const cams=[$('model'),$('mesh')].map(el=>Draw.camera(el,el.id));
const clamp=(a,b,x)=>Math.min(b,Math.max(a,x));
const explanations=[
  ['sphere_birth','A sphere appears','A coral sphere grows from a point, separate from the main surface. It has no handle of its own.'],
  ['sphere_merge','A sphere joins the surface','A neck connects the coral sphere to the main piece. Two pieces become one. The number of handles stays the same.'],
  ['sphere_death','A sphere shrinks away','A separate sphere contracts to a point. No connection to the main surface forms.'],
  ['sphere_pinch','A sphere pinches off','A narrow neck closes, separating a sphere from the main surface. All the handles stay on the main piece.'],
  ['handle_up','A new handle opens','A neck joins two patches on the same piece. That opens another passage through it.'],
  ['handle_down','A handle closes','A passage narrows and closes. The surface loses a handle but stays connected.']
];
const focus={
  1:['One sphere shrinks away','Watch the turquoise sphere. It contracts to a point without touching the doughnut. The coral sphere is still separate.'],
  2:['The other sphere joins','The coral sphere meets the doughnut. The two pieces become one, with just one handle.'],
  3:['Now a second hole opens','A neck connects two patches of the same surface. This is the first time the doughnut gains a handle.'],
  4:['A third passage opens','Count the holes. A single surface now has three. In the next change it will lose one again.'],
  17:['Three pieces again','A violet sphere pinches off while the turquoise one is still separate. Two handles remain on the main piece.'],
  18:['The turquoise sphere disappears','Follow the turquoise sphere to its last point. The violet sphere stays separate.'],
  21:['The violet sphere disappears','The two little spheres had the same number of faces just before this change. Their mesh cells tell us which one disappears.'],
  27:['The last handle opens','One passage becomes two. At the left dot there is a single surface with two handles, and no separate spheres.']
};
function caption(e){
  const [title,story]=focus[e.index]||explanations.find(a=>a[0]===e.kind).slice(1);
  return [title,story];
}
const scrub=$('scrub'),play=$('play'),spacing=$('spacing');
const buttons=[...document.querySelectorAll('[data-go]')];
let time=0,timer=0,lastFrame=0,replaying=0,local=false,cut,ev,cachedTime=-1;
const pct=x=>(-100*x/step).toFixed(2)+'%';
const position=t=>spacing.value==='equal'?t/28:-toX(t)/step;
const pad=n=>String(n).padStart(2,'0');
function makeMap(){
  let dots='';
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)if(i*i+j*j<=36){
    const on=j===0&&(i===0||i===-1);
    dots+='<circle cx="'+(101+i*9.5)+'" cy="'+(52+j*8)+'" fill="'+(on?'#b84f30':'#93aea5')+'" r="'+(on?3.5:1.91)+'"/>';
  }
  $('dots').innerHTML=dots;
}
function table(){
  $('rows').innerHTML=events.map(e=>{
    const d=e.after.reduce((v,p)=>v+p.chi,0)-e.before.reduce((v,p)=>v+p.chi,0);
    const title=caption(e)[0];
    return '<tr><td><button data-n="'+e.index+'">'+pad(e.index)+' · '+title+'</button></td><td>'+e.xc.toFixed(7)+'</td><td>'+e.edge.join('–')+'</td><td>'+(d>0?'+':'')+d+'</td></tr>';
  }).join('');
  for(const row of $('rows').querySelectorAll('button'))row.onclick=()=>jump(+row.dataset.n,true);
}
// The three horizontal bands count handles. The branch lines use the
// same cell identities and event times as the model and the cut mesh.
function timeline(){
  const el=$('track'),W=el.clientWidth,H=el.clientHeight;
  const c=el.getContext('2d'),scale=2;
  if(el.width!==W*scale||el.height!==H*scale){el.width=W*scale;el.height=H*scale}
  c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,W,H);
  const X=v=>8+(W-16)*position(v),y=H-21;
  c.lineCap='round';c.lineJoin='round';
  for(let i=0;i<=27;i++){
    const g=i?events[i-1].after[0].g:1;
    const a=X(i),b=X(i+1),mid=(a+b)/2;
    c.fillStyle='#f4e9cf';
    c.fillRect(a,y-2,Math.max(1,b-a),3);
    for(let j=0;j<g;j++){
      const v=y+(j-(g-1)/2)*7;
      c.fillStyle='#d89b40';c.beginPath();
      c.roundRect(a+.7,v-2.7,Math.max(1,b-a-1.4),5.4,2);c.fill();
    }
    if(b-a>25&&i>0&&i<27&&spacing.value==='equal'){
      c.textAlign='center';c.font='11px monospace';c.fillStyle='#60736d';c.fillText(i,a,H-1);
    }
  }
  for(const s of Draw.spheres){
    c.strokeStyle='rgb('+s.color.join(',')+')';c.lineWidth=4;
    const a=X(Math.max(0,s.start)),b=X(s.end),level=s.side<0?8:18;
    const r=Math.min(18,(b-a)/3);
    c.beginPath();c.moveTo(a,s.pinch?y:level);
    if(s.pinch)c.quadraticCurveTo(a,level,a+r,level);
    c.lineTo(b-(s.join?r:0),level);
    if(s.join)c.quadraticCurveTo(b,level,b,y);
    c.stroke();
  }
  const x=X(time);
  c.strokeStyle='#133438';c.lineWidth=2.2;c.beginPath();c.moveTo(x,5);c.lineTo(x,H-8);c.stroke();
  c.fillStyle='#133438';c.beginPath();c.arc(x,7,5.6,0,Math.PI*2);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(x,7,2,0,Math.PI*2);c.fill();
}
const names=['','Torus','Two-handled surface','Three-handled surface'];
function info(){
  const k=ev.index,before=time<k;
  const g=cut.comps[0].g,n=cut.comps.length;
  const summary=n+' piece'+(n===1?'':'s')+' · '+g+' handle'+(g===1?'':'s');
  $('count').textContent=summary;
  $('compact').textContent=summary;
  $('which').textContent=pad(k)+' / 27';
  $('when').textContent=before?'Before':'After';
  $('title').textContent=caption(ev)[0];$('description').textContent=caption(ev)[1];
  $('before').setAttribute('aria-pressed',before);
  $('after').setAttribute('aria-pressed',!before);
  $('coordinate').textContent='u = '+cut.px.toFixed(6)+'  ·  '+pct(cut.px)+' leftward';
  $('travel').setAttribute('d','M180 107H'+(180+158*cut.px/step));
  $('where').setAttribute('cx',180+158*cut.px/step);
  for(const b of buttons)if(!b.classList.contains('jump'))b.setAttribute('aria-pressed',+b.dataset.go===(time===0?0:time===28?28:k));
  $('pieces').textContent=names[g]+(n>1?' + '+(n-1)+' sphere'+(n>2?'s':''):'')+' · '+cut.totalF+' polygons';
  $('euler').textContent='V − E + F = '+cut.totalV+' − '+cut.totalE+' + '+cut.totalF+' = '+cut.totalChi;
  $('prev').disabled=time===0;$('next').disabled=time===28;
  scrub.value=Math.round(position(time)*28000);
  scrub.setAttribute('aria-valuetext',pct(cut.px)+' toward left dot. '+summary);
  if(!timer){
    $('spoken').textContent=(before?'Before':'After')+' change '+k+'. '+summary+'. '+caption(ev)[0];
    for(const tr of $('rows').children)tr.classList.toggle('current',tr.rowIndex===k);
  }
}
function render(moving=false,only=-1){
  if(!cut||cachedTime!==time){
    cut=sliceAt(toX(time));
    ev=events[clamp(1,27,Math.floor(time+.5))-1];cachedTime=time;
  }
  if(only!==1)Draw.model(cams[0],time,moving);
  if(only!==0){
    const shown=Draw.mesh(cams[1],cut,ev,local,moving,true);
    $('faces').textContent=(local?shown:cut.totalF)+' polygons';
    $('point').textContent=local&&!shown?'No polygons here':'◎ Change '+ev.index;
  }
  if(only===-1){info();timeline()}
}
function stop(){
  cancelAnimationFrame(timer);timer=0;lastFrame=0;replaying=0;
  play.textContent=time>=28?'↻ Replay':'▶ Play';
}
function seek(t,fast=false){
  time=clamp(0,28,t);
  if(!timer)play.textContent=time===28?'↻ Replay':'▶ Play';
  render(fast);
}
function jump(n,scroll=false){
  stop();seek(n===0||n===28?n:n-.36);
  if(scroll){
    $('movie').scrollIntoView({block:'start'});
    $('after').focus({preventScroll:true});
  }
}
function tick(ts){
  const dt=lastFrame?Math.min(.12,(ts-lastFrame)/1000):0;
  lastFrame=ts;
  if(replaying){
    const t=time+dt*.21;
    if(t>=replaying+.43){stop();seek(Math.floor(t)+.43);return}
    seek(t,true);timer=requestAnimationFrame(tick);return;
  }
  const t=spacing.value==='equal'?time+dt/((time<2.5||time>26.5)?2.9:1.42):toTime(Math.max(-step,toX(time)-step*dt/42));
  if(t>=28-1e-9){stop();seek(28);return}
  seek(t,true);timer=requestAnimationFrame(tick);
}
$('slow').onclick=()=>{
  stop();replaying=ev.index;seek(replaying-.43);
  play.textContent='Ⅱ Pause';timer=requestAnimationFrame(tick);
};
play.onclick=()=>{
  if(timer){stop();render();return}
  if(time>=28)seek(0);
  play.textContent='Ⅱ Pause';timer=requestAnimationFrame(tick);
};
for(const b of buttons)b.onclick=()=>jump(+b.dataset.go,b.classList.contains('jump'));
$('before').onclick=()=>{stop();seek(ev.index-.36)};
$('after').onclick=()=>{stop();seek(ev.index+(['sphere_merge','sphere_pinch'].includes(ev.kind) ? .15 : .36))};
$('prev').onclick=()=>{stop();seek(time<1?0:Math.floor(Math.min(time,27.99))-.36)};
$('next').onclick=()=>{stop();seek(time>=27?28:Math.floor(time)+1.36)};
$('reset').onclick=()=>{cams.forEach(c=>c.reset());render()};
$('isolate').onclick=()=>{
  local=!local;$('isolate').textContent=local?'Whole mesh':'Isolate cells';
  $('isolate').setAttribute('aria-pressed',local);cams[1].zoom=1;render(false,1);
};
spacing.onchange=()=>{stop();render()};
scrub.oninput=()=>{stop();seek(spacing.value==='equal'?scrub.value/1000:toTime(-step*scrub.value/28000),true)};
scrub.onchange=()=>render();
scrub.onkeydown=e=>{
  if(!['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key))return;
  e.preventDefault();stop();
  const sign=['ArrowRight','ArrowUp'].includes(e.key)?1:-1;
  const frac=clamp(0,1,position(time)+sign*(e.shiftKey ? .5 : .05)/28);
  seek(spacing.value==='equal'?frac*28:toTime(-step*frac));
};
function orbit(el,i){
  const points=new Map(),cam=cams[i];
  const zoom=m=>{cam.zoom=clamp(.45,7,cam.zoom*m)};
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);points.set(e.pointerId,e)};
  el.onpointermove=e=>{
    const old=points.get(e.pointerId);
    if(!old)return;
    if(points.size===2){
      const p=[...points.values()].find(a=>a!==old);
      const dist=q=>Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY);
      zoom(dist(e)/Math.max(1,dist(old)));
    }else{
      cam.yaw+=(e.clientX-old.clientX)*.012;cam.tilt+=(e.clientY-old.clientY)*.012;
    }
    points.set(e.pointerId,e);render(true,i);
  };
  el.onlostpointercapture=e=>{points.delete(e.pointerId);render(false,i)};
  el.onwheel=e=>{e.preventDefault();zoom(Math.exp(-.0015*e.deltaY));render(false,i)};
  el.ondblclick=()=>{cam.reset();render(false,i)};
  el.onkeydown=e=>{
    if(e.key==='ArrowLeft')cam.yaw-=.16;
    else if(e.key==='ArrowRight')cam.yaw+=.16;
    else if(e.key==='ArrowDown')cam.tilt+=.16;
    else if(e.key==='ArrowUp')cam.tilt-=.16;
    else if(e.key==='+'||e.key==='=')zoom(1.15);
    else if(e.key==='-')zoom(1/1.15);
    else if(e.key==='Home')cam.reset();else return;
    e.preventDefault();render(false,i);
  };
}
makeMap();table();orbit($('model'),0);orbit($('mesh'),1);
function open(){
  const m=location.hash.match(/^#(before|after)-(\d+)$/);
  if(m&&+m[2]>=1&&+m[2]<=27){
    stop();seek(+m[2]+(m[1]==='after' ? .36 : -.36));$('movie').scrollIntoView();
  }else render();
}
addEventListener('hashchange',open);open();
new ResizeObserver(()=>render()).observe($('movie'));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){stop();render()}});
})();
