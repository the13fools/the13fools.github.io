// Run with node tools/check-fold.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {shape,H,orbit,route,inSection,inclination,shade,projection,capSection,atHeight,globe,GapCues}=vm.runInNewContext(['hemispheres','fold-geometry','gap-cues'].map(n=>
  fs.readFileSync(path.join(__dirname,'../play/spheres/course',n+'.js'),'utf8')).join('\n')+
  ';({...FoldGeometry,H:Hemispheres,GapCues})');
const {PI,sin,cos,hypot,abs,sqrt}=Math;
function near(a,b){assert(abs(a-b)<1e-8,a+' vs '+b)}
const same=(a,b)=>near(hypot(...a.map((x,i)=>x-b[i])),0);
// Every pause in the film must lead to the right experiment, with the
// chosen boundary point on both sides of the fold.
for(const [time,stage] of [[9.45,2],[19.25,2],[21.25,2],[36.9,3],[52,4]]){
  const cue=GapCues.at(time);
  assert.equal(cue.stage,stage);
  assert(cue.f>=0&&cue.f<=1);
  if(stage===4){
    const bead=shape(cue.f).carry(orbit(cue.phase,true,undefined,true));
    near(bead[4],-H.orbitHeight);
    continue;
  }
  const pairs=GapCues.pairs(stage);
  assert.equal(pairs.length,stage===2?12:18);
  assert.equal(pairs.filter(m=>m.focus).length,1);
  for(const {angle,w} of pairs){
    for(const f of [0,cue.f,1]){
      const g=shape(f),a=g.circle(-1,angle,w),b=g.circle(1,angle,w);
      near(hypot(...a.map((x,i)=>x-b[i])),2*g.C*(1-sqrt(1-w*w)*cos(angle)));
      if(f===1)same(a,b);
    }
  }
}
for(const f of [0,.00001,.15,.33,.59,.8,.999999,1]){
  const g=shape(f);
  const central=capSection(f);
  for(const s of [-1,1]){
    same(central.rim(s,0),[0,0,1,0]);
    same(central.rim(s,PI),central.meridian(s*f*PI));
    const tip=g.grid(s,0,0);
    same([g.S*tip[0],0,g.S*tip[2]+g.C*g.C,0],central.meridian(s*f*PI/2));
  }
  if(f<1)assert(!capSection(f,(1+g.S)/2).visible);
  same(g.lift(-1,1,0),g.lift(1,1,0));
  for(let j=0;j<=32;j++)for(let i=0;i<=48;i++){
    const w=(j-16)/16,t=i*PI/24,r=sqrt(1-w*w),u=r*cos(t),v=r*sin(t);
    const a=g.circle(-1,t,w),b=g.circle(1,t,w);
    const fixed=capSection(f,w*g.S);
    assert(fixed.visible);
    near(fixed.r,g.S*r);
    near(b[0]-a[0],2*g.C*(1-u));same(a.slice(1),b.slice(1));
    if(f===1){same(a,b);same(a,[0,v,u,w])}
    for(const s of [-1,1]){
      const [x,y,z,h]=g.circle(s,t,w);
      const q=fixed.rim(s,t);
      same(q,[g.S*x,g.S*y,g.S*z+g.C*g.C,g.S*h]);
      near(hypot(...q),1);
      near(s*g.S*q[0]+g.C*q[2],g.C);
      if(f===1)same(q,[0,r*sin(t),r*cos(t),w]);
      same(g.circle(s,t,w),g.grid(s,t,1,w));
      for(const k of [0,.33,.65,1]){
        const pt=g.grid(s,t,k,w),[X,Y,Z,W]=pt;
        near(W,w);assert(X*s>=-1e-12);
        assert(g.S*abs(X)+g.C*Z>=g.C*g.S-1e-10);
        near(hypot(g.S*X,g.S*Y,g.S*Z+g.C*g.C,g.S*W),1);
        if(!f)same(pt,[s*(1-u*k),v*k,0,w]);
        if(f===1){
          near(hypot(...pt),1);near(hypot(X,Y,Z),r);
          if(w===0){
            const joined=H.join(s,[u*k,v*k,0]);
            same(pt,[joined[0],joined[2],joined[1],0]);
          }
        }
      }
    }
  }
}
// The trail has two disjoint strokes. Its outer endpoints approach
// each other continuously as the caps bend. Its inner endpoints coincide.
for(const balls of [false,true]){
  const arcs=route(balls);
  for(let i=0;i<=20;i++){
    const g=shape(i/20);
    const [left,right]=arcs.map(arc=>arc.map(g.carry));
    same(left.at(-1),right[0]);
    near(hypot(...left[0].map((v,k)=>v-right.at(-1)[k])),4*g.C);
    for(const pts of [left,right]){
      for(const [j,x] of pts.entries()){
        if(j)assert(hypot(...x.map((v,k)=>v-pts[j-1][k]))<.05);
      }
    }
    for(let degree=0;degree<360;degree++){
      const p=orbit(degree,balls);
      const [X,Y,Z,W]=g.carry(p);
      near(hypot(g.S*X,g.S*Y,g.S*Z+g.C*g.C,g.S*W),1);
      if(!balls)near(W,0);
      else same(inSection([X,Y,Z,W],inclination),g.carry(orbit(degree,false)));
      if(i===0)same([X,Y,Z,W],[p.side*(1-p.v[0]*p.radius),p.v[1]*p.radius,0,p.v[2]*p.radius]);
      if(i===20){
        const t=degree*PI/180,b=balls?.72:0;
        same([X,Y,Z,W],[-sqrt(.75)*cos(t),.5*cos(t)*cos(b),sin(t),.5*cos(t)*sin(b)]);
        same([X,Z,Y,W],H.join(p.side,H.times(p.v,p.radius)));
      }
    }
  }
}
// The open 3-balls must project to circles even with a disk seen edge-on.
// Check the full boundary map, including the w direction, on both sides.
for(const yaw of [0,.1,.67,PI/2,2.04])for(const pitch of [0,-.33,.78,PI/2,2.9]){
  const view=H.camera(yaw,pitch);
  for(const f of [0,.001,.11,.5,.88,.999,1]){
    const g=shape(f),{project,cut,sight}=projection(g,view,true);
    if(!f)for(const s of [-1,1]){
      const center=project(g.lift(s,0,0));
      const basis=[[1,0,0],[0,1,0],[0,0,1]].map(v=>{
        const pt=project(g.lift(s,...v));
        return pt.map((x,i)=>x-center[i]);
      });
      const x=basis.map(b=>b[0]),y=basis.map(b=>b[1]);
      near(hypot(...x),1);near(hypot(...y),1);near(H.dot(x,y),0);
    }
    // Casting a pixel back into the current section must recover the
    // same projected point for the fill, rim, grid and moving particle.
    near(hypot(...sight),1);
    for(const w of [-.65,0,.3]){
      const pt=g.grid(-1,.71,.73,w);
      const [a,b]=project(pt),[x,y]=project([0,0,0,w]);
      const [xx,xy,yy]=cut.inverseStretch||[1,0,1];
      same(cut(pt).slice(0,2),[xx*(a-x)+xy*(b-y),xy*(a-x)+yy*(b-y)]);
      near(hypot(...cut(pt)),hypot(...pt.slice(0,3)));
      near(cut(pt)[2],H.dot(sight,pt));
    }
  }
}
// Looking down z at flat disks, the grid cannot be hidden. A tilted
// camera looking at a closed sphere must hide exactly its back hemisphere.
for(const camera of [H.camera(0,0),H.camera(.62,-1.2),H.camera(2.4,.22)]){
  const sight=camera.undo([0,0,1]);
  for(let degree=0;degree<360;degree++){
    const q=orbit(degree,true);
    assert.equal(shape(0).occluded(shape(0).carry(q),sight),false);
    const x=shape(1).carry(q);
    assert.equal(shape(1).occluded(x,sight),camera(x)[2]<-1e-7);
  }
}
// With half the sphere folded toward the eye, the opposite cap can
// block a marked point. An empty part of the supporting sphere cannot.
const half=shape(.5);
assert(half.occluded(half.circle(-1,Math.PI),[1,0,0]));
assert(!half.occluded(half.circle(-1,Math.PI),[0,0,-1]));
const frame={width:81,height:41,data:new Uint8ClampedArray(81*41*4)};
const alpha=(x,y)=>frame.data[4*(y*81+x)+3];
for(const f of [0,.5,1]){
  shade(frame,shape(f),0,H.camera(0,0),18,40.5,20.5);
  assert.equal(alpha(39,20),255);
  assert.equal(alpha(40,1),0);
  assert.equal(alpha(10,20),f===0?255:0);
  shade(frame,shape(f),1,H.camera(0,0),18,40.5,20.5);
  assert(frame.data.every(v=>v===0));
}
// On S⁴ the slice h must be the ACTUAL fifth component of the bead,
// including during the fold. The earlier two-ball chart describes the
// same great circle at closure, in its own basis for the equator.
const fourRoute=route(true,true),axis=sqrt(1-H.orbitHeight**2);
for(const f of [0,.001,.2,.47,.73,.998,1]){
  const g=shape(f),{S,C}=g;
  const [south,north]=fourRoute.map(arc=>arc.map(g.carry));
  for(const [sign,left,right] of [[1,south.at(-1),north[0]],[-1,south[0],north.at(-1)]]){
    near(left[4],sign*H.orbitHeight);same(left.slice(1),right.slice(1));
    near(right[0]-left[0],2*C*(1-sign*axis));
    if(f===1)same(left,right);
  }
  for(let i=0;i<720;i++){
    const q=orbit(i/2,true,undefined,true),t=i*PI/360;
    const [x,y,z,w,h]=g.carry(q),layer=shape(f,h);
    near(w,0);near(hypot(S*x,S*y,S*z+C*C,S*w,S*h),1);
    const k=S?sin(f*PI/2*q.radius)/S:q.radius;
    same(layer.lift(q.side,k*q.v[0],k*q.v[1],k*q.v[2]),[x,y,z,w]);
    assert(abs(h)<=H.orbitHeight+1e-9);
    if(f===1){
      const p=H.orbit(t,[1,0,0],[0,1,0],true);
      same([x,z,y,w,h],[p.x,...p.u,p.h]);
      same([x,y,z,w,h],[-sqrt(.75)*cos(t),.5*cos(t),axis*sin(t),0,H.orbitHeight*sin(t)]);
      near(hypot(x,y,z,w),layer.radius);
    }
  }
  for(const h of [-1,-.999,-.72,-.719,-.3,0,.5,.719,.72,.999,1]){
    const layer=shape(f,h),r=layer.radius;
    const hits=atHeight(layer);
    assert.equal(hits.length,abs(h)<=H.orbitHeight?2:0);
    for(const hit of hits)near(layer.carry(hit)[4],h);
    if(abs(h)===H.orbitHeight&&f===1)same(layer.carry(hits[0]),layer.carry(hits[1]));
    const fixed=capSection(f,S*h);
    for(let i=0;i<=12;i++){
      const t=i*PI/6,w=sin(t)*r;
      for(const side of [-1,1]){
        const [x,y,z,v]=layer.circle(side,t);
        same([S*x,S*y,S*z+C*C,S*v,S*h],[...fixed.rim(side,t).slice(0,3),0,S*h]);
        const face=layer.circle(side,t,w);
        same(face,layer.grid(side,t,1,w));
        if(f===1){
          near(face[0],0);near(hypot(...face),r);
          same(face,layer.circle(-side,t,w));
        }
      }
    }
    shade(frame,layer,0,H.camera(0,0),18,40.5,20.5);
    if(!r)assert(frame.data.every(v=>v===0));
  }
}
// Turn the closed slice from (x,y,z) into (w,y,z). Every visible
// boundary shell becomes round. An interior point has squared distance
// r²−x² from its center, and hence reaches the shell exactly at x=0.
for(const yaw of [0,.37,1.17,PI/2,2.21])for(const pitch of [0,.23,-.72,1.25]){
  const basis=H.camera(yaw,pitch);
  for(const turn of [0,.001,.25,.5,.83,.999,1]){
    const {project,cut,sight}=projection(shape(1),basis,true,turn);
    near(hypot(...sight),1);
    for(const h of [-1,-.72,-.4,0,.72,1]){
      const g=shape(1,h);
      for(const t of [.1,1,2.2,4.7]){
        const a=g.circle(1,t,g.radius*.48),b=g.circle(-1,t,g.radius*.48);
        same(project(a),project(b));
        if(turn===1){
          near(hypot(...project(a)),g.radius);
          same(basis.undo(project(a)),[a[3],a[1],a[2]]);
        }
        if(cut){
          const point=g.grid(-1,t,.63),[m,n,q]=cut.inverseStretch||[1,0,1];
          const [u,v]=project(point);
          same(cut(point).slice(0,2),[m*u+n*v,n*u+q*v]);
          near(hypot(...cut(point)),hypot(...point));
        }
      }
    }
    if(turn===1)for(let i=0;i<360;i++){
      const bead=shape(1).carry(orbit(i,true,undefined,true));
      near(hypot(...project(bead))**2,1-bead[0]**2-bead[4]**2);
    }
  }
}
// In the moving ball charts the two ends of every chord lie on both
// spherical boundaries. Its interior points lift to opposite signs of x.
for(const m of [0,1,45,65,89,90])for(const a of [0,1,30,45,89,90]){
  const trip=globe(m,a);
  assert.equal(trip.constant,m===90&&a===0);
  if(!trip.constant){
    near(trip.frame(trip.peak).h,trip.high);
    near(trip.frame(trip.peak).dh,0);
    near(trip.frame(trip.peak+180).h,-trip.high);
  }
  near(trip.frame(90).dh,H.orbitHeight*sin(a*PI/180)*sin(m*PI/180));
  for(let t=0;t<=360;t+=3){
    const s=trip.frame(t),lifted=trip.lift(s.p);
    near(hypot(...lifted),1);
    near(H.dot(lifted,trip.lift(trip.point(t+90))),0);
    near(s.r*s.r+s.h*s.h,1);
    if(!m&&a===30)same(lifted,shape(1).carry(orbit(t,true,undefined,true)));
    assert.equal(s.side,a===90||t===90||t===270?0:t<90||t>270?-1:1);
    const l=Math.atan2(abs(s.p[0]),s.p[2]);
    same(s.cut(s.side||1,l),s.p);
    for(const j of [0,.39,PI/2,PI]){
      const left=trip.lift(s.cut(-1,j)),right=trip.lift(s.cut(1,j));
      near(hypot(...left),1);
      same(left.slice(1),right.slice(1));
      near(left[4],s.h);
      if(j===0||j===PI){
        same(left,right);
        near(hypot(...left.slice(1,4)),s.r);
      }
    }
  }
}
console.log('Verified S²–S⁴ caps, sections, great circles, poles, seam, globe, ball projections and crossings.');
