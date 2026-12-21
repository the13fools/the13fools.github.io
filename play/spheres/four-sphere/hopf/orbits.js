// Unit-speed great circles. Coordinates are x,y,z[,w[,v]].
const Orbits=(()=>{
 const {sin,cos,hypot,sqrt}=Math, rad=Math.PI/180;
 const norm=p=>hypot(...p);
 function unit(p){
  const n=norm(p);
  if(!(n>1e-10) || !Number.isFinite(n))throw Error('Choose a nonzero starting point.');
  return p.map(x=>x/n);
 }
 const mix=(p,q,t)=>p.map((x,i)=>x*cos(t)+q[i]*sin(t));
 const hopf=([x,y,z,w])=>[-y,x,-w,z];
 // Right angles to p and Jp complete an orthonormal frame.
 function tangent(p,tilt=0,bearing=0,rise=0){
  const [x,y,z,w,v]=p;
  if(p.length===3){
   const [a,b]=hypot(x,y)>1e-10?unit([x,y]):[1,0];
   return mix([-b,a,0],[-a*z,-b*z,hypot(x,y)],bearing*rad);
  }
  const r=hypot(x,y,z,w);
  const q=r>1e-10?unit(p.slice(0,4)):[1,0,0,0];
  const [a,b,c,d]=q,k=[-c,d,a,-b];
  const u=mix(hopf(q),mix(k,hopf(k),bearing*rad),tilt*rad);
  if(p.length===4)return u;
  return mix([...u,0],[...q.map(t=>-v*t),r],rise*rad);
 }
 const at=(o,t)=>mix(o.p,o.u,t-o.birth);
 function radii(p){
  const [x,y,z,w=0,v=0]=p;
  return {w,v,ball:hypot(x,y,z,w),disk:hypot(x,y,z)};
 }
 // Stereographically project each S³ at its own scale. At a collapsed
 // slice use the origin. Don't join samples across the chart's missing pole.
 function project(p,sign){
  if(p.length===3)return p;
  const {ball:r,w}=radii(p);
  if(r<1e-9)return [0,0,0];
  if(r-sign*w<1e-7*r)return null;
  return p.slice(0,3).map(a=>a*r/(r-sign*w));
 }
 function address([x,y,z,w]){
  const r=x*x+y*y+z*z+w*w;
  return r<1e-12?null:[2*(x*z+y*w)/r,2*(x*w-y*z)/r,(x*x+y*y-z*z-w*w)/r];
 }
 return {unit,tangent,at,hopf,address,project,radii};
})();
if(typeof module!=='undefined')module.exports=Orbits;
