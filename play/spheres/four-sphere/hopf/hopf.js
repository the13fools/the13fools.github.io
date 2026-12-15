const $=id=>document.getElementById(id),T=THREE,pi=Math.PI,rad=pi/180;
const {sin,cos,sqrt}=Math, base=$('base'),view=$('view'),g=base.getContext('2d');
const renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true});
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,150);
cam.position.z=65;
scene.add(new T.HemisphereLight(0xffffff,0x7399bf,1.6));
for(const [x,y,z] of [[-3,5,4],[4,2,-3]]){
 const l=new T.DirectionalLight(0xffffff,2.2);l.position.set(x,y,z);scene.add(l);
}
const world=new T.Group();scene.add(world);
const unit=new T.CatmullRomCurve3(Array.from({length:88},(_,i)=>new T.Vector3(cos(i*pi/44),sin(i*pi/44),0)),true);
const thick=new T.TubeGeometry(unit,144,.032,12,true),thin=new T.TubeGeometry(unit,144,.012,8,true);
const material=color=>new T.MeshStandardMaterial({color,roughness:.32,metalness:.12});
const loops=Array.from({length:28},(_,i)=>{
 const group=new T.Group(),color=i===0?'#ffbf43':i===14?'#ff7874':'hsl('+Math.round(164+119*i/28)+',82%,65%)';
 const ring=new T.Mesh(i===0||i===14?thick:thin,material(color));
 group.add(ring);world.add(group);return {group,ring,color};
});
const bead=new T.Mesh(new T.SphereGeometry(.065,24,18),material(0xffffff));world.add(bead);
const pole=new T.Mesh(new T.SphereGeometry(.055,24,18),material(0xffcd61));scene.add(pole);
let count=28,four=false,playing=false,phase=0, rx=-.57,ry=.12,globe,drag,time=0;
function plot(){
 const W=base.width,H=base.height,R=Math.min(W,H)*.37,X=W/2,Y=H/2;
 const lat=+$('lat').value*rad,lon=+$('lon').value*rad;
 const tilt=.32;
 globe={R,X,Y,tilt};
 const point=(l,p)=>{
   const z=cos(l)*cos(p);
   return [X+R*cos(l)*sin(p),Y-R*(sin(l)*cos(tilt)-z*sin(tilt)),z*cos(tilt)+sin(l)*sin(tilt)];
 };
 g.clearRect(0,0,W,H);
 function dot(x,y,r,c,edge){
  g.beginPath();g.arc(x,y,r,0,2*pi);g.fillStyle=c;g.fill();
  if(edge){g.strokeStyle=edge;g.lineWidth=R*.012;g.stroke()}
 }
 const glow=g.createRadialGradient(X-R*.37,Y-R*.45,0,X,Y,R);
 glow.addColorStop(0,'#418897');glow.addColorStop(1,'#102f43');
 dot(X,Y,R,glow,'#85b6bf');
 function line(fn,c,width=1){
  g.beginPath();let visible=false;
  for(let i=0;i<=180;i++){
   const [x,y,z]=fn(i/180);
   if(z>=0){if(visible)g.lineTo(x,y);else g.moveTo(x,y)}
   visible=z>=0;
  }
  g.strokeStyle=c;g.lineWidth=width;g.stroke();
 }
 for(let i=-6;i<6;i++){
   line(t=>point((t-.5)*pi,i*pi/6),'#a6e2ed50');
   if(Math.abs(i)<3)line(t=>point(i*pi/6,2*pi*t),'#a6e2ed50');
 }
 if(count===28)line(t=>point(lat,2*pi*t),'#cde8ff98',2);
 for(let i=27;i>=0;i--){
  const {group,color}=loops[i];if(!group.visible)continue;
  const [x,y,z]=point(lat,lon+i*pi/14);
  g.globalAlpha=z<0?.55:1;
  dot(x,y,R*(i===0?.061:i===14?.05:.031),color,z<0?'#fff':'#0c2631');
  g.globalAlpha=1;
 }
 $('angle').textContent=$('lon').value+'°';
 $('deg').textContent=$('lat').value+'°';
 $('caption').textContent=heightRadius()===0?'S⁴ · One point at the pole':(four?'S³ slice':'S³')+' · '+(count===1?'One circle':count===2?'A Hopf link':'28 circles on a torus');
}
function heightRadius(){return four?sqrt(Math.max(0,1-$('height').value**2)):1}
function render(){
 const a=(90-$('lat').value)*rad/2,A=cos(a),B=sin(a),r=heightRadius();
 const aspect=view.width/view.height,extent=(1+B)/A;
 const size=extent*1.14/Math.min(1,aspect);
 cam.left=-size*aspect;cam.right=size*aspect;cam.top=size;cam.bottom=-size;cam.updateProjectionMatrix();
 world.rotation.set(rx,ry,0,'YXZ');world.scale.setScalar(r);
 world.visible=r>0;pole.visible=!r;pole.scale.setScalar(extent);
 // Stereographic projection from Im z₂ = 1. Each ring has radius sec α
 // and center (0,tan α,0) before rotating around z by −φ.
 loops.forEach(({group,ring},i)=>{
  group.visible=count===28||i===0||(count===2&&i===14);
  group.rotation.z=-$('lon').value*rad-i*pi/14;
  ring.position.y=B/A;ring.rotation.y=-a;ring.scale.setScalar(1/A);
 });
 bead.position.set(cos(phase), (sin(phase)+B)/A, B/A*cos(phase)).applyAxisAngle(new T.Vector3(0,0,1),loops[0].group.rotation.z);
 bead.scale.setScalar(1/A);
 renderer.render(scene,cam);
}
function update(){
 $('radius').textContent='h = '+Number($('height').value).toFixed(2)+'   radius = '+heightRadius().toFixed(2);
 render();plot();
}
function resize(){
 if(!view.clientWidth)return;
 for(const c of [view,base]){
  const d=Math.min(2,devicePixelRatio),w=Math.round(c.clientWidth*d),h=Math.round(c.clientHeight*d);
  if(c===view)renderer.setSize(w,h,false);else{c.width=w;c.height=h}
 }
 update();
}
function mode(flag){
 four=flag;$('heightBox').hidden=!flag;

 // Chapter text lives in steps.js.
 $('motion').value=flag?'stack':'bead';
 update();
}
function choose(n){
 count=n;
 for(const [i,id] of ['one','two','many'].entries())$(id).setAttribute('aria-pressed',n===[1,2,28][i]);
 update();
}
let last,frame,stackStart=true;
function play(on){
 playing=on;cancelAnimationFrame(frame);$('play').textContent=on?'Pause':'Play';
 if(!on)return;
 const m=$('motion').value;

 if(m==='stack'&&stackStart){time=-pi/2;stackStart=false}
 if(m==='sweep')time=Math.asin((+$('lat').value-7.5)/72.5);
 last=performance.now();
 function tick(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(m==='stack'||m==='sweep'){
   time+=dt*.42;
   if(m==='stack'){
    // Pause at both collapsed slices for half a second each.
    const span=pi+.21,cycle=(time+pi/2)%(2*span);
    const arc=cycle<span?Math.min(pi,cycle):pi-Math.min(pi,cycle-span);
    $('height').value=-cos(arc);
   }else $('lat').value=7.5+72.5*sin(time);
   update();
  }else{if(m==='spin')ry+=dt*.42;else phase+=dt*1.2;render()}
  frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}
$('play').onclick=()=>play(!playing);
$('motion').onchange=()=>{const on=playing;play(false);if($('motion').value==='stack'){if(!four)chapter(3);$('motion').value='stack';stackStart=true}play(on)};
$('one').onclick=()=>choose(1);$('two').onclick=()=>choose(2);$('many').onclick=()=>choose(28);
for(const id of ['height','lon','lat'])$(id).oninput=()=>{play(false);if(id==='height'){stackStart=false;time=Math.asin(+$('height').value)}update()};
$('reset').onclick=()=>{play(false);stackStart=true; rx=-.57;ry=.12;phase=0;$('height').value=0;$('lat').value=18;$('lon').value=26;update()};
function pick(e){
 const {R,X,Y,tilt}=drag,rect=base.getBoundingClientRect();
 let x=((e.clientX-rect.left)*base.width/rect.width-X)/R,y=(Y-(e.clientY-rect.top)*base.height/rect.height)/R;
 const d=Math.max(1,Math.hypot(x,y));x/=d;y/=d;
 const z=sqrt(Math.max(0,1-x*x-y*y));
 $('lat').value=Math.asin(Math.min(1,Math.max(-1,y*cos(tilt)+z*sin(tilt))))/rad;
 $('lon').value=Math.atan2(x,z*cos(tilt)-y*sin(tilt))/rad;update();
}
base.onpointerdown=e=>{play(false);base.setPointerCapture(e.pointerId);drag=globe;pick(e)};
base.onpointermove=e=>{if(base.hasPointerCapture(e.pointerId))pick(e)};
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,rx,ry}};
view.onpointermove=e=>{if(view.hasPointerCapture(e.pointerId)){rx=drag.rx+(e.clientY-drag.y)*.01;ry=drag.ry+(e.clientX-drag.x)*.01;render()}};
document.onvisibilitychange=()=>{if(document.hidden)play(false)};
new ResizeObserver(resize).observe(view);