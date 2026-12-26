// Recompute the torus transport on the entire regular atlas graph. No network.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const s of ['atlas-data','slice','transport','paths'])require('../play/spheres/four-sphere/between/'+s+'.js');
const {neighbors,dots}=Atlas,{I,det,mul,inv,carry,each}=Transport;
const equal=(a,b)=>assert.deepEqual(a.map(n=>n||0),b);
const seen=new Map(),done=new Set(),bases=new Map();
function checkBasis(i,cycles){
  if(!bases.has(i))bases.set(i,cycles);
  else assert.deepEqual(cycles,bases.get(i));
}
function checkBoundary(r,t){
  const cut=r.sliceAt(-r.step),nodes=[...cut.triVertMap.keys()];
  checkBasis(r.to,t.reference);
  for(let k=0;k<2;k++){
    const c=Transport.clone(t.dest[k]);
    t.reference.forEach((basis,i)=>each(basis,(x,y,n)=>Transport.add(c,x,y,-t.M[2*i+k]*n)));
    for(const [i,n] of t.fillings[k]){
      const face=cut.polyVerts[i];assert(Number.isSafeInteger(n));
      for(let j=0;j<face.length;j++)Transport.add(c,nodes[face[j]],nodes[face[(j+1)%face.length]],-n);
    }
    assert.equal(c.size,0);
  }
}
let generators=0,crossings=0;
const checkAll=process.argv.includes('--all');
// Check that the integer flows are closed and only use actual polygon edges.
function inspect(cut,cycles){
  const id=cut.triVertMap,links=new Set(),N=id.size;
  for(const f of cut.polyVerts)for(let j=0;j<f.length;j++){
    const a=f[j],b=f[(j+1)%f.length];
    links.add(Math.min(a,b)*N+Math.max(a,b));
  }
  for(const c of cycles){
    for(const row of c.values())assert.equal([...row.values()].reduce((a,b)=>a+b,0),0);
    each(c,(x,y,n)=>{
      const a=id.get(x),b=id.get(y);
      assert(Number.isSafeInteger(n)&&links.has(Math.min(a,b)*N+Math.max(a,b)));
    });
  }
}
for(let root=0;root<dots.length;root++)if(!seen.has(root)){
  seen.set(root,I);
  const queue=[root];
  for(const i of queue)for(const [k,j] of neighbors[i].entries()){
    if(ATLAS_DATA.counts[i][k]!==0)continue;
    const key=[i,j].sort().join();
    if(done.has(key))continue;
    done.add(key);
    const r=Atlas.route(i,j),f=carry(r),back=carry(Atlas.route(j,i));
    checkBasis(i,f.cycles);checkBoundary(r,f);
    assert.equal(r.events.length,0);
    assert.equal(Math.abs(det(f.M)),1);equal(mul(back.M,f.M),I);
    const xs=[0,...r.edges,-r.step];crossings+=r.edges.length;
    for(let h=1;h<xs.length;h++)if(checkAll||h===1||h===xs.length-1){
      const cut=r.sliceAt((xs[h-1]+xs[h])/2);
      inspect(cut,f.at(cut));
    }
    const arrived=mul(f.M,seen.get(i));
    if(seen.has(j)){
      // A non-tree edge closes a fundamental loop. Test both signed columns.
      equal(mul(inv(seen.get(j)),arrived),I);generators++;
    }else{
      seen.set(j,arrived);queue.push(j);
    }
  }
}
assert.deepEqual([done.size,crossings,generators],[122,15069,33]);
for(const code of ['71.LDRU','71.DLUR','71.LDRULDRU','0.DU','12.ULDR','56.ULDR']){
  const ids=Paths.decode(code);
  assert.equal(Paths.encode(ids),code);
  const movie=Paths.movie(ids);
  assert(movie.loop);
  if(movie.regular){
    const end=movie.leg(movie.size-1);
    equal(end.transport.M,I);checkBoundary(end,end.transport);
    for(let i=movie.size-1;i>=0;i--)inspect(movie.leg(i).sliceAt(0),movie.leg(i).transport.cycles);
  }else assert.equal(movie.total,74);
}
assert.equal(Paths.decode('0.U'),null);
assert.equal(Paths.decode('999.R'),null);
for(const i of [0,12,56,76,112])for(let j=0;j<dots.length;j++){
  if(i===j)continue;
  const ids=[i,...Paths.connect(i,j)];
  assert.equal(ids.at(-1),j);
  assert.deepEqual(Paths.decode(Paths.encode(ids)),ids);
}
console.log('Verified 122 torus paths, '+crossings+' disk replacements and '+generators+' independent returns. All return matrices are the identity.');
