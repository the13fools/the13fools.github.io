const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../play/spheres/course/strip-core.js'), 'utf8');
const Strip = vm.runInNewContext(source + '\nStrip');
const near = (a,b,t=1e-10)=> assert(Math.abs(a-b)<t, a+' differs from '+b);

// Check the gradient without the mirror symmetry of the teaching example.
const bends=[.1,.54,.3,.41,.63,.35,.1,.19,.5,.68,.15];
const g=Strip.gradient(Strip.build(bends));
const eps=1e-5;
for(let j=0;j<11;j++) {
  const loss=delta=>Strip.build(bends.map((v,i)=>i===j?v+delta:v)).energy;
  near((loss(eps)-loss(-eps))/(2*eps),g[j],1e-7);
}

let most=0;
for(let k=0;k<=300;k++) {
  const degrees=k/10, theta=degrees*Math.PI/180;
  const start=Strip.uniform(degrees);
  near(start.gap,k?Math.sin(6*theta)/Math.sin(.5*theta):12);
  const frames=Strip.solve(start);
  most=Math.max(most,frames.length-1);
  assert.equal(frames[0],start);
  if(!k) near(frames[1].bends[0],.25*Math.PI/180);
  if(k===300) assert.equal(frames.length,1);
  let previous=Infinity;
  for(const m of frames) {
    const p=m.points;
    assert(m.energy<previous);
    previous=m.energy;
    for(let j=0;j<12;j++) {
      const [x,y]=p[j], [u,v]=p[j+1], [a,b]=Strip.walk(m,j+.5);
      near(Math.hypot(u-x,v-y),1);
      near(a,(x+u)/2);
      near(b,(y+v)/2);
    }
    near(Math.hypot(...Strip.walk(m,12)),m.gap);
  }
  assert(frames.at(-1).gap<1e-7, 'Open seam at '+degrees);
}
console.log('All 301 starting bends close. Unit steps, walk, gradients and monotone energy checked. Longest solve',most,'steps.');
