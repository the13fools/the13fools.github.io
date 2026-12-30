// Run with node tools/check-spinor-loops.cjs. build-spinor-loops.py also
// checks the 32-dimensional action independently when regenerating the data.
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({});
ctx.window=ctx;
for(const file of ['guide-fields.js','spinor-rings.js','spin-basis.js','spinor.js','count.js']){
 const p=path.join(__dirname,'../play/spheres',file);
 vm.runInContext(fs.readFileSync(p,'utf8'),ctx,{filename:file});
}
const {angles,accepted,arrows,phaseSteps,projection,harmonic,gapMode,targetPhases,opening}=vm.runInContext('Spin',ctx);
const {twists}=vm.runInContext('Count',ctx);
const near=(a,b,e=1e-7)=>assert(Math.abs(a-b)<e,a+' ≠ '+b);
const {rings,seed}=ctx.SPINOR_RINGS;
const basis=vm.runInContext('SpinBasis',ctx);
const dot=(a,b)=>a.flat().reduce((s,v,n)=>s+v*b.flat()[n],0);
const compare=(a,b)=>a.flat().forEach((v,i)=>near(v,b.flat()[i],1e-12));
// Compare to the independent RHO projectors used to build the field data.
compare(basis.weights,ctx.SPINOR_RINGS.weights);
compare(basis.read(0,0).all,basis.seed);
compare(basis.generator,[[0,0,2],[0,0,0],[-2,0,0]]); // columns
for(const a of [0,12.34,45,90,180]){
 for(const b of [0,17,30,45,90,126.43,180]){
  const radians=Math.PI/180;
  const c=Math.cos(2*b*radians),s=Math.sin(2*b*radians);
  compare(basis.rotation(b),[[c,0,s],[0,1,0],[-s,0,c]]);
  const {all,parts,modes}=basis.read(a,b);
  near(dot(all,all),3);
  const sum=parts[0].flat().map((x,n)=>x+parts[1].flat()[n]+parts[2].flat()[n]);
  compare(sum,all);
  for(const [l,part] of parts.entries()){
   const angle=[a,-a+2*b,-a-2*b][l];
   const mode=modes[l];
   near(mode.phase,angle);
   near(mode.x,seed[l]*Math.cos(angle*radians));
   near(mode.y,seed[l]*Math.sin(angle*radians));
   for(const [n,other] of parts.entries())near(dot(part,other),l===n?seed[l]**2:0);
   compare(basis.split(part)[l],part);
   for(const [n,q] of part.entries()){
    const [u,v]=basis.chart(q,n);
    near(u*u+v*v,dot(q,q));
   }
  }
 }
}
assert.deepEqual(Array.from({length:181},(_,i)=>i).filter(accepted),[60,180]);
// On the trial interval, +/-d are the approaching roots of B (Lemma 22.3).
// The -1/10 weight and the stronger 1/2 margin play different roles.
for(let alpha=90;alpha<=180;alpha++){
 const trial=gapMode(alpha),y=.5-alpha/180;
 near(trial.d,1+2*y);
 assert.equal(trial.passes,alpha<=135||alpha===180);
 near(trial.amplitude(0),1);
 for(const s of [1,3,6]){
  const limit=Math.exp(.1*s),actual=trial.amplitude(s);
  if(alpha===171)near(actual,limit);
  else assert.equal(actual>limit,alpha<171);
 }
}
// The allowed half-circle representatives have only one simultaneous fit.
const fits=[];
for(let A=0;A<=180;A++)for(let B=0;B<=180;B++){
 const v=targetPhases(A,B);
 assert.equal(v[0].aligned,A===90);
 if(A===90)assert.equal(v[1].aligned,B===90);
 if(v.every(p=>p.aligned))fits.push([A,B]);
}
assert.deepEqual(fits,[[90,90]]);
assert.deepEqual(Array.from(targetPhases(90,90),p=>p.turn),[0,0,-360]);
const expected={'00':[0,0,-120],'01':[0,-240,120],'10':[-120,120,0],'11':[-120,-120,240]};
const fixed={'00':'PQ','01':'P','10':'R','11':''};
const end={'00':[90,90],'01':[90,180],'10':[180,45],'11':[180,180]};
for(const [i,type] of ['00','01','10','11'].entries()){
 const [a,b]=angles(type);
 near(a,180*(.5-twists(1)[i][0]));near(b,180*(.5-twists(1)[i][1]));
 assert.deepEqual([...phaseSteps(type)],expected[type]);
 for(const lap of [0,1,2,3]){
  for(const [j,p] of arrows(type,lap,null,true).entries()){
   near(p.raw,lap*expected[type][j]);near(p.phase,0);near(p.length,seed[j]);
  }
 }
 // At 3 laps the field closes in a single disk frame.
 for(const v of arrows(type,3))near(v.phase%360,0);
 for(const [j,step] of phaseSteps(type).entries()){
  const m=step/120;
  assert(Number.isInteger(m));
  const stays=fixed[type].includes('PQR'[j]);
  near(harmonic(m,0,0).length,Number(stays));
  for(const phi of [0,21,120,201,240]){
   const v=harmonic(m,1,phi);
   near(v.phase,arrows(type,phi/120)[j].raw);
   const [p,q]=ctx.SPINOR_RINGS.weights[j];
   near((harmonic(m,.6,phi+120).phase-60+p*a+q*b-v.phase)%360,0);
  }
  // Holding the length gives the same limit along all three rays only
  // for a stationary component. Otherwise the rays remain sqrt(3) apart.
  const u=harmonic(m,0,0,true),v=harmonic(m,0,120,true);
  near(Math.hypot(u.length-v.length*Math.cos(v.phase*Math.PI/180),v.length*Math.sin(v.phase*Math.PI/180)),stays?0:Math.sqrt(3));
 }
 assert.deepEqual([...opening(type,1).turns],end[type]);
 for(let k=0;k<=100;k++){
  const t=k/100,{angle,turns,count}=opening(type,t);
  near(angle,120+60*t);
  assert.equal(count,k===100?Number(type==='00'):null);
  for(const [j,start] of [a,b].entries()){
   near(turns[j],start+(end[type][j]-start)*t);
   assert(start===180?turns[j]===180:turns[j]>=45&&turns[j]<=135);
  }
  // With both fluxes zero the first two terms of (22.3) coincide: both
  // involve y1. The other two involve y1 and twice y2 (Lemma 23.6).
  const [x,y]=turns.map(alpha=>.5-alpha/180);
  for(const v of [.5-x,.5+x-2*y,.5+x+2*y])
   assert(Math.abs(v-2*Math.round(v/2))+1e-9>=angle/360);
 }
}
let previous=0;
for(const [i,ring] of rings.entries()){
 assert(ring.r<=.5&&ring.r>0);
 assert.equal(ring.values.length,18);
 assert(arrows('00',0,i)[2].length>previous);previous=arrows('00',0,i)[2].length;
 for(let j=0;j<18;j++){
  const times=j/18;
  for(const [k,v] of projection(i,times).entries()){
   const [x,y]=ring.values[j][k];
   near(v.length,Math.hypot(x,y));
   near(v.phase,Math.atan2(y,x)*180/Math.PI);
  }
 }
 for(const lap of [1,2,3]){
  for(const v of arrows('00',lap,i,true))near(v.phase,0,1e-5);
  for(const [k,v] of arrows('00',lap,i).entries()){
   const from=arrows('00',lap-1e-8,i)[k],to=arrows('00',lap+1e-8,i)[k];
   near(v.phase,from.phase,1e-4);near(v.phase,to.phase,1e-4);
   near(v.length,to.length);
  }
 }
}
console.log('Spinor samples, 4 types, tip limits, growth cutoff, spectral gap, 32,761 seam comparisons and endpoint counts agree.');
