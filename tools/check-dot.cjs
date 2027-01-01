// Run with node tools/check-dot.cjs
const assert=require('node:assert/strict');
const {road,ride,section,cue,studio,journey,lapPoint,travelStart,fourStart,credits,duration,
  greatCircle,inBall,onGlobe,inRow,rowPhase,traveler,pickBall,throwDot,ballPixel,wave}=require('../play/spheres/course/dot-art.js');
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
// Equal time steps give equal chords. The symmetric second difference
// points exactly towards the origin, with no tangential acceleration.
const coords=['x','d','z','y','w'];
for(const n of [3,4])for(const heading of [-65,-32,0,36,65]){
  for(const tilt of n===3?[0]:[-75,-45,0,45,75]){
    const orbit=greatCircle(n,heading,tilt);
    const start=orbit(0),tangent=orbit(.25);
    near(coords.reduce((dot,k)=>dot+start[k]*tangent[k],0),0);
    for(let i=0;i<=432;i++){
      const u=i/432,p=orbit(u),prev=orbit(u-1/432),next=orbit(u+1/432);
      const delta=2*Math.PI/432,opposite=orbit(u+.5);
      checkPoint(p,n);
      near(Math.hypot(...coords.map(k=>next[k]-p[k])),2*Math.sin(delta/2));
      const restored=traveler(p.h,p.w,p.a,p.az);
      for(const k of coords){
        near(prev[k]+next[k],2*Math.cos(delta)*p[k]);
        near(restored[k],p[k]);
        near(opposite[k],-p[k]);
      }
      if(i%216===0){
        assert.equal(p.z,0);near(p.w,0);
        near(Math.hypot(p.x,p.d,p.y),1);
      }else assert.equal(Math.sign(p.z),i<216?1:-1);
      const [bx,by]=inBall(p),[gx,gy]=onGlobe(p),[rx,ry]=inRow(p);
      near(bx,gx);
      near(by+Math.sqrt(1-.35**2)*p.y,.35*p.d);
      near(rx,800+675*p.outer*p.h+55*gx);near(ry,610+55*gy);
      // The picker snaps within .006 of each crossing.
      const err=Math.abs(rowPhase(orbit,rx,ry)-u);
      assert(Math.min(err,1-err)<.006,'Row scrub switched arcs');
      assert(Math.hypot(bx,by)<=p.outer+1e-9);
      assert(Math.hypot(gx,gy)<=p.r+1e-9);
    }
  }
}
console.log('Verified great circles, constant angular speed, both seam handoffs and matching projections.');
// Reproject both the point and its derivative. Quarter-turning the
// geodesic gives the true unit tangent without finite differencing.
for(const cx of [278,1322])for(const w of [0,.63,-.91]){
  for(const depth of [-.99,0,.42,.99])for(const pitch of [-70,0,60]){
    for(const [x,y] of [[0,0],[.17,.25],[-.55,.3],[.999,0],[1,0]]){
      const sx=cx+207*x,sy=293+207*y,pick=pickBall(sx,sy,w);
      const tilt=w?53:0;
      for(const [dx,dy] of [[-67,41],[0,12],[91,0],[123,-82]]){
        const {orbit,phase,speed}=throwDot(pick,dx,dy,depth,pitch,tilt);
        const p=orbit(phase),v=orbit(phase+.25);
        const [ax,ay]=ballPixel(p),[vx,vy]=inBall(v);
        assert(Math.hypot(ax-sx,ay-sy)<.0001);
        near(p.w,pick.w);
        assert.equal(p.z>0,cx===278);
        near(vx*dy-vy*dx,0);assert(vx*dx+vy*dy>0);
        near(coords.reduce((sum,k)=>sum+p[k]*v[k],0),0);
        for(const t of [0,.25,.5,.75,phase,phase+speed,phase+1]){
          checkPoint(orbit(t),w?4:3);
        }
        for(const t of [0,.5])assert.equal(orbit(t).z,0);
        assert(orbit(.25).z>0&&orbit(.75).z<0);
      }
    }
  }
}
assert.equal(pickBall(800,293),null);
assert.equal(pickBall(460,293,.9).w,0);
const center=pickBall(278,293);
assert.equal(throwDot(center,0,0),null);
assert(throwDot(center,100,0).speed>throwDot(center,50,0).speed);
console.log('Verified launch positions, projected tangents, speed, hemisphere signs and seam phases.');
// Test in ambient coordinates. Two points in the screen projection can
// coincide without sharing the hidden depth, hemisphere, or fourth coordinate.
const product=(p,q)=>coords.reduce((total,k)=>total+p[k]*q[k],0);
for(const n of [3,4]){
  const seeds=[
    {orbit:greatCircle(n),phase:0,speed:1/18},
    {orbit:greatCircle(n),phase:.75,speed:1/18},
    throwDot(pickBall(242,190,n===4?.45:0),143,26,-.76,38,n===4?-51:0),
    throwDot(pickBall(1322,293,n===4?-.91:0),0,-151,0,0,n===4?65:0)
  ];
  for(const seed of seeds)for(const count of [8,16,32,64,128]){
    const {start,end,tracks,speed}=wave(n,seed,count);
    assert.equal(tracks.length,count);near(speed,seed.speed);
    const directions=tracks.map(d=>d.orbit(.25));
    for(const k of coords){
      near(start[k],seed.orbit(seed.phase)[k]);
      near(end[k],-start[k]);
      near(directions[0][k],seed.orbit(seed.phase+.25)[k]);
    }
    for(const [i,d] of tracks.entries()){
      for(let j=0;j<i;j++)assert(product(directions[i],directions[j])<1-1e-7);
      near(product(start,directions[i]),0);
      near(d.orbit(d.seam).z,0);
      for(const t of [0,.071,.25,.496,.5,.61,.75,1]){
        const q=d.orbit(t);
        near(product(q,q),1);
        near(product(start,q),Math.cos(2*Math.PI*t));
        near(product(q,d.orbit(t+.013)),Math.cos(2*Math.PI*.013));
        if(n===3)near(q.w,0);
        if(t===0||t===.5||t===1)for(const k of coords)near(q[k],t===.5?-start[k]:start[k]);
      }
    }
    if(n===4)assert(directions.some(d=>Math.abs(d.w)>.1));
  }
}
console.log('Verified distinct unit tangents, common angular speed and simultaneous antipodes in S³ and S⁴.');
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
  function flight(n,tilt,progress){
    const orbit=greatCircle(n,36,tilt);
    paint(18*progress,{n,orbit,q:orbit(progress),progress,copy:'One lap.|Two maps.'});
    return g.getImageData(0,0,canvas.width,canvas.height).data;
  }
  for(const t of [0,.18,.5,.75]){
    const equator=flight(4,0,t);
    assert(flight(3,0,t).every((v,i)=>v===equator[i]),'Equatorial cuts differ');
  }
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
