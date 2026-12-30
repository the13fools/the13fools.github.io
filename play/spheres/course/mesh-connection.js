// Discrete parallel transport. Local charts are independent of all display
// placement, including the two octahedra used to navigate the 16-cell.
const MeshConnection=(()=>{
  'use strict';
  const {Vector3:V,Quaternion:Q,Matrix4:M}=THREE;
  const {cos,sin,PI,acos,atan2,abs,sqrt}=Math;
  const tau=2*PI;
  const axes=[new V(1,0,0),new V(0,1,0),new V(0,0,1),new V()];
  const sub=(u,v)=>u.clone().sub(v);
  const cross=(u,v)=>new V().crossVectors(u,v);
  const mean=p=>p.reduce((s,v)=>s.add(v),new V()).divideScalar(p.length);
  const angle=q=>2*atan2(Math.hypot(q.x,q.y,q.z),abs(q.w));
  const around=(u,t)=>new Q().setFromAxisAngle(u,t);
  function basis(x,y) {
    const z=cross(x,y).normalize();
    return new Q().setFromRotationMatrix(new M().makeBasis(x,cross(z,x),z)).normalize();
  }

  // A single row of triangles. Reversing the two vertex IDs at the seam
  // actually glues the mesh. There are no coincident duplicate end vertices.
  function mobius(n=24) {
    const vertices=[],faces=[];
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      const p=new V(cos(a),sin(a),0),d=p.clone().multiplyScalar(cos(a/2)).addScaledVector(axes[2],sin(a/2));
      for(const side of [-1,1])vertices.push(p.clone().addScaledVector(d,.275*side));
    }
    function triangle(ids) {
      const pts=ids.map(j=>vertices[j]);
      const normal=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])).normalize();
      faces.push({ids,pts,normal,center:mean(pts)});
    }
    for(let i=0;i<n;i++) {
      const lo=2*i,hi=lo+1,r=i===n-1?1:lo+2,s=i===n-1?0:lo+3;
      triangle([lo,r,hi]);triangle([hi,r,s]);
    }
    // Unfold the two incident triangles about their common directed edge.
    // Keep the edge tangent, exchange inward and outward conormals.
    let state=vertices[1].clone().sub(vertices[0]).normalize(),sign=1;
    const start=state.clone();
    for(let i=0;i<faces.length;i++){
      const f=faces[i],g=faces[(i+1)%faces.length];
      const shared=f.ids.filter(j=>g.ids.includes(j));
      const [a,b]=shared.map(j=>vertices[j]);
      const tangent=sub(b,a).normalize();
      const inward=h=>{const d=sub(h.center,a);return d.addScaledVector(tangent,-tangent.dot(d)).normalize();};
      const u=inward(f),v=inward(g).negate();
      const rotation=around(tangent,atan2(tangent.dot(cross(u,v)),u.dot(v)));
      const flip=f.normal.clone().applyQuaternion(rotation).dot(g.normal)<0;
      Object.assign(f,{shared,tangent,rotation,flip,sign,state:state.clone()});
      sign*=flip?-1:1;
      state.applyQuaternion(rotation);
    }
    return {faces,vertices,start,end:state,sign};
  }

  // Cell ID is a four-bit sign pattern. Local coordinates have unit edges,
  // with opposite chart parity on adjacent cells, so crossing is in SO(3).
  const sign=(id,k)=>(id&(1<<k))?-1:1;
  const other=(id,k)=>id^(1<<k);
  const without=k=>[0,1,2,3].filter(j=>j!==k);
  function makeCell(id) {
    const parity=[0,1,2,3].reduce((a,k)=>a*sign(id,k),1);
    const pts=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]
      .map(([x,y,z])=>new V(parity*x,y,z).multiplyScalar(1/(2*sqrt(2))));
    const map=axes.map((v,k)=>v.clone().multiplyScalar(sign(id,k)));
    return {id,pts,map,mapCenter:mean(map),rotation:[],frame:new Q(),torque:new V()};
  }
  function faceBasis(cell,k) {
    const [a,b,c]=without(k).map(j=>cell.pts[j]);
    return basis(sub(b,a).normalize(),sub(c,a));
  }
  function create() {
    const cells=Array.from({length:16},(_,i)=>makeCell(i)),links=[];
    for(const cell of cells)for(let k=0;k<4;k++) {
      const neighbor=cells[other(cell.id,k)];
      const rot=faceBasis(neighbor,k).multiply(faceBasis(cell,k).invert()).normalize();
      cell.rotation.push(rot);
      if(cell.id<neighbor.id)links.push({a:cell,b:neighbor,k,rot});
    }
    function ring(id,a,b) {
      const pts=cells[id].pts;
      const z=sub(pts[b],pts[a]).normalize();
      const mid=mean([pts[a],pts[b]]);
      let [c,d]=[0,1,2,3].filter(k=>k!==a&&k!==b);
      const spoke=k=>sub(pts[k],mid).normalize();
      if(cross(spoke(c),spoke(d)).dot(z)<0)[c,d]=[d,c];
      const sector=acos(spoke(c).dot(spoke(d)));
      const gap=tau-4*sector,base=-PI/2+gap/2;
      const slots=[];
      let holonomy=new Q();
      // Place the first chart, then develop the other three using the
      // inverse face maps. No prescribed deficit is inserted in transport.
      const first=around(axes[2],base).multiply(basis(spoke(c),cross(z,spoke(c))).invert());
      let i=id;
      for(const k of [c,d,c,d]){
        const cell=cells[i],place=first.clone().multiply(holonomy.clone().invert());
        const pos=cell.pts.map(p=>sub(p,mean([cell.pts[a],cell.pts[b]])).applyQuaternion(place));
        slots.push({cell,id:i,k,place,pos,center:mean(pos)});
        holonomy.premultiply(cell.rotation[k]).normalize();
        i=other(i,k);
      }
      return {a,b,c,d,base,sector,gap,slots,holonomy};
    }
    // G_i maps a vector in the chosen basis into cell i's fixed chart.
    // U_ji = inverse(G_j) R_ji G_i sends i-components to j-components.
    function link(id,k) {
      const p=cells[id],q=cells[other(id,k)];
      return q.frame.clone().invert().multiply(p.rotation[k]).multiply(p.frame).normalize();
    }
    function loop(r) {
      const transitions=r.slots.map(s=>link(s.id,s.k));
      const product=transitions.reduce((p,q)=>p.premultiply(q),new Q()).normalize();
      return {transitions,product};
    }
    // Copy the source frame by parallel transport. The crossing expressed
    // in the new pair of frames is the identity.
    function match(s) {
      const to=cells[other(s.id,s.k)];
      to.frame.copy(s.cell.rotation[s.k]).multiply(s.cell.frame).normalize();
    }
    // Gauge-dependent frame alignment cost, with the geometric connection
    // fixed. Left angular gradients live in the cell's own chart.
    function evaluate() {
      let E=0;
      for(const c of cells)c.torque.set(0,0,0);
      for(const l of links) {
        const q=l.rot.clone().multiply(l.a.frame).multiply(l.b.frame.clone().invert()).normalize();
        const force=new V(q.x,q.y,q.z).multiplyScalar(2*q.w);
        l.b.torque.add(force);
        l.a.torque.sub(force.applyQuaternion(l.rot.clone().invert()));
        l.cost=2*(q.x*q.x+q.y*q.y+q.z*q.z);
        E+=l.cost;
      }
      return E;
    }
    function step() {
      evaluate();
      for(const c of cells) {
        const m=c.torque.length();
        if(m>1e-13)c.frame.premultiply(around(c.torque.clone().normalize(),.19*m)).normalize();
      }
      return evaluate();
    }
    function mix(seed) {
      const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
      for(const c of cells) {
        const v=new V(rand()-.5,rand()-.5,rand()-.5).normalize();
        c.frame.copy(around(v,tau*rand()));
      }
      return evaluate();
    }
    mix(104);
    return {cells,links,ring,link,loop,match,evaluate,step,mix};
  }
  return {create,mobius,sign,other,without,axes,mean,angle,around};
})();
