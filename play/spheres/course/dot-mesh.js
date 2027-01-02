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
    const links=new Map();
    for(const cell of cells)for(const i of cell.ids)for(const j of cell.ids)if(i<j){
      const k=i*count+j;
      if(!links.has(k))links.set(k,{i,j,cells:[]});
      links.get(k).cells.push(cell);
    }
    // Faces shared by neighboring tets need a single surface and a
    // stable identity as the view turns through the fourth coordinate.
    const faces=new Map();
    for(const {ids} of cells)for(const face of n===3?[ids]:ids.map((_,i)=>omit(ids,i))){
      faces.set(face.slice().sort((a,b)=>a-b).join(),face);
    }
    const mesh={points,cells,edges:[...links.values()],faces:[...faces.values()]};
    cache.set(key,mesh);
    return mesh;
  }

  // Take a section of the *piecewise linear* S³. Adjacent tetrahedra
  // reuse precisely the same cut vertices, including hits on a Dot.
  function cutPolygons(mesh,height){
    const points=[],cells=[],edges=new Map(),seen=new Set(),origins=[];
    const get=(i,j)=>{
      const a=mesh.points[i],b=mesh.points[j];
      const t=i===j?0:(height-a[3])/(b[3]-a[3]),key=i+','+j;
      if(!edges.has(key)){
        edges.set(key,points.length);
        origins.push({i,j,t});
        points.push(a.slice(0,3).map((x,k)=>x+t*(b[k]-x)));
      }
      return edges.get(key);
    };
    const signs=mesh.points.map(p=>Math.abs(p[3]-height)<eps?0:Math.sign(p[3]-height));
    for(const cell of mesh.cells){
      const ids=[],pos=[],neg=[];
      for(const i of cell.ids){
        if(!signs[i])ids.push(get(i,i));
        else (signs[i]>0?pos:neg).push(i);
      }
      // A coplanar tet contributes its skin via its neighbors. For a
      // 2:2 split walk around the square of crossing edges in cyclic order.
      if(ids.length===4)continue;
      for(const [k,i] of pos.entries())for(const j of k?neg.slice().reverse():neg){
        ids.push(get(Math.min(i,j),Math.max(i,j)));
      }
      if(ids.length<3)continue;
      const key=ids.slice().sort((a,b)=>a-b).join();
      if(seen.has(key))continue;
      seen.add(key);
      cells.push({ids,source:cell});
    }
    return {points,cells,origins};
  }
  function slice(mesh,height){
    const cut=cutPolygons(mesh,height),{points}=cut;
    for(const patch of cut.cells){
      const {ids,source:cell}=patch;
      const n=unit(cell.n.slice(0,3)),c=mean(ids.map(i=>points[i]));
      const x=unit(sub(points[ids[0]],c)),y=cross(n,x);
      const angle=i=>{const v=sub(points[i],c);return Math.atan2(dot(v,y),dot(v,x))};
      ids.sort((i,j)=>angle(i)-angle(j));
      patch.n=n;
    }
    return cut;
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
  // Clip the moving simplices BEFORE dropping z. Share intersection
  // nodes both between cells and between the two copies of the seam.
  // Keep the affine weights for the reference simplex in the middle.
  function seamFrame(now){
    const vertices=now.map((q,i)=>({q,i,j:i,t:0,sign:Math.abs(q.z)<eps?0:Math.sign(q.z)}));
    const hits=new Map();
    function hit(a,b){
      if(!a.sign)return a;
      if(!b.sign)return b;
      if(a.i>b.i)return hit(b,a);
      const key=a.i*now.length+b.i;
      if(!hits.has(key)){
        const t=a.q.z/(a.q.z-b.q.z);
        const q={z:0};
        for(const k of ['x','y','d','w'])q[k]=a.q[k]+(b.q[k]-a.q[k])*t;
        hits.set(key,{q,i:a.i,j:b.i,t,sign:0});
      }
      return hits.get(key);
    }
    function clip(loop,s){
      const out=[];
      loop.forEach((a,i)=>{
        const b=loop[(i+1)%loop.length];
        if(s*a.sign<=0)out.push(a);
        if(a.sign*b.sign<0)out.push(hit(a,b));
      });
      return out;
    }
    function split(cell){
      const corners=cell.ids.map(i=>vertices[i]);
      const pos=corners.filter(p=>p.sign>0),neg=corners.filter(p=>p.sign<0);
      const border=corners.filter(p=>!p.sign);
      // A 2:2 cut must go around the perimeter, never across a diagonal.
      for(const [i,a] of pos.entries())for(const b of i?neg.slice().reverse():neg)border.push(hit(a,b));
      const split=!!(pos.length&&neg.length);
      const faces=corners.length===3?[corners]:corners.map((_,i)=>omit(corners,i));
      const parts=[-1,1].map(s=>{
        if(!corners.some(p=>p.sign*s<0)&&border.length<corners.length)return [];
        const clipped=faces.map(f=>clip(f,s)).filter(f=>f.length>=3);
        if(split&&corners.length===4)clipped.push(border);
        return clipped;
      });
      return {parts,corners,border,split,pos:pos.length,neg:neg.length};
    }
    return {vertices,hit,split,clip};
  }

  // Flat chords meet z=0 inside the unit ball. Radial projection puts the
  // actual seam back on the skin. It preserves signs and all edge ratios
  // used by the flat reference diagram before the normalization.
  function spherical(a,b=a,t=0){
    const x=a.x+(b.x-a.x)*t,d=a.d+(b.d-a.d)*t,z=a.z+(b.z-a.z)*t;
    const y=a.y+(b.y-a.y)*t,w=a.w+(b.w-a.w)*t;
    const r=Math.hypot(x,d,z,y,w);
    return {x:x/r,d:d/r,z:z/r,y:y/r,w:w/r};
  }
  function crossing(wave,cell){
    const times=cell.ids.map(i=>wave.tracks[i].seam).sort((a,b)=>a-b);
    const lo=times[0],hi=times[times.length-1],span=hi-lo;
    const pad=Math.max(.016,Math.min(.046,span*.24));
    const cut=times.length===4?(times[1]+times[2])/2:
      times[1]-lo>hi-times[1]?(lo+times[1])/2:(times[1]+hi)/2;
    // For a launch along the seam there need not be a staggered crossing.
    if(Math.abs(wave.start.z)<eps||span<eps)return {before:0,mid:.25,after:.5,times:[]};
    return {before:Math.max(0,lo-pad),mid:cut,after:Math.min(.5,hi+pad),times};
  }
  function seamExample(wave){
    let score=-1,cell=wave.mesh.cells[0];
    for(const candidate of wave.mesh.cells){
      const {mid,times}=crossing(wave,candidate);
      const q=candidate.ids.map(i=>wave.tracks[i].orbit(mid));
      const frame=seamFrame(q).split({ids:q.map((_,i)=>i)});
      if(!frame.split)continue;
      const xy=p=>{
        const a=spherical(p.q);
        return [a.x,.35*a.d-Math.sqrt(1-.35**2)*a.y];
      };
      const area=face=>{
        const f=face.map(xy);
        return Math.abs(f.reduce((s,[x,y],i)=>{
          const [a,b]=f[(i+1)%f.length];
          return s+x*b-y*a;
        },0));
      };
      const shapes=frame.parts.map(part=>Math.max(...part.filter(f=>f!==frame.border).map(area)));
      const edges=frame.border.map(xy);
      const cutSize=wave.n===3?Math.hypot(...sub(edges[0],edges[1])):Math.sqrt(area(frame.border));
      // Keep a little room around every pin and favor well separated
      // crossing times so the intermediate shapes stay legible.
      const pts=[...edges,...frame.corners.map(xy)];
      let gap=1;
      for(let i=0;i<pts.length;i++)for(let j=0;j<i;j++)gap=Math.min(gap,Math.hypot(...sub(pts[i],pts[j])));
      const length=times.length?Math.min(...times.slice(1).map((t,i)=>t-times[i])):1;
      const value=Math.min(...shapes)*cutSize*Math.sqrt(length*gap);
      if(value>score){score=value;cell=candidate}
    }
    return cell;
  }
  // Each chart u is a unit n-ball. Restore its suppressed signed height
  // z a little at a time. The two centers separate along the horizontal
  // sight-plane axis, outside the rotated caps. At f=1 the translation
  // is exactly zero and the map is an orthogonal change of coordinates.
  function foldFrame(f,angle){
    const lift=Math.sin(Math.PI*f/2),gap=1.135*(1-f);
    const a=angle*lift,c=Math.cos(a),s=Math.sin(a);
    function profile(x,z,side){
      return [side*gap+c*x-s*lift*z,s*x+c*lift*z];
    }
    function carry(chart,z,side){
      const [x,h]=profile(chart[0],z,side);
      return [x,...chart.slice(1),h];
    }
    // Projecting a rotated half-ellipse gives two different radii.
    // The inner edge is the rim if the z axis points outwards.
    const outer=Math.hypot(c,s*lift);
    return {lift,gap,c,s,profile,carry,innerWidth:s>=0?c:outer,outerWidth:s>=0?outer:c};
  }
  function foldProgress(t,{before,mid}){
    // Finish while both sides still contain part of the cell. Let it
    // travel a little farther with the seam closed before the stop.
    const x=Math.max(0,Math.min(1,((t-before)/(mid-before)-.12)/.74));
    return x*x*(3-2*x);
  }
  return {build,slice,cutPolygons,camera,example,cross,sub,dot,unit,seamFrame,spherical,crossing,seamExample,foldFrame,foldProgress};
})();
if(typeof module!=='undefined')module.exports=DotMesh;
