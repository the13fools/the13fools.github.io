// Run with Node from anywhere. No browser, Python environment or source meshes needed.
'use strict';
const assert = require('node:assert/strict');
global.window=global;
require('../play/spheres/four-sphere/between/data.js');
require('../play/spheres/four-sphere/between/slice.js');
require('../play/spheres/four-sphere/between/draw.js');
const {edges,events,sliceAt,toX,toTime,step}=Strip;
const {spheres,diagram}=Draw;
const signature=x=>x.map(c=>[c.F,c.V,c.E,c.chi,c.g]);
function checkSlice(px){
  const c=sliceAt(px);
  assert(Math.abs(toX(toTime(px))-px)<1e-12);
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
  const groups=c.comps.map((comp,rank)=>{
    const q=[comp.faces[0]],ids=new Set(),v=new Set();
    sign[q[0]]=1;let incidence=0;
    for(const i of q){
      ids.add(c.activeCells[i]);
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
    const matches=spheres.filter(s=>ids.has(s.cell)&&s.start<=toTime(px)&&toTime(px)<=s.end);
    if(rank)assert.equal(matches.length,1);
    return {ids,id:rank?matches[0].cell:-1};
  });
  assert.deepEqual(groups.slice(1).map(p=>p.id).sort(),spheres.filter(s=>s.start<toTime(px)&&toTime(px)<s.end).map(s=>s.cell).sort());
  return {c,groups};
}
assert.equal(edges.length,429);
assert.equal(new Set(edges).size,429);
let prev=checkSlice(0),k=0;
assert.deepEqual(prev.c.comps.map(c=>c.F),[944,22,12]);
let cuts=[0,...edges,-step];
for(let i=1;i<cuts.length;i++){
  const cur=checkSlice((cuts[i-1]+cuts[i])/2);
  const parents=cur.groups.map(g=>prev.groups.map((p,j)=>[...g.ids].some(id=>p.ids.has(id))?j:-1).filter(j=>j>=0));
  const changed=cur.c.totalChi!==prev.c.totalChi;
  if(changed){
    const e=events[k++];
    assert.equal(e.xc,cuts[i-1]);assert.equal(e.index,k);
    assert.deepEqual(signature(prev.c.comps),signature(e.before));
    assert.deepEqual(signature(cur.c.comps),signature(e.after));
    assert.deepEqual(parents,e.ancestry);
    assert.equal(Math.abs(cur.c.totalChi-prev.c.totalChi),2);
  }else{
    assert.equal(cur.groups.length,prev.groups.length);
    for(const [j,p] of parents.entries()){
      assert.equal(p.length,1);
      assert.equal(prev.groups[p[0]].id,cur.groups[j].id);
    }
  }
  prev=cur;
}
assert.equal(k,27);
assert.deepEqual(checkSlice(-step).c.comps.map(c=>[c.g,c.F]),[[2,668]]);
for(const x of edges){
  const cut=sliceAt(x);
  assert(cut.px<x);
  assert.equal(cut.comps[0].g,sliceAt(cut.px).comps[0].g);
}
console.log('430 regular intervals, 429 thresholds, 27 events, endpoints and component identities verified.');

// Separately sample the shape illustration. Count occupied components
// and enclosed gaps, then compare with the PL mesh, away from singularities.
const w=330,h=116,land=new Uint8Array(w*h),seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
function compare(t){
  const {field}=diagram(t);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)land[y*w+x]=+(field((x-w/2)*.027,(y-h/2)*.027)>0);
  const count=[0,0];
  seen.fill(0);
  for(let p=0;p<land.length;p++)if(!seen[p]){
    const v=land[p];
    count[v]++;seen[p]=1;
    queue[0]=p;let head=0,tail=1;
    while(head<tail){
      let j=queue[head++];
      const tryPush=z=>{if(!seen[z]&&land[z]===v){seen[z]=1;queue[tail++]=z}};
      if(j%w)tryPush(j-1);
      if(j%w!==w-1)tryPush(j+1);
      tryPush(j-w);tryPush(j+w);
    }
  }
  const cut=sliceAt(toX(t));
  assert.deepEqual(count,[cut.comps[0].g+1,cut.comps.length],'shape disagrees at '+t);
}
for(let i=0;i<280;i++)compare(i/10+.032);
compare(0);compare(28);
console.log('Smooth model agrees with cell counts of pieces and handles at 282 samples.');
