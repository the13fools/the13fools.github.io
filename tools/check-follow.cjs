// Run with node tools/check-follow.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {F,C,P,L}=vm.runInNewContext(['field-core','field-chart','particle-core','follow-core'].map(n=>
  fs.readFileSync(path.join(__dirname,'../play/spheres/course',n+'.js'),'utf8')).join('\n')+
  ';({F:FieldMesh,C:FieldChart,P:FieldParticles,L:SliceLesson})');
const {PI,cos,sin,hypot}=Math;
const close=(a,b,tol=1e-9)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
const same=(a,b,tol)=>close(hypot(...a.map((x,i)=>x-b[i])),0,tol);
const camera=([x,y,z])=>{
  const depth=z*cos(.33)-x*sin(.33);
  return [x*cos(.33)+z*sin(.33),y*cos(.46)+depth*sin(.46),depth*cos(.46)-y*sin(.46)];
};
for(let i=0;i<=100;i++){
  const s=i/50-1,k=L.radius(s);
  for(let j=0;j<25;j++){
    const u=2*PI*j/25,v=j/25*PI;
    const a=L.fiber(s,u),b=[s,k*cos(u),k*sin(u)*cos(v),k*sin(u)*sin(v)];
    for(const p of [a,b]){
      close(hypot(...p),1);
      same(L.openView(p,.32,2,0).slice(0,2),[s,.32]);
    }
    for(const sign of [0,PI]){
      const q=L.fiber(s,sign);
      same(L.openView(q,.32,2,1),L.openView(q,.32,3,0));
    }
    same(L.openView(a,.32,3,1),L.ringInBall(s,u,0,0));
    const screen=L.ball(b);
    if(s===1){
      assert.equal(screen,null);
      assert.equal(P.lessonChart.lower([...b,0]),null);
      continue;
    }
    close(hypot(...screen),L.shell(s));
    same(L.ringInBall(s,u,v,1),camera(screen));
    const lat=.63,seed=[...b.map(x=>x*cos(lat)),sin(lat)];
    same(P.lessonChart.lower(seed),screen);
    same(P.lessonChart.lift(screen,lat),seed);
    if(i>0){
      const eps=1e-6;
      const vel=[-seed[4],0,0,0,seed[0]];
      const arrow=P.lessonChart.chartArrow(seed,vel);
      const shift=sign=>P.lessonChart.lower(F.unit(seed.map((x,n)=>x+sign*eps*vel[n])));
      const plus=shift(1),minus=shift(-1);
      same(arrow.tangent,plus.map((x,n)=>(x-minus[n])/(2*eps)),1e-7);
    }
  }
}
for(const fine of [false,true]){
  const m=F.create('s4',fine),ch=C.create(m);
  const sample=P.sampler(m,ch,m.arrows(m.preset('through')));
  const path=sample.path([Math.sqrt(.75),.5,0,0,0]);
  for(let i=0;i<=P.STEPS;i++){
    const {x,y,h}=L.orbit(i*P.TAU/P.STEPS),r=L.radius(h);
    same([x,y,0,0,h],path[i],2e-8);
    same(L.ball([x/r,y/r,0,0]),P.lessonChart.lower(path[i]),2e-8);
  }
}
console.log('Verified dimensions, endpoints, opening transitions, shell positions, chart inverses, field arrows and both mesh orbits.');
