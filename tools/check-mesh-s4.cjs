const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const F=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../play/spheres/course/mesh-s4-core.js'),'utf8')+';FourMesh');
const m=F.create();
const close=(a,b,t=1e-9)=>assert(Math.abs(a-b)<t,a+' versus '+b);
const equal=(a,b)=>a.forEach((x,i)=>close(x,b[i]));
const pair=(a,b)=>a.forEach((x,i)=>equal(x,b[i]));
const basis=[0,1,2,3].map(i=>[0,1,2,3].map(j=>+(i===j)));
const minus=(v,u)=>v.map((x,i)=>x-u[i]);
const dot=(v,u)=>v.reduce((a,x,i)=>a+x*u[i],0);
const norm=v=>Math.hypot(...v);
const vertices=[0,1,2,3,4];
const delta=2*Math.PI-4*Math.acos(.25);
const hinges=new Map();
assert.equal(m.frames.length,32);
assert.equal(m.faces.length,80);
let checks=0;
// Independent Euclidean check. Expand a vector in the five centered
// vertices. Tangents to the shared face are preserved. The inward
// normal becomes the outward normal. No quaternion arithmetic here.
function across(s,v){
  const u=F.vertex(s.id,s.k),a=2*dot(u,v)/dot(u,u);
  const reflected=minus(v,u.map(x=>a*x));
  // The centered unit-edge simplex is a tight frame with bound 1/2.
  const out=[0,0,0,0];
  for(const k of vertices){
    const coefficient=2*dot(F.vertex(s.id,k),reflected);
    F.vertex(s.to,k).forEach((x,i)=>out[i]+=coefficient*x);
  }
  return out;
}
function carry(path,x){return path.reduce((v,s)=>across(s,v),x);}
for(let id=0;id<32;id++){
  for(const k of vertices){
    const to=id^(1<<k),q=F.link(id,k);
    pair(F.compose(F.link(to,k),q),F.identity());
    const face=vertices.filter(i=>i!==k);
    for(const i of face){
      close(norm(minus(F.vertex(id,k),F.vertex(id,i))),1);
      const vector=c=>minus(F.vertex(c,i),F.vertex(c,face[0]));
      equal(F.action(q,vector(id)),vector(to));
    }
    for(const v of basis)equal(F.action(q,v),across({id,to,k},v));
  }
  const first=F.loop(id);
  for(const {label,i,j} of F.triangles){
    const r=F.loop(id,label),reverse=F.loop(id,label,true);
    const key=label+' '+(id&~((1<<i)|(1<<j)));
    hinges.set(key,1+(hinges.get(key)||0));
    assert.equal(new Set(r.path.map(s=>s.id)).size,4);
    assert.equal(r.path[3].to,id);
    pair(reverse.pair,F.inverse(r.pair));
    for(const q of r.pair)close(F.angle(q),delta/2);
    for(const x of basis){
      equal(F.action(r.pair,x),carry(r.path,x));
      equal(F.action(r.pair.map(F.neg),x),F.action(r.pair,x));
      const both=F.compose(r.pair,first.pair);
      equal(F.action(both,x),carry(first.path.concat(r.path),x));
      checks++;
    }
    // The three retained vertices give two independent fixed vectors.
    const v=vertices.filter(k=>k!==i&&k!==j).map(k=>F.vertex(id,k));
    for(const d of [minus(v[1],v[0]),minus(v[2],v[0])])equal(F.action(r.pair,d),d);
    const rotations=F.compose(r.pair,first.pair),[l,h]=rotations.map(F.angle);
    const trace=basis.reduce((sum,x)=>sum+dot(x,F.action(rotations,x)),0);
    close(trace,2*Math.cos(l+h)+2*Math.cos(l-h));
    const common=label.split('').filter(k=>'ABC'.includes(k)).length;
    if(common===1)assert(Math.abs(l-h)>.1);
    else close(l,h);
    if(label==='ABC'){
      for(const q of r.pair)equal(q,[Math.cos(delta/2),Math.sin(delta/2),0,0]);
    }
    const g=m.frames[id];
    pair(F.product(r.path.map(m.crossing)),F.compose(F.inverse(g),F.compose(r.pair,g)));
    for(const s of r.path.slice(0,3))m.match(s);
    for(const s of r.path.slice(0,3))pair(m.crossing(s),F.identity());
    for(const q of m.crossing(r.path[3]))close(F.angle(q),delta/2);
  }
}
assert.equal(hinges.size,80);
for(const count of hinges.values())assert.equal(count,4);
m.mix(82);
const force=m.frames.map(()=>[[0,0,0],[0,0,0]]);
m.cost(force);
for(let id=0;id<32;id++)for(const side of [0,1])for(let k=0;k<3;k++){
  const q=m.frames[id][side],e=1e-6;
  const cost=t=>{
    m.frames[id][side]=q;
    m.turn(id,side,basis[k+1].slice(1),t);return m.cost();
  };
  close((cost(e)-cost(-e))/(2*e),-force[id][side][k],1e-7);
  m.frames[id][side]=q;
}
for(const seed of [82,83,465,37692]){
  m.mix(seed);let cost=m.cost();
  const snapshot=m.frames.slice(),original=cost;
  for(let i=0;i<120;i++){
    m.step();const next=m.cost();assert(next<=cost+1e-10);cost=next;
  }
  assert(cost>0&&cost<30);
  for(const q of F.product(F.loop().path.map(m.crossing)))close(F.angle(q),delta/2);
  m.frames.splice(0,32,...snapshot);close(m.cost(),original);
}
console.log('80 triangle hinges and 80 tetrahedral joins. '+checks+' vector comparisons, both lift signs, all single and ABC-composite rotations, 192 gradients and four gauge minimizations passed.');
