// Run with node tools/check-hemispheres.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {H,L}=vm.runInNewContext(['hemispheres','follow-core'].map(n=>
  fs.readFileSync(path.join(__dirname,'../play/spheres/course',n+'.js'),'utf8')).join('\n')+';({H:Hemispheres,L:SliceLesson})');
const {sin,cos,hypot,PI,abs}=Math;
const eq=(x,y)=>assert(abs(x-y)<1e-8,x+' vs '+y);
const same=(a,b)=>eq(hypot(...a.map((x,i)=>x-b[i])),0);
for(let i=0;i<100;i++){
  const d=H.unit([cos(i*3),sin(i*3),sin(i*.58)]);
  const e=H.unit(H.cross([0,0,1],d));
  const q=H.camera(i*.12,-i*.29);
  same(q.undo(q(d)),d);
  for(const a of [0,1.09,-.9]){
    same(H.toS4(-1,d,a),H.toS4(1,d,a));
    for(const side of [-1,1])for(const f of [0,.3,.85,.999,1]){
      const v=H.times(d,f),p=H.toS4(side,v,a);
      const map=H.fromS4(p);
      eq(hypot(...p),1);eq(p[4],sin(a));eq(map.side,f===1?0:side);
      same(map.v,v);
      if(f||side<0){
        const old=L.ball([p[0]/cos(a),p[1]/cos(a),p[2]/cos(a),p[3]/cos(a)]);
        eq(hypot(...old),side<0?f/2:1-f/2);
      }
    }
  }
  for(const moving of [false,true]){
    for(const [angle,side] of [[0,-1],[PI/2,0],[PI,1],[3*PI/2,0],[2*PI,-1]]){
      const p=H.orbit(angle,d,e,moving);
      eq(p.side,side);eq(hypot(p.x,...p.u,p.h),1);
      if(!side)same(p.v,H.times(d,sin(angle)));
    }
    for(let j=0;j<360;j++){
      const p=H.orbit(j*PI/180,d,e,moving);
      eq(hypot(p.x,...p.u),p.r);
      same(H.join(p.side,p.v),H.times([p.x,...p.u],1/p.r));
    }
  }
}
assert.equal(H.fromS4([0,0,0,0,1]),null);
console.log('Both hemispheres, camera inverses, 100 surface pairs, both seam crossings, S⁴ slices and polar map agreement passed.');
