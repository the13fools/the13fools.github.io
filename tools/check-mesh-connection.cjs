const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const env=vm.createContext({});
for(const f of ['four-sphere/skeleton/borromean-three.min.js','course/metric-core.js','course/mesh-connection.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../play/spheres',f),'utf8'),env,{filename:f});
}
const {S,Metric}=vm.runInContext('({S:MeshConnection,Metric})',env);
const close=(x,y,t=1e-9)=>assert(Math.abs(x-y)<t,x+' versus '+y);
const equal=(p,q)=>close(p.distanceTo(q),0);
const sub=(a,b)=>a.clone().sub(b);
const diff=(a,b)=>S.angle(a.clone().invert().multiply(b));
const paper=S.mobius(),edges=new Map(),rim=new Map();
assert.equal(paper.vertices.length,48);
assert.equal(paper.faces.length,48);
let normal=paper.faces[0].normal.clone();
for(const [i,f] of paper.faces.entries()) {
  for(let j=0;j<3;j++) {
    const key=[f.ids[j],f.ids[(j+1)%3]].sort().join(',');
    edges.set(key,(edges.get(key)||0)+1);
  }
  equal(f.tangent.clone().applyQuaternion(f.rotation),f.tangent);
  equal(normal,f.normal.clone().multiplyScalar(f.sign));
  normal.applyQuaternion(f.rotation);
}
assert.equal(edges.size,96);
for(const [key,n] of edges) {
  if(n===2)continue;
  assert.equal(n,1);
  const [a,b]=key.split(',').map(Number);
  for(const [x,y] of [[a,b],[b,a]])rim.set(x,[...(rim.get(x)||[]),y]);
}
const seen=new Set(),stack=[0];
while(stack.length){
  const i=stack.pop();
  if(seen.has(i))continue;
  seen.add(i);assert.equal(rim.get(i).length,2);stack.push(...rim.get(i));
}
assert.equal(seen.size,48);
assert.equal(paper.sign,-1);
assert.equal(paper.faces.filter(f=>f.flip).length,1);
equal(normal,paper.faces[0].normal.clone().negate());
equal(paper.end,paper.start.clone().negate());
const shape=Metric.create({points:paper.vertices,cells:paper.faces.map(f=>f.ids)});
shape.beta=0;
close(shape.evaluate(),0);
assert.equal(shape.seams.length,48);
for(const f of shape.faces)f.pinned=f.id!==47;
const last=shape.faces[47];
shape.turn(last,last.normal,Math.PI/4);
close(shape.evaluate(),2-Math.SQRT2);
for(let i=0;i<120;i++)shape.step(.17);
close(shape.energy,0);

const m=S.create(),rings=[],hinges=new Map();
assert.equal(m.cells.length,16);
assert.equal(m.links.length,32);
for(const cell of m.cells) {
  const {id,pts}=cell;
  for(let k=0;k<4;k++){
    const j=S.other(id,k),target=m.cells[j],rot=cell.rotation[k];
    const shared=S.without(k);
    for(const l of shared){
      assert.equal(S.sign(j,l),S.sign(id,l));
      equal(sub(pts[l],pts[shared[0]]).applyQuaternion(rot),sub(target.pts[l],target.pts[shared[0]]));
    }
    // Each regular tetrahedron is centered at 0, so its kth vertex
    // gives the inward normal direction to face k.
    equal(pts[k].clone().applyQuaternion(rot),target.pts[k].clone().negate());
    close(S.angle(rot.clone().multiply(target.rotation[k])),0);
  }
  for(let a=0;a<3;a++)for(let b=a+1;b<4;b++){
    close(pts[a].distanceTo(pts[b]),1);
    const key=[a,S.sign(id,a),b,S.sign(id,b)].join(',');
    const r=m.ring(id,a,b);
    rings.push(r);hinges.set(key,(hinges.get(key)||0)+1);
    assert.equal(new Set(r.slots.map(s=>s.id)).size,4);
    close(r.sector,Math.acos(1/3));
    close(S.angle(r.holonomy),2*Math.PI-4*Math.acos(1/3));
    const axis=sub(pts[b],pts[a]).normalize();
    close(diff(r.holonomy,S.around(axis,r.gap)),0);
    r.slots.forEach((s,i)=>{
      const next=r.slots[(i+1)%4];
      assert.equal(S.other(s.id,s.k),next.id);
      for(const l of S.without(s.k)) {
        const v=s.pos[l].clone();
        if(i===3)v.applyQuaternion(S.around(S.axes[2],r.gap));
        equal(v,next.pos[l]);
      }
    });
  }
}
assert.equal(hinges.size,24);
for(const n of hinges.values())assert.equal(n,4);
function checkGauges(){
  for(const r of rings){
    const g=r.slots[0].cell.frame;
    const expected=g.clone().invert().multiply(r.holonomy).multiply(g);
    close(diff(m.loop(r).product,expected),0);
  }
}
checkGauges();
for(const r of rings){
  for(const slot of r.slots.slice(0,3))m.match(slot);
  const {transitions}=m.loop(r);
  for(const q of transitions.slice(0,3))close(S.angle(q),0);
  close(S.angle(transitions[3]),r.gap);
}
m.mix(104);
const links=()=>m.links.map(l=>m.link(l.a.id,l.k));
const before=links();
m.cells[7].frame.multiply(S.around(S.axes[0],.87));
assert.equal(links().filter((q,i)=>diff(q,before[i])>1e-8).length,4);
checkGauges();
const eps=1e-6;
for(const c of m.cells){
  const q=c.frame.clone();
  for(const axis of S.axes.slice(0,3)){
    m.evaluate();
    const slope=-c.torque.dot(axis);
    const cost=t=>{c.frame.copy(q).premultiply(S.around(axis,t));return m.evaluate();};
    close((cost(eps)-cost(-eps))/(2*eps),slope,1e-7);
    c.frame.copy(q);
  }
}
for(const seed of [104,105,1234,41,19,39]){
  let energy=m.mix(seed),start=energy;
  checkGauges();
  for(let i=0;i<120;i++){
    const next=m.step();
    assert(next<=energy+1e-11);
    energy=next;
  }
  assert(energy>0&&energy<start);
  checkGauges();
}
console.log('One boundary, reversed normal, triangle relaxation, 32 face pairs, 96 based loops, 48 derivatives and 6 frame relaxations verified.');
