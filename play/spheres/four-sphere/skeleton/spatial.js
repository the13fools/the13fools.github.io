// Small orthographic viewer shared by the fold and leaf studies.
function spatial(canvas,paint){
 const T=THREE,V=T.Vector3;
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})}
 catch(e){canvas.replaceWith('This model needs WebGL 2. The diagrams and explanation below are still available.');return}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,3,-3,.1,80);
 const light=new T.DirectionalLight(0xffffff,2.1);
 light.position.set(-4,-5,7);scene.add(light,new T.HemisphereLight(0xffffff,0x97bed9,1.72));
 const solid=new T.MeshStandardMaterial({roughness:.58});
 const rods=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,12),solid,5200);
 const dots=new T.InstancedMesh(new T.SphereGeometry(1,14,10),solid,5200);
 for(const item of [rods,dots]){item.frustumCulled=false;scene.add(item)}
 const axis=new V(0,1,0),m=new T.Matrix4(),q=new T.Quaternion(),c=new T.Color();
 const vector=p=>new V(...p);
 function add(mesh,p,s,col){
   const i=mesh.count++;
   mesh.setMatrixAt(i,m.compose(p,q,s));mesh.setColorAt(i,c.set(col));
 }
 function dot(p,r,col){q.identity();add(dots,vector(p),new V(r,r,r),col)}
 function rod(a,b,r,col){
   const A=vector(a),B=vector(b),dir=B.clone().sub(A),len=dir.length();
   if(len<1e-6)return;
   q.setFromUnitVectors(axis,dir.normalize());
   add(rods,A.lerp(B,.5),new V(r,len,r),col);
 }
 function path(f,n,r,col,round=false){
   let a=f(0);
   if(round)dot(a,r,col);
   for(let i=1;i<=n;i++){const b=f(i/n);rod(a,b,r,col);if(round)dot(b,r,col);a=b}
 }
 const pool=[];
 let used;
 function sheet(f,n,l,col,opacity,lit=false){
   let obj=pool[used];
   if(!obj||obj.n!==n||obj.l!==l||obj.lit!==lit){
     if(obj){scene.remove(obj);obj.geometry.dispose();obj.material.dispose()}
     const geo=new T.BufferGeometry(),indices=[];
     geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(3*(n+1)*(l+1)),3));
     for(let j=0;j<l;j++)for(let i=0;i<n;i++){
       const a=j*(n+1)+i,b=a+n+1;indices.push(a,a+1,b,b,a+1,b+1);
     }
     geo.setIndex(indices);
     const Mat=lit?T.MeshStandardMaterial:T.MeshBasicMaterial;
     obj=pool[used]=new T.Mesh(geo,new Mat({side:T.DoubleSide,transparent:true}));
     Object.assign(obj,{n,l,lit,frustumCulled:false});scene.add(obj);
   }
   used++;obj.visible=true;obj.material.color.set(col);obj.material.opacity=opacity;obj.material.depthWrite=opacity===1;
   const pos=obj.geometry.attributes.position;
   for(let j=0;j<=l;j++)for(let i=0;i<=n;i++)pos.setXYZ(j*(n+1)+i,...f(i/n,j/l));
   pos.needsUpdate=true;if(lit)obj.geometry.computeVertexNormals();
 }
 let yaw,pitch,size;
 function view(a,b,s){yaw=a;pitch=b;size=s}
 view(.63,.48,2.65);
 function render(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const r=Math.max(size,(canvas.id==="torus"?3.22:size)*h/w);
   Object.assign(camera,{left:-r*w/h,right:r*w/h,top:r,bottom:-r});
   camera.position.set(-Math.sin(yaw)*Math.cos(pitch),-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch)).multiplyScalar(18);
   camera.up.set(0,0,1);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
   renderer.render(scene,camera);
 }
 function draw(){
   used=rods.count=dots.count=0;paint({path,rod,dot,sheet,view});
   for(let i=used;i<pool.length;i++)pool[i].visible=false;
   for(const o of [dots,rods]){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}
   render();
 }
 let x,y;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY};
 canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId))return;
   yaw+=(e.clientX-x)*.011;pitch=Math.max(-1.56,Math.min(1.56,pitch+(e.clientY-y)*.011));x=e.clientX;y=e.clientY;render();
 };
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));
 new ResizeObserver(()=>{renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);render()}).observe(canvas);
 return {draw,view};
}
