// A family of tangent spherical caps in R³, R⁴ or R⁵. The view tracks the
// midpoint of the two rim centers. Subtract sin(a) from Z to keep 1 fixed.
const FoldGeometry=(()=>{
  'use strict';
  const {sin,cos,sqrt,abs,max,min,PI}=Math;
  // Write the two semicircles separately, including BOTH copies of each
  // endpoint. That way a stroke never bridges the gap in the open drawing.
  // In S³ incline the orbit out of w=0. This rotates a round great circle
  // and leaves its two intersections with the equator in exactly the same places.
  const inclination=.72;
  function orbit(degrees,balls,side,four=false){
    const t=degrees*PI/180,tilt=balls&&!four?inclination:0;
    const a=sin(t),b=.5*cos(t),length=Math.hypot(a,b);
    const radius=2*Math.atan2(length,sqrt(.75)*abs(cos(t)))/PI;
    const v=[a/length,b*cos(tilt)/length,b*sin(tilt)/length];
    if(four){
      // In coordinates (u,v,w,h), rotate u toward h. The two crossings
      // occur in opposite layers h=±orbitHeight. The orbit stays in w=0.
      const k=Hemispheres.orbitHeight;
      v.push(k*v[0]);v[0]*=sqrt(1-k*k);
    }
    return {degrees,side:side??(cos(t)<0?1:-1),v,radius};
  }
  function route(balls,four=false){
    return [-1,1].map(side=>Array.from({length:121},(_,j)=>orbit(side*90+1.5*j,balls,side,four)));
  }
  // Height is monotone along each half of the lifted path. Locate the
  // exact slice crossings even between successive animation frames.
  function atHeight(g){
    const h=g.height,limit=Hemispheres.orbitHeight;
    if(abs(h)>limit)return [];
    let lo=-90,hi=90;
    for(let i=0;i<33;i++){
      const t=(lo+hi)/2;
      if(g.carry(orbit(t,true,-1,true))[4]<h)lo=t;
      else hi=t;
    }
    const angle=abs(h)===limit?Math.sign(h)*90:h===0?0:(lo+hi)/2;
    return [orbit(angle,true,-1,true),orbit(180-angle,true,1,true)];
  }
  // Turn the cut's coordinate axes in the (Y,w) plane. Turning them
  // through the orbit's incline makes the entire orbit lie at w=0.
  function inSection([x,y,z,w],angle){
    return [x,y*cos(angle)+w*sin(angle),z,w*cos(angle)-y*sin(angle)];
  }
  // Rotate the viewing space along with the fold. In the open balls the
  // three physical coordinates are x,y,w. The bend introduces z. Keep
  // one unit depth axis S*z + C*w, then turn the 3D camera as usual.
  function projection(shape,view,balls,turn=0){
    // In the completed S⁴ movie, rotate x into w to expose the seam
    // x=0. At a quarter turn the image is exactly (w,y,z) at fixed h.
    const t=turn?(turn===1?0:cos(PI*turn/2)):balls?shape.S:1;
    const u=turn?sin(PI*turn/2):balls?shape.C:0;
    const project=([x,y,z,w=0])=>view(turn?[t*x+u*w,y,z]:[x,y,t*z+u*w]);
    // At both ends the active sheet projects just as in the ordinary
    // camera (z is identically zero for the flat disks).
    if(!u||(!t&&!turn))return {project,cut:view,sight:view.undo([0,0,1])};

    // For a fixed w the screen map A on (x,y,z) shortens one direction.
    // Undo just that shortening for ray casting. A Aᵀ = I - u² v vᵀ
    // where v is the screen image of the shortened axis.
    const [a,b,c]=view(turn?[1,0,0]:[0,0,1]),r=Math.hypot(t,u*c);
    if(r<1e-8)return {project,cut:null,sight:view.undo([0,0,1])};
    const k=u*u/(r*(1+r)),xx=1+k*a*a,xy=k*a*b,yy=1+k*b*b;
    const [i,j,l]=view.undo([0,0,1]);
    const sight=turn?[i/r,t*j/r,t*l/r]:[t*i/r,t*j/r,c/r];
    const cut=([x,y,z])=>{
      const [p,q]=project([x,y,z]);
      return [xx*p+xy*q,xy*p+yy*q,x*sight[0]+y*sight[1]+z*sight[2]];
    };
    cut.inverseStretch=[xx,xy,yy];
    return {project,cut,sight};
  }
  function shape(f,height=0){
    const a=f*PI/2,S=sin(a),C=f===1?0:cos(a);
    const radius=sqrt(max(0,1-height*height));
    function lift(side,u,v,w=0,level=height){
      const h=max(0,1-u*u-v*v-w*w-level*level);
      // Stable form of (sqrt(C² + S² h) - C) / S at a=0 and the rim.
      const n=h>1e-14?S*h/(sqrt(C*C+S*S*h)+C):0;
      return [side*(C*(1-u)+S*n),v,S*u+C*n,w];
    }
    function circle(side,t,w=0){
      const r=sqrt(max(0,radius*radius-w*w));
      return lift(side,r*cos(t),r*sin(t),w);
    }
    // Azimuthally spaced grid lines, with even spacing on the final sphere.
    function grid(side,t,k,w=0){
      const r=sqrt(max(0,radius*radius-w*w)),b=Math.atan2(S*r,C);
      const l=r*(b>1e-7?sin(b*k)/sin(b):k);
      return lift(side,l*cos(t),l*sin(t),w);
    }
    function carry({side,v,radius}){
      // Angular radius in the bending cap. At full closure this is
      // exactly Hemispheres.join, with the axes ordered (x, v, u, w).
      const k=S>1e-8?sin(a*radius)/S:radius;
      if(v.length===4){
        const h=k*v[3];
        return [...lift(side,k*v[0],k*v[1],k*v[2],h),h];
      }
      return lift(side,k*v[0],k*v[1],k*v[2]);
    }
    // A ray from a point on one cap can meet the common supporting
    // sphere once more. Only the parts inside a cap can occlude a curve.
    // Evaluate this in model space to avoid flicker at subpixel edges.
    function occluded([x,y,z],[i,j,k]){
      if(S<1e-6)return false;
      const d=S*(x*i+y*j+z*k)+C*C*k;
      if(d>=-1e-7)return false;
      return S*abs(S*x-2*d*i)+C*(S*z-2*d*k)>=S*S*C-1e-10;
    }
    return {S,C,height,radius,lift,circle,grid,carry,occluded};
  }

  // Same caps on a fixed unit sphere. Here h is the fourth coordinate
  // BEFORE the movie magnifies by 1/S, so h = S*w. A boundary has
  // center C*n on the axis n=(±S,0,C) and radius S in that hyperplane.
  function capSection(f,h=0){
    const {S,C}=shape(f),radius=sqrt(max(0,1-h*h));
    const visible=abs(h)<=S+4*Number.EPSILON,r=sqrt(max(0,S*S-h*h));
    const meridian=t=>[sin(t),0,cos(t),0];
    const rim=(side,t)=>[side*C*(S-r*cos(t)),r*sin(t),C*C+S*r*cos(t),h];
    return {S,C,radius,visible,r,meridian,rim};
  }

  // Intersect the orthographic rays with |S P + C² e_z|² = 1 − S² w².
  // The half-space S |X| + C Z ≥ S C selects just the two cap patches.
  // Test the front intersection first, then the back if the front misses.
  function shade(image,shape,w,view,scale,ox,oy){
    const {width:W,height:H,data}=image,{C,S}=shape;
    const [ax,ay,az]=view([1,0,0]),[bx,by,bz]=view([0,1,0]),[cx,cy,cz]=view([0,0,1]);
    const [xx,xy,yy]=view.inverseStretch||[1,0,1];
    const depth2=w*w+shape.height*shape.height;
    const c2=C*C,K=1-S*S*depth2,flat=S<1e-6;
    data.fill(0);
    if(depth2>=1||flat&&abs(cz)<1e-6)return;
    for(let j=0;j<H;j++){
      const v=(oy-j-.5)/scale;
      for(let i=0;i<W;i++){
        const h=(i+.5-ox)/scale,x=h*xx+v*xy,y=h*xy+v*yy;
        const nx=S*x+c2*cx,ny=S*y+c2*cy;
        const d=K-nx*nx-ny*ny;
        if(!flat&&d<=0)continue;
        let nz=flat?cz:sqrt(d),z=flat?-(cx*x+cy*y)/cz:(nz-c2*cz)/S;
        let X=ax*x+ay*y+az*z,Z=cx*x+cy*y+cz*z;
        if(flat){
          const Y=bx*x+by*y+bz*z;
          if((abs(X)-1)**2+Y*Y+depth2>1)continue;
        }else if(S*abs(X)+C*Z<S*C){
          nz=-nz;z=(nz-c2*cz)/S;
          X=ax*x+ay*y+az*z;Z=cx*x+cy*y+cz*z;
          if(S*abs(X)+C*Z<S*C)continue;
        }
        const id=j*W+i;
        const inv=(nz<0?-1:1)/sqrt(K);
        const light=max(0,(-.36*nx+.53*ny+.76*nz)*inv);
        const rim=1-abs(nz*inv);
        const edge=rim*rim*rim;
        const tone=(.43+.52*light+.16*edge)*(nz<0?.9:1);
        const base=max(0,(-.23*nx+.32*ny+.917*nz)*inv);
        const square=base*base,fourth=square*square,eighth=fourth*fourth;
        const high=42*eighth*eighth*square+23*edge;
        const u=id*4;
        data[u]=(X<0?63:168)*tone+high;
        data[u+1]=(X<0?199:143)*tone+high;
        data[u+2]=(X<0?177:239)*tone+high;
        data[u+3]=255;
      }
    }
  }
  // An isometric S² inside the closed S⁴. A point (x,u,v) on the globe
  // has (x,y,z,w,h)=(x,v,b*u,0,k*u). At the original settings its orbit
  // is exactly shape(1).carry(orbit(phase,true,undefined,true)).
  function globe(meridian=0,slant=30){
    const rad=PI/180,k=Hemispheres.orbitHeight,b=sqrt(1-k*k);
    const m=meridian*rad,a=slant*rad;
    const start=[0,cos(m),sin(m)];
    const velocity=[cos(a),sin(a)*sin(m),-sin(a)*cos(m)];
    const onSeam=slant===90;
    const amplitude=Math.hypot(start[1],velocity[1]);
    const constant=amplitude<1e-12;
    const peak=constant?null:90+Math.atan2(velocity[1],start[1])/rad;
    const lift=([x,u,v])=>[x,v,b*u,0,k*u];
    function point(degrees){
      const t=(degrees-90)*rad;
      return start.map((p,i)=>p*cos(t)+velocity[i]*sin(t));
    }
    function frame(degrees){
      const p=point(degrees),[x,y,z,w,h]=lift(p);
      const r=sqrt(1-h*h),span=sqrt(max(0,1-p[1]*p[1]));
      const dh=k*point(degrees+90)[1];
      // Each semicircle projects to a segment in its own ball. The two
      // endpoints are on the shared boundary at x=0.
      const cut=(side,t)=>[side*span*sin(t),p[1],span*cos(t)];
      return {p,h,dh,r,span,cut,ball:[y,z,w],side:abs(x)<1e-10?0:Math.sign(x)};
    }
    return {point,lift,frame,onSeam,peak,constant,high:amplitude*k};
  }
  return {shape,shade,orbit,route,atHeight,inSection,inclination,projection,capSection,globe};
})();
