// Shared depth-tested triangle renderer and direct picking for the band,
// the two octahedral charts and the development of an edge neighborhood.
const MeshView=(()=>{
  'use strict';
  const {Vector3:V,Quaternion:Q,Matrix4:M}=THREE;
  const MC=MeshConnection,[X,Y,Z]=MC.axes;
  const {PI,sin,cos,hypot,min,max,abs}=Math,clamp=(v,l,h)=>max(l,min(h,v));
  const gold='#ffbf54',mint='#77f3cb',white='#f9f8e8',ink='#0a2430';
  const tones={gold:[1,.69,.24],green:[.32,.87,.68],blue:[.44,.72,.85],shade:[.32,.55,.68],lilac:[.68,.62,.90]};
  const child=(v,k,d)=>v.clone().addScaledVector(k,d);
  const spin=(v,q)=>v.clone().applyQuaternion(q);
  const sum=(a,b)=>a.clone().add(b);
  const polar=(a,r)=>new V(cos(a)*r,sin(a)*r,0);
  function create(canvas,overlay,band,mesh) {
    const ctx=overlay.getContext('2d');
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    const renderer=gl?new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):null;
    const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.05,40);
    const geo=new THREE.BufferGeometry(),cap=64;
    for(const name of ['position','tint','bary'])geo.setAttribute(name,new THREE.Float32BufferAttribute(new Float32Array(cap*9),3));
    for(let i=0;i<cap*3;i++)geo.attributes.bary.setXYZ(i,+(i%3===0),+(i%3===1),+(i%3===2));
    const material=new THREE.ShaderMaterial({
      side:THREE.DoubleSide,
      vertexShader:`
        attribute vec3 tint,bary;
        varying vec3 c,b;
        void main(){ b=bary;c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`
        varying vec3 c,b;
        void main(){
          vec3 edge=b/max(vec3(.00001),fwidth(b));
          float d=min(min(edge.x,edge.y),edge.z);
          vec3 paint=c+.075*(b.x-b.z)+.04*sin(b.y*3.14159);
          paint=mix(paint,vec3(.90,1.,1.),.3*(1.-smoothstep(1.,3.,d)));
          gl_FragColor=vec4(mix(vec3(.025,.105,.15),paint,smoothstep(.18,1.8,d)),1.);
        }`
    });
    const object=new THREE.Mesh(geo,material);
    object.frustumCulled=false;scene.add(object);
    let width,height,scale,pose,items,centers,config;
    const right=new V(),up=new V(),front=new V();
    function resize() {
      width=overlay.clientWidth;height=overlay.clientHeight;
      const dpr=min(2,devicePixelRatio||1);
      overlay.width=Math.round(width*dpr);overlay.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      if(renderer){renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);}
    }
    function center(page,map,overhead=false){
      const look=page===0?new V(.8,-.28,.93):map?new V(1.18,-.56,.8):overhead?Z.clone():new V(.04,-.88,1.45);
      look.normalize();
      const h=new V().crossVectors(overhead?Y:Z,look).normalize();
      pose=new Q().setFromRotationMatrix(new M().makeBasis(h,new V().crossVectors(look,h),look));
    }
    function orbit(x,y){
      pose.multiply(MC.around(Y,-x*.009)).multiply(MC.around(X,-y*.009)).normalize();
    }
    function setup() {
      const {page,map,gap}=config;
      right.copy(X).applyQuaternion(pose);up.copy(Y).applyQuaternion(pose);front.copy(Z).applyQuaternion(pose);
      scale=page===0?min(width*.36,height*.43)/(1+.51*gap):
        map?min(width*.22,height*.39)/(1+.25*gap):min(width*.483,height*.51)/(1+.4*gap);
      camera.position.copy(front).multiplyScalar(8);
      camera.quaternion.copy(pose);
      camera.left=-(camera.right=width*.5/scale);
      camera.bottom=-(camera.top=height*.5/scale);
      camera.updateProjectionMatrix();
    }
    function project(p){
      return {x:width*.5+scale*p.dot(right),y:height*.5-scale*p.dot(up),z:p.dot(front)};
    }
    function face(v,id,tone) {
      const n=new V().subVectors(v[1],v[0]).cross(new V().subVectors(v[2],v[0])).normalize();
      if(n.dot(front)<0)n.negate();
      const f=.69+.24*n.dot(front)+.23*n.dot(up)-.15*n.dot(right);
      const c=tone.map(t=>t*f+.02);
      const base=items.length*3;
      v.forEach((p,j)=>{
        geo.attributes.position.setXYZ(base+j,p.x,p.y,p.z);
        geo.attributes.tint.setXYZ(base+j,...c);
      });
      items.push({id,c,p:v.map(project),z:MC.mean(v).dot(front)});
    }
    function tetra(pts,id,col,marked=-1) {
      centers[id]=MC.mean(pts);
      for(let i=0;i<4;i++)face(MC.without(i).map(k=>pts[k]),id,i===marked?col.map(t=>min(1,t*1.28)):col);
    }
    function drawFaces(){
      for(const key of ['position','tint'])geo.attributes[key].needsUpdate=true;
      geo.setDrawRange(0,items.length*3);
      if(renderer)renderer.render(scene,camera);
      else for(const {p,c} of items.sort((a,b)=>a.z-b.z)) {
        ctx.beginPath();for(const t of p)ctx.lineTo(t.x,t.y);ctx.closePath();
        ctx.fillStyle='rgb('+c.map(t=>Math.round(t*255)).join(',')+')';ctx.fill();
        ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.stroke();
      }
    }
    function pick(x,y) {
      let best=-1,z=-Infinity;
      for(const item of items){
        const [a,b,c]=item.p;
        const area=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
        if(abs(area)<.01)continue;
        const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/area;
        const v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/area;
        const d=a.z*u+b.z*v+c.z*(1-u-v);
        if(u>=0&&v>=0&&u+v<=1&&d>z){best=item.id;z=d;}
      }
      return best;
    }
    function line(pts,color,w,dash=[]){
      ctx.beginPath();ctx.setLineDash(dash);
      for(const p of pts)ctx.lineTo(p.x,p.y);
      ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();ctx.setLineDash([]);
    }
    function point(p,r,c,border=ink){
      ctx.beginPath();ctx.arc(p.x,p.y,r,0,PI*2);ctx.fillStyle=c;ctx.fill();
      ctx.lineWidth=1.7;ctx.strokeStyle=border;ctx.stroke();
    }
    function label(p,text,c,small=false){
      const size=small?11:13;
      ctx.font='600 '+size+'px ui-monospace,monospace';
      ctx.textBaseline='middle';ctx.textAlign='center';
      const w=ctx.measureText(text).width+12,h=small?19:24;
      const x=clamp(p.x,w/2+2,width-w/2-2),y=clamp(p.y,h/2+1,height-h/2-1);
      ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,5);ctx.fillStyle='#071f2ee8';ctx.fill();
      ctx.fillStyle=c;ctx.fillText(text,x,y+.4);
    }
    function arrow(a,b,c,w=3){
      const p=project(a),q=project(b),x=q.x-p.x,y=q.y-p.y,l=hypot(x,y);
      if(l<5){point(p,w,c);return;}
      const r=min(.35,3*w/l);
      for(const [color,weight] of [[ink,w+2.9],[c,w]]) {
        line([p,q],color,weight);
        for(const k of [-.55,.55])line([q,{x:q.x-r*(x+k*y),y:q.y-r*(y-k*x)}],color,weight);
      }
    }
    function bandMesh(){
      const {triangle:i,gap}=config,n=band.faces.length,j=(i+1)%n;
      const local=[];
      band.faces.forEach((f,k)=>{
        const v=f.pts.map(p=>child(p,f.center,gap*.68));
        local.push(v);
        face(v,k,k===i?tones.gold:k===j?tones.green:tones.blue);
      });
      drawFaces();
      const f=band.faces[i];
      const seg=k=>f.shared.map(v=>local[k][band.faces[k].ids.indexOf(v)]);
      const a=seg(i),b=seg(j);
      for(let k=0;k<2;k++){
        const ends=[project(a[k]),project(b[k])];
        line(ends,ink,3.4);line(ends,white,1.5,[3,4]);
      }
      for(const [id,e,c] of [[i,a,gold],[j,b,mint]]) {
        const center=MC.mean(local[id]);
        const start=e[0].clone().lerp(center,.16),end=e[1].clone().lerp(center,.16);
        arrow(start,end,c,2.7);point(project(start),3.5,c);
      }
      const center=MC.mean(local[i]);
      const normal=band.faces[i].normal;
      const end=child(center,normal,.37*config.normal);
      arrow(center,end,white,3.5);point(project(center),4,white);
      const at=project(end);
      label({x:at.x,y:at.y+(at.y>project(center).y?17:-17)},'normal',white,true);
    }
    function localFrame(center,rotation,size){
      const cols=[gold,mint,'#d0adff'];
      for(const k of [0,1,2])arrow(center,child(center,spin(MC.axes[k],rotation),size),cols[k],size*scale<25?2.1:3);
      point(project(center),3.5,white);
    }
    function atlas(){
      const {page,id,k,isolated,gap,ring,slot}=config;
      const next=MC.other(id,k);
      const offsets=[-.25,.25].map(t=>right.clone().multiplyScalar(width*t/scale));
      const mapPts=[];
      for(let h=0;h<=1;h++) {
        const o=offsets[h];
        label({x:width*(h?.75:.25),y:16},h?'W−  ·  8 cells':'W+  ·  8 cells',white,width<520);
        for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)for(const u of [-1,1])for(const v of [-1,1]){
          line([project(child(o,MC.axes[a],u)),project(child(o,MC.axes[b],v))],'#b6e6e85e',1,[3,5]);
        }
      }
      for(const c of mesh.cells) {
        const t=c.id,h=t>>3,o=child(offsets[h],c.mapCenter,1.25*gap);
        const p=mapPts[t]=c.map.map(v=>sum(v,o));
        const j=ring.slots.findIndex(s=>s.id===t);
        if(page===1&&isolated&&t!==id&&t!==next)continue;
        if(page===2&&j<0)continue;
        let col=t===id?tones.gold:t===next?tones.green:tones.blue;
        if(page>=2)col=j===slot?tones.gold:j>=0?tones.green:tones.shade;
        tetra(p,t,col,page===1&&(t===id||t===next)?k:-1);
      }
      drawFaces();
      if(page===1){
        const corners=MC.without(k);
        for(let i=0;i<3;i++){
          const ends=[id,next].map(index=>project(mapPts[index][corners[i]]));
          if(isolated||k===3){
            line(ends,ink,3.4,[4,5]);line(ends,white,1.35,[4,5]);
          }
        }
        for(const t of [id,next]){
          const ps=corners.map(v=>project(mapPts[t][v]));
          line([...ps,ps[0]],ink,4.8);
          line([...ps,ps[0]],t===id?gold:mint,2.5);
          ps.forEach((p,i)=>point(p,4,[gold,mint,'#d2a9ff'][i]));
        }
      } else {
        for(const [i,s] of ring.slots.entries()) {
          const c=centers[s.id];
          label(project(c),String(i+1),i===slot?gold:mint,true);
        }
      }
    }
    // A contact sheet of actual unit tetrahedra. Each frame is expressed
    // in that tetrahedron's local chart, with no octahedral distortion.
    function frameGrid(){
      const {ring,slot,gap}=config;
      const cols=width>1.65*height?4:2,rows=8/cols;
      const dx=width/(2*cols),dy=(height-34)/rows,unit=min(dx,dy);
      for(const h of [0,1])label({x:width*(.25+.5*h),y:15},h?'W−':'W+',white);
      for(const cell of mesh.cells){
        const id=cell.id,i=ring.slots.findIndex(s=>s.id===id);
        const x=(id>>3)*width/2+(id%cols+.5)*dx;
        const y=34+(Math.floor((id%8)/cols)+.5)*dy;
        const center=child(right.clone().multiplyScalar((x-width/2)/scale),up,(height/2-y)/scale);
        const pts=cell.pts.map(v=>child(center,v,unit*(.77-.32*gap)/scale));
        tetra(pts,id,i===slot?tones.gold:i>=0?tones.green:tones.shade);
      }
      drawFaces();
      for(const c of mesh.cells)localFrame(centers[c.id],c.frame,unit*.36/scale);
    }
    function fan(){
      const {ring:r,slot,gap,page,lap}=config;
      for(const [j,s] of r.slots.entries()) {
        const pts=s.pos.map(p=>child(p,s.center,gap*1.17));
        tetra(pts,s.id,j===slot?tones.gold:j===(slot+1)%4?tones.green:tones.blue);
      }
      drawFaces();
      const low=project(new V(0,0,-.5)),high=project(new V(0,0,.5));
      line([low,high],ink,5);
      line([low,high],white,2,[3,5]);point(high,5,white);point(low,4,white);
      const arc=[];
      for(let i=0;i<=52;i++)arc.push(project(polar(r.base-r.gap*i/52,.60)));
      line(arc,ink,5);line(arc,gold,2.5,[4,5]);
      const p=project(polar(-PI/2,.67));
      label({x:p.x,y:p.y+13},(r.gap*180/PI).toFixed(2)+'°',gold);
      for(const [j,s] of r.slots.entries()) {
        const center=centers[s.id];
        const t=project(center);
        if(page===3) {
          localFrame(center,s.place.clone().multiply(s.cell.frame),clamp(50/scale,.15,.31));
          const badge=project(child(center,s.center.clone().normalize(),.35));
          label(badge,String(j+1),j===slot?gold:white,true);
        } else if(j!==slot)label(t,String(j+1),white,true);
      }
      if(page===2) {
        const s=r.slots[slot],c=centers[s.id];
        const start=polar(PI*.49,.28);
        const transport=spin(start,r.slots[0].place.clone().invert());
        for(let i=0;i<lap;i++){
          const step=r.slots[i];
          transport.applyQuaternion(step.cell.rotation[step.k]);
        }
        transport.applyQuaternion(s.place);
        if(lap===4)line([project(c),project(sum(c,start))],white,3,[4,3]);
        arrow(c,sum(c,transport),white,3.5);point(project(c),4.5,ink,white);
      }
    }
    function draw(state) {
      if(!width||!height)return;
      config=state;items=[];centers=[];setup();
      ctx.clearRect(0,0,width,height);ctx.lineCap=ctx.lineJoin='round';
      if(state.page===0)bandMesh();
      else if(state.map&&state.page===3)frameGrid();
      else if(state.map)atlas();
      else fan();
    }
    return {draw,pick,orbit,center,resize};
  }
  return {create};
})();
