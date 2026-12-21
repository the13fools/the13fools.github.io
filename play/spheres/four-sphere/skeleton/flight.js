(() => {
'use strict';
const $=id=>document.getElementById(id), canvas=$('sky'), gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
function fail(msg){$('err').hidden=false;$('err').textContent=msg;throw Error(msg)}
if(!gl)fail('This flight needs WebGL 2. Try the room explorer linked above.');
const vertex=`#version 300 es
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
uniform highp isampler2D links;
uniform vec2 viewport;
uniform vec4 eye;
uniform mat4 frame;
uniform int room;
uniform bool seams;
uniform bool four;
uniform float stretch;
out vec4 color;
float hash(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yxz+33.33);
 return fract((p.x+p.y)*p.z);
}
vec4 permute(vec4 p,int code){
 return vec4(p[code&3],p[(code>>2)&3],p[(code>>4)&3],p[code>>6]);
}
float smallest(vec4 a){return min(min(a.x,a.y),min(a.z,a.w));}
void main(){
 vec2 uv=(2.*gl_FragCoord.xy-viewport)/min(viewport.x*1.16,viewport.y*1.22);
 vec4 d=frame*normalize(vec4(uv,1.,0.));
 vec4 p=eye;
 int cell=room;
 vec3 light=vec3(0.);
 float distanceFlown=0.;
 float transmission=1.;
 for(int k=0;k<14;k++){
   vec4 box=vec4(1.,1.,stretch,1.);
   vec4 hit=(box-sign(d)*p)/max(abs(d),vec4(.0000001));
   float span=max(0.,smallest(hit));
   int axis=hit.x<=span?0:hit.y<=span?1:hit.z<=span?2:3;
   // A banded ball and a thin equatorial ring. In 4D the ball is a hypersphere.
   float seed=float(cell);
   float rnd=hash(vec3(seed,17.,5.));
   vec3 gold=vec3(1.,.52,.115);
   vec3 pigment=cell==0?gold:mix(vec3(.075,.76,.83),vec3(.94,.24,.12),smoothstep(.23,.74,rnd));
   vec4 center=vec4(-.40,.245,.66,0.);
   if(four&&cell!=0)center=vec4(.51*sin(seed*7.),.46*cos(seed*3.),.38*sin(seed),.38*cos(seed*5.));
   vec4 q=p-center;
   float r=cell==0?.185:.14+.065*rnd;
   float t=-dot(q,d);
   vec4 closest=q+clamp(t,0.,span)*d;
   float closestR=length(closest);
   float glow=exp(-max(closestR-r,0.)*13.)*.22;
   float atm=exp(-.26*(distanceFlown+clamp(t,0.,span)));
   light+=pigment*glow*atm*transmission;
   float disc=r*r-dot(q+t*d,q+t*d);
   float ball=span+1.;
   if(disc>0.){
     float root=sqrt(disc);
     ball=t-root;
     if(ball<.00001)ball=t+root;
     if(ball<0.)ball=span+1.;
   }
   vec4 up=normalize(vec4(.24,1.,.28,0.));
   float plane=-dot(q,up)/dot(d,up);
   if(plane>0.&&plane<min(span,ball)){
     float radial=length(q+plane*d)/r;
     if(radial>1.23&&radial<1.96){
       float rings=.6+.24*cos(radial*81.);
       if(abs(radial-1.73)<.042)rings=.06;
       light+=transmission*exp(-.26*(distanceFlown+plane))*rings*mix(pigment,vec3(1.),.46);
       transmission*=1.-rings;
     }
   }
   if(ball<=span){
     vec4 n=normalize(q+ball*d);
     float y=dot(n,up);
     float bands=.93+.095*sin(32.*y+sin(n.x*8.))+.046*sin(91.*y);
     float sun=max(0.,dot(n,normalize(vec4(-.32,.75,-.7,.13))));
     float rim=pow(1.-abs(dot(n,d)),3.);
     light+=transmission*exp(-.22*(distanceFlown+ball))*(pigment*bands*(.17+1.35*sun)+vec3(.45,.42,.32)*rim);
     transmission=0.;break;
   }
   distanceFlown+=span;
   p=clamp(p+span*d,-box,box);
   vec4 edge=box-abs(p); edge[axis]=2.;
   float e=smallest(edge);
   float attenuation=transmission*exp(-.30*distanceFlown);
   if(seams){
     float width=.0035+.0019*distanceFlown;
     float power=1.-smoothstep(0.,width*2.,e);
     vec3 tint=axis==3?vec3(.97,.34,.13):vec3(.14,.73,.72);
     light+=attenuation*tint*(power*.91+.26*exp(-e*36.));
     transmission*=1.-power*.62;
   }
   // Pin lights on the glued walls. Reflect the far side of a twisted seam.
   vec4 wall=p;
   int face=cell*8+axis*2+(d[axis]>0.?1:0);
   ivec4 path=texelFetch(links,ivec2(face&255,face>>8),0);
   vec4 signs=vec4(1.)-2.*vec4(ivec4(path.z)&ivec4(1,2,4,8))/vec4(1,2,4,8);
   p[axis]-=2.*box[axis]*sign(d[axis]);
   p=permute(p*signs,path.y);
   d=permute(d*signs,path.y);
   if(cell>path.x||(cell==path.x&&wall[axis]>0.))wall=p;
   vec3 coord=wall.xyz+wall.w*vec3(.31,.57,.49);
   vec3 grid=coord*17.;
   float sparkle=hash(floor(grid+.5)+float(min(cell,path.x)));
   if(sparkle>.86){
     vec3 v=fract(grid+.5)-.5;
     float size=.037+.015*distanceFlown;
     float star=1.-smoothstep(.0,size,length(v));
     light+=attenuation*star*vec3(.85,.95,1.);
   }
   cell=path.x;
   if(distanceFlown>13.||transmission<.04)break;
 }
 vec3 sky=vec3(.005,.014,.029)+vec3(.008,.021,.027)*exp(-dot(uv,uv));
 color=vec4(pow(1.-exp(-1.45*(light+sky)),vec3(.72)),1.);
}`;
const program=gl.createProgram();
for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
 const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))fail(gl.getShaderInfoLog(s));
 gl.attachShader(program,s);
}
gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS))fail(gl.getProgramInfoLog(program));
gl.useProgram(program);
const loc=k=>gl.getUniformLocation(program,k);
const tex=gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D,tex);
for(const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,name,gl.NEAREST);
const {atlas,standard}=window.roomAtlas;
const identity=()=>Array.from({length:4},(_,i)=>[0,1,2,3].map(j=>+(i===j)));
const cache=[];
function transitions(kind){
 if(cache[kind])return cache[kind];
 const map=kind<2?null:atlas(kind===2?standard:window.roomCells);
 const count=map?map.size:1;
 const arr=new Int32Array(1024*Math.ceil(count/32));
 for(let i=0;i<count;i++){
   const a=map?.start(Math.floor(i/5),i%5);
   for(let f=0;f<8;f++){
     let target=0,code=228,mask=kind===1&&(f>>1)===2?3:0;
     if(map){
       const b=map.cross(a,f);target=b.id;
       const canonical=map.start(Math.floor(target/5),target%5);
       code=canonical.axes.reduce((s,x,j)=>s|(b.axes.indexOf(x)<<(j*2)),0);
       mask=1<<(f>>1);
     }
     arr.set([target,code,mask,0],(i*8+f)*4);
   }
 }
 return cache[kind]=arr;
}
function transform(a,code,mask){
 return a.map((_,j)=>{const i=(code>>(j*2))&3;return a[i]*(mask&(1<<i)?-1:1)});
}
function rotate(b,i,j,t){
 const c=Math.cos(t),s=Math.sin(t),x=b[i],y=b[j];
 b[i]=x.map((v,k)=>c*v+s*y[k]);b[j]=y.map((v,k)=>c*v-s*x[k]);
}
let pos,basis,room,kind,table,angle,steps,visited,cruise,flight,raf=0,prev=0,drag=null;
const keys=new Set();
const slopes=[[0,1],[1,0],[1,1],[2,1]];
let winding=0,extent=[1,1,1,1];
const windButtons=[...$('wind').children];
function windingView(){
 const [m,n]=slopes[winding];
 const cuts=[0,1];
 for(const [r,offset] of [[m,0],[n,.16]])for(let k=0;k<r;k++)cuts.push((k+.5-offset)/r);
 cuts.sort((a,b)=>a-b);
 const path=[];
 for(let i=1;i<cuts.length;i++){
   const x=cuts[i-1],y=cuts[i],mid=(x+y)/2;
   if(x===y)continue;
   const point=t=>[99+154*(m*t-Math.round(m*mid)),84-154*(n*t+.16-Math.round(n*mid+.16))];
   path.push('M'+point(x)+'L'+point(y));
 }
 $('route').setAttribute('d',path.join(' '));
 $('slopeHelp').textContent='Winding ('+m+', '+n+'). From Reset, fly one circuit. Will the planet return upright?';
 windButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===winding)));
}
windButtons.forEach((button,i)=>button.onclick=()=>{winding=i;choose(4)});

function move(distance,vector){
 let left=distance,v=vector;
 for(let pass=0;pass<12&&left>1e-10;pass++){
   let a=-1,t=left;
   v.forEach((x,i)=>{
     if(Math.abs(x)<1e-10)return;
     const hit=(extent[i]*Math.sign(x)-pos[i])/x;
     if(hit<=t){a=i;t=Math.max(0,hit)}
   });
   pos=pos.map((x,i)=>Math.max(-extent[i],Math.min(extent[i],x+v[i]*t)));
   if(a<0)break;
   left-=t;
   const offset=4*(8*room+2*a+(v[a]>0?1:0));
   const code=table[offset+1],mask=table[offset+2];
   pos[a]-=2*extent[a]*Math.sign(v[a]);
   pos=transform(pos,code,mask);v=transform(v,code,mask);
   basis=basis.map(x=>transform(x,code,mask));
   room=table[offset];steps++;visited.add(room);
 }
}
const lessons=[
 ['Find the same planet twice','What comes back?','Pick the planet just left of center. Press Fly one cell without turning. At the end, compare the planet and its rings with where they started.'],
 ['Repeat the same trip','Watch which way is up','From Reset, fly one cell straight ahead. The planet should switch sides. Go one more cell to restore your starting view.'],
 ['A closed four-dimensional world','Try a fourth direction','Each room is now a 4-cube. Fly one length, then select Face W. Look for a new set of neighbors. Home loop flies six cell lengths from Reset and brings you back.'],
 ['Follow the candidate mesh','Find your way back','The gold planet marks room 1. Turn toward W, fly ahead and try backing up. You are traversing Larch’s actual cell connections. Home loop takes ten lengths here. The difference comes from the grids and does not detect exoticness.'],
 ['One four-manifold, two types of slice','Count the half-turns','Try Z + W and then 2Z + W. Compare the view after one full circuit in each. The two choices are cuts through the same glued hypercube.']
];
const choices=[...$('choices').children];
function frame(){
 const b=basis.slice();rotate(b,2,3,angle);
 return b;
}
function resize(){
 const r=canvas.getBoundingClientRect();
 const factor=Math.min(devicePixelRatio,Math.sqrt(970000/(r.width*r.height)));
 canvas.width=Math.round(r.width*factor);canvas.height=Math.round(r.height*factor);
 gl.viewport(0,0,canvas.width,canvas.height);render();
}
function render(){
 gl.uniform2f(loc('viewport'),canvas.width,canvas.height);
 gl.uniform4fv(loc('eye'),pos);gl.uniformMatrix4fv(loc('frame'),false,frame().flat());
 gl.uniform1i(loc('room'),room);gl.uniform1i(loc('seams'),$('lines').checked);
 gl.uniform1f(loc('stretch'),extent[2]);
 if(kind===4){
   const [m,n]=slopes[winding],t=pos[2]/(2*extent[2]);
   $('pilot').setAttribute('cx',99+154*(m*t-Math.round(m*t)));
   $('pilot').setAttribute('cy',84-154*(n*t+.16-Math.round(n*t+.16)));
 }
 gl.uniform1i(loc('four'),kind===2||kind===3);gl.drawArrays(gl.TRIANGLES,0,3);
 $('place').textContent=kind===4?'Winding ('+slopes[winding]+')':kind>1?'Room '+(room+1)+' / '+(kind===2?'30':'17,500'):['3-torus','Half-turn space'][kind];
 $('record').textContent=steps+(steps===1?' crossing':' crossings')+(kind>1&&kind<4?' · '+visited.size+' visited':'');
}
function controls(){
 $('step').textContent=flight?'Stop':kind===4?'Fly one circuit':'Fly one cell';
 $('cruise').textContent=cruise?'Pause':'Cruise';
}
function stop(){
 if(flight)$('result').textContent='';
 flight=null;cruise=false;keys.clear();controls();
}
function reset(){
 stop();pos=[0,0,0,0];basis=identity();room=0;steps=0;visited=new Set([0]);
 angle=0;$('turn').value=0;$('angle').textContent='0°';$('swap').textContent='Face W';
 $('result').textContent='';render();
}
function choose(i){
 $('theory').open=false;
 document.querySelector('.intro').textContent=i===4?'Choose how the slice winds through a four-dimensional space. You can fly through the resulting three-dimensional world below.':'There’s just one golden planet in the first universe. How can you see it in so many directions? Fly straight ahead and watch where it comes back.';
 kind=i;
 $('slope').hidden=i!==4;
 $('theory').hidden=i!==4;
 extent=[1,1,i===4?Math.hypot(...slopes[winding]):1,1];
 if(i===4)windingView();
 table=transitions(i===4?slopes[winding][0]%2:i);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32I,256,table.length/1024,0,gl.RGBA_INTEGER,gl.INT,table);
 choices.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 $('extra').hidden=i<2||i===4;
 ['goal','lesson','tip'].forEach((id,j)=>$(id).textContent=lessons[i][j]);
 reset();
}
function arrived(){
 const back=pos.every(v=>Math.abs(v)<1e-6)&&room===0;
 const flip=basis[0][0]<-.99999&&basis[1][1]<-.99999;
 const same=basis.every((v,i)=>v[i]>.99999);
 if(kind===4&&back&&(flip||same)){
   $('result').textContent=(flip?'Back at the starting point, rolled by 180°.':'Same point, same view.')+(slopes[winding][0]%2?' The slice is a half-turn space.':' The slice is a three-torus.');
   return;
 }
 $('result').textContent=back&&flip?'Back at the starting point, rolled by 180°.':back&&same&&!angle?'Same point, same view.':back?'Back at the starting point with a different view.':'One cell length traveled. '+(kind>1&&kind<4?'You are in room '+(room+1)+'.':'Reset for the straight-ahead experiment.');
}
function tick(now){
 raf=0;
 const dt=Math.min(.1,(now-prev)/1000);prev=now;
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
 rotate(basis,2,0,dt*axis('ArrowRight','ArrowLeft'));
 rotate(basis,2,1,dt*axis('ArrowUp','ArrowDown'));
 rotate(basis,0,1,dt*axis('KeyE','KeyQ'));
 const b=frame();
 if(flight){
   const p=Math.min(1,Math.max(0,(now-flight.start)/flight.duration));
   const length=extent[2]*flight.count*(1-Math.cos(p*Math.PI));
   move(length-flight.travel,b[2]);flight.travel=length;
   if(p===1){flight=null;controls();arrived()}
 }else{
   const dir=[axis('KeyD','KeyA'),axis('KeyR','KeyF'),axis('KeyW','KeyS')+(cruise?1:0)];
   const norm=Math.hypot(...dir);
   if(norm)move(dt*.66,b[0].map((_,j)=>dir.reduce((s,x,i)=>s+x*b[i][j],0)/norm));
 }
 render();
 if(flight||cruise||keys.size)wake();
}
function wake(){if(!raf)raf=requestAnimationFrame(tick)}
function start(){prev=performance.now();$('result').textContent='';wake()}
$('step').onclick=()=>{
 const was=flight;stop();
 if(!was){flight={start:performance.now(),travel:0,count:1,duration:3300*Math.sqrt(extent[2])};start()}
 controls();
};
$('lap').onclick=()=>{
 reset();
 const count=[1,2,6,10,1+slopes[winding][0]%2][kind];
 flight={start:performance.now(),travel:0,count,duration:Math.max(3300,1650*count)};
 $('result').textContent='Flying straight for '+count+' cell lengths from the start.';
 controls();prev=performance.now();wake();
};
$('cruise').onclick=()=>{const was=cruise;stop();cruise=!was;controls();start()};
$('home').onclick=reset;
$('lines').onchange=render;
$('turn').oninput=()=>{
 if(flight)stop();
 angle=Number($('turn').value)*Math.PI/180;
 $('angle').textContent=$('turn').value+'°';
 $('swap').textContent=angle?'Face forward':'Face W';
 $('result').textContent='';render();
};
$('swap').onclick=()=>{$('turn').value=angle?0:90;$('turn').oninput()};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen();
choices.forEach((b,i)=>b.onclick=()=>{history.replaceState(null,'','#'+(i+1));choose(i)});
function press(code){
 if(flight)stop();
 keys.add(code);start();
}
addEventListener('keydown',e=>{
 if(e.target.type==='range'||e.ctrlKey||e.metaKey||e.altKey)return;
 if(!/^(Key[WASDRFQE]|Arrow(Up|Down|Left|Right))$/.test(e.code))return;
 e.preventDefault();if(!e.repeat)press(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
for(const b of $('pad').children){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key);
 b.oncontextmenu=e=>e.preventDefault();
}
canvas.onpointerdown=e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
canvas.onpointermove=e=>{
 if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
 if(flight)stop();
 rotate(basis,2,0,(drag[0]-e.clientX)*.004);
 rotate(basis,2,1,(e.clientY-drag[1])*.004);
 drag=[e.clientX,e.clientY];$('result').textContent='';render();
};
canvas.onlostpointercapture=()=>drag=null;
addEventListener('blur',stop);
addEventListener('resize',resize);
document.addEventListener('fullscreenchange',resize);
function fromHash(){choose(/^#[1-5]$/.test(location.hash)?Number(location.hash.slice(1))-1:0);resize()}
addEventListener('hashchange',fromHash);fromHash();
})();
