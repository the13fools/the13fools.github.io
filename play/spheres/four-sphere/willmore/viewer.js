// All lengths and curvatures used in the score precede display scaling.
function createView(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,40);
  camera.position.z=10;
  const material=new THREE.ShaderMaterial({
    side:2,uniforms:{style:{value:0},cut:{value:0}},
    vertexShader:`
      attribute vec3 coord;
      attribute vec3 tint;
      varying vec3 N,C,Q;
      varying float depth;
      void main(){
        N=normalMatrix*normal; C=tint; Q=coord;
        vec4 p=modelViewMatrix*vec4(position,1.);
        depth=p.z+10.;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float style,cut;
      varying vec3 N,C,Q;
      varying float depth;
      void main(){
        if(cut>.5 && depth>0.)discard;
        vec3 n=normalize(N);
        if(n.z<0.) n=-n;
        vec3 l=normalize(vec3(-.45,.72,.68));
        float light=.54+.44*max(dot(n,l),0.)+.10*n.z;
        float gloss=pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),36.);
        vec3 color=C*light+.24*gloss+.16*pow(1.-n.z,3.);
        if(style<.5){
          vec2 d=abs(fract(Q.xy+.5)-.5)/max(fwidth(Q.xy),vec2(.001));
          float line=1.-smoothstep(.1,1.,min(d.x,d.y));
          color=mix(color,vec3(.04,.18,.22),line*.42*smoothstep(.01,.1,Q.z));
        }else{
          vec3 d=Q/max(fwidth(Q),vec3(.0001));
          float line=1.-smoothstep(.0,1.,min(d.x,min(d.y,d.z)));
          color*=1.-line*(style>1.5?.12:.28);
        }
        gl_FragColor=vec4(color,1.);
      }`
  });
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),material);
  scene.add(mesh);
  let span=1.6,drag;
  function draw(){renderer.render(scene,camera)}
  function fit(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.setSize(w,h,false);
    const v=Math.max(span*h/w,span*.78);
    Object.assign(camera,{left:-v*w/h,right:v*w/h,top:v,bottom:-v});
    camera.updateProjectionMatrix();
    draw();
  }
  new ResizeObserver(fit).observe(canvas);
  function home(){mesh.rotation.set(-.20,-.34,.04,'YXZ');draw()}
  function rotate(x,y){mesh.rotateOnWorldAxis(new THREE.Vector3(0,1,0),x);mesh.rotateOnWorldAxis(new THREE.Vector3(1,0,0),y);draw()}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e};
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onpointermove=e=>{if(drag){rotate((e.clientX-drag.clientX)*.01,(e.clientY-drag.clientY)*.01);drag=e}};
  canvas.onkeydown=e=>{
    const d={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowDown:[0,.12],ArrowUp:[0,-.12]}[e.key];
    if(d){e.preventDefault();rotate(...d)}
  };
  home();
  const palette=[[.13,.41,.60],[.28,.80,.75],[1,.86,.53],[1,.39,.22]];
  function heat(v){
    const t=Math.max(0,Math.min(2.999,v*1.18)),i=Math.floor(t);
    return palette[i].map((x,j)=>x+(t-i)*(palette[i+1][j]-x));
  }
  function show({position,tint,coord,index,normal},size,style,cut=false){
    const g=new THREE.BufferGeometry();
    for(const [k,v] of Object.entries({position,tint,coord,normal}))
      if(v)g.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
    if(index)g.setIndex(index);
    if(!normal)g.computeVertexNormals();
    mesh.geometry.dispose();mesh.geometry=g;mesh.visible=true;
    material.uniforms.style.value=style;material.uniforms.cut.value=+cut;
    if(size!==span){span=size;fit()}else draw();
  }
  function smooth(n,a,b,R=1,scaleDemo=false){
    const position=[],tint=[],coord=[],normal=[],index=[],m=160,k=88;
    for(let i=0;i<=m;i++){
      const {x,r,nx,nr,H}=Bending.profile(i*Math.PI/m,n,a,b),c=heat(Math.abs(H)/n/R);
      for(let j=0;j<=k;j++){
        const u=Math.cos(j*2*Math.PI/k),v=Math.sin(j*2*Math.PI/k);
        position.push(R*x,R*r*u,R*r*v);normal.push(nx,nr*u,nr*v);
        coord.push(20*i/m,22*j/k,r);tint.push(...c);
        if(i<m&&j<k){
          const p=i*(k+1)+j;
          index.push(p,p+k+1,p+1,p+1,p+k+1,p+k+2);
        }
      }
    }
    show({position,tint,coord,index,normal},scaleDemo?2.58:Math.max(1.87,1.37*a),0);
  }
  function triangles(){
    const position=[],tint=[],coord=[];
    function add(poly,color){
      for(let j=2;j<poly.length;j++){
        for(const p of [poly[0],poly[j-1],poly[j]]){
          position.push(p[0],p[1],p[2]);tint.push(...(color||heat(p[3]/3)));
        }
        coord.push(1,0,0,0,1,0,0,0,1);
      }
    }
    return {position,tint,coord,add};
  }
  const decode=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
  function shell(D,f,w){
    D.T??=decode(D.tets,Int32Array);
    f.pos??=Float32Array.from(decode(f.X,Int16Array),x=>x*D.scale);
    f.bendField??=Float32Array.from(decode(f.H,Uint8Array),x=>x*D.Hmax/255);
    const P=f.pos,H=f.bendField,dist=new Float64Array(D.nv),g=triangles();
    let extent=0,rad=0;
    for(let i=0;i<D.nv;i++){
      extent=Math.max(extent,Math.abs(P[i*4+3]));
      rad=Math.max(rad,Math.hypot(P[4*i],P[4*i+1],P[4*i+2]));
    }
    const level=w*extent+1e-6;
    for(let i=0;i<D.nv;i++)dist[i]=P[4*i+3]-level;
    Bending.slice(D.T,dist,(a,b,t)=>{
      const p=[0,1,2].map(j=>(1-t)*P[4*a+j]+t*P[4*b+j]);
      return [...p,H[a]*(1-t)+H[b]*t];
    },p=>g.add(p));
    show(g,Math.max(1.77,rad*1.40),1);
    return level;
  }
  function core(D,angle,cut,groups,focus){
    const theta=angle*Math.PI/180+1e-4,c=Math.cos(theta),s=Math.sin(theta);
    const X=D.x,Y=D.y,h=new Float64Array(X.length/2),r=new Float64Array(h.length);
    const g=triangles(),faces=new Set();
    let count=0;
    for(let i=0;i<h.length;i++){
      h[i]=-s*X[2*i]+c*X[2*i+1];r[i]=c*X[2*i]+s*X[2*i+1];
    }
    Bending.slice(D.tets,h,(a,b,t)=>{
      const rr=r[a]+t*(r[b]-r[a]);
      const y=[0,2,1].map(j=>Y[3*a+j]+t*(Y[3*b+j]-Y[3*a+j]));
      const scale=(.55+(rr-.5)*1.15)/(Math.hypot(...y)||1);
      return [...y.map(q=>q*scale),rr];
    },(p,k)=>{
      if(p.some(v=>v[3]<=0))return;
      const id=D.labels[k];
      faces.add(id);count++;
      const index=groups.findIndex(group=>group.ids.includes(id));
      if(focus<0||focus===index)g.add(p,groups[index].color);
    });
    // The outer boundary in the x plane is a square. Fit the current
    // ray to its outer edge, leaving room for the overlay while rotating.
    const outer=.55+(1.5/Math.max(Math.abs(c),Math.abs(s))-.5)*1.15;
    show(g,outer*(canvas.clientHeight<400?1.84:1.6),2,cut);
    return {faces,count};
  }
  return {smooth,shell,core,home,clear(){mesh.visible=false;draw()}};
}
