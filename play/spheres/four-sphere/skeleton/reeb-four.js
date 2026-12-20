(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {PI,sin,cos,hypot,atan2,sqrt,abs}=Math,T=2*PI,H=PI/4,S=Math.SQRT2;
const teal='#56edcc',rust='#ff9666',gold='#ffce60';
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const add=(a,b,k)=>a.map((x,i)=>x+b[i]*k);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=a=>a.map(x=>x/hypot(...a));
const rot=(a,b,t)=>a.map((x,i)=>x*cos(t)+b[i]*sin(t));
const point=(a,p,t)=>[sin(a)*cos(p),sin(a)*sin(p),cos(a)*cos(t),cos(a)*sin(t)];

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
 out float diskRadius;
 void main(){
   float w=dot(X,eye),f=dot(X,front);
   vec2 xy=vec2(dot(X,rightward),dot(X,up));
   gl_Position=vec4(xy*scale,.989*f-.008*w,f);
   grid=uv;diskRadius=length(X.zw);local=vec4(xy,f,w);
 }`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform vec3 hue;
 uniform bool wall,windows,marker,reference;
 in vec2 grid;
 in vec4 local;
 in float diskRadius;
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
   if(marker){outColor=vec4(1.,.25+.48*abs(n.z),.23,1.);return;}
   if(reference && major<.62) discard;
   if(wall && major<.32 && small<.46 && band>min(.048,fwidth(grid.x)*4.))discard;
   if(!wall && windows && wire<.41 && weave<.5 && small<.32 && diskRadius>.036)discard;
   vec3 col=hue*(lighting+.27*small+.14*fine)+major*.24;
   if(windows)col*=.65+.35*max(major,weave);
   if(wall)col=mix(vec3(.72,.41,.12),vec3(1.,.91,.52),major);
   float fade=exp(-d*(wall?.55:1.14));
   outColor=vec4(mix(vec3(.022,.074,.12),col,fade),1.);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(.022,.074,.12,1);
 const uniform=k=>gl.getUniformLocation(program,k),draws=[];
 function fill(id,n,m,rows){
   let obj=draws[id];
   if(!obj){
     const vao=gl.createVertexArray(),buf=gl.createBuffer(),data=new Float32Array((n+1)*(m+1)*6);
     gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
     for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?2:4,gl.FLOAT,false,24,i*16)}
     const indices=[];
     for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){
       const k=i*(m+1)+j;indices.push(k-m-2,k-m-1,k,k-m-2,k,k-1);
     }
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
     gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
     obj=draws[id]={vao,buf,data,count:indices.length};
   }
   obj.active=!!rows;if(!rows)return;
   let k=0;
   for(let i=0;i<=n;i++){
     const f=rows(i/n,i);
     for(let j=0;j<=m;j++){
       const v=j/m,p=f(T*v);
       for(let l=0;l<4;l++)obj.data[k++]=p[l];
       obj.data[k++]=i/n*(id===3?30:20);obj.data[k++]=v*16;
     }
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,obj.buf);gl.bufferData(gl.ARRAY_BUFFER,obj.data,gl.DYNAMIC_DRAW);
 }
 function update(){
   for(const [id,level] of [[0,selected],[1,reference]]){
     fill(id,240,72,level.rows&&((u,i)=>{
       const [a,p]=level.rows[i];return t=>point(a,p,t);
     }));
   }
   fill(2,112,80,u=>t=>point(wall,T*u,t));
   fill(3,320,60,u=>{
     const turn=base+3*T*u*u,q=Math.log1p(turn),a=Math.asin(sqrt(Math.max(0,.5*q/(1+q)-h*h))/rho);
     return p=>point(a,p,turn-.7);
   });
   fill(4,24,32,abs(h)===.5&&(u=>t=>{
     const d=.012,angle=PI*u;
     return [Math.sign(h)*cos(d),sin(d)*cos(angle),sin(d)*sin(angle)*cos(t),sin(d)*sin(angle)*sin(t)];
   }));
 }
 const colors=[[.05,.92,.77],[.18,.39,.68],[1,.7,.15],[.88,.38,.15],[1,.2,.1]];
 function render(eye,front,right,up){
   gl.viewport(0,0,sky.width,sky.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   for(const [key,v] of Object.entries({eye,front,rightward:right,up}))gl.uniform4fv(uniform(key),v);
   const f=Math.min(1.06,1.52*sky.width/sky.height);
   gl.uniform2f(uniform('scale'),f*sky.height/sky.width,f);
   gl.uniform1i(uniform('windows'),+$('open').checked);
   draws.forEach(({active,vao,count},i)=>{
     if(!active||i>0&&i<4&&!$('context').checked)return;
     for(const [k,n] of [['wall',2],['reference',1],['marker',4]])gl.uniform1i(uniform(k),+(n===i));
     gl.uniform3fv(uniform('hue'),colors[i]);
     gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
   });
 }
 return {render,update};
}
const gpu=setup(),C=sqrt(3)/2,red='#ff846b',blue='#7eaff9';
let h,rho,c,base,wall,selected,reference,focus=1,spin=.54,elev=.32;
let P,F,R,U,look=0,tilt=0;
function value(t,p){
 const z=(h/2+C*sqrt(Math.max(0,rho*rho-t))*cos(p))/sqrt(1-t);
 return 2*t+(1-2*t)*z/3;
}
// At fixed azimuth, f increases from the core to the wall. The range of
// azimuths is known exactly from f(0,p), including the two closing tips.
function level(c){
 const cut=(3*c-h/2)/(C*rho);
 if(cut<=-1+1e-12)return {rows:null,type:cut< -1-1e-12?'empty':'point'};
 const end=Math.acos(clamp(cut,-1,1));
 const rows=[];
 for(let i=0;i<=240;i++){
   const v=i/240;
   const p=end+(T-2*end)*(end>0?(1-cos(PI*v))/2:v);
   let l=0,r=.5;
   for(let j=0;j<36;j++){
     const t=(l+r)/2;
     if(value(t,p)<c)l=t;else r=t;
   }
   rows.push([Math.acos(clamp(sqrt(l)/rho,0,1)),p]);
 }
 return {rows,type:abs(cut-1)<1e-10?'pinched':cut>1?'torus':'sphere'};
}
function rebuild(){
 h=+$('height').value/1000;c=+$('level').value/3000;rho=sqrt(1-h*h);
 wall=Math.acos(1/(S*rho));base=Math.expm1(2*h*h/(1-2*h*h));
 selected=level(c);reference=level(focus===1?.42:-.21);
 if(abs(c-(focus===1?.42:-.21))<.001)reference.rows=null;
 gpu.update?.();
 $('hOut').textContent=h.toFixed(3);$('cOut').textContent=(abs(c)===1/3?(c<0?'−⅓':'⅓'):c.toFixed(4));
 $('heightText').textContent='h = '+h.toFixed(3);
 const event=abs(h)===.5;
 $('status').textContent=event?(h<0?'South · minimum':'North · pinch'):'Slice radius '+rho.toFixed(3);
 const names={point:'one point, marked in coral',empty:'empty',sphere:'a 2-sphere',torus:'a torus',pinched:'a pinched torus'};
 const text=event&&h*focus<0?'This height contains the other singularity. Choose '+(h<0?'Minimum':'Pinch')+' to center it and select its leaf.':
 event?
  (h<0?'The coral point is the minimum. Critical isolates that point. After shows the little sphere around it.':
   'The coral point is the index-two saddle. Compare Before, Critical and After to see two tips touch and open into a tunnel.'):
  (selected.type==='empty'?'This slice misses the chosen leaf. Change the height or increase the leaf level.':
   'The gold eye moves inside this slice. The upper map shows the region around the selected pole. The lower disk tracks the entire slice.');
 $('note').textContent='The teal section is '+names[selected.type]+'. '+text;
 $('event').textContent=focus===1?'At pinch':'At minimum';
 [...$('levels').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(+$('level').value===presets()[i])));
 draw();
}
function home(axial=false){
 const pole=[focus,0,0,0],axis=[0,1,0,0],across=[0,0,1,0];
 const angle=axial?0:focus===1?.66:1.14;
 const dir=rot(axis,across,angle);
 const d=axial?.34:focus===1?.42:.37;
 P=rot(pole,dir,-d);F=rot(dir,pole,d);R=[0,0,0,1];U=rot(across,axis,-angle);
 look=tilt=0;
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
function context(id){
 const cv=$(id),w=cv.clientWidth,H=cv.clientHeight,g=cv.getContext('2d');
 if(cv.width!==2*w||cv.height!==2*H){cv.width=2*w;cv.height=2*H}
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,H);g.lineCap='round';
 function line(p,q,col,l=1){g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.strokeStyle=col;g.lineWidth=l;g.stroke()}
 function dot(p,r,col){g.beginPath();g.arc(p[0],p[1],r,0,T);g.fillStyle=col;g.fill();g.strokeStyle='#0d2332';g.lineWidth=1.2;g.stroke()}
 return {g,w,H,line,dot};
}
function overview(){
 const {g,w,H,line,dot}=context('overview'),s=Math.min(w,H)*.45;
 const Q=p=>[w/2+s*p[0],H/2-s*p[1]];
 function ring(r,col,l){g.beginPath();g.arc(w/2,H/2,r*s,0,T);g.strokeStyle=col;g.lineWidth=l;g.stroke()}
 ring(1,'#bad3df',1.4);ring(sin(wall),gold,1.6);
 for(const [level,col] of [[reference,blue],[selected,teal]]){
   if(!level.rows||level===reference&&!$('context').checked)continue;
   let prev;
   for(const [a,p] of level.rows){
     const b=Q(point(a,p,0));if(prev)line(prev,b,col,2.1);prev=b;
   }
 }
 if(abs(h)===.5)dot(Q([Math.sign(h),0]),4,red);
 dot(Q(P),4.6,gold);
 const cap=h*h+rho*rho*(P[0]**2+P[1]**2)>=.5;
 $('stats').textContent=(cap?'In the cap':'In Reeb region')+'\n'+(cap?'f = '+value(rho*rho*(P[2]**2+P[3]**2),atan2(P[1],P[0])).toFixed(3):'Disk r = '+sqrt(2*(h*h+rho*rho*(P[0]**2+P[1]**2))).toFixed(3))+'\nρ = '+rho.toFixed(3);
}
function map(front){
 const {g,w,H,line,dot}=context('model'),scale=Math.min(w,H)*.77;
 const project=p=>{
   const k=2/Math.max(.000001,1+focus*p[0]),x=k*p[3],y=k*p[2],z=k*p[1];
   const v=x*sin(spin)+y*cos(spin);
   return [w/2+scale*(x*cos(spin)-y*sin(spin)),H/2-scale*(v*sin(elev)+z*cos(elev)),v*cos(elev)-z*sin(elev)];
 };
 const bars=[];
 for(const [data,col] of [[selected,teal],[reference,'#4776a1']]){
   if(!data.rows||data===reference&&!$('context').checked)continue;
   for(let i=0;i<=240;i++){
     const [a,p]=data.rows[i];
     if(focus*sin(a)*cos(p)<.62)continue;
     const [b,q]=data.rows[Math.min(240,i+1)];
     if(i%4===0)for(let j=0;j<56;j++){
       bars.push([project(point(a,p,j*T/56)),project(point(a,p,(j+1)*T/56)),col,data===selected?1.7:.85]);
     }
     const count=12;
     for(let j=0;j<count;j++){
       const v=j*T/count;
       const A=project(point(a,p,v)),B=project(point(b,q,v));
       bars.push([A,B,col,data===selected?1.7:.85]);
     }
   }
 }
 strands(g,w,H,scale,bars,[w,H,h,c,focus,spin,elev,$('context').checked].join('/'));
 if(h===focus*.5)dot([w/2,H/2],6,red);
 const eye=project(P),target=project(rot(P,front,.001));
 if(abs(eye[0]-w/2)>w/2-7||abs(eye[1]-H/2)>H/2-7||focus*P[0]<.62){
   g.fillStyle=gold;g.font='13px system-ui';g.textAlign='center';g.fillText('Eye outside local view',w/2,H-10);return;
 }
 const a=atan2(target[1]-eye[1],target[0]-eye[0]),tip=[eye[0]+26*cos(a),eye[1]+26*sin(a)];
 line(eye,tip,'white',2.4);
 for(const t of [-.55,.55])line(tip,[tip[0]-8*cos(a+t),tip[1]-8*sin(a+t)],'white',2.6);
 dot(eye,6,gold);
}
function draw(){
 const [f,r,b]=frame();gpu.render?.(P,f,r,b);map(f);overview();
}
let playing=false,moving=false,raf=0,last=0,moviePos=0;
const keys=new Set();
const presets=()=>focus===1?[920,1000,1080]:[null,-1000,-990];
function controls(){
 $('movie').textContent=moving?'Pause movie':'Play slice movie';
 $('flight').textContent=playing?'Pause flight':'Fly forward';
}
function pause(){
 playing=moving=false;keys.clear();cancelAnimationFrame(raf);raf=0;controls();
}
function tick(now){
 raf=0;
 const dt=clamp((now-last)*.001,0,.12);last=now;
 if(playing||keys.size){
   const [f,r,b]=frame(),k=x=>Number(keys.has('Key'+x));
   const v=add(add(f.map(x=>x*(+playing+k('W')-k('S'))),r,k('D')-k('A')),b,k('R')-k('F'));
   fly(v,dt*.19/rho);
 }
 if(moving){
   const prev=moviePos;
   moviePos+=dt*($('near').checked?32:91);
   const end=$('near').checked?focus*500+170:680;
   for(const t of [-500,500,end]){
     if(prev<t&&moviePos>=t){moviePos=t;moving=false;controls();break}
   }
   $('height').value=Math.round(moviePos);rebuild();
 }else draw();
 if(moving||playing||keys.size)raf=requestAnimationFrame(tick);
}
function wake(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
function flight(){playing=!playing;controls();wake()}
$('flight').onclick=flight;
$('movie').onclick=()=>{
 moving=!moving;moviePos=+$('height').value;
 const close=$('near').checked,lo=close?focus*500-170:-680,hi=close?lo+340:680;
 if(moving&&(moviePos<lo||moviePos>=hi))moviePos=lo;
 controls();wake();
};
function select(side){
 pause();focus=side;home();spin=.54;elev=.32;
 $('near').checked=true;$('height').value=focus*500-(focus===1?150:110);
 $('level').value=focus===1?1000:-990;
 $('axis').textContent=focus===1?'Look down passage':'Look along axis';
 $('modelTitle').textContent=focus===1?'Near the pinch':'Near the minimum';
 [...$('stops').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(focus+1)/2)));
 $('levels').firstElementChild.hidden=focus<0;
 rebuild();
}
[...$('stops').children].forEach((b,i)=>b.onclick=()=>select(i?1:-1));
[...$('levels').children].forEach((b,i)=>b.onclick=()=>{$('level').value=presets()[i];rebuild()});
$('event').onclick=()=>{pause();$('height').value=focus*500;home();rebuild()};
$('axis').onclick=()=>{playing=false;controls();home(true);draw()};
$('home').onclick=()=>{playing=false;controls();home();draw()};
$('height').oninput=()=>{moving=false;controls();rebuild()};
$('level').oninput=rebuild;
$('near').onchange=()=>{moving=false;controls()};
$('reset').onclick=()=>{$('context').checked=$('open').checked=true;select(1)};
$('turn').onclick=()=>{spin=.54;elev=.32;draw()};
$('context').onchange=$('open').onchange=draw;
for(const cv of [sky,$('model')]){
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
function press(key){keys.add(key);wake()}
for(const b of $('keys').children){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();if(!e.repeat)flight()}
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
select(1);resize();
const observer=new ResizeObserver(resize);
for(const cv of [sky,$('model'),$('overview')])observer.observe(cv);
})();
