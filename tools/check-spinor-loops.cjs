// Run with node tools/check-spinor-loops.cjs. build-spinor-loops.py also
// checks the 32-dimensional action independently when regenerating the data.
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({});
ctx.window=ctx;
for(const file of ['guide-fields.js','spinor-rings.js','spinor.js','count.js']){
 const p=path.join(__dirname,'../play/spheres',file);
 vm.runInContext(fs.readFileSync(p,'utf8'),ctx,{filename:file});
}
const {angles,accepted,arrows,phaseSteps,projection}=vm.runInContext('Spin',ctx);
const {twists}=vm.runInContext('Count',ctx);
const near=(a,b,e=1e-7)=>assert(Math.abs(a-b)<e,a+' ≠ '+b);
const {rings,seed}=ctx.SPINOR_RINGS;
assert.deepEqual(Array.from({length:181},(_,i)=>i).filter(accepted),[60,180]);
const expected={'00':[0,0,-120],'01':[0,-240,120],'10':[-120,120,0],'11':[-120,-120,240]};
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
console.log('Sample projections, 4 twist pairs, 3-lap closure, seam continuity and the 120° parity endpoints agree.');
