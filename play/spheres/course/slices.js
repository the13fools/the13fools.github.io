'use strict';
const $=id=>document.getElementById(id);
const canvas=$('cuts'),play=$('play'),slider=$('frame');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
const camera=new THREE.OrthographicCamera(-2,2,2,-2,.01,12);
camera.position.z=5;
 const mat=new THREE.ShaderMaterial({side:2,vertexShader:`
  attribute vec3 bary;
  varying vec3 N,B;
  varying float height;
  void main(){
   N=normalMatrix*normal;
   height=position.y;
   B=bary;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,fragmentShader:`
  varying vec3 N,B;
  varying float height;
  void main(){
    vec3 n=normalize(N);
    if(n.z<0.)n=-n;
    vec3 c=mix(vec3(.19,.46,.86),vec3(.29,.88,.78),smoothstep(-.75,.1,height));
    c=mix(c,vec3(1.,.72,.35),smoothstep(.05,.74,height));
    float light=.43+.48*max(0.,dot(n,normalize(vec3(-.38,.74,.67))))+.15*n.z;
    vec3 d=B/max(fwidth(B),vec3(.0001));
    float edge=1.-smoothstep(.05,1.,min(min(d.x,d.y),d.z));
    gl_FragColor=vec4(c*light*(1.-.23*edge),1.);
  }`});
const views=Array.from({length:3},()=>{
 const scene=new THREE.Scene(),mesh=new THREE.Mesh(new THREE.BufferGeometry(),mat);
 scene.add(mesh);return {scene,mesh};
});
const cache={},buttons=[...document.querySelectorAll('#models button')];
let focusCut=1,active,data,drag,timer,turn=.34,tilt=.21;
function draw(){
 if(!data)return;
 const width=canvas.clientWidth/(focusCut<0?3:1),height=canvas.clientHeight;
 const span={round:1.1,stretched:1.55,candidate:2.02}[active]*100/Number($('zoom').value);
 const y=span*Math.max(1,height/width);
 Object.assign(camera,{top:y,bottom:-y,left:-y*width/height,right:y*width/height});
 camera.updateProjectionMatrix();
 renderer.setScissorTest(true);
 views.forEach(({mesh,scene},i)=>{
  if(focusCut>=0&&i!==focusCut)return;
  if(focusCut>=0)i=0;
  mesh.rotation.set(tilt,turn,0,'YXZ');
  renderer.setViewport(i*width,0,width,height);
  renderer.setScissor(i*width,0,width,height);
  renderer.render(scene,camera);
 });
}
new ResizeObserver(()=>{
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw();
}).observe(canvas);
const unpack=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
function rotate(f){
 const p=(f.points??=unpack(f.p,Float32Array)).slice();
 for(const [id,i] of [['x',0],['y',1]]){
  const a=+$(id).value*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  for(let j=0;j<p.length;j+=4){
   const u=p[j+i],w=p[j+3];
   p[j+i]=c*u-s*w;p[j+3]=s*u+c*w;
  }
 }
 return p;
}
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Each block of c lists the six or nine edges of one tetrahedron or triangular prism.
function cut(f,p,h){
 const e=f.edges??=unpack(f.e,Uint16Array),c=f.cells??=unpack(f.c,Uint16Array);
 const intersections=[],vertices=[];
 for(let j=0;j<e.length;j+=2){
  const a=4*e[j],b=4*e[j+1];
  if((p[a+3]>h)===(p[b+3]>h))continue;
  const t=(h-p[a+3])/(p[b+3]-p[a+3]);
  intersections[j/2]=[0,1,2].map(k=>p[a+k]+t*(p[b+k]-p[a+k]));
 }
 for(let i=0;i<c.length;){
  const count=c[i++],poly=[];
  for(let k=0;k<count;k++){
   const point=intersections[c[i++]];
   if(point)poly.push(point);
  }
  if(poly.length<3)continue;
  const center=[0,1,2].map(k=>poly.reduce((s,u)=>s+u[k],0)/poly.length);
  const dirs=poly.map(v=>sub(v,center));
  const longest=(a,b)=>dot(a,a)>dot(b,b)?a:b;
  const u=dirs.reduce(longest),n=dirs.map(v=>cross(u,v)).reduce(longest);
  const len=Math.hypot(...n);if(len<1e-15)continue;
  const v=cross(n.map(a=>a/len),u);
  const angle=q=>Math.atan2(dot(v,sub(q,center)),dot(u,sub(q,center)));
  poly.sort((a,b)=>angle(a)-angle(b));
  for(let j=1;j<poly.length-1;j++)vertices.push(...poly[0],...poly[j],...poly[j+1]);
 }
 const g=new THREE.BufferGeometry(),edges=new Float32Array(vertices.length);
 for(let j=0;j<edges.length;j+=9)edges[j]=edges[j+4]=edges[j+8]=1;
 g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 g.setAttribute('bary',new THREE.Float32BufferAttribute(edges,3));
 g.computeVertexNormals();
 return g;
}
let scan=0,low=-1,high=1;
function halt(){
 cancelAnimationFrame(scan);scan=0;$('scan').textContent='Sweep';
}
function locator(p,h){
 const c=$('plane').getContext('2d');
 low=Infinity;high=-Infinity;
 let span=1.1;
 for(let j=0;j<p.length;j+=4){
  low=Math.min(low,p[j+3]);high=Math.max(high,p[j+3]);
  span=Math.max(span,Math.abs(p[j]),Math.abs(p[j+3]));
 }
 $('offset').min=Math.min(-120,Math.floor(low*100)-5,Math.floor(h*100));
 $('offset').max=Math.max(120,Math.ceil(high*100)+5,Math.ceil(h*100));
 const scale=227/Math.max(span,Math.abs(h)+(focusCut<0?.48:.03));
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,600,520);c.translate(300,260);
 c.fillStyle='#91c8d2aa';
 for(let j=0;j<p.length;j+=4){
  c.beginPath();c.arc(p[j]*scale,-p[j+3]*scale,4,0,7);c.fill();
 }
 for(let j=0;j<3;j++)if(focusCut<0||j===focusCut){
  c.fillStyle='#ffda78';c.fillRect(-258,-(h+.45*(j-1))*scale-2,516,4);
 }
}
$('center').onclick=()=>{halt();$('offset').value=0;focusOn(1)};
$('scan').onclick=()=>{
 if(scan)return halt();
 if(!data)return;
 stop();focusOn(1);
 const start=performance.now(),a=low-.03,b=high+.03;
 function sweep(now){
  const t=Math.min(1,(now-start)/7000);
  $('offset').value=Math.round(100*(a+(b-a)*t));
  update();
  if(t<1)scan=requestAnimationFrame(sweep);else halt();
 }
 $('scan').textContent='Pause sweep';scan=requestAnimationFrame(sweep);
};
function update(){
 if(!data)return;
 const i=+slider.value,f=data[i],p=rotate(f),center=+$('offset').value/100;
 for(const k of ['x','y'])$(k+'Value').value=$(k).value+'°';
 locator(p,center);
 $('offsetValue').value=center.toFixed(2);
 views.forEach(({mesh},j)=>{
  const h=center+(j-1)*.45;
  mesh.geometry.dispose();mesh.geometry=cut(f,p,h+2.17e-6);
  $('labels').children[j].textContent='w = '+h.toFixed(2)+(mesh.geometry.attributes.position.count?'':' · empty');
 });
 $('state').textContent=views.every(({mesh},j)=>focusCut>=0&&j!==focusCut||!mesh.geometry.attributes.position.count)?'The cut missed the mesh. Press Center to bring it back.':'Drag to turn the surface · Warm colors mark higher y';
 $('counter').value=i+' / 20';
 const x=j=>48+20*j;
 let html=[100,95,90].map(k=>`<text x="5" y="${21+12*(100-k)}">${k}%</text><path stroke="#cedbd3" d="M48 ${16+12*(100-k)}h400"/>`).join('');
 for(const [key,id,color] of [['bend','bend','#ac4828'],['total','score','#00736d']]){
  const ratio=k=>data[k][key]/data[0][key];
  const y=k=>16+1200*(1-ratio(k));
  $(id).value=(100*ratio(i)).toFixed(2)+'%';
  html+=`<polyline fill="none" stroke="${color}" stroke-width="2.8" points="${data.map((_,k)=>x(k)+','+y(k)).join(' ')}"/><circle cx="${x(i)}" cy="${y(i)}" r="5" fill="${color}"/>`;
 }
 $('chart').innerHTML=html+`<path d="M${x(i)} 7v133" stroke="#163e46" stroke-dasharray="3 3"/><text x="48" y="160">Start</text><text x="402" y="160">Step 20</text>`;
 $('numbers').textContent=`Step ${i} · Elastic ${f.elastic.toFixed(4)} + 0.002 × bending ${f.bend.toFixed(2)} = ${f.total.toFixed(4)} (rounded).`;
 play.textContent=timer?'Ⅱ Pause':i===20?'↺ Replay':'▶ Play';
 draw();
}
function stop(){clearInterval(timer);timer=null}
play.onclick=()=>{halt();
 if(timer)stop();
 else{
  if(+slider.value===20)slider.value=0;
  timer=setInterval(()=>{slider.value=+slider.value+1;if(+slider.value===20)stop();update()},380);
 }
 update();
};
slider.oninput=()=>{halt();stop();update()};
for(const k of ['x','y','offset'])$(k).oninput=()=>{halt();update()};
function focusOn(k){
 halt();focusCut=k;
 document.querySelectorAll('#focus button').forEach((b,i)=>b.setAttribute('aria-pressed',i===k+1));
 canvas.classList.toggle('solo',k>=0);
 [...$('labels').children].forEach((s,i)=>s.hidden=k>=0&&i!==k);
 update();
}
document.querySelectorAll('#focus button').forEach((b,i)=>b.onclick=()=>focusOn(i-1));
$('zoom').oninput=draw;
$('reset').onclick=()=>{
 $('zoom').value=100;focusOn(-1);
 turn=.34;tilt=.21;for(const k of ['x','y','offset'])$(k).value=0;update();
};
canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{
 if(!drag)return;
 turn+=(e.clientX-drag.clientX)*.012;tilt+=(e.clientY-drag.clientY)*.012;drag=e;draw();
};
canvas.onlostpointercapture=()=>drag=null;
canvas.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();turn+=.1*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));tilt+=.1*((e.key==='ArrowDown')-(e.key==='ArrowUp'));draw();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){halt();stop();update()}});
async function load(key){
 halt();stop();active=key;data=null;play.disabled=true;
 renderer.setScissorTest(false);renderer.clear();
 buttons.forEach(b=>b.setAttribute('aria-pressed',key===b.dataset.model));
 $('state').textContent='Loading level…';
 try{
  const frames=cache[key]??=await fetch(key+'.json').then(r=>r.json());
  if(key!==active)return;
  data=frames;$('offset').value=key==='round'?-50:0;slider.value=0;update();play.disabled=false;

  $('hint').textContent={
   round:'Try moving the cuts. On a perfect sphere, equally spaced cuts on opposite sides of the center have equal radii.',
   stretched:'Pause at step 0. Rotate x into w by 90°. Where did the long axis go? Return to zero and press Play.',
   candidate:'These are sections of the E candidate in a placement with self-intersections. Compare a fold across all three cuts before interpreting its outline.'
  }[key];
 }catch(err){if(key===active)$('state').textContent='Could not load the level. Select a model to retry.';console.error(err)}
}
buttons.forEach(b=>b.onclick=()=>load(b.dataset.model));
focusOn(1);load('round');
