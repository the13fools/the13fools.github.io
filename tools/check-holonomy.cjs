// Verify the transport from the rotations themselves against spherical area.
const fs=require('node:fs'), path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const env=vm.createContext({});
for(const f of ['four-sphere/skeleton/borromean-three.min.js','course/holonomy-core.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../play/spheres',f),'utf8'),env,{filename:f});
}
const {G,V}=vm.runInContext('({G:Globe,V:THREE.Vector3})',env);
const {PI,sin,cos,abs}=Math;
const near=(a,b,eps=1e-9)=>assert(abs(a-b)<eps,a+' differs from '+b);
const same=(a,b)=>near(a.distanceTo(b),0);

function check(tri) {
  const initial=tri.at(0), end=tri.at(1);
  same(initial.point,end.point);
  same(end.arrow,tri.last);
  near(tri.q.length(),1);
  near(tri.spin*2,tri.sign*tri.area,1e-7);
  near(cos(tri.principal),cos(tri.area));
  near(sin(tri.principal),sin(tri.sign*tri.area));
  for(const leg of tri.legs) {
    const u=tri.at(leg.offset/tri.length);
    same(u.point,leg.p);
    const invariant=u.arrow.dot(leg.axis);
    for(const f of [.15,.52,.92]) {
      const s=tri.at((leg.offset+f*leg.angle)/tri.length);
      near(s.point.length(),1);
      near(s.arrow.length(),1);
      near(s.point.dot(s.arrow),0);
      // The tangent component along the fixed rotation axis stays constant.
      near(invariant,s.arrow.dot(leg.axis));
    }
  }
}

const oct=G.octant(), q=G.triangle(oct);
near(q.area,PI/2);
near(q.principal,PI/2);
near(q.spin,PI/4);
same(q.last,oct[2]);
near(G.triangle(oct,true).principal,-PI/2);
assert(!G.usable([oct[0],oct[0],oct[1]]));
assert(!G.usable([oct[0],oct[0].clone().negate(),oct[1]]));
let seed=43941313;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)*2-1;
const unit=()=>new V(random(),random(),random()).normalize();
const angle=t=>new V(cos(t),sin(t),0);
const cases=[oct,[0,.4,.8].map(angle),[0,2,4].map(angle),[0,-2,-4].map(angle)];
while(cases.length<256){
  const vs=[unit(),unit(),unit()];
  if(G.usable(vs)) cases.push(vs);
}
for(const vs of cases) {
  const family=G.family(vs);
  for(const reverse of [true,false]) {
    for(const u of [0,.125,.4,.88,.999,1]) {
      const tri=G.triangle(family.sample(u),reverse,family.sign);
      check(tri);
      if(u!==1)continue;
      near(tri.length,2*PI);
      near(tri.area,2*PI);
      near(tri.q.w,-1);
      same(tri.first,tri.last);
      const strip=G.ribbon(tri);
      for(const t of [0,.01,.22,1/3,.5,.78,.96,1]){
        const a=strip.at(t,1), b=strip.at(t+1,-1), c=strip.at(t+2,1);
        same(a.p,tri.at(t).point);
        same(a.edge,b.edge);
        same(a.edge,c.edge);
        near(a.lift.dot(b.lift),-1);
        near(a.lift.dot(tri.at(t).lift),1);
        near(a.d.length(),1);
        near(a.d.dot(new V().crossVectors(strip.axis,a.p)),0);
      }
    }
  }
}
console.log('3,072 triangle transports match area. Both walk directions and 512 great circles pass spin and Möbius seam checks.');
