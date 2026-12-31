// Particle positions live on S^4 in R^5. No display coordinate participates
// in the ODE. The seven latitude meshes and both caps form one closed domain.
const FieldParticles=(()=>{
  'use strict';
  const {dot,unit,mul}=FieldMesh;
  const {PI,hypot,cos,sin,atan2,max,min,abs}=Math;
  const TAU=2*PI,STEPS=480,dt=TAU/STEPS;
  const latitude=x=>atan2(x[4],hypot(x[0],x[1],x[2],x[3]));
  const plus=(p,v,s)=>p.map((x,i)=>x+s*v[i]);
  const mix=(p,q,t)=>unit(p.map((x,i)=>x+t*(q[i]-x)));
  // The full ball uses polar angle / π. Its boundary maps to a single
  // north pole of S³. At either pole of S⁴ the entire slice is a point.
  function lift(x,lat){
    const r=hypot(...x),t=r*PI,c=cos(lat);
    return [...mul(x,r?sin(t)*c/r:0),-cos(t)*c,sin(lat)];
  }
  function lower(p){
    const xyz=p.slice(0,3),r=hypot(...xyz);
    if(hypot(r,p[3])<1e-9)return null;
    if(r<1e-9)return p[3]>0?null:[0,0,0];
    return mul(xyz,atan2(r,-p[3])/(r*PI));
  }
  // Nonnegative conical coefficients, with p = sum_i w_i * vertex_i.
  // In each prism consume the lower-layer mass in increasing vertex order,
  // exactly the staircase triangulation used by FieldMesh.suspend.
  function extend(layer,base,height){
    let r=0;
    for(const [,w] of base)r+=w;
    const step=PI/layer.n,k=min(layer.n-1,Math.floor(atan2(r,-height)/step));
    const a=k*step,b=a+step;
    const left=max(0,(-r*cos(b)-height*sin(b))/sin(step));
    const right=max(0,(r*cos(a)+height*sin(a))/sin(step));
    const ids=[];
    if(k===0&&left>0)ids.push([layer.at(0,0),left]);
    if(k+1===layer.n&&right>0)ids.push([layer.at(layer.n,0),right]);
    let mass=left*sin(a);
    base.sort((x,y)=>x[0]-y[0]);
    for(const [i,w] of base){
      const lo=k+1===layer.n?w:min(mass,w);
      mass=max(0,mass-lo);
      if(k>0&&lo>1e-14)ids.push([layer.at(k,i),lo/sin(a)]);
      if(k+1<layer.n&&w-lo>1e-14)ids.push([layer.at(k+1,i),(w-lo)/sin(b)]);
    }
    return ids;
  }
  function sampler(m,chart,vectors){
    function weights(p){
      const r=hypot(p[0],p[1],p[2]);
      let w=[];
      if(r>1e-13){
        const [face,coeff]=chart.locate([p[0]/r,p[1]/r,p[2]/r]);
        const x=[0,0,0];
        for(let j=0;j<3;j++)for(let d=0;d<3;d++)x[d]+=m.base.p[face[j]][d]*coeff[j];
        const s=r/hypot(...x);
        w=face.map((i,j)=>[i,max(0,coeff[j])*s]);
      }
      return extend(m.mesh,extend(m.space,w,p[3]),p[4]);
    }
    function velocity(p){
      const v=[0,0,0,0,0];
      for(const [i,w] of weights(p)){
        const f=vectors[i];
        for(let j=0;j<5;j++)v[j]+=w*f[j];
      }
      return plus(v,p,-dot(p,v));
    }
    function step(p,h){
      const a=velocity(p),b=velocity(unit(plus(p,a,h/2))),c=velocity(unit(plus(p,b,h/2))),d=velocity(unit(plus(p,c,h)));
      return unit(p.map((v,i)=>v+h*(a[i]+2*b[i]+2*c[i]+d[i])/6));
    }
    // The time of a new seed is an initial condition. Integrating in both
    // directions lets the time control rewind without jumping other particles.
    function path(seed,at=0){
      const pts=new Array(STEPS+1),k=Math.floor(at);
      pts[k]=at===k?seed.slice():step(seed,(k-at)*dt);
      // Keep a seed dropped between animation ticks exactly on its slice.
      if(at!==k)pts.anchor={at,seed:seed.slice()};
      for(let j=k+1;j<=STEPS;j++)pts[j]=step(pts[j-1],dt);
      for(let j=k-1;j>=0;j--)pts[j]=step(pts[j+1],-dt);
      return pts;
    }
    return {velocity,weights,step,path};
  }
  function point(path,t){
    const k=Math.floor(t);
    const a=path.anchor;
    if(a&&Math.floor(a.at)===k){
      return t<=a.at?mix(path[k],a.seed,(t-k)/(a.at-k)):mix(a.seed,path[k+1],(t-a.at)/(k+1-a.at));
    }
    return k>=STEPS?path[STEPS]:mix(path[k],path[k+1],t-k);
  }
  function lastCrossing(path,t,angle){
    let a=point(path,t),s=latitude(a)-angle;
    for(let i=Math.ceil(t)-1;i>=0;i--){
      const b=path[i],v=latitude(b)-angle;
      if(abs(v)<1e-9)return b;
      if(v*s<0)return mix(a,b,s/(s-v));
      a=b;s=v;
    }
    return null;
  }
  // Project the instantaneous field to the continuously moving S³ chart.
  function chartArrow(p,v){
    const ang=latitude(p),radius=cos(ang),w=v[4]/radius;
    const n=p.slice(0,4).map(x=>x/radius);
    const u=v.slice(0,4).map((x,i)=>(x+sin(ang)*w*n[i])/radius);
    const a=n.slice(0,3),r=hypot(...a),t=atan2(r,-n[3]);
    const b=unit(a),speed=dot(b,u);
    const tangent=r<1e-8?mul(u.slice(0,3),1/PI):
      b.map((x,i)=>(x*(-n[3]*speed+r*u[3])+(u[i]-speed*x)*t/r)/PI);
    return {tangent,w};
  }
  // Use x as the polar coordinate in the guided lesson. Only the display
  // frame changes. Particle integration and mesh sampling stay in R⁵.
  const inLessonFrame=([x,y,z,b,h])=>[-b,y,z,x,h];
  const lessonChart={
    lower:p=>lower(inLessonFrame(p)),
    lift:(a,lat)=>{
      const [u,y,z,x,h]=lift(a,lat);
      return [x,y,z,-u,h];
    },
    chartArrow:(p,v)=>chartArrow(inLessonFrame(p),inLessonFrame(v))
  };
  return {sampler,latitude,lift,lower,point,lastCrossing,chartArrow,lessonChart,STEPS,TAU};
})();
