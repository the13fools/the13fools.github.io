// A burst is a translated, uniformly scaled copy of its launch directions.
// Build its connectivity just once, before the singular frames at 0 and π.
const DotMesh=(()=>{
  'use strict';
  const cache=new Map(),eps=1e-10;
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const unit=a=>{const r=Math.hypot(...a);return a.map(x=>x/r)};
  const mean=pts=>pts[0].map((_,i)=>pts.reduce((s,p)=>s+p[i],0)/pts.length);
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const omit=(a,i)=>a.filter((_,j)=>j!==i);
  function normal(pts){
    const [a,b,c]=pts.slice(1).map(p=>sub(p,pts[0]));
    if(!c)return unit(cross(a,b));
    return unit(a.map((_,i)=>(i%2?-1:1)*dot(omit(a,i),cross(omit(b,i),omit(c,i)))));
  }

  // Incremental convex hull in three or four dimensions. The seed simplex's
  // center stays inside every subsequent hull, so fixes every normal's sign.
  function hull(points){
    const d=points[0].length,seed=[0];
    let residual=points.map(p=>sub(p,points[0]));
    for(let i=0;i<d;i++){
      const lengths=residual.map(a=>dot(a,a)),k=lengths.indexOf(Math.max(...lengths));
      seed.push(k);
      const v=unit(residual[k]);
      residual=residual.map(a=>{const s=dot(a,v);return a.map((x,j)=>x-s*v[j])});
    }
    const inside=mean(seed.map(i=>points[i]));
    function facet(ids){
      const pts=ids.map(i=>points[i]);
      let n=normal(pts);
      if(dot(n,sub(inside,pts[0]))>0)n=n.map(x=>-x);
      return {ids,n,h:dot(n,pts[0])};
    }
    let cells=seed.map((_,i)=>facet(omit(seed,i)));
    points.forEach((p,i)=>{
      if(seed.includes(i))return;
      const rim=new Map();
      cells=cells.filter(({n,h,ids})=>{
        if(dot(n,p)<=h+eps)return true;
        // Ridges between two visible cells cancel. Cone the rest to p.
        ids.forEach((_,j)=>{
          const ridge=omit(ids,j),key=ridge.slice().sort((a,b)=>a-b).join();
          if(!rim.delete(key))rim.set(key,ridge);
        });
        return false;
      });
      for(const ridge of rim.values())cells.push(facet([...ridge,i]));
    });
    return cells;
  }

  // Separate close directions by a few steps of repulsion on the unit
  // sphere. Keep index 0 fixed to the user's original throw.
  function spread(points){
    const step=.55/points.length;
    for(let k=0;k<56;k++){
      const pushes=points.map(p=>p.map(()=>0));
      for(let i=1;i<points.length;i++)for(let j=0;j<i;j++){
        const a=points[i],b=points[j];
        let d=0;
        for(let t=0;t<a.length;t++)d+=(a[t]-b[t])**2;
        const f=step/(d*Math.sqrt(d));
        for(let t=0;t<a.length;t++){
          const v=f*(a[t]-b[t]);
          pushes[i][t]+=v;pushes[j][t]-=v;
        }
      }
      for(let i=1;i<points.length;i++)points[i]=unit(points[i].map((x,t)=>x+pushes[i][t]));
    }
  }

  function build(n,count){
    const key=n+'/'+count;
    if(cache.has(key))return cache.get(key);
    const points=Array.from({length:count},(_,i)=>{
      // Fibonacci sphere, or two circle phases and a split of squared
      // radii in C². The first vertex is the hand-launched tangent.
      const h=1-2*i/count,r=Math.sqrt(Math.max(0,1-h*h)),a=i*Math.PI*(3-Math.sqrt(5));
      if(n===3)return [h,r*Math.cos(a),r*Math.sin(a)];
      const b=i*2*Math.PI*Math.sqrt(2),u=Math.sqrt(i/count),v=Math.sqrt(1-i/count);
      return [v*Math.cos(a),v*Math.sin(a),u*Math.cos(b),u*Math.sin(b)];
    });
    if(n===4)spread(points);
    const cells=hull(points);
    const mesh={points,cells};
    cache.set(key,mesh);
    return mesh;
  }

  // Take a section of the *piecewise linear* S³. Adjacent tetrahedra
  // reuse precisely the same cut vertices, including hits on a Dot.
  function slice(mesh,height){
    const points=[],cells=[],edges=new Map(),seen=new Set();
    const get=(i,j)=>{
      const a=mesh.points[i],b=mesh.points[j];
      const t=i===j?0:(height-a[3])/(b[3]-a[3]),key=i+','+j;
      if(!edges.has(key)){
        edges.set(key,points.length);
        points.push(a.slice(0,3).map((x,k)=>x+t*(b[k]-x)));
      }
      return edges.get(key);
    };
    const signs=mesh.points.map(p=>Math.abs(p[3]-height)<eps?0:Math.sign(p[3]-height));
    for(const cell of mesh.cells){
      const ids=[];
      for(const i of cell.ids){
        if(!signs[i])ids.push(get(i,i));
        else for(const j of cell.ids)if(i<j&&signs[i]*signs[j]<0)ids.push(get(i,j));
      }
      if(ids.length<3)continue;
      const key=ids.slice().sort((a,b)=>a-b).join();
      if(seen.has(key))continue;
      seen.add(key);
      const n=unit(cell.n.slice(0,3)),c=mean(ids.map(i=>points[i]));
      const x=unit(sub(points[ids[0]],c)),y=cross(n,x);
      const angle=i=>{const v=sub(points[i],c);return Math.atan2(dot(v,y),dot(v,x))};
      ids.sort((i,j)=>angle(i)-angle(j));
      cells.push({ids,n,source:cell});
    }
    return {points,cells};
  }
  function camera({yaw,pitch}){
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    return ([x,y,z])=>{
      const b=z*cy-x*sy;
      return [x*cy+z*sy,y*cp-b*sp,y*sp+b*cp];
    };
  }
  // Choose a legible example at the current viewing angle. A large
  // tetrahedron alone can have a nearly invisible slice near a corner.
  function example(mesh,view,sign){
    const turn=camera(view),section=slice(mesh,0);
    let best=-1,result;
    for(const face of section.cells){
      const facing=turn(face.n)[2]*sign;
      if(facing<=0)continue;
      const q=face.ids.map(i=>turn(section.points[i]));
      const area=Math.abs(q.reduce((s,p,j)=>s+cross(p,q[(j+1)%q.length])[2],0));
      const pts=face.source.ids.map(i=>turn(mesh.points[i]));
      let separation=Infinity;
      for(let i=0;i<4;i++)for(let j=0;j<i;j++){
        const [x,y]=sub(pts[i],pts[j]);
        separation=Math.min(separation,Math.hypot(x,y));
      }
      const score=area*separation*facing;
      if(score>best){best=score;result=face.source}
    }
    return result;
  }
  return {build,slice,camera,example,cross,sub,dot,unit};
})();
if(typeof module!=='undefined')module.exports=DotMesh;
