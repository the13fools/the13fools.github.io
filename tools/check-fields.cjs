// Run with node tools/check-fields.cjs. No network or dependencies.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {F,V}=vm.runInNewContext(['field-core','field-chart'].map(n=>fs.readFileSync(path.join(__dirname,'../play/spheres/course',n+'.js'),'utf8')).join('\n')+';({F:FieldMesh,V:FieldChart})');
const close=(x,y,t=1e-7)=>assert(Math.abs(x-y)<t,x+' vs '+y);
const sum=(xs)=>xs.reduce((s,v)=>s+v,0);
for(const key of ['s2','torus','s3','s4']){
  const m=F.create(key),ch=V.create(m);
  const faces=new Map(),n=m.dim;
  // Closed mesh, including the polar caps.
  for(const c of m.c){
    assert.equal(c.length,n+1);assert.equal(new Set(c).size,n+1);
    for(const k of c){
      const f=c.filter(i=>k!==i).sort((a,b)=>a-b).join(',');
      faces.set(f,(faces.get(f)||0)+1);
    }
  }
  for(const v of faces.values())assert.equal(v,2);
  const expected=[[258,768,512],[576,1728,1152],[596,3924,3328],[4174,55780,86528]][['s2','torus','s3','s4'].indexOf(key)];
  assert.deepEqual([m.N,m.E,m.c.length],expected);
  const random=Float64Array.from({length:m.E},(_,i)=>Math.sin(i*2.142)*Math.cos(i*.042));
  const grad=m.d(m.p.map(x=>x[0]-.7*x[1]));
  const check=v=>{
    const {fields:f,power:p}=m.split(v);
    close(sum([p.ex,p.co,p.ha]),p.all,1e-6);
    for(const [k,j] of [['ex','co'],['co','ha'],['ha','ex']])close(F.dot(f[k],f[j]),0,1e-6);
    close(m.energy(m.adj(f.co)),0);close(m.energy(m.adj(f.ha)),0);
    for(let i=0;i<m.E;i++){
      close(f.all[i],f.ex[i]+f.co[i]+f.ha[i]);
      close(m.edge(v,m.dt[i],m.ds[i]),-v[i]);
    }
    for(let k=0;k<m.c.length;k+=n===4?17:1){
      const [i,j,h]=m.c[k];
      const cycle=x=>m.edge(x,i,j)+m.edge(x,j,h)+m.edge(x,h,i);
      close(cycle(f.ex),0);close(cycle(f.ha),0);close(cycle(f.co),cycle(v));
    }
    return p;
  };
  const p=check(random);if(m.ring)assert(p.ha>0);else close(p.ha,0);
  close(check(grad).co,0);close(check(m.preset('spin')).ex,0);
  const stroke=m.preset('blank'),at=ch.chart(m.arrows(stroke),7,4).lift([1,0,0]);
  m.paint(stroke,at,[0,1,...Array(n-1).fill(0)],.5,false);
  const power=check(stroke);assert(power.all>0&&power.ex>0&&power.co>0);
  const erase=stroke.slice();m.paint(erase,at,[0,1,...Array(n-1).fill(0)],.5,true);assert(m.energy(erase)<power.all);
  const v=m.preset('mix'),arrows=m.arrows(v);check(v);
  arrows.forEach((a,i)=>close(F.dot(m.normal(m.p[i]),a),0));
  for(let j=1;j<=7;j+=n===4?1:7){
    const h=ch.chart(arrows,8,j),lines=ch.trails(h);assert(lines.length>40);
    for(const {seq} of lines)for(const {x,speed,w} of seq){
      assert(Number.isFinite(speed+w+Math.hypot(...x)));
      if(n>2)assert(Math.hypot(...x)<=h.end+1e-9);else close(Math.hypot(...F.minus(x,ch.fit(x))),0);
    }
  }
  if(n===2){
    close(m.testLoop(grad).total,0);
    if(m.ring)for(const [i,period] of m.periods.entries()){
      const a=m.testLoop(period,!!i),b=m.testLoop(period,!i);
      close(a.largest,0);close(a.total,Math.PI*2);close(b.total,0);
      close(check(period).ha,m.energy(period));
    }
  }
  if(n===4){
    const across=m.arrows(m.preset('through'));
    for(let j=1;j<=7;j++){
      const h=ch.chart(across,8,j);
      assert.equal(h.crossing,j===4);close(h.ws,1);
      if(j===4)assert.equal(ch.trails(h).length,0);
    }
    const ex=m.split(random).fields.ex;
    for(let i=0;i<m.c.length;i+=47){
      const q=m.curvature(random,i);
      close(m.energy(q.plus)+m.energy(q.minus),m.energy(q.f),1e-6);
      q.A.forEach((r,k)=>close(F.dot(r,q.f),q.flux[k]));
      close(m.energy(m.curvature(ex,i).f),0);
    }
  }
  console.log(key,m.N,'vertices',m.E,'edges',m.c.length,'cells passed');
}
