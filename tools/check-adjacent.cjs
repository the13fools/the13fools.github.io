const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const A=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../play/spheres/course/adjacent.js'),'utf8')+';Adjacent');
const close=(x,y)=>assert(Math.abs(x-y)<1e-10,x+' versus '+y);
const dist=A.distance;
const same=(x,y)=>close(dist(x,y),0);
const dot=(x,y)=>x.reduce((a,u,i)=>a+u*y[i],0);
const flat=A.points('fold',0);
const relative=(p,q)=>q.map((x,i)=>x-p[i]);
const center=Array(5).fill(0);
const check=ps=>{
  for(const cell of A.cells)for(const i of cell)for(const j of cell)if(i<j)close(dist(ps[i],ps[j]),1);
  for(const id of [4,5]){
    close(dist(ps[id],center),A.h);
    for(const k of A.cells[0].slice(0,4))close(dot(ps[id],ps[k]),0);
  }
  for(const p of ps)for(const a of [.52,1.2,-.5]){
    const q=A.project(p,a,.21);
    assert(q.length===3&&q.every(Number.isFinite));
    assert(Math.hypot(...q)<=Math.hypot(...p)+1e-10);
  }
};
for(let i=0;i<=360;i++){
  const bend=A.foldAngle*i/360,ps=A.points('fold',bend);
  check(ps);
  for(let k=0;k<5;k++)same(ps[k],flat[k]);
  close(dot(ps[4],ps[5]),-(A.h**2)*Math.cos(bend));
  for(const axis of [0,1]){
    const a=Math.PI*i/180,rs=A.points('turn',a,axis);
    check(rs);
    for(const k of axis?[1,2]:[0,3])same(rs[k],flat[k]);
    close(dist(rs[4],rs[5]),2*A.h);
    for(const p of rs)close(p[4],0);
    const edge=axis?relative(flat[3],flat[0]):relative(flat[1],flat[2]);
    close(dot(rs[5],edge),A.h*Math.sin(a));
    if(i===180){same(rs[4],flat[5]);same(rs[5],flat[4]);}
    if(i===360)rs.forEach((v,j)=>same(v,flat[j]));
  }
}
// Independently compare every distance with the two actual facets
// (+A,+B,+C,+D,±E) at the mesh fold angle, rescaled to unit edge.
const facet=Array.from({length:6},(_,j)=>Array.from({length:5},(_,i)=>
  i===Math.min(j,4)?(j===5?-1:1)/Math.SQRT2:0));
const full=A.points('fold',A.foldAngle);
for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)close(dist(facet[i],facet[j]),dist(full[i],full[j]));
console.log('Checked 361 fold positions and 722 rigid turns, shared corners, fixed edges, normal directions, and all 15 endpoint distances.');
