// Run with node tools/check-guide-count.cjs from any working directory.
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({});
ctx.window=ctx;
for(const file of ['guide-fields.js','count.js']){
 const source=fs.readFileSync(path.join(__dirname,'../play/spheres',file),'utf8');
 vm.runInContext(source,ctx,{filename:file});
}
const {balance,means,twists,signs,roots}=vm.runInContext('Count',ctx);
const near=(x,y,e=1e-8)=>assert(Math.abs(x-y)<e,x+' vs '+y);
const {frames,Ns,Nt}=ctx.GUIDE_FIELDS;
assert.equal(frames.length,6);
for(const [i,f] of frames.entries()){
 assert.equal(f.angle,180-12*i);
 assert.equal(f.values.length,Ns*Nt);
 assert(f.rms>0&&f.rms<.002);
 near(means[i].at(-1),Math.sqrt(3),.0001);
 if(i>0)assert(means[i][0]<means[i-1][0]);
}
near(means[5][0],1.233,.001);
for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
 const x=i/3,y=j/3,d=1e-5;
 const p=balance(x,y,0);
 const df=(balance(x+d,y,0).f-balance(x-d,y,0).f)/(2*d);
 const dg=(balance(x,y+d,0).g-balance(x,y-d,0).g)/(2*d);
 near(df+p.f*Math.tanh(x)+dg+p.g*Math.tanh(y),p.rhs);
 near(p.length,Math.sqrt(3));
 near(p.length,balance(x,y,1).length);
 assert(balance(x,y,.5).rhs<1);
}
near(balance(0,0,.5).rhs,.09);
for(let i=-70;i<=70;i++){
 const s=i/100;
 const xs=roots(s);
 assert.equal(xs.length,s<0?1:s===0?2:3);
 for(const x of xs)near((x+1)*((x-1)**2-s),0);
}
assert.equal(twists(0).filter(row=>!row.includes(-.5)).length,1);
near(twists(0)[2][1],.25);
for(const row of twists(1))for(const v of row)near(Math.cos(3*Math.PI*(v-.5)),-1);
for(const k of [1,3,-3]){
 const list=signs(k);
 assert.equal(list.reduce((a,b)=>a+b),k);
 for(const v of list)assert.equal(Math.abs(v),1);
 assert.equal(((2*k)%4+4)%4,2);
}
console.log('V2, six numerical fields, root pairs, holonomy endpoints and signed counts OK');
