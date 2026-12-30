// The 4D drawing uses a single Euclidean chart for the two incident cells.
// The cochains and spinors below use the oriented cell charts of FourMesh.
const TetraLab=(()=>{
  'use strict';
  const F=FourMesh,{add,sub,scale,dot,unit,conj,mul}=F;
  const {hypot,cos,sin,sqrt,PI}=Math,mag=v=>hypot(...v);
  const height=sqrt(5/8);
  const wall=[[-1,-1,1],[1,-1,-1],[1,1,1],[-1,1,-1]].map(p=>[...scale(p,1/sqrt(8)),0]);
  function pair(angle,axis=0,twist=0,gap=0) {
    const c=cos(angle),s=sin(angle);
    return [-1,1].map(side=>[...wall,[0,0,0,side*height]].map(p=>{
      const q=p.slice();
      if(side===1){
        q[0]=cos(twist)*p[0]-sin(twist)*p[1];
        q[1]=sin(twist)*p[0]+cos(twist)*p[1];
      }
      q[3]=c*p[3]-s*q[axis];q[axis]=c*q[axis]+s*p[3];
      q[0]+=side*.65*gap;
      return q;
    }));
  }
  // Intersect edges with w=h, retaining which edges come from the wall.
  // Each section of a tetrahedral facet gives a polygon of the 3D slice.
  function slice(pts,h){
    const vertices=[],polys=[];
    for(let i=0;i<5;i++){
      const a=pts[i],u=a[3]-h;
      if(Math.abs(u)<1e-10)vertices.push({point:a.slice(0,3),edge:[i]});
      else for(let j=i+1;j<5;j++){
        const b=pts[j],v=b[3]-h;
        if(Math.abs(v)>1e-10&&u*v<0)vertices.push({point:add(a,scale(sub(b,a),u/(u-v))).slice(0,3),edge:[i,j]});
      }
    }
    const facet=k=>vertices.filter(v=>!v.edge.includes(k)).map(v=>v.point);
    // At zero tilt, w=0 contains the complete shared solid.
    const entire=pts.slice(0,4).every(p=>Math.abs(p[3]-h)<1e-10);
    for(let k=0;k<5;k++){
      const p=facet(k);
      if(p.length>=3&&p.length<vertices.length)polys.push({p,shared:k===4||entire});
    }
    return {vertices,polys,shared:facet(4),entire};
  }

  // The dual two-skeleton is the vertices, edges and squares of a 5-cube.
  // Edges are stored once, in the direction changing a + sign to a −.
  const edges=F.create().faces,order=edges.map((_,i)=>i),zero=()=>order.map(()=>0);
  const index=Array.from({length:32},()=>[]);
  edges.forEach(({id,to,k},j)=>{index[id][k]=index[to][k]=j;});
  const orientation=(id,k)=>id&(1<<k)?-1:1;
  const path=F.loop().path;
  const ring=path.map(s=>s.id);
  const ids=ring.concat(Array.from({length:32},(_,i)=>i).filter(id=>!ring.includes(id)));
  const value=(a,id,k)=>a[index[id][k]]*orientation(id,k);
  const around=(a,steps=path)=>steps.reduce((v,s)=>v+value(a,s.id,s.k),0);
  const d0=g=>edges.map(e=>g[e.to]-g[e.id]);
  const rows=[];
  for(let id=0;id<32;id++)for(const {i,j,label} of F.triangles){
    if(id&((1<<i)|(1<<j)))continue;
    const row=zero();
    for(const s of F.loop(id,label).path)row[index[s.id][s.k]]=orientation(s.id,s.k);
    rows.push(row);
  }
  const d1=a=>rows.map(r=>dot(a,r));
  function basis(vectors){
    const out=[];
    for(let v of vectors){
      for(let pass=0;pass<2;pass++)for(const q of out)v=sub(v,scale(q,dot(q,v)));
      if(mag(v)>1e-9)out.push(unit(v));
    }
    return out;
  }
  const exact=basis(Array.from({length:32},(_,id)=>d0(Array.from({length:32},(_,i)=>+(i===id)))));
  const coexact=basis(rows);
  function split(a){
    const project=b=>b.reduce((v,q)=>add(v,scale(q,dot(q,a))),zero());
    const e=project(exact),c=project(coexact);
    return {all:a,exact:e,coexact:c,harmonic:sub(sub(a,e),c)};
  }
  function phases(pulse,gauge=0){
    const a=d0(Array.from({length:32},(_,i)=>i===16?gauge:0));
    a[index[16][3]]+=pulse;return a;
  }
  // psi = z1 + j z2. Left multiplication is the positive spin action.
  // Complex scalar phases act on the right and commute with it.
  const phase=(p,t)=>mul(p,[cos(t),sin(t),0,0]);
  function carry(p,a,id,k){
    return phase(mul(F.link(id,k)[0],p),value(a,id,k));
  }
  function field(a,theta=PI/4){
    const psi=Array(32);
    psi[0]=[cos(theta),0,sin(theta),0];
    // Extend along one fixed spanning tree that starts with three sides
    // of the selected square. Other edges need not preserve the field.
    for(const s of path.slice(0,3))psi[s.to]=carry(psi[s.id],a,s.id,s.k);
    for(let id=1;id<32;id++)if(!psi[id]){
      const k=Math.floor(Math.log2(id)),source=F.other(id,k);
      psi[id]=carry(psi[source],a,source,k);
    }
    return psi;
  }
  function travel(a,psi,local){
    const out=[psi[0]];let p=psi[0],u=[1,0,0,0];
    path.forEach((s,i)=>{
      p=carry(p,a,s.id,s.k);u=mul(s.pair[0],u);
      // Develop the first three charts in the starting frame. At the last
      // crossing use the actual starting chart, exposing the holonomy.
      out.push(local||i===3?p:mul(conj(u),p));
    });
    return out;
  }
  // Teaching stencil on a unit mesh. No continuum convergence is assumed.
  const outward=(c,k)=>scale(unit(F.vertex(c,k)),-1);
  const distance=1/sqrt(10),area=4*(distance/2)**2*sqrt(5/3);
  const pairs=[[0,1],[0,2],[0,3],[2,3],[3,1],[1,2]];
  const normals=Array.from({length:32},(_,id)=>F.triangles.map(({i,j,label})=>{
    const n=outward(id,i),m=outward(id,j);
    const biv=unit(pairs.map(([u,v])=>n[u]*m[v]-n[v]*m[u]));
    return {biv,path:F.loop(id,label).path};
  }));
  function curvature(a,id){
    // Fit the ten signed fluxes of F_A/(2i) using equal weights. The ten
    // unit bivectors have frame operator (5/3)I on 2-forms.
    const f=normals[id].reduce((sum,r)=>add(sum,scale(r.biv,-.6*around(a,r.path)/area)),[0,0,0,0,0,0]);
    return add(f.slice(0,3),f.slice(3));
  }
  const quad=p=>scale(mul(mul(p,[0,1,0,0]),conj(p)).slice(1),-.5);
  function dirac(a,psi,id){
    let d=[0,0,0,0];
    for(let k=0;k<5;k++){
      const j=F.other(id,k),p=carry(psi[j],a,j,k);
      d=add(d,mul(conj(outward(id,k)),sub(p,psi[id])));
    }
    return scale(d,4/(5*distance));
  }
  function residuals(a,psi){
    return psi.map((p,id)=>{
      const f=curvature(a,id),q=quad(p),d=dirac(a,psi,id);
      return {f,q,d,first:mag(d),second:mag(sub(f,q))};
    });
  }
  function fit(f){
    if(mag(f)<1e-10)return [0,0,0,0];
    // Choose one spinor whose quadratic term is f, up to complex phase.
    const [x,y,z]=unit(scale(f,-1));
    const q=x<-.9999999999?[0,0,1,0]:unit([1+x,0,-z,y]);
    return scale(q,sqrt(2*mag(f)));
  }
  return {pair,slice,height,edges,path,ids,index,rows,d0,d1,around,value,split,phases,field,carry,phase,travel,dirac,curvature,quad,fit,residuals,area,mag,ranks:[exact.length,coexact.length]};
})();
