'use strict';
const $=id=>document.getElementById(id);
const signed=x=>(x<-.0005?'−':'+')+Math.abs(x).toFixed(3);
const pressed=(el,on)=>el.setAttribute('aria-pressed',on);
let frame=section(-.43,.55),phase=Math.asin(frame.v),running=true,previous=0,tab='round';
const mode=()=>$('mode').value;
// Ray cast the projected 3-ball and its central cut. The selected 2-sphere
// is drawn over the cut so its whole silhouette remains visible.
const shader=`
varying vec2 p;
uniform float R,r,side;
uniform bool cut,grid,mass,leaf,mark;
uniform vec2 dotPos;
uniform vec3 ax,ay,az;
float band(float d,float width){return 1.-smoothstep(width-.55,width+.55,abs(d));}
float line(float x){return band(abs(fract(x+.5)-.5)/max(fwidth(x),.00001),.55);}
float mesh(vec3 n){
 vec3 m=vec3(dot(n,ax),dot(n,ay),dot(n,az));
 return max(line(5.*m.y),line(atan(m.x,m.z)*2.54648)*smoothstep(.08,.24,length(m.xz)));
}
void main(){
 float d=length(p),px=fwidth(p.x),q=(R-d)/px;
 vec3 dark=vec3(.08,.17,.18),paper=vec3(.98,.976,.96);
 vec3 tint=side>0.?vec3(.97,.32,.08):vec3(.005,.46,.69);
 float dashed=smoothstep(-.4,.05,cos(atan(p.y,p.x)*84.));
 vec3 c=mix(paper,vec3(.62,.69,.65),.68*band((d-1.)/px,.68)*dashed);
 c=mix(c,tint,.48*band(q,.75)*dashed);
 float z=sqrt(max(0.,R*R-d*d));
 vec3 n=vec3(p,z)/max(.000001,R);
 vec3 sun=normalize(vec3(-.46,.74,.62));
 float light=.5+.5*dot(n,sun);
 vec3 coat=mix(tint*.42,mix(tint,vec3(1.),.74),light);
 if(grid)coat=mix(coat,dark,mesh(n)*.32);
 vec3 N=.66*ax+.23*ay+.715*az;
 float gap=-dot(p,N.xy),h=gap/((N.z<0.?-1.:1.)*max(.0001,abs(N.z)));
 float end=gap+abs(N.z)*z,near=z*N.z-gap;
 float visible=cut?clamp(.5+end/max(fwidth(end),px),0.,1.):1.;
 float face=cut&&N.z>0.?clamp(.5+near/max(fwidth(near),px),0.,1.):0.;
 float s=length(vec3(p,h)),ds=max(px,fwidth(s));
 float height=sqrt(max(0.,R*R-s*s));
 vec3 cap=mix(mix(tint,vec3(1.),.68),tint*.62,height/max(R,.00001));
 cap=mix(cap,vec3(1.),.49*line(height*10.));
 cap=mix(cap,dark,.74*band((s-R)/ds,1.15));
 if(leaf){
   float k=(s-r)/ds;
   cap=mix(cap,dark,band(k,2.1));
   cap=mix(cap,vec3(1.),band(k,1.));
 }
 if(mass)c=mix(c,mix(coat,cap,face),visible*clamp(q+.5,0.,1.));
 float f=(r-d)/px;
 vec3 m=vec3(p,sqrt(max(0.,r*r-d*d)))/max(.000001,r);
 float wire=mesh(m)*smoothstep(.03,.25,r);
 if(leaf){
   float l=.5+.5*dot(m,sun);
   vec3 ball=mix(tint*.46,tint+.28,l);
   vec3 inside=mass?mix(c,ball,.40):ball;
   inside+=pow(l,13.)*.2;
   if(grid)inside=mix(inside,vec3(1.),.76*wire);
   c=mix(c,inside,clamp(.5+f,0.,1.));
   c=mix(c,dark,band(f,1.9));c=mix(c,vec3(1.),band(f,.95));
 }
 if((leaf&&r<.016)||R<.016)c=mix(c,dark,band(d/px,3.4));
 if(mark){
  float b=length(p-dotPos)/px;
  c=mix(c,dark,band(b,8.));c=mix(c,vec3(1.),band(b,6.2));c=mix(c,vec3(1.,.79,.06),band(b,4.9));
 }
 gl_FragColor=vec4(c,1.);
}`;
class Half extends View{
  constructor(id,sign){
    super(id,false);this.sign=sign;
    const u=this.u={};
    for(const [key,value] of Object.entries({R:1,r:1,side:sign,cut:true,grid:true,mass:true,leaf:true,mark:false,dotPos:V(),ax:V(),ay:V(),az:V()}))u[key]={value};
    const plane=new THREE.BufferGeometry();
    plane.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],3));
    this.root.add(new THREE.Mesh(plane,new THREE.ShaderMaterial({uniforms:u,
      vertexShader:'varying vec2 p;void main(){p=position.xy*1.1;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}',
      fragmentShader:shader})));
    this.groups=[];this.onDrag=()=>$('spin').checked=false;
    this.resize();
  }
  turn(a,b){
    super.turn(a,b);
    const other=this===pos?neg:pos;
    other.q.copy(this.q);other.paint();
  }
  paint(){
    if(!this.u)return;
    const u=this.u;
    u.R.value=frame.R;u.r.value=frame.r;
    for(const key of ['mass','grid','cut'])u[key].value=$(key).checked;
    u.leaf.value=$('leaf').checked&&this.sign*frame.w>=0;
    u.mark.value=!!frame.xyz&&this.sign*frame.w>=0;
    if(frame.xyz)u.dotPos.value.fromArray(frame.xyz).applyQuaternion(this.q);
    u.ax.value.set(1,0,0).applyQuaternion(this.q);
    u.ay.value.set(0,1,0).applyQuaternion(this.q);
    u.az.value.set(0,0,1).applyQuaternion(this.q);
    super.paint();
  }
}
const pos=new Half('positive',1),neg=new Half('negative',-1);
const map=$('map'),g=map.getContext('2d');
function bounds(){
  const x=map.clientWidth/2,y=map.clientHeight/2;
  return {x,y,d:Math.min(x,y)*.854};
}
function plot(){
  const {x,y,d}=bounds(),scale=Math.min(2,devicePixelRatio||1);
  if(!x||!y)return;
  if(map.width!==Math.round(2*x*scale)||map.height!==Math.round(2*y*scale)){
    map.width=Math.round(2*x*scale);map.height=Math.round(2*y*scale);
  }
  g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,2*x,2*y);
  const circle=(a,b,r,fill,stroke,width=1)=>{
    g.beginPath();g.arc(a,b,r,0,tau);g.lineWidth=width;
    if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.stroke()}
  };
  const line=(a,b,c,e,color,width=1)=>{
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(a,b);g.lineTo(c,e);g.stroke()
  };
  const bg=g.createLinearGradient(0,y-d,0,y+d);
  bg.addColorStop(0,'#ffb379');bg.addColorStop(.49,'#fff2dd');bg.addColorStop(.51,'#e6f6ef');bg.addColorStop(1,'#81c7e3');
  circle(x,y,d,bg,'#718c88',1.3);
  for(let i=1;i<=9;i++)circle(x,y,Math.sqrt(1-i*i/100)*d,null,'#284e4a30');
  line(x-d,y,x+d,y,'#556f6a');line(x,y-d,x,y+d,'#556f6a');
  for(const k of [-.75,-.5,-.25,.25,.5,.75]){
    line(x+k*d,y-3,x+k*d,y+3,'#556f6a');line(x-3,y+k*d,x+3,y+k*d,'#556f6a');
  }
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#263f3e';g.font='italic 16px Georgia';
  for(const [txt,a,b] of [['v',x+d+12,y],['w',x,y-d-12],['−1',x-d-13,y],['−1',x,y+d+12]])g.fillText(txt,a,b);
  if(mode()==='orbit'){g.setLineDash([4,4]);circle(x,y,.8*d,null,'#795712',1.8);g.setLineDash([])}
  const a=x+d*frame.v,b=y-d*frame.w,h=d*frame.R;
  line(a,y-h,a,y+h,'#25433e',2.1);
  circle(a,y-h,4,'#e65c2b','#fff',1.3);circle(a,y+h,4,'#1683ad','#fff',1.3);
  line(a,y,a,b,'#007b6c',3.5);
  circle(a,b,8,'white','#213734',2);circle(a,b,5.7,frame.xyz?'#ffcf2f':'#00786f');
}
function draw(){
  for(const id of ['v','w','R','r'])$(id).textContent=id==='v'||id==='w'?signed(frame[id]):frame[id].toFixed(3);
  $('time').value=mode()==='orbit'?((phase/tau%1+1)%1):mode()==='outer'?frame.v:frame.t;
  pos.paint();neg.paint();plot();
}
function motion(){
  if(mode()==='orbit')frame=greatCircle(phase);
  else if(mode()==='outer')frame=section(Math.sin(phase),frame.t);
  else frame=section(frame.v,Math.sin(phase));
  draw();
}
function pause(stop){
  running=!stop;previous=0;
  $('play').textContent=running?'Ⅱ  Pause':'▶  Play';
}
function updateMode(){
  const orbit=mode()==='orbit',outer=mode()==='outer';
  $('time').min=orbit?'0':'-1';
  $('time').setAttribute('aria-label',orbit?'Great-circle phase':outer?'Fifth coordinate v':'Relative height w divided by R');
  $('ticks').innerHTML=(orbit?['0°','90°','180°','270°','360°']:['−1','−0.5',outer?'v = 0':'w/R = 0','+0.5','+1']).map(t=>'<span>'+t+'</span>').join('');
  $('hint').textContent=orbit?'The gold point follows a great circle in ℝ⁵ on S⁴. It changes balls each time w crosses zero.':outer?'Drag the height map to set v and w. Playback sweeps v with w/R held fixed. Drag either ball to rotate both.':'Playback holds v fixed and sweeps w through the selected 3-sphere. The leaf changes sides at the shared boundary.';
}
$('mode').onchange=()=>{
  if(mode()==='inner'&&frame.R<1e-8)frame=section(0,frame.t);
  phase=mode()==='orbit'?0:Math.asin(mode()==='outer'?frame.v:frame.t);
  updateMode();motion();pause(false);
};
function choose(v,t){
  pause(true);
  if(mode()==='orbit'){$('mode').value='outer';updateMode()}
  frame=section(v,t);phase=Math.asin(mode()==='outer'?v:t);draw();
}
function pick(e){
  const box=map.getBoundingClientRect(),{x,y,d}=bounds();
  const v=Math.max(-1,Math.min(1,(e.clientX-box.x-x)/d)),R=Math.sqrt(1-v*v);
  const t=R?Math.max(-1,Math.min(1,(y-e.clientY+box.y)/(d*R))):frame.t;
  choose(v,t);
}
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);pick(e)};
map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))pick(e)};
$('time').oninput=e=>{
  pause(true);phase=mode()==='orbit'?tau*Number(e.target.value):Math.asin(+e.target.value);
  motion();if(phase===tau)$('time').value=1;
};
for(const [key,v] of [['south',-1],['north',1],['equator',0]])$(key).onclick=()=>{
  $('mode').value='outer';updateMode();choose(v,frame.t)
};
$('play').onclick=()=>pause(running);
function home(){
  $('spin').checked=false;
  for(const half of [pos,neg])half.q.setFromEuler(new THREE.Euler(.28,.16,-.22));
  draw();
}
$('reset').onclick=home;
for(const key of ['cut','leaf','mass','grid'])$(key).onchange=()=>{
  $('cut').disabled=!$('mass').checked;draw();
};
document.addEventListener('keydown',e=>{
  if(tab==='round'&&e.code==='Space'&&!e.repeat&&!e.target.closest('a,input,select,summary,button')){
    e.preventDefault();pause(running);
  }
});
function tick(now){
  const dt=previous?Math.min(.1,(now-previous)/1000):0;previous=now;
  if(tab==='round'){
    if($('spin').checked){
      pos.q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,dt*.45,0))).normalize();neg.q.copy(pos.q);
    }
    if(running){phase+=dt*tau/20*Number($('speed').value);motion()}
    else if($('spin').checked)draw();
  }else if(tab==='assembly')moveMarkers(now);
  requestAnimationFrame(tick);
}
new ResizeObserver(plot).observe(map);
updateMode();pause(false);home();requestAnimationFrame(tick);
