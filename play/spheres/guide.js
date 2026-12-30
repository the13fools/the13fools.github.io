(function(){
'use strict';
const $=id=>document.getElementById(id);
const chapters=Array.from(document.querySelectorAll('#stepText article'));
const links=Array.from(document.querySelectorAll('.steps a'));
const panes=Array.from(document.querySelectorAll('.half'));
const cameras=panes.map(el=>Draw.camera(el.querySelector('canvas'),'model'));
const hero=Draw.camera($('drawing'),'model');
const names=chapters.map(a=>a.dataset.name);
const {sin,cos,PI}=Math,T=PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const paper='https://github.com/manolesc/ExoticFourSphere/blob/main/exotic4sphere.pdf';
const steps=[
  ['Sweep the disk','Follow the rim','See the knotted torus in 4D','skeleton/story.html#5',.695,6700],
  ['Trace the rim','Take a slice','Unroll the two boundary maps','aspen/two-fillings.html#rim',1,6900],
  ['Follow the loop','Test the picture','Lift the disk in the full movie','between/whole.html',0,11400],
  ['Move the right dot','See one solution','Try two projections of one sphere','between/whole.html?case=control',0,5800],
  ['Disturb & restore','Where does the cone come from?','See how the cone enters the proof','between/whole.html#proof',0,6800,'Check the equation · §22.1'],
  ['Whole movie','See the field on the cone','Compare the disk patterns','aspen/two-fillings.html#prongs',.16,26400,'From the rim to the screw motion · §§14, 16, 22'],
  ['Cone angle','Take the spinor apart','See the model equations · §22',paper,0,6500,'How were these fields computed?'],
  ['Hand B','Split the spinor','See the group action · Definition 4.1',paper,1/6,12800,'Why two turns, and why opposite signs? · Definition 4.1'],
  ['Turn B, then A','Go around the tip','Try the seam test','#target',0,11800,'From eight quaternions to three modes · Definitions 4.1, 4.9 and Lemma 22.3'],
  ['Laps','Find the minus sign','See the cone equations · §23.1',paper,1/3,13500,'What do the arrows measure? · §§22–23'],
  ['Laps','Choose both twists','See Definition 23.1',paper,1,11500,'Why half the angle? · §23.1'],
  ['Laps','Meet at the tip','Plot all four paths','between/whole.html#proof',1/3,13500,'Why these four pairs? · Definition 23.1 and Lemma 23.6'],
  ['To the tip','Try moving red','See the numerical field','#spinor',0,5100,'Why must an arrow vanish? · Definition 23.1'],
  ['Trial twist','Find the target','Read Definition 22.2 and Lemma 22.3',paper,0,8000,'Why is there a gap from 180° to 135°? · §22.2'],
  ['Fit both hands','Open the cone','Revisit the reference field','#proof',0,7700,'Why is there only one possible field at 180°? · §§22–23'],
  ['Cone angle','Can the count change?','See the four paths · Figure 20',paper,0,5200,'How do the four pairs move? · Lemma 23.6'],
  ['Move the curve','Find the odd count','Read Theorem 22.4',paper,0,7600,'Try the algebra · Theorem 22.4'],
  ['Follow the paths','Pair the two halves','Trace the four paths on a map','between/whole.html#proof',0,6400,'Why these four types? · §§23–24'],
  ['Match signs','Carry the test to S⁴','Read Proposition 25.4',paper,0,5700,'From the cone to the signed count · §§24–26'],
  ['Carry the test','Read the project notes','Read Theorems B and C',paper,0,5200,'What exactly travels? · Theorems B and C']
];
let step=0,t=0,playing=false,raf,last,holdUntil=0,playUntil=1;
// The cut movies use the exact crossing times exported by build-spheres-guide.cjs.
const {points,surfaces}=GUIDE_CUTS;
const lengths=points.map(([x,y],i)=>{
 const q=points[(i+1)%points.length];return Math.hypot(q[0]-x,q[1]-y);
});
function pointAt(x){
 let d=x*lengths.reduce((a,b)=>a+b,0);
 for(let i=0;i<points.length;i++){
  if(d<=lengths[i]){
   const q=points[(i+1)%points.length];
   return points[i].map((p,j)=>p+(q[j]-p)*d/lengths[i]);
  }
  d-=lengths[i];
 }
 return points[0];
}
const dot=(ctx,p,r,fill,edge,width=1.5)=>{
 ctx.beginPath();ctx.arc(p[0],p[1],r,0,T);ctx.fillStyle=fill;ctx.fill();
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
};
function stroke(ctx,pts,col,width=1){
 ctx.beginPath();ctx.moveTo(...pts[0]);pts.slice(1).forEach(p=>ctx.lineTo(...p));
 ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();
}
function map(times){
 const cv=$('trace'),w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(devicePixelRatio,2);
 cv.width=w*dpr;cv.height=h*dpr;
 const ctx=cv.getContext('2d');ctx.scale(dpr,dpr);
 const sx=Math.min(w*.33,h*2.6)/.003;
 const at=([x,y])=>[w/2+(x-.61008)*sx,h*.51-(y+.61358)*sx];
 const a=at(pointAt(times[0])),b=at(pointAt(times[1]));
 stroke(ctx,[...points,points[0]].map(at),'#75d3c7',2);
 if(step===2){
  for(const s of surfaces)for(const x of s.changes)dot(ctx,at(pointAt(x)),3.8,'#f1816a','#0d2c38');
  dot(ctx,b,6.8,'#ffc660','#0e2734',2);
 }else{
  dot(ctx,a,7.8,'#f4fbec','#09232d');
  dot(ctx,b,5.5,'#ffc660','#09232d');
 }
}
// A circle of disks. An open sweep has a warm end cap. The wire arcs
// complete the reference torus so the missing direction stays visible.
function torus(cam,fraction,turns=0,core=false,interval=false){
 const swept=!turns;
 cam.tilt=swept ? -.92 : -.94;cam.yaw=0;
 const r=cam.begin(playing,swept?[3.68,2.56]:[3.27,2.95],[0,0,0]);
 const cv=cam.canvas,ctx=cv.getContext('2d'),d=cv.width/cv.clientWidth;
 const start=swept?-.72:0,R=1,rho=swept ? .395 : .38;
 const P=(u,v,k=1)=>r.vertex((R+k*rho*cos(v))*cos(u),(R+k*rho*cos(v))*sin(u),k*rho*sin(v));
 const N=playing?104:168,M=playing?42:74;
 const base=swept?[50,174,171]:[49,143,148];
 const face=(a,b,c)=>r.triangle(a[0],b[0],c[0],a[1],b[1],c[1]);
 let row;
 const n=swept?Math.ceil(fraction*N):N;
 for(let i=0;i<=n;i++){
  const u=start+T*(swept?Math.min(i/N,fraction):i/N);
  const next=[];
  for(let j=0;j<=M;j++){
   const v=T*j/M;
   const p=[P(u,v),r.shade(cos(v)*cos(u),cos(v)*sin(u),sin(v),base,1)];
   next.push(p);
   if(i&&j){face(row[j-1],row[j],next[j-1]);face(row[j],next[j],next[j-1])}
  }
  row=next;
 }
 const end=start+T*fraction;
 if(swept)for(const [u,c] of [[start,[34,103,116]],[end,[255,185,68]]]){
  const center=P(u,0,0);
  for(let i=0;i<M;i++)r.triangle(center,P(u,i*T/M),P(u,(i+1)*T/M),c,c,c);
 }
 r.finish();
 const arc=(fn,n=96)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const paint=(path,color,width)=>{
  ctx.beginPath();
  let down=false;
  for(const p of path){
   if(!r.visible(p)){down=false;continue}
   if(down)ctx.lineTo(...p);else ctx.moveTo(...p);
   down=true;
  }
  ctx.lineWidth=width*d;ctx.strokeStyle=color;ctx.stroke();
 };
 const strips=path=>path.slice(1).map((p,i)=>[path[i],p]);
 if(core){
  // The central T² is separate from the boundary map in the rim scene.
  for(let i=0;i<24;i++)paint(arc(a=>P(i*T/24,a*T)),'#d0f7f748',.85);
  for(let i=0;i<12;i++)paint(arc(a=>P(a*T,i*T/12)),'#d0f7f748',.85);
  r.ink(strips(arc(a=>P(-PI/2,a*T))),1,true);
  r.ink(strips(arc(a=>P(-PI/2+a*T,PI/2),180)),4,true);
  dot(ctx,P(-PI/2+fraction*T,PI/2),5.2*d,'#ffee9e','#102d35',1.6*d);
 }else if(swept){
  for(let i=0;i<36;i++){
   const u=start+T*i/36;
   const ring=arc(a=>P(u,a*T));
   if(i/36>fraction)paint(ring,'#97c5c94a',.9);
   else{
    const z=sin(u)*sin(cam.tilt);
    const b=Math.atan2(cos(cam.tilt),z);
    paint(arc(a=>P(u,b+(a-.5)*PI)), '#d6fbf957',.86);
   }
  }
  if(fraction<1){
   for(let j=0;j<8;j++)paint(arc(a=>P(end+a*T*(1-fraction),T*j/8)),'#b5e6eb52',.8);
   ctx.setLineDash([4*d,5*d]);paint(arc(a=>P(end+a*T*(1-fraction),0,0)),'#f4e0b7a8',1.4);ctx.setLineDash([]);
  }
  const rim=arc(a=>P(end,T*a));
  r.ink(strips(rim),4,true);
  if(r.visible(P(end,0,0)))dot(ctx,P(end,0,0),3.7*d,'#6c3c18','#ffe2a1',1.6*d);
 }else{
  // One of the two displayed coordinates goes up around the short
  // direction. The second rim also travels once backwards in longitude.
  const seam=arc(a=>P(T*a,PI/2),180);
  r.ink(strips(seam),0,true);
  const Q=x=>P(-1.12-(turns===3?T*x:0),-PI/2+T*turns*x);
  // In the cone lesson follow one interval between seam crossings.
  // Q wraps periodically, including the single-crossing path A back to A.
  const trace=x=>Q(interval?(.5+x)/turns:x);
  if(interval)paint(arc(Q,360),'#ffe094a6',2.2);
  const path=arc(x=>trace(x*fraction),Math.ceil(290*fraction)+1);
  const parts=strips(path);
  r.ink(parts,4,true);
  if(interval){
   // Keep a dotted trace when this particular stretch goes behind the wall.
   ctx.save();ctx.lineWidth=1.7*d;ctx.strokeStyle='#ffcf74';ctx.setLineDash([3*d,4*d]);
   ctx.beginPath();
   let down=false;
   for(const p of path){
    if(r.visible(p)){down=false;continue}
    if(down)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);
    down=true;
   }
   ctx.stroke();ctx.restore();
  }
  if(!interval)for(let j=0;j<turns;j++){
   const x=(j+.5)/turns;
   if(x<=fraction)dot(ctx,Q(x),4*d,'#fff1bd','#73341d',1.2*d);
  }
  dot(ctx,trace(fraction),5.5*d,interval?'#fffaf2':'#ffc351','#0b2230',1.8*d);
  return Array.from({length:turns},(_,j)=>{
   const [x,y]=Q((j+.5)/turns);
   return [x/cv.width,y/cv.height];
  });
 }
}
function cut(cam,side,x){
 const {genus,changes}=surfaces[side],g=genus[changes.filter(a=>x>a).length];
 const near=changes.findIndex(a=>Math.abs(x-a)<.076);
 const config={startGenus:g,events:[],end:1,branches:[],cap:{gap:0}};
 let time=0;
 if(near>=0){
  config.startGenus=genus[near];config.end=2;
  config.events=[{before:[{g:genus[near]}],after:[{g:genus[near+1]}],index:1}];
  time=1+(x-changes[near])/.152;
 }
 cam.tilt=.56;cam.yaw=-.19;cam.zoom=1.47;
 Draw.model(cam,time,playing,config);
 return g?'Torus':'Sphere';
}
function render(){
 $('scrub').value=Math.round(t*Number($('scrub').max));
 $('counter').textContent=Math.round(t*100)+'%';
 let caption;
 if(step===0){
  torus(hero,t);
  caption='The gold circle is the disk’s rim. The thin hoops show where the disk travels.';
 }else if(step===1){
  panes.forEach((p,i)=>{
   const n=i?3:1,count=Math.floor(t*n+.5);
   torus(cameras[i],t,n);
   p.querySelector('.note').textContent=count+(count===1?' crossing':' crossings');
  });
  caption='One trip around a disk. Count where the gold curve meets the red seam.';
 }else if(step<4){
  const times=step===2?[t,t]:[0,.5+.5*t];
  panes.forEach((p,i)=>p.querySelector('.note').textContent=cut(cameras[i],step===2?i:0,times[i]));
  map(times);
  caption=step===2?'One dot selects both cuts. Red marks show where a handle opens or closes.':'White stays at the starting cut. Gold travels back to that very same cut.';
 }else if(step<steps.length-1){
  const name=names[step];
  const result=name==='collapse'?Collapse.draw(t):Spin.has(name)?Spin.draw(name,t):Count.draw(name,t);
  caption=result.caption;
  $('counter').textContent=result.counter;
  $('scrub').setAttribute('aria-valuetext',result.description);
 }else{
  $('carry').style.left=(100-100*t)+'%';
  $('carry').textContent=t===0?'Same test':'2 mod 4';
  $('rail').classList.toggle('conflict',t===1);
  $('conclusion').textContent=t===1?'Impossible. Zero is never twice an odd number.':'A smooth match would preserve the count.';
  caption='“2 mod 4” means two more than a multiple of four. The sign of the count makes no difference here.';
 }
 if($('live').textContent!==caption)$('live').textContent=caption;
}
function stop(){
 playing=false;holdUntil=0;playUntil=1;cancelAnimationFrame(raf);
 $('play').textContent=t===1?'↻':'▶';
 $('play').setAttribute('aria-label',t===1?'Replay animation':'Play animation');
}
function animate(now){
 if(!playing)return;
 if(now<holdUntil){last=now;raf=requestAnimationFrame(animate);return}
 const before=t;
 t=Math.min(playUntil,t+Math.max(0,Math.min(100,now-last))/steps[step][5]);last=now;
 // Pause exactly at each comparison, including when the frame straddles it.
 const name=names[step];
 const stops=Spin.hasLaps(name)?[1/3,2/3]:name==='gap'?[.1,.5]:name==='weights'?[1/6,.25,.5]:['pairs','target','modes'].includes(name)?[.5]:[];
 for(const at of stops)if(before<at&&t>=at){
  t=at;holdUntil=now+(name==='gap'||name==='target'?1900:1150);break;
 }
 if(t>=playUntil)stop();
 render();if(playing)raf=requestAnimationFrame(animate);
}
function toggle(){
 if(playing){stop();render();return}
 if(Spin.tunable(names[step])&&Spin.resetTuning())t=0;
 if(t===1||((step===0||names[step]==='collapse'||Spin.has(names[step]))&&t===steps[step][4]))t=0;
 if(Spin.has(names[step])){Spin.unmatch();render()}
 start();
}
function start(end=1){
 playUntil=end;
 playing=true;$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Pause animation');
 last=performance.now();raf=requestAnimationFrame(animate);
}
function select(index,scroll=false){
 step=index;t=steps[step][4];stop();Spin.unmatch();
 try{sessionStorage.setItem('spheres-guide-step',names[step])}catch{}
 const proof=step>=4,diagram=proof&&step<steps.length-1;
 chapters.forEach((a,i)=>a.hidden=i!==step);
 links.forEach((a,i)=>{
  if(i===Math.min(step,4))a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');
 });
 $('proofNav').hidden=!proof;
 $('proofNav').value=names[step];
 $('math').hidden=!proof;
 $('math').open=false;
 $('math').querySelector('summary').textContent=steps[step][6]||'';
 for(const note of $('math').querySelectorAll('[data-for]'))note.hidden=note.dataset.for!==names[step];
 $('tube').hidden=names[step]!=='collapse';
 const spinning=Spin.has(names[step]);
 $('spinView').hidden=!spinning;
 $('scrub').max=Spin.hasLaps(names[step])?3000:names[step]==='gap'?90:names[step]==='weights'?180:1000;
 $('scrub').hidden=Spin.tunable(names[step]);
 if(spinning)Spin.select(names[step]);
 $('countBoard').hidden=!diagram||!$('tube').hidden||spinning;
 if(!$('tube').hidden)Collapse.reset();
 $('countBoard').tabIndex=step===4?0:-1;
 $('countBoard').classList.toggle('probe',step===4);
 $('art').classList.toggle('counting',diagram);
 $('examples').hidden=names[step]!=='twice';
 $('scrub').step=names[step]==='cone'?200:1;
 $('scrub').removeAttribute('aria-valuetext');
 $('drawing').hidden=step!==0;
 $('pair').hidden=step===0||proof;
 $('trace').hidden=step!==2&&step!==3;
 $('art').classList.toggle('with-map',!$('trace').hidden);
 $('equations').hidden=step!==steps.length-1;
 panes[0].querySelector('.tag').textContent='Standard S⁴';
 panes[1].querySelector('.tag').innerHTML=step===3 ? 'Standard S⁴':'New sphere X<sub>L</sub>';
 const [label,next,title,url]=steps[step];
 $('scrubLabel').textContent=label;$('next').textContent=next+' →';$('prev').hidden=!step;
 $('scrubLabel').htmlFor=Spin.tunable(names[step])?'play':'scrub';
 $('deeper').textContent=title+' ↗';$('deeper').href=url===paper||url.startsWith('#')?url:'four-sphere/'+url;
 render();
 if(scroll)$('guide').scrollIntoView({block:'start'});
}
function route(scroll,first=false){
 const hash=location.hash.slice(1);
 const workshop=['construction','willmore','sparse','exercises','demos','appendix','spheres','seven','reading','films'];
 if(workshop.includes(hash)){location.replace('workshop.html#'+hash);return}
 if(['course','gallery','tracks'].includes(hash)){location.replace('studies.html#'+hash);return}
 const i=names.indexOf(hash);
 if(first||i!==-1||!hash)select(Math.max(0,i),scroll&&i!==-1);
}
function move(i){
 if(i===steps.length){stop();location.hash='known';return}
 if(i<0)return;
 location.hash=names[i];
}
$('proofNav').onchange=e=>move(names.indexOf(e.target.value));
Count.init(render);
Spin.init(render,value=>{stop();t=value;render()});
Collapse.init(torus,render,value=>{t=value;stop();render()},(from,to)=>{
 stop();t=from;render();
 // On a phone the guide arrows can be a screen below the diagram.
 const panel=$('tube').closest('figure'),bounds=panel.getBoundingClientRect();
 if(bounds.top<0||bounds.bottom>innerHeight)panel.scrollIntoView({block:'start'});
 start(to);
});
function advance(direction){
 if(names[step]==='collapse'&&Collapse.movePart(direction))return;
 move(step+direction);
}
$('next').onclick=()=>advance(1);
$('prev').onclick=()=>advance(-1);
$('scrub').oninput=()=>{t=+$('scrub').value/Number($('scrub').max);Spin.unmatch();stop();render()};
$('play').onclick=toggle;
window.addEventListener('hashchange',()=>route(true));
window.addEventListener('resize',render);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
route(true,true);
})();
