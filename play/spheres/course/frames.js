'use strict';
const $=id=>document.getElementById(id),{sin,cos,PI,abs}=Math,tau=2*PI;
const query=new URLSearchParams(location.search);
for(const id of ['a','b','time'])if(query.has(id))$(id).value=query.get(id);
const heading=(+query.get('h')||0)*PI/180;
let model,limit,seams,style='bishop',time=+$('time').value*tau/1000,raf=0,last;
let cams;
const reset=()=>{cams={balls:[.56,.37,1],fibers:[.42,.48,1],base:[.45,.35,1]}};
reset();
let chain=twistChain(),relax=0;
const color={elastic:'#ca9bff',bishop:'#64e4d1',frenet:'#ff9066',material:'#ca9bff',off:'#ffda76'};
const gold='#ffda76';
function setup(){
 const a=$('a').value/90,b=$('b').value/90,l=+$('laps').value;
 model=frameFlight(a,b,heading,l);
 limit=l*tau;time=Math.min(time,limit);$('time').max=1000*l;
 seams=[];
 for(const k of [1,abs(b)])if(k)for(let u=PI/2/k;u<=limit+1e-9;u+=PI/k)seams.push(u);
 seams.sort((x,y)=>x-y);
 seams=seams.filter((u,i)=>!i||u-seams[i-1]>1e-7);
 for(const id of ['a','b','laps'])$(id+'Val').value=$(id).value+(id==='laps'?'':'°');
 const choice=!a&&!b?'outside':a===1&&b===1?'resonance':a===b?'rotating':'different';
 for(const id of ['outside','rotating','resonance','different'])$(id).setAttribute('aria-pressed',id===choice);
 $('physical').textContent=a===b?'Gold is the platform axis seen from the rotor. Equal spins slide the bead along its fiber.':'The spins differ. The extra rotation can move the Hopf address itself.';
 draw();
}
function camera([x,y,z],[a,b]){
 const d=x*sin(a)+z*cos(a);
 return [x*cos(a)-z*sin(a),y*cos(b)-d*sin(b),y*sin(b)+d*cos(b)];
}
function canvas(id){
 const el=$(id),w=el.clientWidth,h=el.clientHeight,k=Math.min(devicePixelRatio,2);
 if(el.width!==Math.round(w*k)||el.height!==Math.round(h*k)){el.width=Math.round(w*k);el.height=Math.round(h*k)}
 const c=el.getContext('2d');c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);c.lineCap='round';c.lineJoin='round';
 c.textAlign='center';c.font='bold 13px system-ui';
 return {c,w,h};
}
function dot(c,[x,y],r,col){
 c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function line(c,p,q,col,width=1){
 c.beginPath();c.moveTo(...p);c.lineTo(...q);c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
function bead(c,p){
 dot(c,p,10,'#ffcb583a');dot(c,p,7,'#071b2a');dot(c,p,5.4,gold);dot(c,[p[0]-1.6,p[1]-1.6],1.9,'#fffae0');
}
function project(v,cam,x,y,r){
 if(!v)return null;
 const [a,b,d]=camera(v,cam);return [x+r*a,y-r*b,d];
}
function grid(c,cam,x,y,r){
 const g=c.createRadialGradient(x-r*.34,y-r*.42,1,x,y,r);
 g.addColorStop(0,'#2b6570');g.addColorStop(1,'#0a2130');
 dot(c,[x,y],r,g);c.lineWidth=1;c.strokeStyle='#739faf';c.stroke();
 for(let k=0;k<11;k++){
  let prev;
  for(let i=0;i<=72;i++){
   const t=tau*i/72,a=(k-2)*.49,b=(k-5)*PI/6;
   const v=k<5?[cos(t)*cos(a),sin(a),sin(t)*cos(a)]:[cos(t)*cos(b),sin(t),cos(t)*sin(b)];
   const p=project(v,cam,x,y,r);
   if(prev&&p[2]>=0)line(c,prev,p,'#8acabf44',.8);
   prev=p;
  }
 }
}
function stripe(s){
 if(style==='off')return null;
 if(style==='elastic'){
  const angle=chain.angle(s.length/model.samples[360].length);
  return s.D.map((d,i)=>d*cos(angle)+s.E[i]*sin(angle));
 }
 return style==='frenet'?s.N:style==='bishop'?s.D:model.director(s,$('twist').value*PI/180);
}
// Put exact chart changes in the sample list, even at a zero of both cosines.
function history(now){
 const start=$('all').checked?0:Math.max(0,time-tau);
 const list=model.samples.slice(Math.ceil(start/model.du),Math.ceil(time/model.du));
 for(const u of seams)if(u>start&&u<time)list.push(model.at(u));
 list.push(now);list.sort((x,y)=>x.u-y.u);
 return list.map(s=>{
  const d=stripe(s);
  return {s,q:s.q,edge:d?model.offset(s,d,.105):null};
 });
}
function trail(c,list,view,side){
 const segments=[];
 for(let i=1;i<list.length;i++){
  const a=list[i-1],b=list[i];
  if(side&&side*(a.q[3]+b.q[3])<0)continue;
  const p=view(a.q),q=view(b.q);
  if(!p||!q||Math.hypot(p[0]-q[0],p[1]-q[1])>110)continue;
  const x=a.edge&&view(a.edge),y=b.edge&&view(b.edge);
  segments.push({p,q,x,y,z:p[2]+q[2],u:b.s.u});
 }
 segments.sort((a,b)=>a.z-b.z);
 for(const {p,q,x,y,u} of segments){
  c.globalAlpha=.33+.67*Math.exp((u-time)/7);
  if(x&&y&&Math.hypot(x[0]-y[0],x[1]-y[1])<100&&Math.hypot(x[0]-p[0],x[1]-p[1])<80){
   c.fillStyle=color[style]+'77';c.beginPath();c.moveTo(...p);c.lineTo(...x);c.lineTo(...y);c.lineTo(...q);c.fill();
   line(c,x,y,color[style],1.35);
  }
  line(c,p,q,gold,2.2);
 }
 c.globalAlpha=1;
}
function balls(now,list){
 const {c,w,h}=canvas('balls'),r=Math.min(w*.226,(h-50)/2);
 const seam=abs(now.q[3])<1e-7;
 for(const side of [1,-1]){
  const x=w*(side===1?.25:.75),y=h/2+6;
  const view=q=>project(q,cams.balls,x,y,r);
  grid(c,cams.balls,x,y,r);
  c.fillStyle=side*now.q[3]>=-1e-7?gold:'#99cbd0';c.fillText(side===1?'w ≥ 0':'w ≤ 0',x,y-r-11);
  trail(c,list,view,side);
  for(const u of seams)if(u<=time&&u>=list[0].s.u)dot(c,view(model.at(u).q),2,'#ecf7f6');
  if(abs(now.q[3])<.085){
   const v=now.q.slice(0,3),u=view(v.map(t=>t/Math.hypot(...v)));
   c.beginPath();c.arc(u[0],u[1],11,0,tau);
   c.strokeStyle='#fff4ce';c.lineWidth=1.6;c.stroke();
  }
  if(seam||side*now.q[3]>0)bead(c,view(now.q));
 }
 $('which').value=seam?'Same point in both balls':(now.q[3]>0?'Left':'Right')+' ball · w = '+now.q[3].toFixed(3);
}
function fibers(now,list){
 const {c,w,h}=canvas('fibers'),r=Math.min(w,h)*.19*cams.fibers[2];
 const view=q=>project(model.stereo(q),cams.fibers,w/2,h/2,r);
 function fiber(q,bright){
  let prev;
  for(let j=0;j<=144;j++){
   const p=view(model.rotate(q,tau*j/144));
   if(p&&prev&&Math.hypot(p[0]-prev[0],p[1]-prev[1])<140)
    line(c,prev,p,bright?'#66c3ff':p[2]<0?'#7bc7eb32':'#7bc7eb65',bright?2.6:1);
   prev=p;
  }
 }
 for(let j=0;j<10;j++)fiber(model.at(j*PI/10).p,false);
 fiber(now.q,true);trail(c,list,view,0);
 const p=view(now.q),inside=p&&p[0]>0&&p[0]<w&&p[1]>0&&p[1]<h;
 if(inside)bead(c,p);
 $('fiberLabel').value=inside?'Blue · current fiber':'Near projection pole · zoom out';
}
function instruments(now,list){
 const {dot:inner}=model;
 const c=$('dial').getContext('2d');
 c.clearRect(0,0,400,400);
 dot(c,[200,200],154,'#1d4752');
 for(let j=0;j<36;j++){
  const point=r=>[200+r*sin(j*PI/18),200-r*cos(j*PI/18)];
  line(c,point(j%9?143:128),point(154),'#80babc',3);
 }
 function hand(v,key,r){
  const x=inner(v,now.E),y=inner(v,now.D),p=[200+r*x,200-r*y];
  line(c,[200,200],p,color[key],9);dot(c,p,12,color[key]);
  return Math.atan2(x,y)*180/PI;
 }
 hand(now.D,'bishop',134);
 const angle=now.N?hand(now.N,'frenet',110):null;
 if(style==='material'||style==='elastic')hand(stripe(now),'material',85);
 dot(c,[200,200],10,gold);
 $('angle').value=angle===null?'Frenet undefined':'Frenet '+angle.toFixed(1)+'° · κ '+now.curvature.toFixed(2);
 const d=$('base').getContext('2d'),view=q=>project(model.hopf(q),cams.base,200,200,153);
 d.clearRect(0,0,400,400);grid(d,cams.base,200,200,153);
 let prev;
 for(const {q} of list){
  const p=view(q);if(prev)line(d,prev,p,p[2]<0?'#79c4ff70':'#79c4ff',5);prev=p;
 }
 dot(d,prev,16,'#0a2830');dot(d,prev,12,gold);
 $('address').value=model.hopf(now.q).map(v=>v.toFixed(2)).join('  ');
}
// A body basis vector e is seen at q e q^-1. The Hopf measurement is
// the inverse operation on the platform axis, q^-1 i q.
function rotor(s){
 const {c,w,h}=canvas('motor'),r=Math.min(w*.18,(h-70)/2),y=h*.51;
 const equal=$('a').value===$('b').value;
 for(const lab of [true,false]){
  const x=w*(lab?.25:.75),q=lab?s.p:s.q;
  const axes=model.orientation([q[0],-q[1],-q[2],-q[3]]);
  const view=([i,j,k])=>[x+r*(.8*j-.6*k),y-r*i,.6*j+.8*k];
  c.fillStyle='#e1efea';c.fillText(lab?'In the lab':equal?'On the platform':'Double rotation',x,16);
  const light=c.createRadialGradient(x-.35*r,y-.4*r,1,x,y,r);
  light.addColorStop(0,'#438594');light.addColorStop(1,'#102636');
  dot(c,[x,y],r,light);c.strokeStyle='#719da6';c.lineWidth=1;c.stroke();
  line(c,[x,y-1.09*r],[x,y+1.09*r],gold,2);
  for(let i=0;i<3;i++){
   const a=axes[(i+1)%3],b=axes[(i+2)%3];
   let prev;
   for(let j=0;j<=80;j++){
    const t=tau*j/80,pt=view(a.map((v,k)=>v*cos(t)+b[k]*sin(t)));
    if(prev)line(c,prev,pt,pt[2]>0?'#b5e4ed9c':'#abc6d039',1.3);
    prev=pt;
   }
  }
  const pts=axes.map((a,i)=>({p:view(a),i}));
  for(const {p,i} of pts.sort((a,b)=>a.p[2]-b.p[2])){
   const col=['#ff9367','#6ef4cf','#cab0ff'][i];
   line(c,[x,p[1]],p,col+'aa',1.3);
   dot(c,p,7,'#132938');dot(c,p,5.3,col);
   if(p[2]<0)dot(c,p,3,'#132938');
  }
  c.font='12px monospace';c.fillStyle='#d4f3ed';
  c.fillText(axes.map(a=>a[0].toFixed(2)).join(' '),x,h-7);
  c.font='bold 13px system-ui';
 }
 $('status').value=equal?'Same heights · hollow dots are on the far side':'Different rates · a single turning platform no longer suffices';
 $('motorTime').max=$('time').max;$('motorTime').value=$('time').value;
}
function draw(){
 const now=model.at(time),list=history(now);
 if(style==='elastic')plotTwist(now.length/model.samples[360].length);
 balls(now,list);fibers(now,list);instruments(now,list);
 $('time').value=1000*time/tau;
 rotor(now);
 $('progress').value=(time/tau).toFixed(2)+' / '+$('laps').value+' laps';
 $('read').textContent=abs(now.q[3])<1e-7?'At the seam. Both gold markers represent one point.':style==='frenet'&&!now.N?'No preferred bending direction here. Only the centerline is drawn.':'Gold · path     /     White · seam visits     /     '+({bishop:'Mint · Bishop stripe',frenet:'Coral · Frenet stripe',material:'Violet · material stripe',elastic:'Violet · relaxing stripe',off:'Stripe hidden'})[style];
}
function buttons(text){for(const id of ['play','framePlay','motorPlay'])$(id).textContent=text}
function pause(){cancelAnimationFrame(raf);raf=0;buttons(time>=limit?'Replay':'Play')}
function play(){
 if(raf)return pause();
 if(time>=limit)time=0;
 last=performance.now();buttons('Pause');
 function tick(t){
  time=Math.min(limit,time+Math.max(0,t-last)*tau*$('rate').value/13500);
  last=t;draw();if(time>=limit)pause();else raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
}
function stopRelax(){
 cancelAnimationFrame(relax);relax=0;$('release').textContent='Release';
}
function plotTwist(f){
 const c=$('density').getContext('2d');
 c.clearRect(0,0,1000,96);
 chain.stiffness.forEach((k,i)=>{
  const h=165*(chain.theta[i+1]-chain.theta[i]);
  c.fillStyle=k<1?'#ffdb85':'#c49aff';c.fillRect(i*1000/64+1,94-h,13,h);
 });
 if(f>=0&&f<=1){
  const x=3+994*f;
  c.fillStyle='white';c.fillRect(x-2,0,4,96);
 }
 $('energy').value='Twist energy '+(100*chain.energy()/chain.initial).toFixed(2)+'%';
}
function resetTwist(){
 stopRelax();chain=twistChain($('soft').checked);draw();
}
$('squeeze').onclick=$('soft').onchange=resetTwist;
$('release').onclick=()=>{
 if(relax)return stopRelax();
 pause();time=tau;$('all').checked=true;
 $('release').textContent='Pause';
 function evolve(){
  const before=chain.energy();
  for(let j=0;j<36;j++)chain.step();
  draw();
  if(before-chain.energy()<1e-8){stopRelax();$('release').textContent='Settled'}
  else relax=requestAnimationFrame(evolve);
 }
 evolve();
};
function select(id){
 stopRelax();
 style=id;
 $('experiment').hidden=id!=='elastic';
 if(id==='elastic'){pause();time=tau;$('all').checked=true;resetTwist()}
 for(const k of ['bishop','frenet','material','elastic','off'])$(k).setAttribute('aria-pressed',id===k);
 $('twistLabel').hidden=id!=='material';
 $('frameInfo').textContent='Mint stays at twelve. Coral follows the bend.'+(style==='material'||style==='elastic'?' Violet tracks the paint.':'');
 draw();
}
for(const k of ['bishop','frenet','material','elastic','off'])$(k).onclick=()=>select(k);
$('twist').oninput=()=>{$('twistVal').value=$('twist').value+'°';draw()};
$('twistVal').value='45°';
$('play').onclick=$('motorPlay').onclick=$('framePlay').onclick=play;
$('match').onclick=()=>{$('resonance').click();select('bishop');$('instruments').scrollIntoView({block:'center'})};
$('lock').onclick=()=>$('rotating').click();
$('motorTime').oninput=()=>{$('time').value=$('motorTime').value;$('time').oninput()};
$('restart').onclick=()=>{pause();time=0;play()};
$('reset').onclick=()=>{reset();draw()};
$('time').oninput=()=>{time=+$('time').value*tau/1000;pause();draw()};
$('cross').onclick=()=>{time=seams.find(u=>u>time+1e-6)??seams[0];pause();draw()};
$('all').onchange=draw;
for(const id of ['a','b','laps'])$(id).oninput=()=>{setup();pause()};
for(const [id,a,b] of [['outside',0,0],['rotating',58,58],['resonance',90,90],['different',58,-27]])$(id).onclick=()=>{
 $('a').value=a;$('b').value=b;setup();
};
for(const key of ['balls','fibers','base']){
 const el=$(key);let drag;
 el.onpointerdown=e=>{drag=e;el.setPointerCapture(e.pointerId)};
 el.onlostpointercapture=()=>drag=null;
 el.onpointermove=e=>{
  if(!drag)return;
  cams[key][0]+=(e.clientX-drag.clientX)*.011;cams[key][1]+=(e.clientY-drag.clientY)*.011;
  drag=e;draw();
 };
}
$('fibers').addEventListener('wheel',e=>{
 e.preventDefault();cams.fibers[2]=Math.max(.12,Math.min(4,cams.fibers[2]*Math.exp(-.001*e.deltaY)));draw();
},{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
setup();select(location.hash==='#twist-lab'?'elastic':style);
new ResizeObserver(draw).observe($('views'));
