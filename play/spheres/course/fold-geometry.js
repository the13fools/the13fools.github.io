// A family of tangent spherical caps in R³ or R⁴. The view tracks the
// midpoint of the two rim centers. Subtract sin(a) from Z to keep 1 fixed.
const FoldGeometry=(()=>{
  'use strict';
  const {sin,cos,sqrt,abs,max,min,PI}=Math;
  function shape(f){
    const a=f*PI/2,S=sin(a),C=f===1?0:cos(a);
    function lift(side,u,v,w=0){
      const h=max(0,1-u*u-v*v-w*w);
      // Stable form of (sqrt(C² + S² h) - C) / S at a=0 and the rim.
      const n=h>1e-14?S*h/(sqrt(C*C+S*S*h)+C):0;
      return [side*(C*(1-u)+S*n),v,S*u+C*n,w];
    }
    function circle(side,t,w=0){
      const r=sqrt(max(0,1-w*w));
      return lift(side,r*cos(t),r*sin(t),w);
    }
    // Azimuthally spaced grid lines, with even spacing on the final sphere.
    function grid(side,t,k,w=0){
      const r=sqrt(max(0,1-w*w)),b=Math.atan2(S*r,C);
      const l=r*(b>1e-7?sin(b*k)/sin(b):k);
      return lift(side,l*cos(t),l*sin(t),w);
    }
    return {S,C,lift,circle,grid};
  }

  // Intersect the orthographic rays with |S P + C² e_z|² = 1 − S² w².
  // The half-space S |X| + C Z ≥ S C selects just the two cap patches.
  // Both share a depth buffer, including when the eye is inside the bend.
  function shade(image,depth,shape,w,view,scale,ox,oy){
    const {width:W,height:H,data}=image,{C,S}=shape;
    const [ax,ay,az]=view([1,0,0]),[bx,by,bz]=view([0,1,0]),[cx,cy,cz]=view([0,0,1]);
    const c2=C*C,K=1-S*S*w*w,flat=S<1e-6;
    data.fill(0);depth.fill(-Infinity);
    if(abs(w)>=1||flat&&abs(cz)<1e-6)return;
    for(let j=0;j<H;j++){
      const y=(oy-j-.5)/scale,ny=S*y+c2*cy;
      for(let i=0;i<W;i++){
        const x=(i+.5-ox)/scale,nx=S*x+c2*cx;
        const d=K-nx*nx-ny*ny;
        if(!flat&&d<=0)continue;
        let nz=flat?cz:sqrt(d),z=flat?-(cx*x+cy*y)/cz:(nz-c2*cz)/S;
        let X=ax*x+ay*y+az*z,Z=cx*x+cy*y+cz*z;
        if(flat){
          const Y=bx*x+by*y+bz*z;
          if((abs(X)-1)**2+Y*Y+w*w>1)continue;
        }else if(S*abs(X)+C*Z<S*C){
          nz=-nz;z=(nz-c2*cz)/S;
          X=ax*x+ay*y+az*z;Z=cx*x+cy*y+cz*z;
          if(S*abs(X)+C*Z<S*C)continue;
        }
        const id=j*W+i;
        depth[id]=z;
        const inv=(nz<0?-1:1)/sqrt(K);
        const light=max(0,(-.43*nx+.59*ny+.68*nz)*inv);
        const rim=1-abs(nz*inv);
        const tone=(.34+.54*light+.14*rim*rim)*(nz<0?.78:1);
        const high=38*max(0,(-.23*nx+.32*ny+.917*nz)*inv)**18;
        const u=id*4;
        data[u]=(X<0?80:169)*tone+high;
        data[u+1]=(X<0?189:146)*tone+high;
        data[u+2]=(X<0?171:238)*tone+high;
        data[u+3]=255;
      }
    }
  }
  return {shape,shade};
})();
