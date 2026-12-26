// Validate full triangulations, cut components, the shared disk and the two
// unmarked return calculations. No numerical gauge-theory claim is made.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['whole-data','slice','transport','paired','closed'])
  require('../play/spheres/four-sphere/between/'+name+'.js');
const D=WHOLE_DATA;
const {names,presets,chart,path,model,types}=Closed;
const N=6000;
function faces(input){
  const C=Buffer.from(input,'base64'),counts=new Map();
  assert.equal(C.length%10,0);
  for(let i=0;i<C.length;i+=10){
    const t=Array.from({length:5},(_,j)=>C.readUInt16LE(i+2*j));
    assert(t[4]<N&&t.slice(1).every((x,i)=>x>t[i]));
    for(let j=0;j<5;j++){
      let k=0;
      for(let l=0;l<5;l++)if(l!==j)k=k*N+t[l];
      const n=counts.get(k)||0;
      assert(n<2);counts.set(k,n+1);
    }
  }
  return [...counts].filter(([,n])=>n===1).map(([k])=>k).sort((a,b)=>a-b);
}
const seam=faces(D.exterior);
assert.equal(seam.length,766);
assert.equal(D.boundary,120326);
for(const [i,part] of D.fillings.entries()){
  assert.deepEqual(faces(part),seam);
  assert.equal(D.boundary+Buffer.from(part,'base64').length/10,[139454,154260][i]);
}
for(const table of [D.xy,D.z])assert.deepEqual(...names.common.map(k=>table[k].slice(0,3143)));
// Modes 4 and 5 of the same closed mesh, with one extra decimal digit.
for(const [i,p] of D.xy.twincontrol.entries())for(const [j,v] of p.entries())
  assert(Math.abs(v-10*D.z.twinblind[i][j+1])<=5);
let checks=0;
const identity=n=>Array.from({length:n*n},(_,j)=>+(j%(n+1)===0));
function verify(id,reversed){
  const points=presets[id];
  const route=path(reversed?[points[0],...points.slice(1).reverse()]:points);
  const sides=names[id].map(name=>Paired.makeSide(route,chart(name)));
  const checksAt=new Set([0,.31,.5,1]);
  for(const [i,p] of sides.entries()){
    assert.equal(p.events.length,id==='common'?2:0);
    for(let j=0;j<route.legs.length;j++)p.prepare(j);
    if(id==='common')assert.equal(p.matrix,null);
    else assert.deepEqual(p.matrix,i?[]:identity(4));
    // Between successive edge crossings the cell incidences are constant.
    for(const [j,leg] of route.legs.entries()){
      const r=p.side.atlas.line(leg.p,leg.q,true);
      const knots=[0,...r.edges.map(x=>-x/r.step),1];
      for(let k=1;k<knots.length;k++)checksAt.add((leg.start+leg.d*(knots[k]+knots[k-1])/2)/route.length);
    }
  }
  for(const x of [...checksAt].sort((a,b)=>a-b)){
    const cuts=sides.map(p=>model(p.sample(Paired.position(route,x))));
    for(const [i,s] of cuts.entries()){
      const g=id==='common'?i^(sides[i].events.filter(e=>e.x<x).length%2):i?0:2;
      assert.deepEqual(s.cut.comps.map(c=>c.g),[g]);
      if(id==='common'){
        assert(s.disk);assert.equal(s.rims,1);
        assert.deepEqual(s.chart.map(c=>c.chi),[1,1-2*g]);
        if(x===0)assert.equal(s.chart[0].f,86);
      }
      checks++;
    }
    if(id==='common'){
      const polygons=cuts.map(s=>s.cut.activeCells.filter((j,k)=>s.outer[k]).map(j=>s.r.cellIds[j]));
      assert.deepEqual(...polygons);
    }
  }
  console.log(id,reversed?'reverse':'forward',checksAt.size,'fiber pairs checked');
}
for(const key of Object.keys(names))for(const rev of [false,true])verify(key,rev);
assert.deepEqual(types(0),[[1/6,1/6],[1/6,-.5],[-.5,1/6],[-.5,-.5]]);
assert.deepEqual(types(1),[[0,0],[0,-.5],[-.5,1/4],[-.5,-.5]]);
console.log(checks,'regular fibers checked, both meshes closed, all controls agree');
