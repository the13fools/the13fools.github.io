(()=>{
const $=id=>document.getElementById(id);
const canvas=$('heat'),run=$('diffuse'),tau=$('tau');
function sphere(depth){
  const points=[[1,0,0],[0,1,0],[-1,0,0],[0,-1,0],[0,0,1],[0,0,-1]];
  let faces=[];
  for(let i=0;i<4;i++)faces.push([i,(i+1)%4,4],[(i+1)%4,i,5]);
  const edges=new Map();
  function midpoint(i,j){
    const key=Math.min(i,j)*8192+Math.max(i,j);
    if(!edges.has(key)){
      const v=points[i].map((x,k)=>x+points[j][k]),r=Math.hypot(...v);
      edges.set(key,points.push(v.map(x=>x/r))-1);
    }
    return edges.get(key);
  }
  for(let l=0;l<depth;l++)faces=faces.flatMap(([a,b,c])=>{
    const d=midpoint(a,b),e=midpoint(b,c),f=midpoint(c,a);
    return [[a,d,f],[d,b,e],[f,e,c],[d,e,f]];
  });
  return {points,faces};
}
function init({instance}){
  const wasm=instance.exports,base=wasm.storage(),buffer=wasm.memory.buffer;
  // Layout matches the static work arrays in heat.c.
  const N=4098,field=new Float64Array(buffer,base,N+1);
  const row=new Int32Array(buffer,base+8*(4*N+1),N+1);
  const col=new Int32Array(buffer,row.byteOffset+row.byteLength,6*N);
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,10);
  camera.position.z=4;
  const mat=new THREE.ShaderMaterial({
    vertexShader:`attribute float temperature;
      attribute vec3 bary;
      varying vec3 n,b; varying float t;
      void main(){
        n=normalMatrix*position; b=bary; t=temperature;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 n,b; varying float t;
      void main(){
        float h=sqrt(clamp(t,0.,1.));
        vec3 c=mix(vec3(.14,.26,.57),vec3(.13,.8,.76),smoothstep(0.,.36,h));
        c=mix(c,vec3(1.,.8,.32),smoothstep(.36,.7,h));
        c=mix(c,vec3(1.,.35,.15),smoothstep(.7,1.,h));
        vec3 d=b/max(fwidth(b),vec3(.0001));
        float wire=1.-smoothstep(.0,.85,min(min(d.x,d.y),d.z));
        vec3 v=normalize(n);
        c*=.65+.37*max(0.,dot(v,normalize(vec3(-.45,.65,.8))));
        gl_FragColor=vec4(c*(1.-.32*wire)+.26*pow(1.-abs(v.z),3.),1.);
      }`
  });
  const ball=new THREE.Mesh(new THREE.BufferGeometry(),mat);
  scene.add(ball);
  let points,index,temp,timer,drag;
  function draw(){renderer.render(scene,camera)}
  function fit(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const y=1.1*Math.max(1,h/w);
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h,false);
    Object.assign(camera,{top:y,bottom:-y,left:-y*w/h,right:y*w/h});
    camera.updateProjectionMatrix();draw();
  }
  function paint(){
    index.forEach((v,i)=>temp.array[i]=field[v]);
    temp.needsUpdate=true;draw();
  }
  function pause(){clearInterval(timer);timer=null;run.textContent='▶ Run'}
  function seed([a,b,c]){
    pause();
    $('heatCount').value=0;
    points.forEach(([x,y,z],i)=>field[i]=Math.exp(-23*(1-a*x-b*y-c*z)));
    $('iters').textContent=$('resid').textContent='—';
    paint();
  }
  function reset(){
    ball.rotation.set(0,0,0);
    seed([-.4,.4,Math.sqrt(.68)]);
  }
  function build(){
    const mesh=sphere(+$('meshSize').value);
    points=mesh.points;index=mesh.faces.flat();
    const neighbors=points.map(()=>new Set());
    for(const [a,b,c] of mesh.faces){
      neighbors[a].add(b).add(c);neighbors[b].add(a).add(c);neighbors[c].add(a).add(b);
    }
    let count=0;
    neighbors.forEach((list,i)=>{
      row[i]=count;for(const j of list)col[count++]=j;
    });
    row[points.length]=count;
    $('nnz').textContent=(count+points.length).toLocaleString('en-US');
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(index.flatMap(i=>points[i]),3));
    const wire=new Float32Array(index.length*3);
    index.forEach((_,i)=>wire[3*i+i%3]=1);
    g.setAttribute('bary',new THREE.Float32BufferAttribute(wire,3));
    temp=new THREE.Float32BufferAttribute(new Float32Array(index.length),1);
    g.setAttribute('temperature',temp);
    ball.geometry.dispose();ball.geometry=g;reset();
  }
  function step(){
    const k=wasm.step(points.length,+tau.value/10);
    $('heatCount').value=Number($('heatCount').value)+1;
    $('iters').textContent=k;
    $('resid').textContent=field[N].toExponential(1);
    paint();
    if(!k||field[N]>1e-10)pause();
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,moved:false};
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<4)return;
    drag={x:e.clientX,y:e.clientY,moved:true};
    ball.rotation.y+=.01*dx;ball.rotation.x+=.01*dy;draw();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onpointerup=e=>{
    if(!drag||drag.moved)return;
    const r=canvas.getBoundingClientRect();
    const x=(2*(e.clientX-r.left)/r.width-1)*camera.right;
    const y=(1-2*(e.clientY-r.top)/r.height)*camera.top;
    if(x*x+y*y>1)return;
    const z=Math.sqrt(1-x*x-y*y),m=ball.matrixWorld.elements;
    seed([0,4,8].map(i=>m[i]*x+m[i+1]*y+m[i+2]*z));
  };
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    ball.rotation.y+=.12*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
    ball.rotation.x+=.12*((e.key==='ArrowDown')-(e.key==='ArrowUp'));draw();
  };
  run.onclick=()=>{
    if(timer)return pause();
    run.textContent='Ⅱ Pause';timer=setInterval(step,125);step();
  };
  $('oneStep').onclick=()=>{pause();step()};
  $('restart').onclick=reset;
  $('meshSize').onchange=build;
  tau.oninput=()=>{
    const t=+tau.value/10;
    $('tauVal').value=t.toFixed(1);
    $('sampleRow').textContent=`At τ = ${t.toFixed(1)}, this row has ${(1+6*t).toFixed(1)} on the diagonal and six entries of −${t.toFixed(1)}.`;
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  new ResizeObserver(fit).observe(canvas);
  build();fit();tau.oninput();
  $('backend').textContent='WebAssembly · f64';
  run.disabled=$('oneStep').disabled=$('restart').disabled=false;
}
fetch('heat.wasm').then(r=>r.arrayBuffer()).then(bytes=>WebAssembly.instantiate(bytes)).then(init).catch(e=>{
  console.error(e);$('backend').textContent='Requires WebAssembly and WebGL 2';
});
})();
