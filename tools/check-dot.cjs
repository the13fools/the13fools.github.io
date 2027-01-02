// Run with node tools/check-dot.cjs
const assert=require('node:assert/strict');
const {road,ride,section,cue,studio,journey,lapPoint,travelStart,fourStart,credits,duration,
  greatCircle,inBall,onGlobe,inRow,rowPhase,traveler,pickBall,throwDot,ballPixel,wave}=require('../play/spheres/course/dot-art.js');
const near=(x,y)=>assert(Math.abs(x-y)<1e-9,x+' vs '+y);
for(const size of [[530,241],[1,1]]){
  const [,r]=size;
  for(let i=0;i<=200;i++){
    const join=i/200,L=Math.max(0,2*join-1),R=Math.min(1,2*join);
    for(const e of [-1,1]){
      const [x,y]=road(1,e,L,R,...size),[u,v]=road(-1,e,L,R,...size);
      near(x,u);near(y,-v);
      if(e<0?L===1:R===1){near(y,0);near(x,r*e)}
      else assert(y>0);
    }
    const q=2*join-1;
    for(const s of [-1,1]){
      const [x,y]=road(s,q,1,1,...size);
      near(Math.hypot(x,y),r);
      const a=road(s,q,0,0,...size);
      near(a[0],size[0]*q);near(a[1],s*r);
    }
  }
}
// At the last frame neither unjoined road can hand Dot to the other.
for(const [join,side,u] of [[0,-1,1],[.5,1,-1],[1,-1,0]]){
  const end=ride(join,1);
  assert.equal(end.side,side);near(end.u,u);
  for(let i=1;i<=200;i++){
    const a=ride(join,(i-1)/200),b=ride(join,i/200);
    assert(Math.hypot(a.point[0]-b.point[0],a.point[1]-b.point[1])<12);
    if(join===0)assert.equal(b.side,-1);
  }
}
near(cue(2,64.88).h,1);near(cue(3,99.84).h,-1);
near(cue(3,112.97).h,1);near(cue(3,97.65).h,.73);
function checkPoint({x,d,z,y,w,h,r,outer},n){
  near(Math.hypot(x,d,z),r);
  near(Math.hypot(x,d,z,y,w),1);
  near(y,h*outer);
  if(n<4)near(w,0);
}
for(let i=0;i<duration*24;i++){
  const t=i/24,{h,bend}=cue(t<78.04?2:3,t);
  assert(Math.abs(h)<=1&&bend>=0&&bend<=1);
  if(t>=travelStart&&t<credits){
    const q=journey(t);
    checkPoint(q,t<fourStart?3:4);
    near(q.h,h);
    if(t<131)near(q.az,journey(travelStart).az);
    if(t>=fourStart&&t<=151)near(q.w,0);
    if(t>=151&&t<=160)near(q.y,0);
  }
}
near(journey(156).outer,0);
for(const n of [2,3,4])for(const route of ['across','rows','both']){
  for(let j=-38;j<=432;j++){
    const p=lapPoint(n,j/432,route),q=lapPoint(n,j/432+1,route);
    checkPoint(p,n);
    const held=lapPoint(n,j/432,route,.13);
    for(const coord of ['h','w','y','r'])near(p[coord],held[coord]);
    near(held.z,held.r*Math.sin(q.a+.26*Math.PI*2));
    checkPoint(held,n);
    for(const coord of ['x','d','z','y','w'])near(p[coord],q[coord]);
    if(n===3&&route==='across'){
      near(p.az,lapPoint(n,0,route).az);
      near(Math.hypot(p.h,p.r*Math.cos(p.a),p.z),1);
    }
    if(n===4&&route==='rows')near(p.y,0);
    if(route==='across')near(p.w,0);
  }
}
for(const t of [.25,.75]){
  near(lapPoint(3,t,'across').r,0);
  near(lapPoint(4,t,'rows').outer,0);
}
console.log('Verified all movie slices, closed laps, the sphere of hoops and the collapse of both rows.');
// Equal time steps give equal chords. The symmetric second difference
// points exactly towards the origin, with no tangential acceleration.
const coords=['x','d','z','y','w'];
for(const n of [3,4])for(const heading of [-65,-32,0,36,65]){
  for(const tilt of n===3?[0]:[-75,-45,0,45,75]){
    const orbit=greatCircle(n,heading,tilt);
    const start=orbit(0),tangent=orbit(.25);
    near(coords.reduce((dot,k)=>dot+start[k]*tangent[k],0),0);
    for(let i=0;i<=432;i++){
      const u=i/432,p=orbit(u),prev=orbit(u-1/432),next=orbit(u+1/432);
      const delta=2*Math.PI/432,opposite=orbit(u+.5);
      checkPoint(p,n);
      near(Math.hypot(...coords.map(k=>next[k]-p[k])),2*Math.sin(delta/2));
      const restored=traveler(p.h,p.w,p.a,p.az);
      for(const k of coords){
        near(prev[k]+next[k],2*Math.cos(delta)*p[k]);
        near(restored[k],p[k]);
        near(opposite[k],-p[k]);
      }
      if(i%216===0){
        assert.equal(p.z,0);near(p.w,0);
        near(Math.hypot(p.x,p.d,p.y),1);
      }else assert.equal(Math.sign(p.z),i<216?1:-1);
      const [bx,by]=inBall(p),[gx,gy]=onGlobe(p),[rx,ry]=inRow(p);
      near(bx,gx);
      near(by+Math.sqrt(1-.35**2)*p.y,.35*p.d);
      near(rx,800+675*p.outer*p.h+55*gx);near(ry,610+55*gy);
      // The picker snaps within .006 of each crossing.
      const err=Math.abs(rowPhase(orbit,rx,ry)-u);
      assert(Math.min(err,1-err)<.006,'Row scrub switched arcs');
      assert(Math.hypot(bx,by)<=p.outer+1e-9);
      assert(Math.hypot(gx,gy)<=p.r+1e-9);
    }
  }
}
console.log('Verified great circles, constant angular speed, both seam handoffs and matching projections.');
// Reproject both the point and its derivative. Quarter-turning the
// geodesic gives the true unit tangent without finite differencing.
for(const cx of [278,1322])for(const w of [0,.63,-.91]){
  for(const depth of [-.99,0,.42,.99])for(const pitch of [-70,0,60]){
    for(const [x,y] of [[0,0],[.17,.25],[-.55,.3],[.999,0],[1,0]]){
      const sx=cx+207*x,sy=293+207*y,pick=pickBall(sx,sy,w);
      const tilt=w?53:0;
      for(const [dx,dy] of [[-67,41],[0,12],[91,0],[123,-82]]){
        const {orbit,phase,speed}=throwDot(pick,dx,dy,depth,pitch,tilt);
        const p=orbit(phase),v=orbit(phase+.25);
        const [ax,ay]=ballPixel(p),[vx,vy]=inBall(v);
        assert(Math.hypot(ax-sx,ay-sy)<.0001);
        near(p.w,pick.w);
        assert.equal(p.z>0,cx===278);
        near(vx*dy-vy*dx,0);assert(vx*dx+vy*dy>0);
        near(coords.reduce((sum,k)=>sum+p[k]*v[k],0),0);
        for(const t of [0,.25,.5,.75,phase,phase+speed,phase+1]){
          checkPoint(orbit(t),w?4:3);
        }
        for(const t of [0,.5])assert.equal(orbit(t).z,0);
        assert(orbit(.25).z>0&&orbit(.75).z<0);
      }
    }
  }
}
assert.equal(pickBall(800,293),null);
assert.equal(pickBall(460,293,.9).w,0);
const center=pickBall(278,293);
assert.equal(throwDot(center,0,0),null);
assert(throwDot(center,100,0).speed>throwDot(center,50,0).speed);
console.log('Verified launch positions, projected tangents, speed, hemisphere signs and seam phases.');
// Test in ambient coordinates. Two points in the screen projection can
// coincide without sharing the hidden depth, hemisphere, or fourth coordinate.
const product=(p,q)=>coords.reduce((total,k)=>total+p[k]*q[k],0);
for(const n of [3,4]){
  const seeds=[
    {orbit:greatCircle(n),phase:0,speed:1/18},
    {orbit:greatCircle(n),phase:.75,speed:1/18},
    throwDot(pickBall(242,190,n===4?.45:0),143,26,-.76,38,n===4?-51:0),
    throwDot(pickBall(1322,293,n===4?-.91:0),0,-151,0,0,n===4?65:0)
  ];
  for(const seed of seeds)for(const count of [8,16,32,64,128]){
    const {start,end,tracks,speed}=wave(n,seed,count);
    assert.equal(tracks.length,count);near(speed,seed.speed);
    const directions=tracks.map(d=>d.orbit(.25));
    for(const k of coords){
      near(start[k],seed.orbit(seed.phase)[k]);
      near(end[k],-start[k]);
      near(directions[0][k],seed.orbit(seed.phase+.25)[k]);
    }
    for(const [i,d] of tracks.entries()){
      for(let j=0;j<i;j++)assert(product(directions[i],directions[j])<1-1e-7);
      near(product(start,directions[i]),0);
      near(d.orbit(d.seam).z,0);
      for(const t of [0,.071,.25,.496,.5,.61,.75,1]){
        const q=d.orbit(t);
        near(product(q,q),1);
        near(product(start,q),Math.cos(2*Math.PI*t));
        near(product(q,d.orbit(t+.013)),Math.cos(2*Math.PI*.013));
        if(n===3)near(q.w,0);
        if(t===0||t===.5||t===1)for(const k of coords)near(q[k],t===.5?-start[k]:start[k]);
      }
    }
    if(n===4)assert(directions.some(d=>Math.abs(d.w)>.1));
  }
}
console.log('Verified distinct unit tangents, common angular speed and simultaneous antipodes in S³ and S⁴.');
// Check the actual connectivity of the wave and its two projected sheets.
const M=require('../play/spheres/course/dot-mesh.js');
const W=require('../play/spheres/course/dot-whole.js');
const key=ids=>ids.slice().sort((a,b)=>a-b).join(',');
function countFace(map,ids){
  const k=key(ids);
  map.set(k,(map.get(k)||0)+1);
}
function checkCut(mesh,height,tip=false){
  const {cells,points}=M.slice(mesh,height);
  if(tip){assert.equal(points.length,1);assert.equal(cells.length,0);return}
  const edges=new Map();
  for(const {ids,source} of cells){
    assert([3,4].includes(ids.length));
    assert.equal(new Set(ids).size,ids.length);
    ids.forEach((id,j)=>{
      const p=[...points[id],height];
      near(M.dot(p,source.n),source.h);
      assert(Math.hypot(...p)<=1+1e-9);
      countFace(edges,[id,ids[(j+1)%ids.length]]);
    });
  }
  assert([...edges.values()].every(x=>x===2));
  assert.equal(points.length-edges.size+cells.length,2);
}
for(const dim of [3,4])for(const count of [8,16,32,64,128]){
  const mesh=M.build(dim,count),{points,cells}=mesh;
  assert.equal(new Set(cells.flatMap(f=>f.ids)).size,count);
  const seams=new Map(),edges=new Set(),skins=[new Map(),new Map()],volume=[0,0];
  for(const {ids,n,h} of cells){
    assert.equal(ids.length,dim);
    assert(h>0&&points.every(p=>M.dot(n,p)<=h+1e-9));
    near(Math.hypot(...n),1);
    const sheet=+(n[3]>0);
    ids.forEach((id,j)=>{
      near(M.dot(points[id],n),h);
      const boundary=ids.filter(i=>i!==id);
      countFace(seams,boundary);
      countFace(skins[sheet],boundary);
      for(const k of ids.slice(j+1))edges.add(key([id,k]));
    });
    if(dim===4){
      const [a,b,c,d]=ids.map(i=>points[i]);
      const v=Math.abs(M.dot(M.cross(M.sub(b,a),M.sub(c,a)),M.sub(d,a)));
      assert(v>1e-10);
      volume[sheet]+=v/6;
    }
  }
  assert([...seams.values()].every(x=>x===2));
  if(dim===3){assert.equal(cells.length,2*count-4);continue}
  assert.equal(count-edges.size+seams.size-cells.length,0);
  const [a,b]=skins.map(s=>[...s].filter(([,v])=>v===1).map(([k])=>k).sort());
  assert(a.length>0);assert.deepEqual(a,b);near(volume[0],volume[1]);
  const z=points.map(p=>p[3]),lo=Math.min(...z),hi=Math.max(...z);
  for(const h of [lo,lo*.8,lo*.2,0,z[2],hi*.5,hi*.97,hi])checkCut(mesh,h,h===lo||h===hi);
  for(const sign of [-1,1]){
    const cell=M.example(mesh,{yaw:-.57,pitch:.32},sign);
    assert(M.slice(mesh,0).cells.some(f=>f.source===cell));
  }
}
console.log('Verified closed meshes, equal projected volumes, matching skins and closed tetrahedron cuts.');

function checkMovingSlice(model){
  const view={fold:1,spinZ:36,spinW:17,orbitCamera:{yaw:.39,pitch:-.27},openCut:22,
    followCut:true,dotIndex:1,mode:'slice'};
  for(const phase of [0,.064,.25,.5,.73,1]){
    const now=model.tracks.map(d=>d.orbit(phase));
    const rotated=now.map(W.projection(4,view).rotate);
    const sample=settings=>W.section(model,now,{...view,...settings});
    const follow=sample({});
    near(follow.h,rotated[1][4]);
    if(phase===0||phase===.5||phase===1){
      assert.equal(follow.kind,'point');assert.equal(follow.triangles.length,0);
      continue;
    }
    // A supporting plane can meet exactly one Dot. A missed cut is empty.
    assert.equal(sample({followCut:false,cutHeight:follow.high}).kind,'point');
    assert.equal(sample({followCut:false,cutHeight:1}).kind,'empty');
    const fixed=sample({followCut:false,cutHeight:(follow.high+follow.low)/2});
    const matched=sample({openCut:90});
    const onEdge=sample({openCut:0});
    assert.equal(matched.triangles.length,follow.triangles.length);
    assert(follow.origins.some(({i,j})=>i===1&&j===1));
    assert.equal(fixed.kind,'surface');
    for(const cut of [follow,fixed]){
      if(cut.kind==='point')continue;
      const edges=new Map();
      const ambient=cut.origins.map(({i,j,t},p)=>{
        assert(t>=0&&t<=1);
        const q=rotated[i].map((x,k)=>x+t*(rotated[j][k]-x));
        near(q[4],cut.h);
        const point=[...cut.points[p],cut.h];
        near(cut.left(point)[0],cut.points[p][0]);
        near(matched.left(point)[1],cut.points[p][1]);
        near(onEdge.left(point)[1],cut.h);
        return q;
      });
      for(const {ids,source} of cut.triangles){
        assert.equal(new Set(ids).size,3);
        for(const [k,a] of ids.entries()){
          const {i,j}=cut.origins[a],b=ids[(k+1)%3];
          assert(source.ids.includes(i)&&source.ids.includes(j));
          countFace(edges,[a,b]);
          // Isometry of the right mesh, measured in the full five coordinates.
          near(Math.hypot(...M.sub(ambient[a],ambient[b])),Math.hypot(...M.sub(cut.points[a],cut.points[b])));
        }
      }
      assert([...edges.values()].every(n=>n===2));
      assert.equal(cut.points.length-edges.size+cut.triangles.length,2);
    }
  }
}
// In reference coordinates the two pieces must add up to one cell.
// Count area or volume in units of the full standard simplex.
function measure(faces,cell){
  if(!faces.length)return 0;
  const corners=[...new Set(faces.flat())];
  const sites=new Map(corners.map(p=>[p,cell.ids.slice(1).map(i=>
    (p.i===i?1-p.t:0)+(p.j===i?p.t:0))]));
  const center=cell.ids.slice(1).map((_,k)=>corners.reduce((s,p)=>s+sites.get(p)[k],0)/corners.length);
  let sum=0;
  for(const face of faces){
    const pts=face.map(p=>sites.get(p));
    for(let i=1;i+1<pts.length;i++){
      const [a,b,c]=[pts[0],pts[i],pts[i+1]];
      if(center.length===2)sum+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]));
      else sum+=Math.abs(M.dot(M.cross(M.sub(b,a),M.sub(c,a)),M.sub(center,a)));
    }
  }
  return sum;
}
for(const n of [3,4])for(const count of [8,16,32,64,128]){
  const pick=pickBall(202,227);
  if(n===4)pick.w=.36*Math.sqrt(1-pick.x**2-pick.u**2);
  const model=wave(n,throwDot(pick,101,-46,.16,0,n===4?37:0),count);
  if(n===4)checkMovingSlice(model);
  // The whole mesh uses each triangular face once. After folding,
  // every cut point maps to exactly the same place from either chart.
  const view={fold:1,spinZ:47,spinW:81,orbitCamera:{yaw:-.41,pitch:.2}};
  const now=model.tracks.map(d=>d.orbit(.25));
  const geo=W.geometry(model,now,view),{project}=geo;
  const preview=W.projection(n,{...view,spinZ:view.spinZ+90});
  assert.equal(model.mesh.faces.length,model.mesh.cells.length*(n===3?1:2));
  assert.equal(new Set(geo.pieces.map(p=>p.id)).size,model.mesh.faces.length);
  assert(!geo.pieces.some(p=>p.cap));
  assert(geo.rim.size>0);
  for(const r of geo.rim)assert.deepEqual(project.screen(r,-1),project.screen(r,1));
  const open=W.geometry(model,now,{...view,fold:.3});
  if(n===4){
    const caps=open.pieces.filter(p=>p.cap);
    assert(caps.length>0);
    for(let i=0;i<caps.length;i+=2){
      assert.deepEqual(caps[i].loop,caps[i+1].loop);
      assert.equal(caps[i].side,-caps[i+1].side);
    }
  }
  assert.equal(geo.pins.length,count);
  for(const {id,r,side} of geo.pins){
    near(Math.hypot(...r),1);
    const a=now[id],b=now[(id+1)%count];
    near(M.dot(r,project.rotate(b)),a.x*b.x+a.y*b.y+a.d*b.d+a.z*b.z+a.w*b.w);
    const turned=preview.screen(preview.rotate(a),side);
    project.screen(r,side,true).forEach((x,i)=>near(x,turned[i]));
  }
  const cell=M.seamExample(model),{before,mid,after,times}=M.crossing(model,cell);
  // Inspect the complete ambient vectors, not just their two screen
  // coordinates. The interiors remain disjoint until all rim pairs meet.
  const chart=p=>[p.x,p.y,p.d,p.w].slice(0,n);
  const closed=M.foldFrame(1,.86);
  let last=0;
  for(let i=0;i<=40;i++){
    const t=before+(mid-before)*i/40,f=M.foldProgress(t,{before,mid});
    assert(f>=last&&f<=1);
    if(!i)near(f,0);
    last=f;
    const shape=M.foldFrame(f,.86),now=model.tracks.map(d=>d.orbit(t));
    for(const p of now){
      const side=p.z>0?-1:1,u=chart(p);
      const h=shape.carry(u,p.z,side);
      near(h[0],shape.profile(u[0],p.z,side)[0]);
      near(Math.hypot(...closed.carry(u,p.z,side)),1);
      if(!f){near(h[0],u[0]+side*shape.gap);near(h[n],0)}
      // Rotate the center offsets back to the z axis.
      const z=shape.c*h[n]-shape.s*h[0];
      if(f>0)assert(side*z<=1e-10);
    }
    for(const a of M.seamFrame(now).split(cell).border){
      const u=chart(M.spherical(a.q));
      const pair=[-1,1].map(s=>shape.carry(u,0,s));
      near(Math.hypot(...M.sub(...pair)),2*shape.gap);
      assert.deepEqual(closed.carry(u,0,-1),closed.carry(u,0,1));
    }
  }
  near(last,1);
  assert.equal(times.length,n);
  const sample=t=>M.seamFrame(model.tracks.map(d=>d.orbit(t)));
  for(const t of [before,mid,after,...times]){
    const cut=sample(t).split(cell);
    if(t===before)assert.equal(cut.pos,n);
    if(t===after)assert.equal(cut.neg,n);
    if(t===mid)assert.equal(cut.border.length,n===3?2:4);
    if(times.includes(t))assert(cut.corners.some(p=>!p.sign));
    near(measure(cut.parts[0],cell)+measure(cut.parts[1],cell),1);
  }
  const cuts=times.slice(1).map((t,i)=>sample((t+times[i])/2).split(cell).border.length);
  assert.deepEqual(cuts,n===3?[2,2]:[3,4,3]);
  for(const t of [.21,.25,.29,.74]){
    const frame=sample(t);
    for(const c of model.mesh.cells){
      const {parts,border,split}=frame.split(c);
      if(!split)continue;
      near(measure(parts[0],c)+measure(parts[1],c),1);
      for(const a of border){
        assert(parts.every(part=>part.some(face=>face.includes(a))));
        const q=M.spherical(a.q);
        near(q.z,0);near(product(q,q),1);
        if(a.i!==a.j)assert.equal(frame.hit(frame.vertices[a.j],frame.vertices[a.i]),a);
        const [x,y]=ballPixel(q,-1),[u,v]=ballPixel(q,1);
        near(x+1044,u);near(y,v);
      }
    }
  }
}
console.log('Verified seam hits, shared pins, triangle and quad cuts and conservation of reference area and volume.');
console.log('Verified complete wave meshes, paired caps, glued rotations and quarter-turn views at every density.');
console.log('Verified live W slices, matching heights, parent cells, edge lengths and closed triangulations.');
console.log('Verified moving S³ and S⁴ folds, the two open charts and pointwise gluing of the skins.');
// The second slider measures a fraction of the current ball radius.
// The two extreme fourth coordinates must each collapse every cut.
for(let i=-100;i<=100;i++)for(let j=-100;j<=100;j++){
  const h=i/100,w=j/100;
  const {outer,y,r}=section(h,w);
  near(r*r+y*y,outer*outer);
  near(r*r+y*y+w*w,1);
  if(Math.abs(w)===1){near(r,0);near(y,0)}
  if(Math.abs(h)===1)near(r,0);
}
console.log('Verified the two joins, closed circles, projected heights and both poles.');
// Optional frame regressions use the same canvas package as print-dot.
if(process.argv.includes('--frames')){
  const {createCanvas}=require('@napi-rs/canvas');
  const canvas=createCanvas(800,450),g=canvas.getContext('2d');
  g.scale(.5,.5);
  const paint=studio(g,createCanvas);
  function flight(n,tilt,progress){
    const orbit=greatCircle(n,36,tilt);
    paint(18*progress,{n,orbit,q:orbit(progress),progress,copy:'One lap.|Two maps.'});
    return g.getImageData(0,0,canvas.width,canvas.height).data;
  }
  for(const t of [0,.18,.5,.75]){
    const equator=flight(4,0,t);
    assert(flight(3,0,t).every((v,i)=>v===equator[i]),'Equatorial cuts differ');
  }
  function pixel(x,y){return g.getImageData(x/2,y/2,1,1).data}
  for(const n of [3,4]){
    const model=wave(n,throwDot(pickBall(202,227),101,-46,.16,0,0),32);
    const view={mode:'whole',spinZ:16,spinW:48,orbitCamera:{yaw:.3,pitch:-.2},showCut:true};
    for(const fold of [0,.47,1]){
      paint(3,{wave:model,progress:.25,view:{...view,fold},copy:'All Dots.'});
      const rgba=g.getImageData(0,45,800,300).data;
      let teal=0,coral=0;
      for(let i=0;i<rgba.length;i+=4){
        if(rgba[i+1]>rgba[i]+48)teal++;
        if(rgba[i]>rgba[i+1]+64)coral++;
      }
      assert(teal>300&&coral>300,'Missing mesh half on S'+n+' at fold '+fold);
    }
    paint(2,{wave:model,progress:.2,view:{...view,fold:1,xray:true,peel:.4},copy:'Inside.'});
    if(n===4){
      const knife={...view,mode:'slice',fold:1,openCut:22,followCut:true,dotIndex:5};
      for(const angle of [0,22,90]){
        knife.openCut=angle;
        paint(3,{wave:model,progress:.25,view:knife});
        assert(knife.hits.length>0&&knife.sliceInfo.count>0);
        assert.equal(knife.dotPins.length,32);
        knife.sliceTet=knife.hits[0].cell;
      }
      paint(6,{wave:model,progress:.5,view:knife});
      assert.equal(knife.sliceInfo.kind,'point');
    }
  }
  for(const t of [93.24,93.86,93.91,93.92,93.95,94.28]){
    paint(t);
    const [r,g]=pixel(1100,400),[a,b]=pixel(1100,576);
    assert(g>r+50&&a>b+50,'Cap order flipped at '+t);
  }
  paint(1,{n:1,join:0,lap:1});
  const [a,b,c]=pixel(1314,194);
  assert(a>195&&b>130&&c<90,'Dot moved to the unjoined road');
  paint(1,{n:2,all:true,h:0,bend:1,skin:true});
  const [red,green,blue]=pixel(1370,406);
  assert(red>195&&green>190&&blue>150,'Old equator marker showed through the skin');
  console.log('Verified Dot’s last frame, the seam during closure and the solid globe silhouette.');
}
