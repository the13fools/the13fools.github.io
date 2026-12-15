// A surface of revolution illustrates the 2D version of connected sum.
// A seam in this model is a circle. Its 4D counterpart is an S³.
function makeDiagram(canvas) {
  let renderer;
  try {renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true})}
  catch {
    // Keep the construction legible if WebGL is disabled.
    const alt=document.createElement('div');
    alt.className='fallback';
    canvas.replaceWith(alt);
    return (colors,mode)=>{
      const round=mode==='round';
      alt.textContent='';
      (round?['#47868a']:colors).forEach((c,i)=>{
        const bead=document.createElement('span');
        bead.style.background='radial-gradient(circle at 33% 23%,white,'+c+' 52%,#143334)';
        alt.append(bead);
        if(mode==='product' && !i) alt.append('×');
      });
      alt.style.gap=mode==='open'?'10px':'0';
    };
  }
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,50);
  camera.position.z=20;
  const root=new THREE.Group();
  scene.add(root);
  const m=76,n=96;
  const tau=2*Math.PI;
  const indices=[],uv=[];
  for(let a=0;a<=m;a++) for(let b=0;b<=n;b++) {
    uv.push(a/m,b/n);
    if(a===m||b===n) continue;
    const j=a*(n+1)+b;
    indices.push(j,j+1,j+n+1,j+1,j+n+2,j+n+1);
  }
  function part() {
    const geo=new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    for (const key of ['position','normal'])
      geo.setAttribute(key,new THREE.Float32BufferAttribute(new Float32Array(3*uv.length/2),3));
    const mat=new THREE.ShaderMaterial({
      side:2,
      uniforms:{tone:{value:new THREE.Vector3()},ends:{value:new THREE.Vector3()},density:{value:1},point:{value:0},piece:{value:new THREE.Vector3()}},
      vertexShader:`
        varying vec3 N;
        varying vec2 st;
        void main(){
          N=normalMatrix*normal;
          st=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 N;
        varying vec2 st;
        uniform vec3 tone,ends,piece;
        uniform float density,point;
        float stroke(float x, float thickness) {
          float w=max(fwidth(x),0.0001);
          return (1.-smoothstep(thickness*.4,thickness*1.3+0.35,abs(fract(x+.5)-.5)/w))
                 *(1.-smoothstep(.19,.55,w));
        }
        void main(){
          vec3 v=normalize(N);
          float back=step(v.z,-.0001);
          vec3 L=normalize(vec3(-.5,.78,.55));
          float d=clamp(.35+.65*dot(v,L),0.,1.);
          float edge=pow(1.-abs(v.z),3.);
          vec3 col=mix(tone*.34,tone*1.06,d);
          col+=vec3(.24,.22,.18)*pow(d,3.)*(1.-.4*point);
          col+=vec3(.10,.16,.17)*max(-v.y,0.);
          col+=vec3(.22,.21,.16)*pow(max(dot(v,normalize(L+vec3(0.,0.,1.))),0.),18.)*(1.-.45*point);
          col+=.14*edge;
          col=mix(col,tone*.28+.032,back*.94);
          float full=(piece.x+st.x)/piece.y;
          float lat=mix(stroke(st.x*12.*density,.49),stroke(full*12.,.49),piece.z);
          float lon=mix(stroke(st.y*24.*density,.48),stroke(st.y*24.,.48),piece.z);
          float grid=max(lat,lon);
          col=mix(col,vec3(.98,1.,.95),.45*grid);
          float axis=mix(stroke(2.*st.x,1.),stroke(2.*full,1.),piece.z)*.52;
          col=mix(col,vec3(.96,1.,.86),axis);
          float border=min(st.x+1.-ends.x,1.-st.x+1.-ends.y);
          float seam=(1.-piece.z)*(1.-smoothstep(.039,.046+fwidth(st.x)*.5,border));
          col=mix(col,mix(vec3(.83,.35,.07),vec3(1.,.83,.33),d),seam);
          if(point>.5){
            vec2 dp=(st-vec2(.53,.18))*vec2(1.,1.99);
            float b=length(dp);
            col=mix(col,vec3(.16,.12,.02),1.-smoothstep(.042,.050,b));
            col=mix(col,vec3(1.,.76,.1),1.-smoothstep(.030,.038,b));
          }
          gl_FragColor=vec4(col,1.);
        }`
    });
    const mesh=new THREE.Mesh(geo,mat);
    mesh.frustumCulled=false;
    root.add(mesh);
    return mesh;
  }
  const angles=Array.from({length:n+1},(_,i)=>[Math.cos(i*tau/n),Math.sin(i*tau/n)]);
  const mix=(a,b,f)=>a+(b-a)*f;
  function shape(mesh,index,total,open,round) {
    const left=index>0,right=index<total-1;
    // Close the exterior poles smoothly. At an inner end the open rim
    // stays at positive radius and becomes horizontal at the joined neck.
    const profile=[];
    const lo=left ? .51*open : 0, hi=Math.PI-(right ? .51*open : 0);
    const center=(index-(total-1)/2)*(2.28+.32*open);
    for(let a=0;a<=m;a++){
      const angle=lo+(hi-lo)*a/m;
      const interior=angle<Math.PI/2?left:right;
      const s=Math.sin(angle),c=Math.cos(angle);
      const adjust=interior ? .23*(1-open) : 0;
      const neck=interior ? .32*(1-open) : 0;
      const collar=interior ? .14*(1-open)*(2*angle/Math.PI-1)**5 : 0;
      const x=center-c*(1-adjust)+adjust*(2*angle/Math.PI-1)+collar;
      const radius=Math.sqrt(s*s+neck*neck*c*c);
      // Reparameterize each piece as one latitude band of the same round sphere.
      const t=Math.PI*(index+a/m)/total;
      profile.push({x:mix(x,-Math.cos(t),round),radius:mix(radius,Math.sin(t),round)});
    }
    const {position,normal}=mesh.geometry.attributes;
    for(let a=0;a<=m;a++) {
      const start=profile[Math.max(0,a-1)],end=profile[Math.min(m,a+1)];
      const {x,radius}=profile[a];
      const dx=end.x-start.x, dr=end.radius-start.radius;
      const length=Math.hypot(dx,dr);
      for(let b=0;b<=n;b++) {
        const j=a*(n+1)+b, [c,s]=angles[b];
        position.setXYZ(j,x,c*radius,s*radius);
        normal.setXYZ(j,-dr/length,dx*c/length,dx*s/length);
      }
    }
    position.needsUpdate=normal.needsUpdate=true;
    mesh.material.uniforms.ends.value.set(+left,+right,0);
  }
  function tint(hex) {
    return new THREE.Vector3(...hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255));
  }
  const models=[];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let count=1,mode='',width=0,height=0,frame,phase=0;
  let yaw=0,pitch=0,turn=0,origin;
  function render() {
    if(!width||!height)return;
    const aspect=width/height;
    const round=Math.max(0,phase);
    const length=mode==='product'?2.5:mix(1+(count-1)*(1.14+.16*turn),1,round);
    const half=Math.max(1.25,(length+.12)/(.92*aspect));
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.updateProjectionMatrix();
    root.rotation.set(pitch,yaw+.32*turn,count>1 && mode!=='product' ? 1.2*round**4 : 0);
    renderer.render(scene,camera);
  }
  new ResizeObserver(()=>{
    width=canvas.clientWidth;height=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2.5));
    renderer.setSize(width,height,false);
    render();
  }).observe(canvas);
  canvas.onpointerdown=e=>{
    origin=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId);
  };
  canvas.onlostpointercapture=()=>origin=null;
  canvas.onpointermove=e=>{
    if(!origin)return;
    yaw=origin[2]+(e.clientX-origin[0])*.013;
    pitch=origin[3]+(e.clientY-origin[1])*.013;
    if(mode==='product')yaw=Math.max(-.17,Math.min(.17,yaw));
    render();
  };
  canvas.ondblclick=()=>{yaw=pitch=0;render()};
  return (colors,view,factor=0,reset=false)=>{
    cancelAnimationFrame(frame);
    const product=view==='product';
    const goal=view==='round'?1:view==='open'?-1:0;
    const animated=mode && mode!==view && !product && mode!=='product' &&
      count===colors.length && !reduced.matches;
    if(reset || mode!==view){yaw=pitch=0}
    mode=view;count=colors.length;
    while(models.length<count)models.push(part());
    const tones=colors.map((color,i)=>tint(product&&factor&&factor!==i+1?'#8ca39c':color));
    const common=tint('#518c98');
    const start=phase;
    const duration=animated?Math.abs(goal-start)*740:0;
    const begin=performance.now();
    const paint=now=>{
      const f=duration?Math.min(1,Math.max(0,(now-begin)/duration)):1;
      phase=mix(start,goal,f*f*(3-2*f));
      const round=Math.max(0,phase);
      turn=count>1?Math.max(0,-phase):0;
      models.forEach((mesh,i)=>{
        mesh.visible=i<count;
        if(!mesh.visible)return;
        shape(mesh,product?0:i,product?1:count,turn,round);
        const u=mesh.material.uniforms;
        u.piece.value.set(i,count,round);
        u.tone.value.copy(tones[i]).lerp(common,round);
        u.point.value=product&&(!factor||factor!==i+1)?1:0;
        u.density.value=count>3?.5:1;
        mesh.position.x=product?(i-.5)*3:0;
        mesh.rotation.set(0,0,count===1||product?1.20:0);
      });
      canvas.parentElement.style.setProperty('--width',count>1?mix(1.25,.68,round):.68);
      render();
      if(f<1)frame=requestAnimationFrame(paint);
    };
    paint(begin);
  };
}
