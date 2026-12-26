// Run with node tools/check-paired.cjs. No build dependencies.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['paired-data','slice','transport','periods','paired'])
  require('../play/spheres/four-sphere/between/'+name+'.js');
const {presets,sides,makeSide,loop,position,marks,circle}=Paired;
const identity=n=>Array.from({length:n*n},(_,i)=>+(i%(n+1)===0));

// Decode both meshes independently. Their boundary triangulations must
// agree in the original vertex labels, including the rounded map values.
function boundary({d}){
  const C=Buffer.from(d.packed,'base64'),faces=new Map(),ids=new Set();
  for(let i=0;i<C.length;i+=10){
    const cell=Array.from({length:5},(_,j)=>d.labels[C.readUInt16LE(i+2*j)]);
    for(const v of cell){
      const f=cell.filter(w=>w!==v).join();
      faces.set(f,(faces.get(f)||0)+1);
    }
  }
  const seam=[];
  for(const [f,n] of faces){
    assert(n===1||n===2);
    if(n===1){seam.push(f);for(const a of f.split(','))ids.add(+a)}
  }
  const vertices=d.labels.flatMap((v,i)=>ids.has(v)?[[v,...d.xy[i]]]:[]);
  assert.equal(seam.length,1976);assert.equal(vertices.length,366);
  return [seam.sort(),vertices];
}
assert.deepEqual(...sides.map(boundary));
let cuts=0;
function checkCut(side,r,cut,i){
  const {signs,counts}=side.forms.measure(r,cut),rim=new Map();
  assert(counts.every(Number.isInteger));
  assert.equal(Math.abs(counts.reduce((x,y)=>x+y,0)),1+2*i);
  for(const [k,f] of cut.polyVerts.entries())for(let j=0;j<f.length;j++){
    const a=f[j],b=f[(j+1)%f.length],e=Math.min(a,b)*cut.totalV+Math.max(a,b);
    rim.set(e,(rim.get(e)||0)+Math.sign(b-a)*signs[k]);
  }
  assert([...rim.values()].every(v=>!v),'oriented faces have a boundary');
  if(cut.comps.length===1&&cut.comps[0].g===1){
    const P=side.transport.basis(cut).cycles.map(side.forms.period);
    const [[a,b],[c,d]]=P;
    assert.equal(Math.abs(a*d-b*c),1+2*i);
  }
  cuts++;
  return cut.comps.map(c=>c.g);
}
function regularOrCrossed(points,i){
  const path=loop(points),side=sides[i],p=makeSide(path,side);
  path.legs.forEach((_,i)=>p.prepare(i));
  const at=x=>{
    const {r,cut}=p.sample(position(path,x));
    return checkCut(side,r,cut,i);
  };
  return {p,at};
}
for(let i=0;i<2;i++){
  for(const [name,pts] of Object.entries(presets)){
    const {p,at}=regularOrCrossed(pts,i);
    for(let j=0;j<=20;j++)at(j/20);
    const n=name==='marks'?[116,304][i]:name==='tori'?0:i*2;
    assert.equal(p.events.length,n);
    assert.deepEqual(p.matrix,n?null:identity(2));
    if(name==='handle'||name==='sphere'){
      assert.deepEqual(at(0),[1]);assert.deepEqual(at(1),[1]);
      assert.deepEqual(at(.5),i?(name==='sphere'?[1,0]:[2]):[1]);
      if(i){
        const [a,b]=p.events.map(e=>e.x);
        assert.deepEqual(at(a-.0001),[1]);assert.deepEqual(at(b+.0001),[1]);
        assert.deepEqual(at(a+.0001),at(b-.0001));
      }
    }
  }
  for(let k=0;k<35;k++){
    const r=.51*Math.sqrt(k/35),t=2.4*k,p=[r*Math.cos(t),r*Math.sin(t)];
    const line=sides[i].atlas.line(p,[p[0]+.001,p[1]-.002],true);
    checkCut(sides[i],line,line.sliceAt(0),i);
  }
}
for(const [x,y] of [[.38,.15],[.26,-.4]]){
  const {p,at}=regularOrCrossed(circle(x,y,1e-6,4),1);
  const g=at(.5).reduce((a,b)=>a+b,0);
  assert.deepEqual(p.matrix,identity(2*g));
  console.log('Small regular cut',at(.5),'rank',2*g);
}
const forward=loop(presets.marks),reverse=loop([presets.marks[0],...presets.marks.slice(1).reverse()]);
for(const [path,dir] of [[forward,1],[reverse,-1]]){
  for(let n of [1,3])for(let lap of [1,2,3]){
    const before=marks(path,0,n);
    for(const [j,p] of marks(path,lap,n).entries()){
      const q=before[(j+lap*dir+3)%n];
      assert(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-10);
    }
  }
}
assert.throws(()=>marks(loop([[.2,0],[-.2,0],[0,.2]]),0,3));
console.log('Identical seams,',cuts,'oriented cuts, regular returns and permutations verified.');
