(() => {
'use strict';
const $=id=>document.getElementById(id), sky=$('sky'), piece=$('piece');
const {sin,cos,PI,abs,sqrt,hypot,atan2}=Math,limit=Math.acos(1/sqrt(5));
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const times=(a,t)=>a.map(x=>x*t), add=(a,b,t=1)=>a.map((x,i)=>x+t*b[i]);
const norm=a=>times(a,1/(hypot(...a)||1)), minus=(a,b)=>add(a,b,-1);
const avg=vs=>times(vs.reduce((a,b)=>add(a,b)),1/vs.length);
const axis=i=>i>>1, sign=i=>i%2?1:-1, name=i=>'XYZUV'[axis(i)]+(i%2?'+':'−');
const unit=(n,i)=>seq(n,k=>+(i===k));
function turn(b,i,j,t){
 const x=b[i],y=b[j];
 b[i]=add(times(x,cos(t)),y,sin(t));b[j]=add(times(y,cos(t)),x,-sin(t));
}
function orthogonal(list,n){
 const out=[];
 for(const a of list){
   let v=a;
   for(const u of out)v=add(v,u,-dot(u,v));
   if(hypot(...v)>1e-7)out.push(norm(v));
   if(out.length===n)break;
 }
 return out;
}
function coordinates(b,p){return b.map(x=>dot(x,p))}
function combine(b,v){return b.map((x,i)=>times(x,v[i])).reduce((a,b)=>add(a,b))}
// A five-cube edge has one free coordinate. Solving the slice equation on
// each edge gives the vertices of the complete 4-polytope, including ties.
function cut(angle,h){
 const n=[...seq(4,()=>sin(angle)/2),cos(angle)], total=n.reduce((s,x)=>s+x,0), b=h*total;
 const basis=seq(4,i=>[...seq(4,j=>+(i===j)+(cos(angle)-1)/4),-sin(angle)/2]);
 let lo=-50,hi=50;
 for(let j=0;j<50;j++){
   const t=(lo+hi)/2;
   if(dot(n,n.map(x=>Math.tanh(t*x)))<b)lo=t;else hi=t;
 }
 const center=n.map(x=>Math.tanh(x*(lo+hi)/2));
 const vertices=[];
 for(let i=0;i<5;i++)if(n[i]>1e-9)for(let bits=0;bits<16;bits++){
   let k=0;const p=seq(5,j=>j===i?0:((bits>>k++)&1)*2-1);
   p[i]=(b-dot(p,n))/n[i];
   if(abs(p[i])>1+1e-8)continue;
   if(!vertices.some(q=>q.every((x,j)=>abs(x-p[j])<1e-7)))vertices.push(p);
 }
 const cells=seq(10,i=>{
   const j=axis(i),s=sign(i);
   const score=times(basis.map(v=>v[j]),s/(1-s*center[j]));
   const points=vertices.filter(p=>abs(p[j]-s)<1e-7);
   const active=abs(b-s*n[j])<total-n[j]-1e-9;
   const beacon=active?norm(coordinates(basis,minus(avg(points),center))):[0,0,0,0];
   return {i,points,active,beacon,score};
 });
 for(const c of cells)if(c.active){
   c.faces=[];
   for(const other of cells)if(other.active&&other!==c){
     const ps=c.points.filter(p=>other.points.includes(p));
     if(ps.length<3)continue;
     const mid=avg(ps), uv=orthogonal(ps.map(p=>minus(p,mid)),2);
     if(uv.length<2)continue;
     const ag=p=>atan2(dot(minus(p,mid),uv[1]),dot(minus(p,mid),uv[0]));
     ps.sort((a,b)=>ag(a)-ag(b));
     c.faces.push({points:ps,id:other.i});
   }
 }
 return {cells,n,basis,center,vertices};
}
function where(model,eye,dir){
 const vals=model.cells.map(c=>dot(c.score,eye)),v=model.cells.map(c=>dot(c.score,dir));
 let current=0;
 for(let i=1;i<10;i++)if(vals[i]>vals[current]+1e-11||abs(vals[i]-vals[current])<1e-11&&v[i]>v[current])current=i;
 let dist=PI,door=-1;
 for(const f of model.cells[current].faces){
   const i=f.id,t=atan2(Math.max(0,vals[current]-vals[i]),v[i]-v[current]);
   if(t>1e-8&&t<dist){dist=t;door=i}
 }
 const position=add(model.center,combine(model.basis,eye),1/vals[current]);
 return {current,door,dist,position};
}
const gl=sky.getContext('webgl2',{alpha:false,antialias:false});
function problem(text){$('warn').textContent=text;throw Error(text)}
if(!gl)problem('The curved flight requires WebGL 2.');
const program=gl.createProgram();
const vs=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const fs=`#version 300 es
precision highp float;
precision highp int;
out vec4 color;
uniform vec2 size;
uniform vec4 scores[10], lamps[10];
uniform int here,door;
uniform bool grid,beacons;
uniform float center[5];
vec3 tint(int id){
 vec3 palette[5]=vec3[5](vec3(.20,.87,.91),vec3(.37,.62,1.),vec3(.33,.92,.63),vec3(.91,.46,.33),vec3(.76,.52,.98));
 return palette[id/2]*(id%2==1?1.:.75);
}
float random(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
void main(){
 vec2 uv=(2.*gl_FragCoord.xy-size)/min(size.x*1.1,size.y*1.32);
 vec3 d=normalize(vec3(uv,1.));
 float a[10],b[10];
 for(int i=0;i<10;i++){a[i]=scores[i].x;b[i]=dot(scores[i].yzw,d);}
 vec3 light=vec3(0.);
 float through=1.,start=0.;
 int cell=here;
 for(int k=0;k<10;k++){
   // A great circle is eye*cos(t)+ray*sin(t). The winning linear
   // functional changes when two scores coincide along that arc.
   float end=3.14159265;
   int next=-1;
   for(int j=0;j<10;j++){
     if(j==cell)continue;
     float x=a[cell]-a[j],y=b[j]-b[cell];
     if(abs(x)+abs(y)<.000001)continue;
     float t=atan(x,y);
     if(t<-.00001)t+=6.283185307;
     if(t>=start-.000001&&t<end){end=t;next=j;}
   }
   if(beacons){
     vec4 l=lamps[cell];
     float t=atan(dot(l.yzw,d),l.x);
     if(t>=start&&t<end){
       float r=length(l-vec4(cos(t),d*sin(t)));
       float star=exp(-r*r*235.)*.61+exp(-r*11.)*.48+1.5*(1.-smoothstep(.028,.04,r));
       light+=through*exp(-.65*t)*star*mix(tint(cell),vec3(1.),.39);
     }
   }
   if(next<0)break;
   float ca=cos(end),sa=sin(end);
   float best=max(.0001,a[cell]*ca+b[cell]*sa);
   float edge=2.,small=2.,net=1.;
   vec3 coords=vec3(0.);int p=0;
   for(int j=0;j<5;j++){
     if(j==cell/2||j==next/2)continue;
     float x=center[j]+(a[2*j+1]*ca+b[2*j+1]*sa)*(1.-center[j])/best;
     float e=max(0.,1.-abs(x));
     small=min(small,max(edge,e));edge=min(edge,e);
     if(dot(scores[2*j+1],scores[2*j+1])>.00001)
       net=min(net,abs(fract((x+1.)*3.+.5)-.5));
     coords[p++]=x;
   }
   float fog=exp(-.83*end);
   vec3 hue=k==0&&next==door?vec3(1.,.5,.085):tint(next);
   float width=.004+.012*sa;
   float strut=1.-smoothstep(width*.25,width*1.5,edge);
   float glow=exp(-edge*18.);
   float vertex=exp(-small*24.);
   float lines=1.-smoothstep(.001,.006+sa*.018,net);
   vec2 uvw=vec2(coords.x+.37*coords.z,coords.y-.83*coords.z)*26.;
   float dust=length(fract(uvw)-.5);
   float stars=step(.72,random(vec3(floor(uvw),float(next))))*(1.-smoothstep(.01,.094,dust));
   light+=through*fog*(hue*(.014+.085*glow)+vec3(.75,.9,1.)*stars);
   if(grid)light+=through*fog*(hue*(1.65*strut+.55*glow+.24*lines)+vertex*vec3(.9,1.,1.));
   through*=grid?.76-.62*strut:.9;
   if(through<.04)break;
   start=end+.000005;
   cell=next;
 }
 vec3 base=vec3(.004,.012,.026)+vec3(.005,.019,.035)*exp(-dot(uv,uv));
 color=vec4(pow(1.-exp(-1.5*(base+light)),vec3(.76)),1.);
}`;
for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
 const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))problem(gl.getShaderInfoLog(shader));
 gl.attachShader(program,shader);
}
gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS))problem(gl.getProgramInfoLog(program));
gl.useProgram(program);
const loc=k=>gl.getUniformLocation(program,k);
function skyView(model,frame,spot){
 gl.uniform2f(loc('size'),sky.width,sky.height);
 gl.uniform4fv(loc('scores[0]'),model.cells.flatMap(c=>coordinates(frame,c.score)));
 gl.uniform4fv(loc('lamps[0]'),model.cells.flatMap(c=>coordinates(frame,c.beacon)));
 gl.uniform1fv(loc('center[0]'),model.center);
 gl.uniform1i(loc('here'),spot.current);gl.uniform1i(loc('door'),spot.door);
 gl.uniform1i(loc('grid'),$('grid').checked);gl.uniform1i(loc('beacons'),$('beacons').checked);
 gl.drawArrays(gl.TRIANGLES,0,3);
}
const ctx=piece.getContext('2d');
function trace(points,col,width=1,fill=null){
 ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
 if(width){ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()}
}
function dotAt([x,y],r,col){
 ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=col;ctx.fill();
}
let yaw=.61,pitch=.39;
function diagram(model,spot){
 const c=model.cells[spot.current], W=piece.clientWidth,H=piece.clientHeight;
 const j=axis(c.i),cage=$('cage').checked;
 const mid=cage?times(unit(5,j),sign(c.i)):avg(c.points);
 // Within the selected hypercube, drop its fixed axis. Project the
 // three-dimensional section onto an orthonormal basis in its own plane.
 const normal=norm(model.n.map((x,i)=>i===j?0:x));
 const basis=orthogonal(seq(5,i=>unit(5,i).map((x,k)=>k===j?0:x)).map(x=>add(x,normal,-dot(x,normal))),3);
 turn(basis,0,2,yaw);turn(basis,1,2,pitch);
 const raw=p=>{
   const q=minus(p,mid),w=dot(q,normal);
   const [x,y,z]=coordinates(basis,q);
   return [x+.49*w,y+.29*w,z+.15*w];
 };
 const corners=cage?seq(16,bits=>{
   let k=0;return seq(5,i=>i===j?sign(c.i):((bits>>k++)&1)*2-1);
 }):[];
 const radius=Math.max(...(cage?corners:c.points).map(p=>hypot(...raw(p).slice(0,2))));
 const scale=.434*Math.min(W,H)/radius;
 const proj=p=>{
   const [x,y,z]=raw(p);
   return [W/2+x*scale,H/2-y*scale,z];
 };
 ctx.clearRect(0,0,W,H);
 if(cage){
   corners.forEach((p,i)=>{
     for(let k=0;k<4;k++)if(!(i&(1<<k)))trace([proj(p),proj(corners[i|(1<<k)])],'#9db9ce99',1);
     dotAt(proj(p),2.2,'#b4cdd2');
   });
 }
 const faces=c.faces.map(f=>({...f,ps:f.points.map(proj),at:proj(avg(f.points))})).sort((a,b)=>a.at[2]-b.at[2]);
 for(const f of faces){
   const selected=f.id===spot.door;
   trace(f.ps,selected?'#ffbd63':'#85c6ccae',selected?2:1,selected?'#ffa44345':'#7eeed816');
 }
 if(cage)c.points.forEach(p=>dotAt(proj(p),3.4,"#90f9db"));
 for(const f of faces)if((!cage&&f.at[2]>0)||f.id===spot.door){
   const [x,y]=f.at;
   ctx.font='bold 12px monospace';ctx.textAlign='center';
   ctx.fillStyle='#0a2131ce';ctx.fillRect(x-10,y-8,20,16);
   ctx.fillStyle=f.id===spot.door?'#ffc769':'#c7fbff';ctx.fillText(name(f.id),x,y+4);
 }
 const point=proj(spot.position), dir=frame[3],eye=frame[0];
 const u=add(times(eye,cos(spot.dist)),dir,sin(spot.dist));
 const exit=proj(add(model.center,combine(model.basis,u),1/dot(c.score,u)));
 ctx.setLineDash([3,3]);trace([point,exit],'#ffe790',1.5);ctx.setLineDash([]);
 dotAt(exit,3,'#fff');dotAt(point,7,'#10222b');dotAt(point,5,'#ffbf40');
 $('cell').textContent='Room '+name(c.i)+' · '+faces.length+' faces';
 $('shape').textContent=cage?'Gray lines show all 32 edges of this 4D cell. Mint dots are the slice vertices. Gold marks your position.':'Gold dot = you. The dotted line leads to '+(spot.door<0?'an edge':name(spot.door))+'. Drag this model to see the other faces.';
}
let model,frame,h=0,angle=0,travel=0,flying=false,movie=false,heading=1,task=null,last=0,raf=0;
const held=new Set(),steps=[...$('steps').children];
function home(){
 frame=orthogonal([[1,.19,-.23,.14],[-.1,.86,.43,.29],[.1,-.31,.56,.83],[0,0,0,1]],4);
 travel=0;
}
function updateMesh(){
 model=cut(angle,h);
 $('tilt').value=Math.round(angle/limit*1000);$('height').value=Math.round(h*1000);
 $('degrees').textContent=(angle*180/PI).toFixed(1)+'°';$('level').textContent=h.toFixed(3);
}
// A face center is visible along the tangent component of its spherical point.
function labels(spot){
 const w=sky.clientWidth,h=sky.clientHeight,f=.5*Math.min(w*1.1,h*1.32);
 const markers=$('markers');
 let n=0;
 if($('grid').checked){
 const field=frame.map(v=>model.cells.map(c=>dot(v,c.score)));
 const groups=new Map();
 // Average sample pixels inside each visible convex window, even if the
 // face center itself is outside the viewport.
 for(let i=0;i<28;i++)for(let j=0;j<18;j++){
   const px=(i+.5)*w/28,py=(j+.5)*h/18,dx=(px-w/2)/f,dy=(h/2-py)/f;
   const slope=id=>field[1][id]*dx+field[2][id]*dy+field[3][id];
   let best=-Infinity,id=-1;
   for(const face of model.cells[spot.current].faces){
     const k=face.id;
     const value=(slope(k)-slope(spot.current))/Math.max(1e-12,field[0][spot.current]-field[0][k]);
     if(value>best){best=value;id=k}
   }
   if(id<0)continue;
   const group=groups.get(id)||[0,0,0];group[0]+=px;group[1]+=py;group[2]++;
   groups.set(id,group);
 }
 for(const [id,[sx,sy,num]] of groups){
   if(num<18)continue;
   const X=sx/num,Y=sy/num,face={id};
   if(X<23||X>w-23||Y<45||Y>h-45||hypot(X-w/2,Y-h/2)<20)continue;
   const tag=markers.children[n++]||markers.appendChild(document.createElement('span'));
   tag.textContent=name(face.id);
   tag.style.left=X+'px';tag.style.top=Y+'px';
   tag.className=face.id===spot.door?'chosen':'';
 }
 }
 while(markers.children.length>n)markers.lastChild.remove();
}
function draw(){
 const spot=where(model,frame[0],frame[3]);
 skyView(model,frame,spot);diagram(model,spot);labels(spot);
 $('here').textContent='Inside '+name(spot.current);
 $('count').textContent=model.cells.filter(c=>c.active).length+' rooms · '+model.vertices.length+' vertices';
 $('ahead').textContent='Ahead '+(spot.door<0?'edge':name(spot.door));
 $('travel').textContent='Travel '+(travel/PI).toFixed(2)+'π';
}
function resize(){
 const r=sky.getBoundingClientRect(),d=Math.min(devicePixelRatio,sqrt(760000/(r.width*r.height)));
 sky.width=Math.round(r.width*d);sky.height=Math.round(r.height*d);
 gl.viewport(0,0,sky.width,sky.height);
 piece.width=piece.clientWidth*2;piece.height=piece.clientHeight*2;ctx.setTransform(2,0,0,2,0,0);draw();
}
function buttons(){
 $('fly').textContent=flying||task?'Stop flight':'Fly forward';
 $('movie').textContent=movie?'Pause slice':'Play slice';
 for(const [id,on] of [['fly',flying||!!task],['movie',movie]])$(id).setAttribute('aria-pressed',String(on));
}
function stop(){task=null;flying=false;movie=false;held.clear();buttons()}
function tick(now){
 raf=0;const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
 if(movie){
   h+=dt*.118*heading;
   if(abs(h)>=.94){h=Math.sign(h)*.94;heading=-Math.sign(h)}
   updateMesh();
 }
 const axis=(a,b)=>Number(held.has(a))-Number(held.has(b));
 if(task){
   const t=Math.min(1,task.t+dt/task.duration);
   const delta=task.length*(cos(PI*task.t)-cos(PI*t))/2;
   turn(frame,0,3,delta);travel+=delta;task.t=t;
   if(t===1){task=null;buttons()}
 }else{
   turn(frame,3,1,axis('ArrowRight','ArrowLeft')*dt);
   turn(frame,3,2,axis('ArrowUp','ArrowDown')*dt);
   const forward=axis('KeyW','KeyS')+(flying?1:0),right=axis('KeyD','KeyA'),up=axis('KeyR','KeyF');
   const speed=hypot(forward,right,up);
   if(speed){
     const tangent=norm(combine(frame,[0,right,up,forward]));
     const delta=.36*dt;
     const old=frame[0],v=add(times(tangent,cos(delta)),old,-sin(delta));
     frame[0]=add(times(old,cos(delta)),tangent,sin(delta));
     for(let j=1;j<=3;j++)frame[j]=add(frame[j],minus(v,tangent),dot(tangent,frame[j]));
     travel+=delta;
   }
 }
 draw();if(movie||task||flying||held.size)wake();
}
function wake(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
function preset(i){
 stop();home();heading=1;angle=i===0?0:limit;h=i<=1?0:-.86;
 if(i>=2)movie=true;
 if(i===3)flying=true;
 steps.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 $('guide').textContent=[
 'Start with Next room. The gold face in the model is a window in the sky. Travel through it and watch the label change. You can look in any direction by dragging the sky.',
 'The diagonal cut turns some cube walls into triangles. Rotate the slicing plane back and forth. The room around you changes while you stay put.',
 'Your eyes are stationary. The mesh changes because the slice is moving through four dimensions. Pause anywhere and inspect a room.',
 'Two movements are happening together. Pause the slice to isolate travel. Stop flight to isolate the changing mesh.'
 ][i];
 updateMesh();buttons();draw();if(movie)wake();
}
steps.forEach((b,i)=>b.onclick=()=>preset(i));
$('reset').onclick=()=>{stop();home();draw()};
$('movie').onclick=()=>{movie=!movie;buttons();wake()};
$('fly').onclick=()=>{flying=!flying&&!task;task=null;buttons();wake()};
function trip(length,duration){
 stop();task={t:0,length,duration};buttons();wake();
}
$('lap').onclick=()=>trip(PI*2,17);
$('cross').onclick=()=>{
 const s=where(model,frame[0],frame[3]);
 const beyond=add(times(frame[0],cos(s.dist)),frame[3],sin(s.dist));
 const v=add(times(frame[3],cos(s.dist)),frame[0],-sin(s.dist));
 const room=where(model,beyond,v);
 trip(s.dist+Math.min(.16,room.dist*.33),2.2);
};
$('tilt').oninput=()=>{angle=limit*Number($('tilt').value)/1000;updateMesh();draw()};
$('height').oninput=()=>{movie=false;buttons();h=Number($('height').value)/1000;updateMesh();draw()};
$('cage').onchange=$('beacons').onchange=$('grid').onchange=draw;
function faceAt(x,y){
 const r=sky.getBoundingClientRect(),f=.5*Math.min(r.width*1.1,r.height*1.32);
 const dir=norm(combine(frame,[0,(x-r.left-r.width/2)/f,(r.top+r.height/2-y)/f,1]));
 const s=where(model,frame[0],dir);
 if(s.door<0)return;
 // Rotate all three camera vectors by the same shortest rotation.
 const old=frame[3],cosine=dot(old,dir);
 if(cosine<.99999999){
   const u=norm(add(dir,old,-cosine)),v=add(times(u,cosine),old,-sqrt(1-cosine*cosine));
   for(let j=1;j<3;j++)frame[j]=add(frame[j],minus(v,u),dot(frame[j],u));
   frame[3]=dir;
 }
 draw();$('cross').click();
}
for(const cv of [piece,sky]){
 let x,y,moved;
 cv.onpointerdown=e=>{
   cv.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY;moved=0;
   if(cv===sky){sky.focus({preventScroll:true});task=null;buttons()}
 };
 cv.onpointerup=e=>{if(cv===sky&&moved<5)faceAt(e.clientX,e.clientY)};
 cv.onpointermove=e=>{
   if(!cv.hasPointerCapture(e.pointerId))return;
   const dx=e.clientX-x,dy=e.clientY-y;moved+=hypot(dx,dy);x=e.clientX;y=e.clientY;
   if(cv===sky){turn(frame,3,1,-dx*.004);turn(frame,3,2,dy*.004)}
   else{yaw+=dx*.012;pitch+=dy*.012}
   draw();
 };
}
function press(key){task=null;held.add(key);buttons();wake()}
for(const b of $('keys').children){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)};
 b.onlostpointercapture=()=>held.delete(b.dataset.key);
 b.oncontextmenu=e=>e.preventDefault();
}
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.type==='range'||! /^(Key[WASDRF]|Arrow(Up|Down|Right|Left))$/.test(e.code))return;
 e.preventDefault();if(!e.repeat)press(e.code);
});
addEventListener('keyup',e=>held.delete(e.code));addEventListener('blur',stop);
addEventListener('resize',resize);
home();updateMesh();resize();preset(0);
const rules=[
 [[1,0,0,1],'(x, y)','Opposite points match by translation. The result is an orientable flat three-torus.'],
 [[0,-1,1,0],'(−y, x)','Each trip through the seam rotates the arrows by 90°. Four trips restore their directions. This is an orientable manifold.'],
 [[1,1,0,1],'(x + y, y)','Removing the shear is easy. Subtract y from the first coordinate. This map stretches the blue arrow and still has a smooth inverse.'],
 [[-1,0,0,1],'(−x, y)','The horizontal arrow flips. The map is smooth and invertible. A traveler returns with reversed handedness, so this manifold is nonorientable.'],
 [[2,0,0,1],'(2x, y)','Two distinct gold points land on the same point. Sewing by this rule would bring two top neighborhoods to one bottom neighborhood. It fails the one-to-one seam test.']
];
let rule=0,start=[.32,.38];
function illustrate(i){
 rule=i;
 const [[a,b,c,d],formula,description]=rules[i],g=$('map').getContext('2d');
 [...$('rules').children].forEach((button,j)=>button.setAttribute('aria-pressed',i===j));
 $('rule').textContent='(x, y) → '+formula+'   ·   det = '+(a*d-b*c);
 $('diagnosis').textContent=description;
 const wrap=x=>((Math.round(x*100)%100+100)%100)/100;
 const end=[wrap(a*start[0]+b*start[1]),wrap(c*start[0]+d*start[1])];
 const pair=p=>'('+p.map(x=>x.toFixed(2)).join(', ')+')';
 $('coordinate').textContent=pair(start)+(i===4?' and '+pair([wrap(start[0]+.5),start[1]]):'')+' → '+pair(end);
 g.clearRect(0,0,860,370);g.textAlign='center';g.font='bold 34px system-ui';
 function arrow(x,y,u,v,color){
   g.strokeStyle=color;g.lineWidth=7;g.beginPath();g.moveTo(x,y);g.lineTo(x+u,y+v);g.stroke();
   const t=atan2(v,u);
   for(const s of [-.52,.52]){g.beginPath();g.moveTo(x+u,y+v);g.lineTo(x+u-17*cos(t+s),y+v-17*sin(t+s));g.stroke()}
 }
 for(const side of [0,1]){
   const x=side?533:27;
   g.fillStyle='#e4f2ed';g.fillRect(x,8,300,300);g.lineWidth=2;g.strokeStyle='#82aba2';
   for(let j=0;j<=6;j++){
     g.beginPath();g.moveTo(x+j*50,8);g.lineTo(x+j*50,308);g.moveTo(x,8+j*50);g.lineTo(x+300,8+j*50);g.stroke();
   }
   g.fillStyle=ink;g.fillText(side?'Bottom':'Top',x+150,353);
   const [p,q]=side?end:start;
   g.save();g.beginPath();g.rect(x,8,300,300);g.clip();
   for(const j of [-1,0,1])for(const k of [-1,0,1]){
     const X=x+300*(p+j),Y=308-300*(q+k);
     arrow(X,Y,side?48*a:48,side?-48*c:0,'#b54716');
     arrow(X,Y,side?48*b:0,side?-48*d:-48,'#2659ac');
     for(const dx of (!side&&i===4?[0,150]:[0])){
       g.beginPath();g.arc(X+dx,Y,13,0,PI*2);g.fillStyle='#edab27';g.fill();g.strokeStyle='#76450d';g.lineWidth=3;g.stroke();
     }
   }
   g.restore();
 }
 arrow(370,155,120,0,ink);
}
const map=$('map');
function dragPoint(e){
 const r=map.getBoundingClientRect(),x=((e.clientX-r.left)*860/r.width-27)/300,y=(308-(e.clientY-r.top)*370/r.height)/300;
 if(e.type==='pointerdown'){
   if(x<0||x>1||y<0||y>1)return;
   map.setPointerCapture(e.pointerId);
 }else if(!map.hasPointerCapture(e.pointerId))return;
 start=[x,y].map(v=>Math.round(100*(v-Math.floor(v)))%100/100);
 illustrate(rule);
}
map.onpointerdown=map.onpointermove=dragPoint;
const ink='#173936';
[...$('rules').children].forEach((b,i)=>b.onclick=()=>illustrate(i));illustrate(0);
})();
