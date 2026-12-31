// Run with node tools/check-fold.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {shape,H,orbit,route,inSection,inclination,shade,projection,capSection}=vm.runInNewContext(['hemispheres','fold-geometry'].map(n=>
  fs.readFileSync(path.join(__dirname,'../play/spheres/course',n+'.js'),'utf8')).join('\n')+
  ';({...FoldGeometry,H:Hemispheres})');
const {PI,sin,cos,hypot,abs,sqrt}=Math;
function near(a,b){assert(abs(a-b)<1e-8,a+' vs '+b)}
const same=(a,b)=>near(hypot(...a.map((x,i)=>x-b[i])),0);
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
console.log('Verified fixed and magnified cap geometry, seam latitudes, positions, trails, gaps, great circles, full-path cuts, round shells, camera alignment, visibility and rendering.');
