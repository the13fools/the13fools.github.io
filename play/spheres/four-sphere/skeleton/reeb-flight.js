(()=>{
'use strict';
const $=id=>document.getElementById(id),T=THREE,V=T.Vector3;
const {sin,cos,atan2,sqrt,PI,hypot,exp,log1p}=Math,tau=2*PI,R=1.72,start=-.7;
const palette=['#48ebce','#ff9962','#b89aff'],gold='#ffcd64',wall='#557587';
const radius=t=>sqrt(log1p(t)/(1+log1p(t)));
const pos=(a,r=0,b=PI/2)=>new V((R+r*cos(b))*cos(a),(R+r*cos(b))*sin(a),r*sin(b));
const mod=x=>(x%tau+tau)%tau;
const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
const leaf=(i,t,b)=>pos(start+i*tau/3+t,radius(t),b);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(78,1,.009,12),sky=$('sky'),map=$('torusMap');
scene.background=new T.Color(0x051423);
let renderer;
try{renderer=new T.WebGLRenderer({canvas:sky,antialias:true})}catch(e){$('error').hidden=false}
const vs=`
 varying vec3 point,normalEye;
 varying vec2 coord;
 void main(){
   coord=uv;normalEye=normalMatrix*normal;
   vec4 p=modelViewMatrix*vec4(position,1.);
   point=p.xyz;gl_Position=projectionMatrix*p;
 }`;
const fs=`
 varying vec3 point,normalEye;
 varying vec2 coord;
 uniform vec3 hue;
 uniform float shell,zoom;
 float rule(float x){
   float w=max(fwidth(x),.0001);
   return (1.-smoothstep(.001,.001+w*1.35,abs(fract(x+.5)-.5)))*(1.-smoothstep(.15,.55,w));
 }
 void main(){
   vec3 n=normalize(normalEye);
   float d=length(point),face=abs(dot(n,normalize(point)));
   float l=.44+.48*abs(dot(n,normalize(vec3(.36,.72,.6))))+.13*face;
   float grid=max(.5*rule(coord.y),rule(coord.x));
   float band=rule(coord.x/12.);
   float fine=max(rule(coord.x*12.),rule(coord.y*5.));
   float closeGrid=max(rule(coord.x*64.),rule(coord.y*24.));
   vec3 col=hue*(l+.14*cos(coord.x*.52))+.10*pow(1.-face,3.);
   col*=.72+.28*smoothstep(.0,.65,face);
   col+=hue*.23*fine+.09*hue*closeGrid;
   col=mix(col,hue+.38,grid*.48+band*.19);
   col=mix(col,vec3(.96,.87,.58),rule(coord.y-4.)*.25*(1.-shell)*(1.-smoothstep(.04,.1,abs(coord.y-4.))));
   gl_FragColor=vec4(mix(vec3(.016,.058,.105),col,exp(-d*zoom)),1.);
 }`;
// Parameterize by sqrt(winding) to resolve the disk center without a cusp.
function surface(i){
 const shell=i<0,N=shell?192:1152,M=112,vertices=[],uv=[],index=[];
 for(let j=0;j<=N;j++){
   const t=shell?tau*j/N:6*tau*(j/N)**2;
   for(let k=0;k<=M;k++){
     const b=tau*k/M,p=shell?pos(t,1,b):leaf(i,t,b);
     vertices.push(p.x,p.y,p.z);uv.push(12*t/tau,16*k/M);
     if(j&&k){const a=j*(M+1)+k;index.push(a-M-2,a-1,a,a-M-2,a,a-M-1)}
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals();
 const n=geo.attributes.normal;
 for(let j=0;j<=N;j++){
   const a=j*(M+1),b=a+M;
   const avg=new V().fromBufferAttribute(n,a).add(new V().fromBufferAttribute(n,b)).normalize();
   for(const k of [a,b])n.setXYZ(k,avg.x,avg.y,avg.z);
 }
 const hue=shell?[.1,.21,.28]:[[.055,.8,.71],[1,.46,.21],[.64,.48,1]][i];
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:T.DoubleSide,
    uniforms:{hue:{value:new V(...hue)},shell:{value:+shell},zoom:{value:1}}}));
 scene.add(mesh);return mesh;
}
const layers=[0,1,2].map(surface);surface(-1);
let mode=0,u=0,eye,front,yaw=0,pitch=0,lookX=0,lookY=0,history=[],mapYaw=.26,mapPitch=.82;
const origin=.36,length=4*tau,keys=new Set();
function guided(t){
 const w=mode===0?origin+t*length:t*tau;
 return mode===0?leaf(0,w,PI/2):pos(start+w);
}
function aim(){
 if(mode!==2){
   eye=guided(u);
   const dir=guided(u+.00001).sub(guided(u-.00001)).normalize();
   yaw=atan2(dir.y,dir.x);pitch=Math.asin(dir.z);
 }
 const y=yaw+lookX,p=cap(pitch+lookY,-1.55,1.55);
 front=new V(cos(y)*cos(p),sin(y)*cos(p),sin(p));
 camera.position.copy(eye);camera.up.set(0,0,1);camera.lookAt(eye.clone().add(front));
}
function line(g,a,b,color,width){
 g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function dot(g,a,color,r){
 g.beginPath();g.arc(a[0],a[1],r,0,tau);g.fillStyle=color;g.fill();g.lineWidth=1.5;g.strokeStyle='#0b1b2a';g.stroke();
}
function setup(cv){
 const w=cv.clientWidth,h=cv.clientHeight,g=cv.getContext('2d');
 if(cv.width!==2*w||cv.height!==2*h){cv.width=2*w;cv.height=2*h}
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);g.lineCap='round';return {w,h,g};
}
function locate(a){
 const {w,h,g}=setup(map),s=Math.min(w/5.95,h/(3.44*Math.abs(sin(mapPitch))+2.35));
 const P=({x,y,z})=>{
   const v=x*sin(mapYaw)+y*cos(mapYaw);
   return [w/2+s*(x*cos(mapYaw)-y*sin(mapYaw)),h/2-s*(v*sin(mapPitch)+z*cos(mapPitch)),v*cos(mapPitch)-z*sin(mapPitch)];
 };
 const bars=[];
 function path(f,n,color,width){
   let p=P(f(0));for(let j=1;j<=n;j++){const q=P(f(j/n));bars.push([p,q,color,width]);p=q}
 }
 for(let i=0;i<16;i++)path(v=>pos(i*tau/16,1,tau*v),52,wall,1);
 for(let i=0;i<6;i++)path(v=>pos(tau*v,1,i*tau/6),96,wall,1);
 path(v=>pos(tau*v),128,'#a3ccc7',1.8);
 for(let i=0;i<3;i++)if(layers[i].visible)path(v=>leaf(i,v*v*6*tau,PI/2),320,palette[i],i?1.2:1.7);
 path(v=>pos(a,1,tau*v),80,'#edfaff',2.3);
 if(mode===2){
   for(let i=1;i<history.length;i++)bars.push([P(history[i-1]),P(history[i]),gold,3]);
 }else path(v=>guided(v*u),Math.max(2,Math.ceil(u*380)),gold,3.4);
 strands(g,w,h,s,bars);
 const A=P(eye),B=P(eye.clone().addScaledVector(front,.64)),theta=atan2(B[1]-A[1],B[0]-A[0]);
 line(g,A,B,'#071821',5);line(g,A,B,'white',2.6);
 if(hypot(B[0]-A[0],B[1]-A[1])>6)
   for(const e of [-.53,.53])line(g,B,[B[0]-8*cos(theta+e),B[1]-8*sin(theta+e)],'white',2.6);
 dot(g,A,gold,6.4);
}
function section(a,x,z){
 const {w,h,g}=setup($('disk')),s=Math.min(w,h)*.46;
 function circle(r,c,l){
   g.beginPath();g.arc(w/2,h/2,s*r,0,tau);g.strokeStyle=c;g.lineWidth=l;g.stroke();
 }
 circle(1,'#c2dde5',1.4);
 for(let i=0;i<3;i++)if(layers[i].visible){
   let t=mod(a-start-i*tau/3);if(tau-t<1e-8)t=0;
   for(;t<6*tau+1e-7;t+=tau){
     if(t<1e-8)dot(g,[w/2,h/2],palette[i],3);
     else circle(radius(t),palette[i],t<tau?1.9:1);
   }
 }
 dot(g,[w/2+s*x,h/2-s*z],gold,4.8);
}
function draw(){
 aim();
 const a=atan2(eye.y,eye.x),x=hypot(eye.x,eye.y)-R,r=hypot(x,eye.z);
 // The transverse gap shrinks like dr/dθ. Resolve near sheets even at the outer turn.
 const slope=2*r*Math.exp(r*r/(1-r*r))/(1-r*r)**2;
 const gap=(tau/3)/Math.hypot(slope,1/(R+x));
 camera.near=Math.min(.006,gap*.095);
 camera.updateProjectionMatrix();
 for(const layer of layers)layer.material.uniforms.zoom.value=.75+.04/gap;
 if(renderer)renderer.render(scene,camera);
 locate(a);section(a,x,eye.z);
 const phase=mod(a-start-Math.expm1(r*r/(1-r*r)));
 const degrees=t=>Math.round(mod(t)*360/tau)%360+'°';
 $('stats').textContent='Core dist. '+r.toFixed(3)+'\nLongitude '+degrees(a-start)+'\nLeaf θ₀   '+degrees(phase);
 $('place').textContent=mode===2?(r>.879?'Flight limit · steer inward':'Free flight'):mode===0?
 'On A · '+(u*4).toFixed(2)+' turns':'On core · '+Math.round(u*360)+'°';
 $('progress').value=Math.round(u*10000);
 $('lap').textContent=mode===0&&u>0&&u<1?'Next turn':'One turn';
}
let running=false,raf=0,last=0;
const buttons=[...$('routes').children];
function controls(){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode));
 $('play').textContent=running?'Pause':mode===2?'Fly straight':u===1?'Replay':'Start flight';
 $('overlayPlay').textContent=$('play').textContent;
 $('progress').hidden=$('lap').hidden=mode===2;
 $('caption').textContent=[
 'Follow A. The leaf angle θ₀ stays at zero as the gold dot spirals toward the wall. Try one turn and compare the two disk radii.',
 'Stay on the core. At 120° you pass B, at 240° you pass C, and at 360° you return to A. Watch the leaf angle change.',
 'Steer by dragging the sky. The gold dot tracks your eye even behind the wire grid. At radius 0.88, turn toward the core to continue.'
 ][mode];
}
function pause(){
 running=false;keys.clear();cancelAnimationFrame(raf);raf=0;controls();
}
function choose(i){
 pause();
 if(i===2){history=[eye.clone()]}
 else {u=0;lookX=lookY=0}
 mode=i;controls();draw();
}
function tick(now){
 raf=0;
 const dt=cap((now-last)*.001,0,.1)*Number($('speed').value);last=now;
 if(mode===2){
   const k=key=>Number(keys.has('Key'+key));
   const y=yaw+lookX,right=new V(sin(y),-cos(y),0);
   const delta=front.clone().multiplyScalar(k('W')-k('S')+(running?1:0)).addScaledVector(right,k('D')-k('A'));
   delta.z+=k('R')-k('F');
   eye.addScaledVector(delta.normalize(),dt*.72);
   const center=pos(atan2(eye.y,eye.x)),off=eye.clone().sub(center);
   if(off.length()>.88){
     eye.copy(center).add(off.setLength(.88));
     if(running){running=false;controls()}
   }
   if(history.at(-1).distanceTo(eye)>.014)history.push(eye.clone());
   if(history.length>300)history.shift();
 }else{
   u=Math.min(1,u+dt/(mode===0?37:15));
   if(u===1){running=false;controls()}
 }
 draw();if(running||keys.size)raf=requestAnimationFrame(tick);
}
function wake(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
function toggle(){
 if(running)return pause();
 if(mode!==2&&u===1)u=0;
 running=true;controls();wake();
}
$('play').onclick=$('overlayPlay').onclick=toggle;
$('progress').oninput=()=>{pause();u=+$('progress').value/10000;controls();draw()};
$('lap').onclick=()=>{pause();u=mode===0?(u===1?.25:Math.min(1,u+.25)):1;controls();draw()};
buttons.forEach((b,i)=>b.onclick=()=>choose(i));
$('look').onclick=()=>{lookX=lookY=0;draw()};
$('home').onclick=()=>{mapYaw=.26;mapPitch=.82;draw()};
$('neighbors').onchange=()=>{
 const on=$('neighbors').checked;layers[1].visible=layers[2].visible=on;
 for(const b of [...$('legend').children].slice(1))b.hidden=!on;draw();
};
$('reset').onclick=()=>{
 $('neighbors').checked=true;$('speed').value='1';mapYaw=.26;mapPitch=.82;choose(0);$('neighbors').onchange();
};
function press(key){
 if(mode!==2)choose(2);
 keys.add(key);wake();
}
for(const b of $('keys').children){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT')return;
 if(e.code==='Space'&&(!e.target.closest('button')||e.target.closest('#routes'))){e.preventDefault();if(!e.repeat)toggle()}
 if(/^Key[WASDRF]$/.test(e.code)){e.preventDefault();if(!e.repeat)press(e.code)}
});
addEventListener('keyup',e=>keys.delete(e.code));
for(const cv of [sky,map]){
 let x,y;
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY};
 cv.onpointermove=e=>{
   if(!cv.hasPointerCapture(e.pointerId))return;
   const dx=e.clientX-x,dy=e.clientY-y;x=e.clientX;y=e.clientY;
   if(cv===sky){lookX-=dx*.005;lookY=cap(lookY+dy*.005,-1.55-pitch,1.55-pitch)}
   else{mapYaw+=dx*.011;mapPitch=cap(mapPitch+dy*.012,-1.55,1.55)}
   draw();
 };
}
$('expand').hidden=!$('deck').requestFullscreen;
$('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('deck').requestFullscreen();
document.addEventListener('fullscreenchange',()=>$('expand').textContent=document.fullscreenElement?'Shrink':'Expand');
addEventListener('blur',pause);
function resize(){
 const w=sky.clientWidth,h=sky.clientHeight;
 if(renderer){
   renderer.setPixelRatio(Math.min(1.75,devicePixelRatio,sqrt(1200000/(w*h))));
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 draw();
}
controls();resize();
const observer=new ResizeObserver(resize);observer.observe(sky);observer.observe(map);
})();
