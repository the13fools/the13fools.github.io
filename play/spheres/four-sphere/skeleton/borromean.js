(() => {
'use strict';
const $=id=>document.getElementById(id);
const {PI,cos,sin,abs,floor,hypot,round}=Math;
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const unit=i=>range(3,j=>+(i===j));
function xyz(i,x,y,z){const p=[];p[i]=x;p[(i+1)%3]=y;p[(i+2)%3]=z;return p}
const add=(u,v,t=1)=>u.map((x,j)=>x+t*v[j]);
const sub=(u,v)=>add(u,v,-1);
const scale=(u,t)=>u.map(x=>t*x);
const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
const norm=u=>scale(u,1/(hypot(...u)||1));
const coords=p=>p.map(x=>(abs(x)<.0005?0:x).toFixed(3)).join('  ');
const axis=i=>'XYZ'[i],colors=['#ff8756','#43e6c0','#bd98ff'];
// Cover coordinates are translated by (-1/2,-1/2,-1/2) relative to the notes.
// At face i a half-turn flips coordinates i and i+1. The axis is i+2.
const tile=p=>p.map(x=>floor(x+.5));
function orient(v,k){
 return v.map((x,i)=>(k[i]+k[(i+2)%3])%2?-x:x);
}
function fold(p,k=tile(p)){return orient(sub(p,k),k)}
function boundary(p,d){
 const k=tile(p);
 let t=Infinity,i=-1;
 d.forEach((v,j)=>{
   if(abs(v)<1e-10)return;
   const s=(k[j]+Math.sign(v)*.5-p[j])/v;
   if(s<t){t=s;i=j}
 });
 const hit=add(p,d,t),other=k.slice();
 other[i]+=Math.sign(d[i]);
 return {t,i,hit,from:fold(hit,k),to:fold(hit,other)};
}
function orbitAt(i,phi,along=false){
 if(along)return {eye:xyz(i,phi/PI,.29,0),front:unit(i),up:unit((i+2)%3)};
 return {eye:xyz(i,0,.5-.21*cos(phi),.21*sin(phi)),front:unit(i),up:unit((i+2)%3)};
}
const sky=$('view'),map=$('locator'),ctx=map.getContext('2d');
const T=window.THREE;
let renderer;
try{renderer=new T.WebGLRenderer({canvas:sky,antialias:true,alpha:false})}
catch(e){$('err').hidden=false;$('err').textContent='WebGL 2 is needed for the flight. The locator below still works.'}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(74,1,.002,26);
scene.background=new T.Color(0x061320);
const objects=[[],[],[]];
const vs=`
varying vec3 viewPoint;
varying vec3 n;
varying float along;
void main(){
 vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
 viewPoint=v.xyz;
 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
 along=position.y;
 gl_Position=projectionMatrix*v;
}`;
const fs=`
uniform vec3 hue;
uniform float glow;
varying vec3 viewPoint;
varying vec3 n;
varying float along;
void main(){
 float dist=length(viewPoint);
 float face=abs(dot(normalize(n),normalize(viewPoint)));
 float fog=exp(-.57*dist);
 float ticks=abs(fract(along*8.+.5)-.5);
 float thin=1.-smoothstep(.022,.035+min(.2,fwidth(ticks)),ticks);
 float bands=1.-smoothstep(.006,.011+min(.03,fwidth(along)),abs(fract(along+.5)-.5));
 float intensity=.5+.58*face;
 vec3 lit=hue*intensity+vec3(.38)*pow(face,7.)+mix(hue,vec3(1.),.35)*(.38*thin+.91*bands);
 if(glow>.5){
   float radius=sqrt(max(.0,1.-face*face));
   gl_FragColor=vec4(hue,exp(-radius*4.6)*.78*fog);
 }else{
   gl_FragColor=vec4(mix(vec3(.024,.074,.126),lit,fog),1.);
 }
}`;
const palette=[[1.,.32,.12],[.04,.91,.71],[.63,.39,1.]];
// Each instance is a lift, not a separate component of the link.
const radius=7,block=new T.Group();
scene.add(block);
for(let i=0;i<3;i++){
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...unit(i)));
 for(const halo of [0,1]){
   const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,
     uniforms:{hue:{value:new T.Vector3(...palette[i])},glow:{value:halo}},
     transparent:!!halo,depthWrite:!halo,side:halo?T.BackSide:T.DoubleSide,
     blending:halo?T.AdditiveBlending:T.NormalBlending});
   const r=halo?.062:.011;
   const mesh=new T.InstancedMesh(new T.CylinderGeometry(r,r,20,halo?10:22,1,true),mat,(2*radius+1)**2);
   let index=0;
   for(let j=-radius;j<=radius;j++)for(let k=-radius;k<=radius;k++){
     const matrix=new T.Matrix4().makeRotationFromQuaternion(q);
     matrix.setPosition(...xyz(i,0,j+.5,k));mesh.setMatrixAt(index++,matrix);
   }
   objects[i].push(mesh);block.add(mesh);
 }
}
const grid=[];
for(let i=0;i<3;i++)for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++)
 for(const u of [-5,5])grid.push(...xyz(i,u,j+.5,k+.5));
const edges=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(grid,3)),
 new T.LineBasicMaterial({color:0x7294a7,transparent:true,opacity:.27,depthWrite:false}));
block.add(edges);
scene.fog=new T.FogExp2(0x061320,.39);
// Repeat a deterministic dust pattern using the inverse of each cube chart.
let seed=825;
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const dust=range(28,()=>range(3,()=>rnd()-.5)),stars=[];
const skyDust=new T.Group();scene.add(skyDust);
for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++){
 const cell=[i,j,k];for(const v of dust)stars.push(...add(cell,orient(v,cell)));
}
skyDust.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),
 new T.PointsMaterial({color:0xbad9ea,size:.003,transparent:true,opacity:.69,depthWrite:false})));
let eye,front,up,chosen=0,unfold=false,yaw=.61,pitch=.52,trail=[],historyCount=0,mode='still',guided=false,phi=0;
let width,height,last=0,raf=0,along=false;
const keys=new Set();
function aim(f,u){
 front=norm(f);
 up=norm(cross(cross(front,u),front));
}
function point(p){
 const prev=tile(eye),next=tile(p);
 historyCount+=next.reduce((sum,v,j)=>sum+abs(v-prev[j]),0);eye=p;
 if(!trail.length||hypot(...sub(p,trail.at(-1)))>.009)trail.push([...p]);
 if(trail.length>410)trail.shift();
}
function drawMap(){
 const g=ctx,w=width,h=height,k=tile(eye);
 const base=unfold?eye:[0,0,0];
 const ratio=Math.min(w,h)*(unfold?.244:.526);
 const P=p=>{
   const [x,y,z]=sub(p,base),v=x*sin(yaw)+y*cos(yaw);
   return [w/2+ratio*(x*cos(yaw)-y*sin(yaw)),h/2-ratio*(v*sin(pitch)+z*cos(pitch)),v*cos(pitch)-z*sin(pitch)];
 };
 const line=(a,b,col,lw=1,dash=[])=>{
   g.beginPath();g.setLineDash(dash);g.moveTo(...a.slice(0,2));g.lineTo(...b.slice(0,2));g.strokeStyle=col;g.lineWidth=lw;g.stroke();g.setLineDash([]);
 };
 function dot(v,r,col){
   g.beginPath();g.arc(v[0],v[1],r,0,2*PI);g.fillStyle=col;g.fill();g.lineWidth=1.5;g.strokeStyle='#0a202c';g.stroke();
 }
 const bars=[];
 function cube(c,dim){
   for(let i=0;i<3;i++){
     for(const a of [-.5,.5])for(const b of [-.5,.5])
       bars.push([P(add(c,xyz(i,-.5,a,b))),P(add(c,xyz(i,.5,a,b))),dim?'#65939c42':'#a2c5ceac',dim?.85:1.4]);
     if($('solo').checked&&i!==chosen)continue;
     for(const s of [-.5,.5]){
       const a=P(add(c,xyz(i,-.5,s,0))),b=P(add(c,xyz(i,.5,s,0)));
       bars.push([a,b,dim?colors[i]+'6b':colors[i],dim?1.6:3.6]);
       if(!dim)for(const p of [a,b])bars.push([p,p,colors[i],6]);
     }
   }
 }
 g.clearRect(0,0,w,h);g.lineCap='round';g.lineJoin='round';
 if(unfold)for(let i=0;i<3;i++)for(const s of [-1,1])cube(add(k,unit(i),s),true);
 cube(unfold?k:[0,0,0],false);
 const project=p=>P(unfold?p:fold(p));
 function segment(a,b,col,lw){
   if(!unfold&&tile(a).some((x,j)=>tile(b)[j]!==x)){
     const cuts=[0,1],ka=tile(a),kb=tile(b);
     for(let i=0;i<3;i++)if(ka[i]!==kb[i])cuts.push(((ka[i]+kb[i])/2-a[i])/(b[i]-a[i]));
     cuts.sort((x,y)=>x-y);
     const at=t=>add(a,sub(b,a),t);
     for(let j=1;j<cuts.length;j++){
       const l=cuts[j-1],r=cuts[j],chart=tile(at((l+r)/2));
       if(r>l)bars.push([P(fold(at(l),chart)),P(fold(at(r),chart)),col,lw]);
     }
   }else bars.push([project(a),project(b),col,lw]);
 }
 if(guided){
   const length=along?2*PI:PI;
   for(let n=0;n<96;n++)segment(orbitAt(chosen,length*n/96,along).eye,orbitAt(chosen,length*(n+1)/96,along).eye,'#f2f0d77a',1.35);
 }
 for(let j=1;j<trail.length;j++)segment(trail[j-1],trail[j],'#ffd476',2.4);
 if(trail.length)segment(trail.at(-1),eye,'#ffd476',2.4);
 strands(g,w,h,ratio,bars);
 const near=boundary(eye,front);
 const A=project(eye),B=P(unfold?near.hit:near.from);
 line(A,B,'#e9fffa94',1.35,[3,4]);
 dot(B,3.5,'white');
 if(!unfold){
   const J=P(near.to);dot(J,4.3,'#f7b455');
   const v=orient(front,add(k,unit(near.i),Math.sign(front[near.i])));
   line(J,P(add(near.to,v,.11)),'#ffdc93',2);
 }
 const q=unfold?eye:fold(eye),v=unfold?front:orient(front,k),u=unfold?up:orient(up,k);
 const U=P(add(q,u,.105)),D=P(add(q,v,.235));
 line(A,U,'#ffcc55',3);
 line(A,D,'#fff',2.7);
 const theta=Math.atan2(D[1]-A[1],D[0]-A[0]);
 for(const d of [-.5,.5])line(D,add(D,[-cos(theta+d),-sin(theta+d),0],9),'white',2.5);
 dot(A,5.6,'#ffcd55');
 g.font='bold 11px system-ui';g.textAlign='center';
 for(let i=0;i<3;i++){
   const [x,y]=P(add(unfold?k:[0,0,0],unit(i),.61));
   if(hypot(A[0]-x,A[1]-y)<20||hypot(B[0]-x,B[1]-y)<13)continue;
   g.fillStyle='#0e2a36cf';g.fillRect(x-9,y-7,18,14);
   g.fillStyle='#d4e5e7';g.fillText(axis(i)+'+',x,y+4);
 }
 const pos=fold(eye);
 drawLink({canvas:$('linkView'),angle:yaw,pitch,eye:pos,near,trail:trail.map(p=>fold(p)),colors,solo:$('solo').checked,chosen,xyz});
 $('coords').textContent='XYZ   '+coords(pos.map(n=>n+.5));
 const side=orient(front,k)[near.i]>0?'+':'−';
 $('status').textContent='Ahead '+axis(near.i)+side+' · '+historyCount+' fold'+(historyCount===1?'':'s');
 $('maptext').textContent=unfold?'Your path continues into adjacent copies. The bright cube is the current one.':'White marks the next exit. Amber marks its paired entry on the same face. Drag to rotate.';
}
function draw(){
 if(renderer){
   const k=tile(eye);
   block.position.set(...k);
   skyDust.position.set(...k.map(x=>2*round(x/2)));
   for(let i=0;i<3;i++)objects[i].forEach(o=>o.visible=!$('solo').checked||i===chosen);
   edges.visible=$('edges').checked;
   camera.position.set(...eye);camera.up.set(...up);camera.lookAt(...add(eye,front));
   renderer.render(scene,camera);
 }
 drawMap();
 const f=fold(eye),ds=range(3,i=>hypot(.5-abs(f[(i+1)%3]),f[(i+2)%3]));
 const i=$('solo').checked?chosen:ds.indexOf(Math.min(...ds));
 $('distance').textContent='Nearest '+axis(i)+' · '+ds[i].toFixed(3);
 $('degrees').textContent=guided?(along?(phi/PI).toFixed(2)+' widths':Math.round(phi*180/PI)+'°'):'';
 $('angle').value=phi*180/PI;
}
function resize(){
 const h=sky.clientHeight,w=sky.clientWidth;
 if(renderer){
   renderer.setPixelRatio(Math.min(2,devicePixelRatio,sqrtLimit(w,h)));
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 width=map.clientWidth;height=map.clientHeight;
 map.width=2*width;map.height=2*height;ctx.setTransform(2,0,0,2,0,0);draw();
}
function sqrtLimit(w,h){return Math.sqrt(1550000/(w*h))}
function controls(){
 $('pilot').textContent=mode==='still'?'Fly straight':'Pause';
 [...$('routes').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===along)));
 $('measure').textContent=along?'Distance along the line':'Angle traveled in the covering space';
 $('instruction').textContent=along?'Keep the line beside you. Travel one cube width and find the other segment of the same color on the map. Continue for a second width to return.':'Choose a color. Move around a singular line without rolling your head. Predict when you’ll return to the starting point. Try the same trip with the locator unfolded.';
 $('orbit').textContent=mode==='loop'?'Pause loop':!guided||phi>=2*PI?'Begin guided loop':phi===PI?(along?'Second width':'Complete 360°'):phi===0?(along?'First width':'Fly to 180°'):'Resume loop';
 $('trip').textContent=!guided?'':along?(
   phi===PI?'You are beside the second segment. The map arrow points the other way, yet the line never bent in your sky.':
   phi===2*PI?'Both segments traced. You are back at the same point with the same heading.':'Watch the gold path run alongside both segments in the folded cube.'
 ):phi===PI?'Same point. The up tick is reversed. The line has switched sides. Continue for another 180° to bring the original view back.':
   phi===2*PI?'Two trips around the singular line. Your position and your view are both restored.':
   'Follow the '+axis(chosen)+' line. The camera holds its direction in the unfolded space.';
 [...$('axis').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
 [...$('maps').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===unfold)));
}
function pause(){mode='still';keys.clear();controls()}
function release(){guided=false;phi=0;controls()}
let replay;
function stopReplay(){
 cancelAnimationFrame(replay);replay=0;$('replay').textContent='Replay fold';
}
$('join').oninput=()=>{stopReplay();drawMap()};
$('replay').onclick=()=>{
 if(replay){stopReplay();return}
 pause();unfold=false;controls();draw();
 const start=performance.now();
 function animate(now){
   const u=Math.min(1,Math.max(0,(now-start-600)/4300));
   $('join').value=Math.round(1000*u*u*(3-2*u));drawMap();
   if(u<1)replay=requestAnimationFrame(animate);else stopReplay();
 }
 $('replay').textContent='Pause fold';animate(start);
};
function reset(){
 stopReplay();$('join').value=1000;
 pause();release();along=false;eye=[.079,-.157,.123];aim([1,.17,.32],[0,0,1]);
 yaw=.61;pitch=.52;unfold=false;trail=[eye];historyCount=0;
 $('solo').checked=$('edges').checked=false;chosen=0;controls();draw();
}
function guide(angle){
 guided=true;phi=angle;
 const state=orbitAt(chosen,phi,along);
 eye=state.eye;aim(state.front,state.up);
 historyCount=abs(tile(eye)[along?chosen:(chosen+1)%3]);
 if(phi>=1.5*PI)historyCount=2;
 trail=range(Math.floor(phi*48)+1,i=>orbitAt(chosen,i/48,along).eye);
}
function tick(now){
 raf=0;
 const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
 if(mode==='loop'){
   const end=phi<PI?PI:2*PI;
   guide(Math.min(end,phi+dt*PI/8));
   if(phi===end)pause();
 }else if(keys.size||mode==='cruise'){
   const key=(a,b)=>+keys.has(a)-keys.has(b);
   const right=cross(front,up);
   steer(dt*key('ArrowRight','ArrowLeft'),dt*key('ArrowUp','ArrowDown'),dt*key('KeyE','KeyQ'));
   const d=add(add(scale(front,key('KeyW','KeyS')+(mode==='cruise'?1:0)),right,key('KeyD','KeyA')),up,key('KeyR','KeyF'));
   if(hypot(...d)>0)point(add(eye,norm(d),dt*.29));
 }
 draw();if(mode!=='still'||keys.size)wake();
}
function steer(y,p,r=0){
 const turn=(a,b,t)=>add(scale(a,cos(t)),b,sin(t));
 const f=turn(front,cross(front,up),y);
 aim(turn(f,up,p),turn(up,f,-p));
 if(r)aim(front,turn(up,cross(front,up),r));
}
function wake(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
$('pilot').onclick=()=>{
 if(mode!=='still'){pause();return}
 release();mode='cruise';controls();wake();
};
$('orbit').onclick=()=>{
 if(mode==='loop'){pause();return}
 pause();if(!guided||phi===2*PI)guide(0);mode='loop';controls();wake();
};
$('angle').oninput=e=>{pause();guide(Number(e.target.value)*PI/180);controls();draw()};
[...$('routes').children].forEach((b,i)=>b.onclick=()=>{pause();along=!!i;guide(0);controls();draw()});
[...$('axis').children].forEach((b,i)=>b.onclick=()=>{pause();chosen=i;guide(0);controls();draw()});
[...$('maps').children].forEach((b,i)=>b.onclick=()=>{unfold=!!i;controls();draw()});
$('edges').onchange=$('solo').onchange=draw;
$('home').onclick=reset;
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('deck').requestFullscreen();
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'Close':'Expand';resize()});
function press(code){if(guided){pause();release()}keys.add(code);wake()}
for(const b of $('keys').children){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key);
 b.oncontextmenu=e=>e.preventDefault();
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||! /^(Key[WASDFRQE]|Arrow(Left|Right|Up|Down))$/.test(e.code))return;
 if(e.target.type==='range'&&e.code.startsWith('Arrow'))return;
 e.preventDefault();if(!e.repeat)press(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
for(const cv of [map,sky,$("linkView")]){
 let x,y;
 cv.onpointerdown=e=>{
   x=e.clientX;y=e.clientY;cv.setPointerCapture(e.pointerId);
   if(cv===sky){sky.focus({preventScroll:true});if(guided){pause();release()}}
 };
 cv.onpointermove=e=>{
   if(!cv.hasPointerCapture(e.pointerId))return;
   const dx=e.clientX-x,dy=e.clientY-y;x=e.clientX;y=e.clientY;
   if(cv!==sky){yaw+=dx*.011;pitch+=dy*.011}
   else steer(-dx*.004,dy*.004);
   draw();
 };
}
addEventListener('blur',pause);addEventListener('resize',resize);
new ResizeObserver(resize).observe($('deck'));
reset();resize();
})();
