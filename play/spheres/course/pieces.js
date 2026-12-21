'use strict';
const $=id=>document.getElementById(id),canvas=$('cuts'),slider=$('frame'),play=$('play');
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
 const camera=new THREE.OrthographicCamera(-2,2,2,-2,.01,12), scene=new THREE.Scene();
 camera.position.z=5;
 const mat=new THREE.ShaderMaterial({side:2,vertexShader:`
  attribute vec3 bary;attribute vec3 color;varying vec3 tint;
  varying vec3 N,B;
  varying float height;
  void main(){
   tint=color;N=normalMatrix*normal;
   height=position.y;
   B=bary;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,fragmentShader:`
  varying vec3 N,B;
  varying float height;varying vec3 tint;
  void main(){
    vec3 n=normalize(N);
    if(n.z<0.)n=-n;
    vec3 c=tint;
    float light=.43+.48*max(0.,dot(n,normalize(vec3(-.38,.74,.67))))+.15*n.z;
    vec3 d=B/max(fwidth(B),vec3(.0001));
    float edge=1.-smoothstep(.05,1.,min(min(d.x,d.y),d.z));
    gl_FragColor=vec4(c*light*(1.-.23*edge),1.);
  }`});
 const object=new THREE.Mesh(new THREE.BufferGeometry(),mat);scene.add(object);
 const backdrop=new THREE.ShaderMaterial({side:2,vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader.replace("vec3 c=tint;","vec3 c=vec3(.28,.46,.53);")});
 const shell=new THREE.Mesh(new THREE.BufferGeometry(),backdrop);scene.add(shell); shell.renderOrder=-1;
 object.onBeforeRender=()=>{if(shell.visible)renderer.clearDepth()};
 let inPlace=true,drag,timer,span=1.45;
 $('context').onclick=()=>{inPlace=true;render()};
 $('alone').onclick=()=>{inPlace=false;render()};
 const draw=()=>{shell.rotation.copy(object.rotation);renderer.render(scene,camera)};
 function home(){object.rotation.set(.33,-.5,.1,'YXZ');draw()}
 function fit(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   const y=span*Math.max(1,h/w);
   renderer.setPixelRatio(Math.min(2,window.devicePixelRatio));
   renderer.setSize(w,h,false);
   Object.assign(camera,{left:-y*w/h,right:y*w/h,top:y,bottom:-y});
   camera.updateProjectionMatrix();draw();
 }
 new ResizeObserver(fit).observe(canvas);
 function spin(x,y){object.rotation.y+=x;object.rotation.x+=y;draw()}
 canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag){spin((e.clientX-drag.clientX)*.012,(e.clientY-drag.clientY)*.012);drag=e}};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();spin(.1*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),.1*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
 };
 $('reset').onclick=home;
 const decode=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const palette=['76dece','ffa379','ffda65','a8acff','fb7dad','75bcef','b6df7c','dda5ff','ffb646'];
const titles=['Core','A','B','D′','C','Cap 0','Cap 1','Cap 2','Cap 3'];
const tips=['The core has eight boundary faces.','A joins 13 to 14.','B joins 15 to 35.','D′ joins 24 to 45.','In C, from 23 to 25, two curves cross once.'];
const models=[...document.querySelectorAll('#models button')],cache={};
let selected=titles.indexOf(new URLSearchParams(location.search).get('piece')??'B'),active,data;
function geometry(parts,choice=selected){
 const pos=[],bary=[],color=[];
 parts.forEach(([raw,tri],part)=>{
  if(choice!==-1&&part!==choice)return;
  const p=decode(raw,Int16Array),idx=decode(tri,Uint16Array);
  const rgb=palette[part].match(/../g).map(s=>parseInt(s,16)/255);
  idx.forEach((v,i)=>{
   for(let k=0;k<3;k++){
    pos.push(p[3*v+k]/8000);bary.push(Number(k===i%3));color.push(rgb[k]);
   }
  });
 });
 const g=new THREE.BufferGeometry();
 for(const [k,a] of [['position',pos],['color',color],['bary',bary]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,3));
 g.computeVertexNormals();
 return g;
}
function render(){
 if(!data)return;
 const i=+slider.value,f=data[i],candidate=active==='marked';
 span=i===0&&candidate?4.2:i===1&&candidate?1.9:i===0?1.7:1.45;
 object.geometry.dispose();object.geometry=geometry(f.parts);
 shell.visible=inPlace&&selected>=0;
 if(shell.visible){
  shell.geometry.dispose();shell.geometry=geometry(f.parts,-1);
 }

 $('linkage').style.display=candidate&&selected===2?'flex':'none';
 for(const id of ['context','alone']){
  $(id).disabled=selected<0;
  $(id).setAttribute('aria-pressed',selected>=0&&(id==='context')===inPlace);
 }
 if(!inPlace&&selected>=0&&object.geometry.attributes.position.count){
  const g=object.geometry;
  g.computeBoundingSphere();
  const {center,radius}=g.boundingSphere;
  g.translate(-center.x,-center.y,-center.z);
  span=Math.max(.1,radius*1.14);
 }
 fit();
 $('state').textContent=object.geometry.attributes.position.count?(shell.visible?'Highlighted through the surrounding mesh · Drag to rotate':'Drag to rotate · v ≈ 0.08, w ≈ 0.14'):'This cut misses the selected piece.';
 $('counter').value='Round '+f.k;
 $('bend').value=Math.round(f.b).toLocaleString('en-US');
 $('hits').value=f.l.toFixed(2);
 const drop=100*(1-f.b/data[0].b);
 $('result').textContent=`${i?'Bending has fallen '+drop.toFixed(1)+'% since round 1.':'Round 1 sets the starting score.'} The scores include the hidden pieces.`;
 const x=k=>10+380*k/(data.length-1),y=k=>9+65*(1-data[k].b/data[0].b);
 $('plot').innerHTML=`<path d="M10 9H390M10 74H390" stroke="#b9cfca"/><polyline stroke="#ac4828" stroke-width="3" fill="none" points="${data.map((_,j)=>x(j)+','+y(j)).join(' ')}"/><circle cx="${x(i)}" cy="${y(i)}" r="6" fill="#ac4828"/>`;
 $('pieceNote').textContent=selected<0?'Choose a color to highlight one piece in this section.':candidate?tips[selected]||'A cap fills a three-torus by making one loop bound a disk.':selected===0?'The exterior remains after the torus neighborhood is removed.':'This piece fills the missing tube.';
 [...$('parts').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===selected+1));
 play.textContent=timer?'Ⅱ Pause':i===data.length-1?'↺ Replay':'▶ Play';
}
function stop(){clearInterval(timer);timer=null}
play.onclick=()=>{
 if(timer)stop();
 else{
  if(+slider.value===data.length-1)slider.value=0;
  timer=setInterval(()=>{slider.value=+slider.value+1;if(+slider.value===data.length-1)stop();render()},520);
 }
 render();
};
slider.oninput=()=>{stop();render()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();render()}});
async function load(key){
 stop();if(active&&active!==key){selected=key==='marked'?2:1;inPlace=true}
 active=key;data=null;slider.disabled=play.disabled=true;
 $('parts').replaceChildren();renderer.clear();
 $('state').textContent='Loading slice…';
 models.forEach(b=>b.setAttribute('aria-pressed',key===b.dataset.model));
 try{
  const frames=cache[key]??=await fetch(key+'.json').then(r=>r.json());
  if(active!==key)return;
  data=frames;slider.value=0;
  const items=key==='marked'?titles:['Exterior','Refill'];
  ['All',...items].forEach((name,i)=>{
   const button=document.createElement('button');button.textContent=name;
   button.style.setProperty('--accent',i?'#'+palette[i-1]:'#bacbc8');
   button.onclick=()=>{selected=i-1;render()};$('parts').append(button);
  });
  slider.disabled=play.disabled=false;render();
 }catch(e){if(active===key)$('state').textContent='Unable to load. Choose a model to retry.';console.error(e)}
}
models.forEach(b=>b.onclick=()=>load(b.dataset.model));
home();load('marked');
