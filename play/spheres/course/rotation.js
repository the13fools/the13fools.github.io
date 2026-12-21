'use strict';
const $=id=>document.getElementById(id);
const {sin,cos,PI}=Math,rad=PI/180;
const worlds=['flat','globe','three'];
let mode=0,raf=0,then=0,yaw=.54,pitch=.46;
const norm=v=>Math.hypot(...v);
const scale=(v,k)=>v.map(x=>x*k);
const add=(v,b,k=1)=>v.map((x,i)=>x+k*b[i]);
function rotate([x,y,z,w],a,b){
 return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z*cos(b)-w*sin(b),z*sin(b)+w*cos(b)];
}
function flightModel(mode,a,b,h){
 const rate=mode?PI/2:1;
 function path(u,rider){
  const d=mode?sin(rate*u):u;
  const p=[d*cos(h),d*sin(h),0,mode?cos(rate*u):0];
  return rider?rotate(p,-a*u,-b*u):p;
 }
 function vectors(t){
  const q=path(t,true),d=mode?rate*cos(rate*t):1;
  const A=([x,y,z,w])=>[-a*y,a*x,-b*w,b*z];
  const velocity=add(rotate([d*cos(h),d*sin(h),0,mode?-rate*sin(rate*t):0],-a*t,-b*t),A(q),-1);
  const tangent=v=>mode?add(v,q,-v.reduce((s,x,i)=>s+x*q[i],0)):v;
  return [velocity,tangent(scale(A(velocity),-2)),tangent(scale(A(A(q)),-1))];
 }
 return {path,vectors};
}
function draw(){
 const t=+$('flight').value/1000,a=+$('spin').value*rad,h=+$('heading').value*rad;
 const three=mode===2,b=three?+$('spin2').value*rad:0;
 if(three)$('continue').href='frames.html?'+new URLSearchParams({a:$('spin').value,b:$('spin2').value,h:$('heading').value,time:Math.round(250*t)});
 const {path,vectors}=flightModel(mode,a,b,h),arrows=vectors(t);
 for(const [id,value] of [['single',0],['equal',145],['unequal',65]]){
  $(id).setAttribute('aria-pressed',+$('spin').value===145&&+$('spin2').value===value);
 }
 $('angle').value=$('spin').value+'°';$('angle2').value=$('spin2').value+'°';
 $('bearing').value=$('heading').value+'°';$('elapsed').value=Math.round(100*t)+'%';
 $('left').textContent=['Straight line · center to rim','Great circle · pole to equator','Great circle · fixed in space'][mode];
 $('right').textContent=three?'xy '+Math.round(a*t/rad)+'° · zw '+Math.round(b*t/rad)+'°':'Ground turns '+Math.round(Math.abs(a*t/rad))+'° '+(a>0?'↺':a<0?'↻':'');
 $('note').textContent=['Slide back to 0% and reverse spin. The initial velocity stays the same while the Coriolis arrow flips.','Play to the equator. Watch the tangent Coriolis term shrink to zero as the glider gets there.','Compare One spin and Equal spins at the same flight time. The gold glider follows exactly the same outside path. Watch the rider’s w coordinate change.'][mode];
 $('read').textContent=(!a&&!b)?'Both observers agree. With the ground still, both apparent accelerations vanish.':
 three&&Math.abs(a)===Math.abs(b)?'Equal spin magnitudes. All the apparent acceleration tangent to S³ comes from Coriolis. The centrifugal contribution along S³ is zero throughout the flight.':
 mode?'Only acceleration along the sphere is shown. The inward acceleration that keeps the glider on its great circle is normal to the surface.':'The disk turns at a constant rate. Change a slider to recalculate the entire flight with a different launch or spin.';
 arrows.forEach((v,i)=>$(['v','c','f'][i]).value=norm(v).toFixed(2));
 for(const rider of [false,true]){
  const c=$(rider?'rider':'fixed').getContext('2d');
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,936,720);
  c.translate(468,360);c.scale(290,-290);
  const ground=rider?0:a*t;
  function project([x,y,z,w]){
   if(!mode)return [x,y,0];
   if(!three)return [x,y*cos(.52)+w*sin(.52),w*cos(.52)-y*sin(.52)];
   const u=x*sin(yaw)+y*cos(yaw);
   return [x*cos(yaw)-y*sin(yaw),z*cos(pitch)+u*sin(pitch),z*sin(pitch)-u*cos(pitch)];
  }
  function line(f,color,width,back=false){
   c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';
   c.beginPath();let pen=false;
   for(let i=0;i<=128;i++){
    const [x,y,z]=f(i/128);
    if(back!==null&&(z<-.00001)!==back){pen=false;continue}
    if(pen)c.lineTo(x,y);else c.moveTo(x,y);
    pen=true;
   }
   c.stroke();
  }
  function disk(x,y,r,fill){
   c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }
  const g=c.createRadialGradient(-.36,.45,0,0,0,1);
  g.addColorStop(0,three?'#215065':'#36787e');g.addColorStop(1,mode?'#0b2435':'#1d4858');
  disk(0,0,1,g);
  line(u=>[cos(2*PI*u),sin(2*PI*u),0],'#85c3cd',.006);
  if(three){
   // The wire ball marks the projection limit. The internal grid belongs to the world.
   for(let k=-2;k<=2;k++){
    const z=k*.36,r=Math.sqrt(1-z*z);
    line(u=>project([r*cos(2*PI*u),r*sin(2*PI*u),z,0]),'#8ecace40',.004);
   }
   for(let k=0;k<8;k++){
    const angle=k*PI/4;
    const spoke=u=>project(rotate([sin(u)*cos(angle),sin(u)*sin(angle),0,cos(u)],ground,rider?0:b*t));
    line(u=>spoke(PI*u/2),'#76cfd494',.006,null);
    if(!k)line(u=>spoke(PI*u/2),'#ff896e',.019,null);
   }
   for(let k=1;k<=3;k++){
    const d=sin(k*PI/8);
    line(u=>project(rotate([d*cos(2*PI*u),d*sin(2*PI*u),0,cos(k*PI/8)],ground,rider?0:b*t)),'#8ce2d684',.005,null);
   }
   const [sx,sy]=project(rotate([0,0,0,1],ground,rider?0:b*t));
   c.beginPath();c.arc(sx,sy,.055,0,2*PI);c.strokeStyle='#ffffff';c.lineWidth=.01;c.stroke();
   const meter=$('w'+Number(rider)),w=path(t,rider)[3];
   meter.style.setProperty('--mark',50*(w+1)+'%');
   meter.innerHTML='<i>−1</i>w = '+w.toFixed(3)+'<i>+1</i>';
  }else{
   const point=(r,v)=>project([cos(v)*(mode?sin(r*PI/2):r),sin(v)*(mode?sin(r*PI/2):r),0,mode?cos(r*PI/2):0]);
   const end=mode?2:1;
   for(let i=1;i<end*6;i++)line(u=>point(i/6,2*PI*u),'#78bbc088',.005);
   for(let i=0;i<16;i++)line(u=>point(end*u,ground+i*PI/8),'#83c5cf88',.005);
   line(u=>point(u,ground),'#ff886e',.022);
  }
  const flight=u=>project(path(u,rider));
  if(!three)line(u=>flight(u*t),'#ffcf6870',.014,true);
  line(u=>flight(u*t),'#071e2c',.035,three?null:false);
  line(u=>flight(u*t),'#ffdb7a',.018,three?null:false);
  for(let i=0;i<=t*12;i++){
   const [x,y,z]=flight(i/12);disk(x,y,.017,!three&&z<0?'#ffdb7a66':'#fff2c2');
  }
  const [x,y,z]=flight(t);
  if(rider)arrows.forEach((v,i)=>{
   if(!$(['speed','cor','cent'][i]).checked||norm(v)<1e-8)return;
   const [dx,dy]=project(scale(v,1/norm(v)));
   const length=Math.hypot(dx,dy);
   if(length<.04)return;
   const size=Math.min(.33,(1.21-Math.abs(y))/Math.max(.001,Math.abs(dy)));
   c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
   c.strokeStyle=['#a2d4ff','#68f2b5','#fba7e8'][i];c.lineWidth=.019;
   const tip=length*size;
   c.beginPath();c.moveTo(0,0);c.lineTo(tip,0);c.lineTo(tip-.049,.034);c.moveTo(tip,0);c.lineTo(tip-.049,-.034);c.stroke();c.restore();
  });
  disk(x,y,.054,'#0c222e');disk(x,y,.039,!three&&z<0?'#967943':'#ffd056');
 }
}
function pause(){cancelAnimationFrame(raf);raf=0;$('go').textContent='Play'}
function play(){
 if(raf)return pause();
 if(+$('flight').value===1000)$('flight').value=0;
 then=performance.now()-6*+$('flight').value;
 $('go').textContent='Pause';
 function tick(now){
  $('flight').value=Math.round((now-then)/6);draw();
  if(+$('flight').value>=1000)pause();else raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
}
$('go').onclick=play;
$('reset').onclick=()=>{pause();$('flight').value=0;play()};
$('flight').oninput=()=>{pause();draw()};
$('spin').oninput=$('heading').oninput=draw;
const intro=$('intro').textContent;
function select(i){
 mode=i;
 for(const id of ['fixed','rider'])$(id).classList.toggle('rotatable',i===2);
 worlds.forEach((id,k)=>$(id).setAttribute('aria-pressed',i===k));
 for(const id of ['experiments','mapKey','long','w0','w1','second'])$(id).hidden=i!==2;
 $('intro').textContent=[intro,'Launch from the north pole along a great circle. The ground rotates underneath the glider. Compare the same flight in two frames.','A point on S³ has four coordinates. Now the ground can turn in two independent planes, xy and zw. Follow the gold glider while the coral spoke turns underneath it.'][i];
 draw();
}
worlds.forEach((id,i)=>$(id).onclick=()=>{
 select(i);history.replaceState(null,'',['#disk','#s2','#s3'][i]);
});
for(const id of ['speed','cor','cent','spin2'])$(id).oninput=draw;
$('reverse').onclick=()=>{
 if(!+$('spin').value&&(!mode||mode===1||!+$('spin2').value))$('spin').value=145;
 $('spin').value=-$('spin').value;
 if(mode===2)$('spin2').value=-$('spin2').value;draw();
};
$('still').onclick=()=>{$('spin').value=0;if(mode===2)$('spin2').value=0;draw()};
for(const [id,b] of [['single',0],['equal',145],['unequal',65]])$(id).onclick=()=>{
 $('spin').value=145;$('spin2').value=b;$('cent').checked=true;draw();
};
$('demo').onclick=()=>{pause();$('flight').value=500;$('three').click();$('equal').click();$('experiments').scrollIntoView()};
$('camera').onclick=()=>{yaw=.54;pitch=.46;draw()};
for(const canvas of [$('fixed'),$('rider')]){
 let drag;
 canvas.onpointerdown=e=>{if(mode===2){drag=e;canvas.setPointerCapture(e.pointerId)}};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onpointermove=e=>{
  if(!drag)return;
  yaw+=(e.clientX-drag.clientX)*.012;pitch=Math.max(-1.55,Math.min(1.55,pitch+(e.clientY-drag.clientY)*.012));drag=e;draw();
 };
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function route(){select(location.hash==='#s3'?2:location.hash==='#s2'?1:0)}
window.addEventListener('hashchange',route);
route();
