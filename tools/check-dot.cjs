// Run with node tools/check-dot.cjs
const assert=require('node:assert/strict');
const {road,ride,section,cue,studio,journey,lapPoint,travelStart,fourStart,credits,duration}=require('../play/spheres/course/dot-art.js');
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
// At the last frame neither unjoined road can hand Dot to the other.
for(const [join,side,u] of [[0,-1,1],[.5,1,-1],[1,-1,0]]){
  const end=ride(join,1);
  assert.equal(end.side,side);near(end.u,u);
  for(let i=1;i<=200;i++){
    const a=ride(join,(i-1)/200),b=ride(join,i/200);
    assert(Math.hypot(a.point[0]-b.point[0],a.point[1]-b.point[1])<12);
    if(join===0)assert.equal(b.side,-1);
  }
}
near(cue(2,64.88).h,1);near(cue(3,99.84).h,-1);
near(cue(3,112.97).h,1);near(cue(3,97.65).h,.73);
function checkPoint({x,d,z,y,w,h,r,outer},n){
  near(Math.hypot(x,d,z),r);
  near(Math.hypot(x,d,z,y,w),1);
  near(y,h*outer);
  if(n<4)near(w,0);
}
for(let i=0;i<duration*24;i++){
  const t=i/24,{h,bend}=cue(t<78.04?2:3,t);
  assert(Math.abs(h)<=1&&bend>=0&&bend<=1);
  if(t>=travelStart&&t<credits){
    const q=journey(t);
    checkPoint(q,t<fourStart?3:4);
    near(q.h,h);
    if(t<131)near(q.az,journey(travelStart).az);
    if(t>=fourStart&&t<=151)near(q.w,0);
    if(t>=151&&t<=160)near(q.y,0);
  }
}
near(journey(156).outer,0);
for(const n of [2,3,4])for(const route of ['across','rows','both']){
  for(let j=-38;j<=432;j++){
    const p=lapPoint(n,j/432,route),q=lapPoint(n,j/432+1,route);
    checkPoint(p,n);
    const held=lapPoint(n,j/432,route,.13);
    for(const coord of ['h','w','y','r'])near(p[coord],held[coord]);
    near(held.z,held.r*Math.sin(q.a+.26*Math.PI*2));
    checkPoint(held,n);
    for(const coord of ['x','d','z','y','w'])near(p[coord],q[coord]);
    if(n===3&&route==='across'){
      near(p.az,lapPoint(n,0,route).az);
      near(Math.hypot(p.h,p.r*Math.cos(p.a),p.z),1);
    }
    if(n===4&&route==='rows')near(p.y,0);
    if(route==='across')near(p.w,0);
  }
}
for(const t of [.25,.75]){
  near(lapPoint(3,t,'across').r,0);
  near(lapPoint(4,t,'rows').outer,0);
}
console.log('Verified all movie slices, closed laps, the sphere of hoops and the collapse of both rows.');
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
// Optional frame regressions use the same canvas package as print-dot.
if(process.argv.includes('--frames')){
  const {createCanvas}=require('@napi-rs/canvas');
  const canvas=createCanvas(800,450),g=canvas.getContext('2d');
  g.scale(.5,.5);
  const paint=studio(g,createCanvas);
  function pixel(x,y){return g.getImageData(x/2,y/2,1,1).data}
  for(const t of [93.24,93.86,93.91,93.92,93.95,94.28]){
    paint(t);
    const [r,g]=pixel(1100,400),[a,b]=pixel(1100,576);
    assert(g>r+50&&a>b+50,'Cap order flipped at '+t);
  }
  paint(1,{n:1,join:0,lap:1});
  const [a,b,c]=pixel(1314,194);
  assert(a>195&&b>130&&c<90,'Dot moved to the unjoined road');
  paint(1,{n:2,all:true,h:0,bend:1,skin:true});
  const [red,green,blue]=pixel(1370,406);
  assert(red>195&&green>190&&blue>150,'Old equator marker showed through the skin');
  console.log('Verified Dot’s last frame, the seam during closure and the solid globe silhouette.');
}
