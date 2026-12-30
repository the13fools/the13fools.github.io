const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {L,F}=vm.runInNewContext(['mesh-s4-core','tetra-core'].map(n=>
  fs.readFileSync(path.join(__dirname,'../play/spheres/course/'+n+'.js'),'utf8')).join('\n')+';({F:FourMesh,L:TetraLab})');
const close=(x,y,t=1e-9)=>assert(Math.abs(x-y)<t,x+' versus '+y);
const equal=(p,q)=>{assert.equal(p.length,q.length);p.forEach((v,i)=>close(v,q[i]));};
const {PI,cos,sin}=Math;
let slices=0;
for(let axis=0;axis<3;axis++)for(let i=-90;i<=90;i+=2){
  const [u,v]=L.pair(i*PI/180,axis);
  for(let k=0;k<4;k++)equal(u[k],v[k]);
  for(const c of [u,v])for(let j=0;j<4;j++)for(let k=j+1;k<5;k++)close(L.mag(F.sub(c[k],c[j])),1);
  for(const h of [...u.map(p=>p[3]),...v.map(p=>p[3]),-.45,-.13,0,.13,.45]){
    const a=L.slice(u,h),b=L.slice(v,h);slices++;
    assert.equal(a.shared.length,b.shared.length);
    a.shared.forEach((p,n)=>equal(p,b.shared[n]));
    for(const [q,cell] of [[a,u],[b,v]])for(const {edge,point} of q.vertices){
      if(edge.length===1){close(cell[edge[0]][3],h);continue;}
      const [x,y]=edge.map(id=>cell[id]);
      close(L.mag(F.sub([...point,h],x))+L.mag(F.sub([...point,h],y)),1);
    }
  }
}
assert(L.slice(L.pair(0)[0],0).entire);
const separated=L.pair(.7,0,.7,0);
assert(separated[0].slice(0,4).every((p,i)=>L.mag(F.sub(p,separated[1][i]))>.01));
assert.equal(L.edges.length,80);assert.equal(L.rows.length,80);equal(L.ranks,[31,49]);
assert.equal(new Set(L.ids).size,32);
for(let j=0;j<80;j++){
  const v=Array.from({length:80},(_,i)=>+(i===j));
  const {exact,coexact,harmonic}=L.split(v);
  close(L.mag(harmonic),0);close(F.dot(exact,coexact),0);
  close(L.mag(L.d1(exact)),0);equal(F.add(exact,coexact),v);
  const div=Array(32).fill(0);
  L.edges.forEach(({id,to},i)=>{div[id]-=coexact[i];div[to]+=coexact[i];});
  close(L.mag(div),0);
}
const delta=2*PI-4*Math.acos(.25);
for(const angle of [0,-delta/2,.4,1.05])for(const mix of [0,.3,PI/4,PI/2]){
  const a=L.phases(angle),p=L.field(a,mix),walk=L.travel(a,p,true);
  for(let i=0;i<4;i++)equal(p[L.ids[i]],walk[i]);
  equal(walk[4],[cos(mix)*cos(angle+delta/2),cos(mix)*sin(angle+delta/2),sin(mix)*cos(angle-delta/2),-sin(mix)*sin(angle-delta/2)]);
  equal(L.travel(a,p,false)[4],walk[4]);
  const g=Array.from({length:32},(_,i)=>cos(2.2*i)),diff=L.d0(g);
  close(L.mag(L.d1(diff)),0);
  const r=L.residuals(a,p),s=L.residuals(F.add(a,diff),p.map((v,i)=>L.phase(v,g[i])));
  for(let id=0;id<32;id++){
    close(L.mag(p[id]),1);equal(s[id].f,r[id].f);equal(s[id].q,r[id].q);
    equal(s[id].d,L.phase(r[id].d,g[id]));
    equal(L.quad(L.fit(r[id].f)),r[id].f);
  }
}
// Recover each elementary constant 2-form from ten independent loop readings
// in a single star. Put each phase on the far side of the relevant square.
for(let cell=0;cell<32;cell++)for(let k=0;k<6;k++){
  const [u,v]=[[0,1],[0,2],[0,3],[2,3],[3,1],[1,2]][k];
  const a=L.phases(0);
  for(const {i,j,label} of F.triangles){
    const n=F.unit(F.vertex(cell,i)),m=F.unit(F.vertex(cell,j));
    const flux=(n[u]*m[v]-n[v]*m[u])/Math.sqrt(15/16);
    const e=F.loop(cell,label).path[1];
    a[L.index[e.id][e.k]]=(e.id&(1<<e.k)?1:-1)*L.area*flux;
  }
  equal(L.curvature(a,cell),[0,1,2].map(i=>+(i===k%3)));
}
// The one-cell fit keeps that Dirac value, changing just its five neighbors.
const a=L.phases(.3),p=L.field(a,.7),r=L.residuals(a,p);
p[0]=L.fit(r[0].f);
const q=L.residuals(a,p);
equal(r[0].d,q[0].d);close(q[0].second,0);
assert.equal(q.filter((v,i)=>L.mag(F.sub(v.d,r[i].d))>1e-8).length,5);
assert(L.residuals(L.phases(0),p.map(()=>[0,0,0,0])).every(v=>v.first===0&&v.second===0));
console.log(slices+' cuts, 80 Hodge projections, 16 spinor fields, 512 gauge covariance checks, 192 curvature reconstructions and one-site fit passed.');
