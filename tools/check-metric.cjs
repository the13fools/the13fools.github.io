// Run from anywhere with node tools/check-metric.cjs
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const sandbox = vm.createContext({});
for (const file of ['four-sphere/skeleton/borromean-three.min.js','course/metric-core.js']) {
  const src = fs.readFileSync(path.join(__dirname,'../play/spheres',file),'utf8');
  vm.runInContext(src,sandbox,{filename:file});
}
const {Metric, V} = vm.runInContext('({Metric, V:THREE.Vector3})',sandbox);
const close = (a,b,tol=1e-10) => assert(Math.abs(a-b)<tol, a+' differs from '+b);
const deg = Math.PI/180;

const hinge = Metric.create('pair');
const [a,b] = hinge.seams[0].sides;
hinge.beta=0;
hinge.turn(a.face,a.u,30*deg);
close(hinge.evaluate(),0);
close(a.face.normal.angleTo(b.face.normal),30*deg);
hinge.fit();
close(hinge.strain,0);
hinge.beta=.1;
close(hinge.evaluate(),.1*(1-Math.cos(30*deg)));
hinge.beta=0;
hinge.turn(a.face,a.face.normal,30*deg);
close(hinge.evaluate(),1-Math.cos(30*deg));
a.face.pinned=true;
const fixed=a.face.q.clone();
for(let i=0;i<70;i++) hinge.step();
close(hinge.energy,0);
assert(a.face.q.equals(fixed));

for(const [kind,faces,seams] of [['pair',2,1],['dome',54,72],['sphere',80,120],['sheet',24,30],['saddle',54,72]]) {
  const m=Metric.create(kind);
  assert.equal(m.faces.length,faces);
  assert.equal(m.seams.length,seams);
  close(m.mismatch,0);
  m.fit();
  close(m.strain,0);
  const energy=m.scramble(131,1.08);
  // Check the normal equations of the integrated fit at every vertex.
  const x=m.fit(), residual=x.map(()=>new V());
  for(const e of m.edges) {
    const err=x[e.b].clone().sub(x[e.a]);
    for(const side of e.sides) err.addScaledVector(side.u,-e.length/e.sides.length);
    residual[e.a].sub(err);
    residual[e.b].add(err);
  }
  for(const r of residual) close(r.length(),0);
  close(x.reduce((sum,v)=>sum.add(v),new V()).length(),0);
  // Central difference around a world-space axis.
  const f=m.faces[Math.floor(faces/2)], saved=f.q.clone();
  const axis=new V(.4,-1,.37).normalize(), expected=-axis.dot(f.torque), eps=1e-5;
  m.turn(f,axis,eps);
  const high=m.evaluate();
  f.q.copy(saved);
  m.turn(f,axis,-eps);
  const low=m.evaluate();
  close((high-low)/(2*eps),expected,1e-7);
  f.q.copy(saved);
  m.evaluate();
  for(let s=0;s<840;s++) {
    const before=m.energy;
    m.step(Math.min(.28,.023+.00009*s*s));
    assert(m.energy<=before+1e-12);
  }
  m.fit();
  assert(m.energy < energy*.01);
  assert(m.strain < .01);
  console.log(kind,energy.toFixed(4),'→',m.energy.toFixed(5),'RMS length error', (100*m.strain).toFixed(3)+'%');
  for(const beta of [0,.1]) {
    m.beta=beta;
    m.scramble(29,2.5);
    for(let i=0;i<150;i++) {
      const before=m.energy;
      m.step();
      assert(m.energy<=before+1e-12);
    }
    for(const face of m.faces) close(face.q.length(),1);
  }
}
