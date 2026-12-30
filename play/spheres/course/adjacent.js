// An isometric development of two neighboring facets of the 5-cross-polytope.
// Four wall vertices are stored only once. Coordinates are (BC, AD, z, w, v).
// w is normal to ABCD in the flat pair. v is the extra ambient direction.
const Adjacent=(()=>{
  'use strict';
  const {sqrt,cos,sin,acos,hypot,PI}=Math;
  const h=sqrt(5/8),r=1/sqrt(8),foldAngle=acos(3/5);
  const wall=[[0,.5,r,0,0],[-.5,0,-r,0,0],[.5,0,-r,0,0],[0,-.5,r,0,0]];
  const cells=[[0,1,2,3,4],[0,1,2,3,5]];
  function rotate(p,i,j,a){
    const q=p.slice();
    q[i]=cos(a)*p[i]-sin(a)*p[j];
    q[j]=sin(a)*p[i]+cos(a)*p[j];
    return q;
  }
  function points(kind,a,axis=0){
    const p=wall.concat([[0,0,0,-h,0],[0,0,0,h,0]]);
    if(kind==='fold'){
      p[5]=rotate(p[5],3,4,a);
      return p;
    }
    return p.map(v=>rotate(v,3,axis,a));
  }
  function distance(p,q){return hypot(...p.map((x,i)=>x-q[i]));}
  // Rotate into a fixed viewing frame, then forget its last two
  // coordinates. Camera orbit subsequently acts only in display space.
  function project(p,yaw,pitch){
    let q=rotate(p,1,0,1.25);
    q=rotate(q,3,0,1.02);
    q=rotate(q,4,1,.74);
    q=rotate(q,2,0,yaw);
    return rotate(q,2,1,pitch).slice(0,3);
  }
  return {points,project,cells,foldAngle,distance,h};
})();
