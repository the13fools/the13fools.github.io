// Check the handoff from the Step 2 rim to the disk and the isometric wrap.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const {bend,state,leaf,prong}=vm.runInNewContext(fs.readFileSync(
 path.join(__dirname,'../play/spheres/collapse.js'),'utf8')+'\nCollapse');
const near=(x,y,e=1e-9)=>assert(Math.abs(x-y)<e,x+' vs '+y);
const {PI,cos,sin,hypot}=Math,T=2*PI;
const distance=(a,b)=>hypot(...a.map((x,i)=>x-b[i]));
for(const n of [1,3]){
 const wall=state(.25,n),screw=state(.54,n),limit=state(1,n);
 assert.equal(wall.hits,n);near(wall.rim,1);
 for(let i=0;i<n;i++){
  const crossing=(i+.5)/n;
  near(-PI/2+T*n*crossing,PI/2+T*i);
  near(-T/n+T*crossing,prong(n,i));
  near(cos(prong(n,i)+screw.rotation),cos(prong(n,(i+1)%n)));
  near(sin(prong(n,i)+screw.rotation),sin(prong(n,(i+1)%n)));
  for(const h of [.05,.15,.5,.8])for(let u=0;u<=1;u+=.125){
   const [a,r]=leaf(n,i,h,u);
   near(Math.abs(sin(n*(a-prong(n,i))/2))*r**(n/2),h);
  }
 }
 assert.equal(screw.period,1);
 assert.equal(limit.period,0);
 for(let i=0;i<=100;i++){
  const d=state(.56+.215*i/100,n);
  near(d.rotation,screw.rotation);
  near(d.gap,d.period);
 }
 const end=bend(n,1);
 near(end.k*T,T/n);
 for(const r of [0,.3,.6,1])near(distance(end.xyz(-PI/n,r),end.xyz(PI/n,r)),0);
 for(const w of [0,.15,.55,.92,1]){
  const {xyz}=bend(n,w);
  for(const a of [-1,-.23,.31,.87]){
   near(hypot(...xyz(a,.67)),.67);
   const da=1e-5;
   near(distance(xyz(a+da,.67),xyz(a-da,.67))/(2*da),.67);
  }
 }
}
console.log('One and three crossings, prongs, screw action, collapsing periods and sector lengths OK');
