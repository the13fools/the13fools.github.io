// Run with Node from anywhere. No browser, Python environment or source meshes needed.
'use strict';
const assert = require('node:assert/strict');
global.window=global;
require('../play/spheres/four-sphere/between/data.js');
require('../play/spheres/four-sphere/between/atlas-data.js');
require('../play/spheres/four-sphere/between/slice.js');
require('../play/spheres/four-sphere/between/draw.js');
const {route,dots,neighbors,find}=Atlas;
const signature=x=>x.map(({g,V,E,F})=>[g,V,E,F]);
function checkClosed(c){
  assert([...c.vx,...c.vy,...c.vz].every(Number.isFinite));
  // Rebuild face incidence from the polygons alone, then check that they can
  // be oriented coherently. The viewer uses the independently stored neighbors.
  const boundary=new Map(),neighbors=c.polyVerts.map(()=>[]),used=new Set();
  c.polyVerts.forEach((f,i)=>{
    assert(f.length>=3&&f.length<=5&&new Set(f).size===f.length);
    for(let j=0;j<f.length;j++){
      const a=f[j],b=f[(j+1)%f.length],k=Math.min(a,b)*c.totalV+Math.max(a,b);
      assert(a>=0&&a<c.totalV);used.add(a);
      if(!boundary.has(k))boundary.set(k,[]);
      boundary.get(k).push([i,a<b?1:-1]);
    }
  });
  assert.equal(used.size,c.totalV);
  assert.equal(boundary.size,c.totalE);
  for(const edge of boundary.values()){
    assert.equal(edge.length,2);
    const [[a,x],[b,y]]=edge;
    neighbors[a].push([b,-x*y]);neighbors[b].push([a,-x*y]);
  }
  const sign=new Int8Array(c.totalF);
  c.comps.forEach((comp,rank)=>{
    const q=[comp.faces[0]],v=new Set();
    sign[q[0]]=1;let incidence=0;
    for(const i of q){
      assert.equal(c.polyRoleRank[i],rank);
      for(const p of c.polyVerts[i])v.add(p);
      for(const [j,s] of neighbors[i]){
        incidence++;
        if(sign[j]===0){sign[j]=sign[i]*s;q.push(j)}
        else assert.equal(sign[j],sign[i]*s);
      }
    }
    assert.equal(q.length,comp.F);assert.equal(v.size,comp.V);
    assert.equal(incidence/2,comp.E);
    assert.equal(comp.chi,2-2*comp.g);
  });
}
function verify(r,x){
  const cut=r.sliceAt(x);
  const ids=r.identify(cut).slice(1);
  assert(ids.every(Boolean));
  assert.equal(new Set(ids.map(b=>b.slot)).size,ids.length);
  assert(Math.abs(r.toX(r.toTime(x))-x)<1e-12);
  for(const c of cut.comps){
    assert.equal(c.V-c.E+c.F,2-2*c.g);
    assert(Number.isInteger(c.g)&&c.g>=0);
  }
  return cut;
}
let paths=0,vertical=0,intervals=0,changes=0,quiet=0,samples=0;
const checked=new Set();
assert.equal(dots.length,113);
assert.throws(()=>route(find(0,0),find(1,1)),RangeError);
assert.throws(()=>route(0,0),RangeError);
assert.throws(()=>route(0,-1),RangeError);
for(let i=0;i<dots.length;i++)for(const j of neighbors[i])if(j>i){
  let r=route(i,j);
  r=r.original||r;
  const back=route(r.to,r.from);
  const {edges,events,step,end}=r;
  paths++;vertical+=r.axis;
  if(!events.length)quiet++;
  if(r.from===find(0,0)&&r.to===find(-1,0)){
    // The first 27 changes were independently computed by Alder.
    assert.equal(edges.length,429);
    assert.equal(events.length,STRIP_DATA.events.length);
    events.forEach((e,k)=>{
      const expected=STRIP_DATA.events[k];
      assert(Math.abs(e.xc-expected.xc)<1e-9);
      assert.deepEqual(e.edge,expected.edge);
      assert.equal(e.kind,expected.kind);
    });
  }
  for(const path of [r,back]){
    assert.equal(ATLAS_DATA.counts[path.from][neighbors[path.from].indexOf(path.to)],events.length);
    assert.equal(path.toX(0),0);assert.equal(path.toX(end),-step);
    for(const [x,id] of [[0,path.from],[-step,path.to]]){
      const c=verify(path,x);
      assert.deepEqual(signature(c.comps),dots[id][2]);
      path.uv(x).forEach((v,k)=>assert(Math.abs(v-step*dots[id][k])<1e-12));
      if(!checked.has(id)){checkClosed(c);checked.add(id)}
    }
    for(const e of path.events)verify(path,path.toX(e.index));
  }
  // Recompute each regular fiber, including all crossings the film omitted.
  const xs=[0,...edges,-step];
  let prev=verify(r,0),n=0;
  for(let k=1;k<xs.length;k++){
    assert(xs[k]<xs[k-1]);
    const x=(xs[k-1]+xs[k])/2;
    const c=verify(r,x);
    intervals++;
    const d=c.totalChi-prev.totalChi;
    if(d){
      const e=events[n],rev=back.events[events.length-1-n];
      n++;changes++;
      assert.equal(e.index,n);assert.equal(e.xc,xs[k-1]);assert.equal(e.delta,d);
      assert.equal(rev.delta,-d);assert.equal(rev.xc,-step-e.xc);
      assert.deepEqual(signature(prev.comps),signature(e.before));
      assert.deepEqual(signature(c.comps),signature(e.after));
      assert.deepEqual(rev.before,e.after);assert.deepEqual(rev.after,e.before);
      assert.deepEqual(signature(verify(back,-step-x).comps),signature(c.comps));
    }else{
      assert.deepEqual(prev.comps.map(p=>p.g).sort(),c.comps.map(p=>p.g).sort());
    }
    prev=c;
  }
  assert.equal(n,events.length);
  for(let k=0;k<end;k++){
    const genus=k?events[k-1].after.map(p=>p.g):r.A[2].map(s=>s[0]);
    for(const frac of [.05,.16,.32,.56,.68,.84,.95]){
      const actual=topology(k+frac,r);
      assert.deepEqual(actual,[genus.reduce((a,b)=>a+b,0),genus.length],[r.from,r.to,k+frac].join(' '));
      samples++;
    }
  }
}
assert.deepEqual([checked.size,paths,vertical,quiet,intervals,changes,samples],[113,200,100,122,45354,966,8162]);
console.log({dots:checked.size,paths,vertical,quiet,intervals,changes,samples});

// Independently count components and holes in the planar region doubled
// by the smooth model. Exclude a small neighborhood of each singular time.
function topology(t,r){
  const {field,half}=Draw.diagram(t,r);
  const d=.052,w=2*Math.ceil((half+2.85)/d),h=84;
  const a=new Uint8Array(w*h),q=new Uint32Array(w*h);
  for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i++)a[i]=field((k-w/2)*d,(j-h/2)*d)>0?1:0;
  const counts=[-1,0];
  for(let i=0;i<a.length;i++)if(a[i]<2){
    const v=a[i]; counts[v]++;a[i]=2;
    q[0]=i;let tail=1;
    for(let h=0;h<tail;h++){
      const k=q[h];
      const visit=n=>{if(a[n]===v){a[n]=2;q[tail++]=n}};
      if(k%w)visit(k-1);
      if(k%w!==w-1)visit(k+1);
      visit(k+w);visit(k-w);
    }
  }
  return counts;
}
