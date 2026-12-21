(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {PI,sin,cos,hypot,atan2,sqrt,abs}=Math,T=2*PI,H=PI/4,S=Math.SQRT2;
const phi0=.84,theta0=.46,teal='#56edcc',rust='#ff9666',gold='#ffce60';
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const add=(a,b,k)=>a.map((x,i)=>x+b[i]*k);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=a=>a.map(x=>x/hypot(...a));
const rot=(a,b,t)=>a.map((x,i)=>x*cos(t)+b[i]*sin(t));
const point=(a,p,t)=>[sin(a)*cos(p),sin(a)*sin(p),cos(a)*cos(t),cos(a)*sin(t)];
const polar=P=>[atan2(hypot(P[0],P[1]),hypot(P[2],P[3])),atan2(P[1],P[0]),atan2(P[3],P[2])];
const sky=$('sky'),gl=sky.getContext('webgl2',{antialias:true,alpha:false});
function setup(){
 if(!gl){$('err').hidden=false;return ()=>{}}
 const program=gl.createProgram();
 function shader(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);
 }
 // Round-sphere perspective. A point = eye*cos(d) + tangent*sin(d).
 // Its three tangent components project onto the screen. Depth increases
 // with -cot(d), including beyond the equator of the observer.
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec4 X;
 layout(location=1) in vec2 uv;
 uniform vec4 eye,front,rightward,up;
 uniform vec2 scale;
 out vec2 grid;
 out vec4 local;
 void main(){
   float w=dot(X,eye),f=dot(X,front);
   vec2 xy=vec2(dot(X,rightward),dot(X,up));
   gl_Position=vec4(xy*scale,.989*f-.008*w,f);
   grid=uv;local=vec4(xy,f,w);
 }`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform vec3 hue;
 uniform bool wall,windows;
 in vec2 grid;
 in vec4 local;
 out vec4 outColor;
 float lineAt(vec2 p,float width){
   vec2 fw=max(fwidth(p),vec2(.0001));
   vec2 q=abs(fract(p+.5)-.5);
   vec2 edge=min(vec2(width),fw*1.6);
   vec2 v=(1.-smoothstep(edge,fw+edge,q))*(1.-smoothstep(vec2(.25),vec2(.6),fw));
   return max(v.x,v.y);
 }
 void main(){
   float d=atan(length(local.xyz),local.w);
   float major=lineAt(grid,wall?.033:.045);
   float small=lineAt(grid*4.,.013);
   float fine=lineAt(grid*12.,.006);
   vec3 n=normalize(cross(dFdx(local.xyz),dFdy(local.xyz)));
   float lighting=.46+.34*abs(dot(n,normalize(vec3(-.4,.7,.55))))+.15*cos(grid.x*.53);
   float band=abs(fract(grid.x+.5)-.5);
   float wire=max(major,small*.62);
   float halfWidth=min(.082,fwidth(grid.x)*6.0);
   float weave=1.-smoothstep(halfWidth,halfWidth+max(.00001,fwidth(grid.x)),band);
   if(wall && major<.32 && small<.46 && band>min(.048,fwidth(grid.x)*4.))discard;
   if(!wall && windows && wire<.43 && weave<.5)discard;
   vec3 col=hue*(lighting+.27*small+.14*fine)+major*.24;
   if(windows)col*=.65+.35*max(major,weave);
   if(wall)col=mix(vec3(.72,.41,.12),vec3(1.,.91,.52),major);
   float fade=exp(-d*(wall?.46:1.56));
   outColor=vec4(mix(vec3(.022,.074,.12),col,fade),1.);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(.022,.074,.12,1);
 const uniform=k=>gl.getUniformLocation(program,k),draws=[];
 function mesh(side,first,last,n,m){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   const data=[],indices=[];
   for(let i=0;i<=n;i++){
     const t=first+(last-first)*(first===0&&side!==2?(i/n)**2:i/n);
     const log=Math.log1p(t),a=side===2?H:Math.asin(sqrt(.5*log/(1+log)));
     for(let j=0;j<=m;j++){
       const b=j*T/m;
       const p=side===2?point(H,t,b):side===0?point(a,b,t-.7):point(2*H-a,t-.7,b);
       data.push(...p,(t-first)*12/T,12*j/m);
       if(i&&j){const k=i*(m+1)+j;indices.push(k-m-2,k-m-1,k,k-m-2,k,k-1)}
     }
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
   for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?2:4,gl.FLOAT,false,24,i*16)}
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
   draws.push({side,vao,count:indices.length});
 }
 mesh(2,0,T,144,144);
 for(const side of [0,1]){
   mesh(side,0,4*T,540,96);
   for(const i of [32,4096])mesh(side,i*T,(i+1)*T,120,96);
 }
 return (eye,front,right,up)=>{
   gl.viewport(0,0,sky.width,sky.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   for(const [key,v] of Object.entries({eye,front,rightward:right,up}))gl.uniform4fv(uniform(key),v);
   const f=Math.min(1.06,1.52*sky.width/sky.height);
   gl.uniform2f(uniform('scale'),f*sky.height/sky.width,f);
   gl.uniform1i(uniform('windows'),+$('open').checked);
   for(const {side,vao,count} of draws){
     if(side!==2&&!$('show').checked)continue;
     gl.uniform1i(uniform('wall'),+(side===2));
     gl.uniform3fv(uniform('hue'),side===0?[.06,.9,.77]:[1,.48,.26]);
     gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
   }
 };
}
const inside=setup();
let P,F,R,U,mode=0,u=0,direction=1,look=0,tilt=0,spin=.29,elev=.64,phi=phi0,theta=theta0;
let playing=false,raf=0,last=0;
const keys=new Set(),modes=[...$('modes').children];
function guide(){
 if(mode===2)return;
 const a=mode===1?H:u*2*H;
 phi=phi0+(mode===1?u*T:0);theta=theta0;
 P=point(a,phi,theta);
 const across=point(a+2*H,phi,theta),around=[-sin(phi),cos(phi),0,0];
 F=(mode===1?around:across).map(x=>x*direction);
 R=(mode===1?across:around).map(x=>x*direction*(mode===1?-1:1));
 U=[0,0,-sin(theta),cos(theta)];
}
function frame(){
 const horizontal=rot(F,R,look);
 return [rot(horizontal,U,tilt),rot(R,F,-look),rot(U,horizontal,-tilt)];
}
function fly(v,ds){
 if(!hypot(...v))return;
 const dir=unit(v),next=rot(P,dir,ds),tangent=rot(dir,P,-ds);
 const transport=b=>add(add(b,dir,-dot(b,dir)),tangent,dot(b,dir));
 P=unit(next);F=transport(F);R=transport(R);U=transport(U);
}
const degrees=a=>Math.round(a*360/T+360)%360+'°';
function locator(side,a,front){
 const box=$(side?'B':'A'),cv=box.querySelector('canvas'),g=cv.getContext('2d'),w=cv.clientWidth,h=cv.clientHeight;
 if(!w||!h)return;
 if(cv.width!==2*w||cv.height!==2*h){cv.width=2*w;cv.height=2*h}
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);
 const s=Math.min(w/5.94,h/(3.44*abs(sin(elev))+2.48));
 const short=side?theta:phi,long=side?phi:theta;
 const r=S*(side?cos(a):sin(a)),here=r<=1+1e-7;
 const projected=(l,b,d=1)=>{
   const q=1.72+d*cos(b),z=d*sin(b),x=q*cos(l+spin),y=q*sin(l+spin);
   return [w/2+s*x,h/2-s*(y*sin(elev)+z*cos(elev)),y*cos(elev)-z*sin(elev)];
 };
 const bars=[];
 function curve(f,n,col,l){
   let p=f(0);
   for(let j=1;j<=n;j++){const q=f(j/n);bars.push([p,q,col,l]);p=q}
 }
 for(let i=0;i<16;i++)curve(v=>projected(i*T/16,v*T),44,'#527382',.94);
 for(let i=0;i<8;i++)curve(v=>projected(v*T,i*T/8),80,'#527382',.94);
 curve(v=>projected(v*T,0,0),100,'#9ab3bb',1.6);
 curve(v=>projected(long,v*T),80,side?rust:teal,3);
 curve(v=>projected(v*T,short),100,side?teal:rust,3);
 const target=projected(long,short);
 if(!mode)bars.push([projected(long,short,0),target,'#ffce60',2.4]);
 strands(g,w,h,s,bars,[side,spin,elev,w,h,phi,theta,mode].join('/'));
 function circle(p,size,color,stroke){
   g.beginPath();g.arc(p[0],p[1],size,0,T);g.fillStyle=color;g.fill();g.lineWidth=1.7;g.strokeStyle=stroke;g.stroke();
 }
 circle(target,5,'#122337','#ffffff');
 if(here){
   const eye=projected(long,short,r);
   // Differential of the chart, including at the core where arg(disk) is undefined.
   const i=side?2:0,j=2-i;
   const dl=(P[j]*front[j+1]-P[j+1]*front[j])/(P[j]**2+P[j+1]**2);
   const X=(1.72+S*P[i])*dl,Y=S*front[i],Z=S*front[i+1];
   const dx=Y*cos(long+spin)-X*sin(long+spin),v=Y*sin(long+spin)+X*cos(long+spin);
   const dy=-v*sin(elev)-Z*cos(elev),len=hypot(dx,dy);
   if(len>.04){
     g.strokeStyle='white';g.lineWidth=2.6;g.lineCap='round';
     const angle=atan2(dy,dx),x=eye[0]+dx/len*25,y=eye[1]+dy/len*25;
     g.beginPath();g.moveTo(...eye.slice(0,2));g.lineTo(x,y);
     for(const t of [-.55,.55]){g.moveTo(x,y);g.lineTo(x-8*cos(angle+t),y-8*sin(angle+t))}
     g.stroke();
   }
   circle(eye,6.2,gold,'#071926');circle(eye,8,'transparent','#ffe4a0');
 }
 box.classList.toggle('active',here);
 box.querySelector('output').textContent=here?(abs(a-H)<1e-7?'Same point':'r = '+r.toFixed(3)):'';
 const labels=box.querySelectorAll('.coords span');
 labels[0].textContent='Short · '+(side?'θ ':'φ ')+degrees(short);
 labels[1].textContent='Long · '+(side?'φ ':'θ ')+degrees(long);
}
// Intersect the same sampled surfaces with the constant-angle arc between cores.
function section(a){
 const cv=$('slice'),w=cv.clientWidth,h=cv.clientHeight;
 if(w<1||h<1)return;
 if(cv.width!==2*w||cv.height!==2*h){cv.width=w*2;cv.height=h*2}
 const g=cv.getContext('2d');
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);
 const x=b=>10+(w-20)*b/(2*H),y=h/2;
 function tick(b,col,l,width){
   g.fillStyle=col;g.fillRect(x(b)-width/2,y-l,width,l*2);
 }
 g.fillStyle='#9bc6ca';g.fillRect(x(0),y-.5,w-20,1);
 for(const side of [0,1]){
   const color=side?rust:teal;
   tick(side*2*H,color,6,4);
   if(!$('show').checked)continue;
   const offset=((side?phi:theta)+.7+T)%T;
   for(const n of [0,1,2,3,32,4096]){
     const t=Math.log1p(n*T+offset),alpha=Math.asin(sqrt(.5*t/(1+t)));
     tick(side?2*H-alpha:alpha,color,9,2);
   }
 }
 tick(H,gold,13,3);
 g.beginPath();g.arc(x(a),y,5.5,0,T);g.fillStyle=gold;g.fill();g.strokeStyle='#0b1928';g.lineWidth=1.5;g.stroke();
}
function draw(){
 guide();
 const [front,right,up]=frame(),[a,p,t]=polar(P),seam=abs(a-H)<1e-7;
 if(mode===2){if(a>1e-7)phi=p;if(a<2*H-1e-7)theta=t}
 section(a);inside(P,front,right,up);locator(0,a,front);locator(1,a,front);
 $('inside').classList.toggle('crossing',seam);
 $('where').textContent=seam?'Shared torus':a<H?'A · Teal side':'B · Rust side';
 $('distance').textContent=seam?'On the boundary':abs(a-H).toFixed(3)+' rad to seam';
 $('dial').value=Math.round(u*2000);
 $('side').setAttribute('aria-pressed',String(look===PI/2&&tilt===0));
}
function controls(){
 modes.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode));
 $('play').textContent=playing?'Pause':mode===2?'Fly straight':mode===0&&u===.5?'Cross over':u===(direction===1?1:0)?'Replay':'Start flight';
 $('mark').hidden=mode===2;$('seam').hidden=mode!==0;
 $('labels').innerHTML=(mode===1?['0°','180°','360°']:['A core','Shared torus','B core']).map(x=>'<span>'+x+'</span>').join('');
 $('note').textContent=mode===0?(u===.5?
  'You’re on the same gold leaf in both maps. Teal is the short circle in A and the long circle in B. Try Look sideways to see both regions. Press Cross over to continue.':
  'The flight pauses at the shared torus. The white rings mark the same crossing in the two maps. The colored loops pass through it.'):
  mode===1?'Follow φ on the shared torus. The teal circle goes around a disk in A and around the core in B. The eye stays on both maps.':
  'Fly straight along a great circle or steer with the sky. The white rings mark the boundary point with the same two angles as your eye. Watch the gold dot change maps as you cross.';
}
function pause(){playing=false;cancelAnimationFrame(raf);raf=0;keys.clear();controls()}
function select(i){
 pause();
 if(i===2){[F,R,U]=frame()}
 mode=i;direction=1;look=tilt=0;u=0;controls();draw();
}
function tick(now){
 raf=0;
 const dt=clamp((now-last)*.001,0,.1)*Number($('speed').value);last=now;
 if(mode===2){
   const [f,r,b]=frame(),k=x=>Number(keys.has('Key'+x));
   const v=add(add(f.map(x=>x*(+playing+k('W')-k('S'))),r,k('D')-k('A')),b,k('R')-k('F'));
   fly(v,dt*.26);
 }else{
   const prev=u;
   u=clamp(u+dt*direction/(mode===0?16:21),0,1);
   if(!mode&&(prev-.5)*direction<0&&(u-.5)*direction>=0){u=.5;playing=false}
   if(u===1||u===0)playing=false;
   if(!playing)controls();
 }
 draw();if(playing||keys.size)raf=requestAnimationFrame(tick);
}
function wake(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
function toggle(){
 if(playing)return pause();
 if(mode!==2&&u===(direction===1?1:0))u=1-u;
 playing=true;controls();wake();
}
$('play').onclick=toggle;
modes.forEach((b,i)=>b.onclick=()=>select(i));
$('dial').oninput=()=>{pause();u=+$('dial').value/2000;controls();draw()};
$('seam').onclick=()=>{pause();u=.5;controls();draw()};
$('reverse').onclick=()=>{
 if(mode===2){const [f,r,b]=frame();F=f.map(x=>-x);R=r.map(x=>-x);U=b}
 direction*=-1;look=tilt=0;controls();draw();
};
$('reset').onclick=()=>{spin=.29;elev=.64;$('show').checked=$('open').checked=true;$('speed').value='1';select(0)};
$('ahead').onclick=()=>{look=tilt=0;draw()};
$('side').onclick=()=>{look=PI/2;tilt=0;draw()};
$('show').onchange=$('open').onchange=draw;
for(const cv of [sky,$('mapA'),$('mapB')]){
 let x,y;
 cv.onpointerdown=e=>{x=e.clientX;y=e.clientY;cv.setPointerCapture(e.pointerId)};
 cv.onpointermove=e=>{
   if(!cv.hasPointerCapture(e.pointerId))return;
   const dx=e.clientX-x,dy=e.clientY-y;x=e.clientX;y=e.clientY;
   if(cv===sky){look-=dx*.005;tilt=clamp(tilt+dy*.005,-1.55,1.55)}
   else{spin+=dx*.011;elev=clamp(elev+dy*.011,-1.55,1.55)}
   draw();
 };
}
function press(key){if(mode!==2)select(2);keys.add(key);wake()}
for(const b of $('keys').children){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return;
 if(e.code==='Space'&&(!e.target.closest('button')||e.target.closest('#modes')||e.target.id==='side'||e.target.id==='ahead')){e.preventDefault();if(!e.repeat)toggle()}
 if(/^Key[WASDRF]$/.test(e.code)){e.preventDefault();if(!e.repeat)press(e.code)}
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',pause);
$('expand').hidden=!$('deck').requestFullscreen;
$('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('deck').requestFullscreen();
document.addEventListener('fullscreenchange',()=>$('expand').textContent=document.fullscreenElement?'Shrink':'Expand');
function resize(){
 const w=sky.clientWidth,h=sky.clientHeight,d=Math.min(devicePixelRatio,1.75,sqrt(1250000/(w*h)));
 if(!w||!h)return;
 sky.width=Math.round(w*d);sky.height=Math.round(h*d);draw();
}
controls();resize();
const observer=new ResizeObserver(resize);
for(const cv of [sky,$('mapA'),$('mapB')])observer.observe(cv);
})();
