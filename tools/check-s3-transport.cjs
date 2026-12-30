const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const env=vm.createContext({});
for(const f of ['four-sphere/skeleton/borromean-three.min.js','course/s3-transport.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../play/spheres',f),'utf8'),env,{filename:f});
}
const {S,V,Q}=vm.runInContext('({S:S3Transport,V:THREE.Vector3,Q:THREE.Quaternion})',env);
const close=(x,y,t=1e-9)=>assert(Math.abs(x-y)<t,x+' versus '+y);
const equal=(p,q)=>close(p.distanceTo(q),0);
const [x,y,z]=S.axes;

// Independent check in ambient R^4. Convert a chart vector into a unit
// tangent, transport in the arc plane and return to chart coordinates.
function ambient(p,q,u) {
  const v={xyz:u.clone().addScaledVector(p.xyz,-p.xyz.dot(u)/(1+p.w)),w:-p.xyz.dot(u)};
  close(S.dot(p,v),0);
  const a=S.dot(q,v)/(1+S.dot(p,q));
  const w={xyz:v.xyz.clone().addScaledVector(p.xyz,-a).addScaledVector(q.xyz,-a),w:v.w-a*(p.w+q.w)};
  close(S.dot(q,w),0);
  return w.xyz.addScaledVector(q.xyz,-w.w/(1+q.w));
}

const old=S.route(S.pair(0),[S.outer]),inner=S.route(S.pair(0),[S.inner]);
equal(x.clone().applyQuaternion(old.turn),y);equal(old.axis,z);
equal(x.clone().applyQuaternion(inner.turn),z.clone().negate());equal(inner.axis,y);
for(let d=0;d<=90;d++) {
  const pts=S.pair(0).slice(0,3);
  pts[2]=S.atDepth(y,d);
  const r=S.route(pts,[S.outer]);
  close(r.radians,Math.PI/2);
  equal(r.axis,new V(0,Math.sin(d*Math.PI/180),Math.cos(d*Math.PI/180)));
}
let seed=167298;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let total=0;
for(let i=0;i<800;i++) {
  const pts=Array.from({length:3},()=>S.atDepth(new V(rand()-.5,rand()-.5,rand()-.5),rand()*90));
  if(!S.valid(pts))continue;
  const route=S.route(pts,[S.outer]);
  let before=S.axes.map(a=>a.clone());
  for(const leg of route.legs) {
    for(const f of [.12,.52,.93,1]) {
      const sample=route.at((leg.start+leg.length*f)/route.length);
      close(S.dot(sample.p,sample.p),1);
      close(S.angle(leg.p,sample.p),f*leg.length);
      for(let k=0;k<3;k++){
        equal(S.axes[k].clone().applyQuaternion(sample.q),ambient(leg.p,sample.p,before[k]));
        total++;
      }
    }
    before=before.map(v=>ambient(leg.p,leg.q,v));
  }
  const rev=S.route(pts,[[0,2,1,0]]);
  close(rev.turn.dot(route.turn.clone().invert()),1);
}
for(let k=0;k<=500;k++) {
  const [a,b]=S.twoLoops(k/1000);
  close(a.ends[0].q.w,b.ends[0].q.w);
  close(a.turn.length(),1);close(b.turn.length(),1);
}
const [outerFirst,innerFirst]=S.twoLoops(0);
equal(x.clone().applyQuaternion(outerFirst.turn),y);
equal(x.clone().applyQuaternion(innerFirst.turn),z.clone().negate());
const [a,b]=S.twoLoops(.5);
close(a.turn.x,1);close(b.turn.x,-1);
close(a.turn.dot(b.turn),-1);
for(const v of S.axes)equal(v.clone().applyQuaternion(a.turn),v.clone().applyQuaternion(b.turn));

const c=S.circuit();
close(c.at(1).q.w,-1);close(c.at(2).q.w,1);
for(let i=0;i<=1200;i++) {
  const f=i/1200,s=c.at(f),t=c.at(f+1);
  close(s.q.dot(t.q),-1);close(S.dot(s.p,t.p),1);
  if(i)assert(c.at(f-1/1200).q.dot(s.q)>.999);
}
console.log(total,'independent R4 transport checks plus all slider positions, opposite spin lifts and both circuits passed.');
