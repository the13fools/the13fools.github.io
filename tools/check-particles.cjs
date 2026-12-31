// Run with node tools/check-particles.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {F,C,P}=vm.runInNewContext(['field-core','field-chart','particle-core'].map(n=>
  fs.readFileSync(path.join(__dirname,'../play/spheres/course',n+'.js'),'utf8')).join('\n')+';({F:FieldMesh,C:FieldChart,P:FieldParticles})');
const {sin,cos,hypot,sqrt,PI}=Math;
const close=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
const same=(a,b,tol)=>close(hypot(...F.minus(a,b)),0,tol);
let state=158;
const rnd=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
for(const fine of [false,true]){
  const m=F.create('s4',fine),ch=C.create(m),sample=v=>P.sampler(m,ch,m.arrows(v));
  const simple=sample(m.preset('through'));
  const cells=new Set(m.c.map(c=>c.slice().sort((a,b)=>a-b).join(',')));
  for(let i=0;i<1400;i++){
    const p=F.unit(Array.from({length:5},()=>rnd()-.5)),w=simple.weights(p);
    assert(w.every(([,x])=>x>=0));
    assert(cells.has(w.map(([i])=>i).sort((a,b)=>a-b).join(',')));
    const actual=Array.from({length:5},(_,k)=>w.reduce((s,[j,x])=>s+x*m.p[j][k],0));
    same(actual,p);
    same(P.lift(P.lower(p),P.latitude(p)),p);
    const v=simple.velocity(p);
    same(v,[-p[4],0,0,0,p[0]]);
    const {tangent,w:normal}=P.chartArrow(p,v),dt=1e-6;
    const dp=F.mul(F.minus(P.lower(simple.step(p,dt)),P.lower(simple.step(p,-dt))),.5/dt);
    same(dp,tangent,1e-6);close((P.latitude(simple.step(p,dt))-P.latitude(simple.step(p,-dt)))/(2*dt),normal,1e-6);
  }
  const seed=[sqrt(.75),.5,0,0,0],route=simple.path(seed);
  for(let t=0;t<=P.STEPS;t++){
    const a=t*P.TAU/P.STEPS;
    same(route[t],[seed[0]*cos(a),.5,0,0,seed[0]*sin(a)]);
  }
  close(P.latitude(route[120]),PI/3);same(P.lastCrossing(route,345,0),route[240]);
  same(P.lastCrossing(route,150,0),seed);
  close(P.latitude(P.lastCrossing(route,180,PI/4)),PI/4,.0001);
  // Extreme seed passes through both poles and through each terminal cap.
  const polar=simple.path([1,0,0,0,0]);
  same(polar[120],[0,0,0,0,1]);same(polar[360],[0,0,0,0,-1]);same(polar[480],polar[0]);
  assert.equal(P.lower(polar[120]),null);
  const middle=P.lift([.23,-.27,.56],-.23);
  const blank=m.preset('blank');same(sample(blank).path(middle)[430],middle);
  m.paint(blank,middle,[1,0,0,0,0],.6,false);
  const stroke=sample(blank);
  assert(hypot(...stroke.velocity(middle))>.1);
  const traces=[stroke,...Object.values(m.split(m.preset('mix')).fields).map(v=>sample(v))];
  for(const field of traces){
    const track=field.path(middle,187);same(track[187],middle);
    same(P.point(field.path(middle,193.49),193.49),middle);
    for(const p of track){close(hypot(...p),1);close(F.dot(p,field.velocity(p)),0)}
  }
  const p=sample(m.preset('mix')),vec=m.arrows(m.preset('mix'));
  for(let i=0;i<vec.length;i+=5)same(p.velocity(m.p[i]),vec[i],1e-7);
  console.log(fine?'Fine':'Standard','passed cell membership, tangent reconstruction, closed orbit, poles, painted field and all Hodge components.');
}
