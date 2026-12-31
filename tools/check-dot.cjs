// Run with node tools/check-dot.cjs
const assert=require('node:assert/strict');
const {road,section}=require('../play/spheres/course/dot-art.js');
const near=(x,y)=>assert(Math.abs(x-y)<1e-9,x+' vs '+y);
for(const size of [[530,241],[1,1]]){
  const [,r]=size;
  for(let i=0;i<=200;i++){
    const join=i/200,L=Math.max(0,2*join-1),R=Math.min(1,2*join);
    for(const e of [-1,1]){
      const [x,y]=road(1,e,L,R,...size),[u,v]=road(-1,e,L,R,...size);
      near(x,u);near(y,-v);
      if(e<0?L===1:R===1){near(y,0);near(x,r*e)}
      else assert(y>0);
    }
    const q=2*join-1;
    for(const s of [-1,1]){
      const [x,y]=road(s,q,1,1,...size);
      near(Math.hypot(x,y),r);
      const a=road(s,q,0,0,...size);
      near(a[0],size[0]*q);near(a[1],s*r);
    }
  }
}
// The second slider measures a fraction of the current ball radius.
// The two extreme fourth coordinates must each collapse every cut.
for(let i=-100;i<=100;i++)for(let j=-100;j<=100;j++){
  const h=i/100,w=j/100;
  const {outer,y,r}=section(h,w);
  near(r*r+y*y,outer*outer);
  near(r*r+y*y+w*w,1);
  if(Math.abs(w)===1){near(r,0);near(y,0)}
  if(Math.abs(h)===1)near(r,0);
}
console.log('Verified the two joins, closed circles, projected heights and both poles.');
