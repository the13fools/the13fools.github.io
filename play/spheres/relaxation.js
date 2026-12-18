(()=>{
const $=id=>document.getElementById(id);
const canvas=$('simulation'),play=$('relaxPlay'),level=$('level'),slider=$('frame');
function init(runs){
 let active=0,data=runs[0];
 const buttons=[...document.querySelectorAll('.runs button')];
 const colors=buttons.map(b=>getComputedStyle(b).getPropertyValue('--series').trim());
 const notes=[
   'Larch’s E candidate has 2,872 cells. Change the cut to see how many sheets appear in this five-dimensional placement.',
   'The round control starts with all vertices on the unit sphere. Try the last frame. Even a round starting mesh can change slightly.',
   'This is the same ordinary sphere stretched along one axis and compressed along another. Switch back to Round to isolate the effect of shape.'
 ];
 function select(k){
   active=k;data=runs[k];
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',k===i));
   $('runNote').textContent=notes[k];
   $('runName').textContent=buttons[k].firstChild.textContent+' · double slice';
   update();
 }
 buttons.forEach((b,k)=>b.onclick=()=>select(k));
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
 const camera=new THREE.OrthographicCamera(-2,2,2,-2,.01,12), scene=new THREE.Scene();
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
 const object=new THREE.Mesh(new THREE.BufferGeometry(),mat);scene.add(object);
 let drag,timer,span=1.35;
 const draw=()=>renderer.render(scene,camera);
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
 $('homeView').onclick=home;
 const decode=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
 const graphs=runs.map(data=>data.map((f,i)=>[5+190*i/(data.length-1),5+46*(1-f.score)/.06]));
 function update(){
  const i=+slider.value,j=+level.value,f=data[i];
  const [raw,triangles]=f.cuts[4+j],p=decode(raw,Int16Array),idx=decode(triangles,Uint16Array);
  const vertices=new Float32Array(3*idx.length),edges=new Float32Array(vertices.length);
  idx.forEach((v,k)=>{
    for(let q=0;q<3;q++)vertices[3*k+q]=p[3*v+q]/15000;
    edges[3*k+k%3]=1;
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('bary',new THREE.Float32BufferAttribute(edges,3));g.computeVertexNormals();
  object.geometry.dispose();object.geometry=g;
  // Round up each cut’s maximum radius across all frames, leaving room to rotate.
  const size=[1.27,1.81,1.70,1.52,1.40,1.48,1.38,1.16,1.16][4+j];
  if(size!==span){span=size;fit()}else draw();
  $('objective').textContent=(100*f.score).toFixed(2)+'%';
  $('frameOut').value=i+' / '+(data.length-1);
  $('cutOut').value=(j*.15).toFixed(2);
  $('curve').innerHTML=graphs.map((graph,k)=>{
    buttons[k].querySelector('output').value=(100*runs[k][i].score).toFixed(2)+'%';
    const [x,y]=graph[i];
    return `<polyline points="${graph.join(' ')}" stroke="${colors[k]}" opacity="${active===k?1:.58}" fill="none" stroke-width="${active===k?3:1.6}"/><circle cx="${x}" cy="${y}" r="${active===k?4:2.5}" fill="${colors[k]}"/>`;
  }).join('');
  if(!timer)play.textContent=i===data.length-1?'↺ Replay':'▶ Play';
 }
 function stop(){clearInterval(timer);timer=null;update()}
 play.onclick=()=>{
  if(timer)return stop();
  if(+slider.value===data.length-1)slider.value=0;
  play.textContent='Ⅱ Pause';
  timer=setInterval(()=>{slider.value=+slider.value+1;if(+slider.value===data.length-1)stop();else update()},285);
  update();
 };
 level.oninput=update;slider.oninput=stop;
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)stop()});
 slider.max=data.length-1;
 fit();home();select(0);
 $('loading').hidden=true;play.disabled=slider.disabled=level.disabled=false;
}
Promise.all(['relaxation','round','stretched'].map(name=>fetch(name+'.json').then(r=>r.json()))).then(init).catch(err=>{
 console.error(err);$('loading').textContent='The replay needs WebGL 2 and the recorded slice data. Reload to retry.';
});
})();
