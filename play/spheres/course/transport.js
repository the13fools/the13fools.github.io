// u is outside arc length. All frame computations precede projection.
function frameFlight(a,b,h,turns,steps=360){
 const {sin,cos,hypot,PI}=Math;
 const dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);
 const mul=(x,s)=>x.map(v=>v*s);
 const add=(x,y,s=1)=>x.map((v,i)=>v+s*y[i]);
 const unit=v=>mul(v,1/hypot(...v));
 const reject=(v,e)=>add(v,e,-dot(v,e));
 function rotate([x,y,z,w],r,s=r){
  return [x*cos(r)-y*sin(r),x*sin(r)+y*cos(r),z*cos(s)-w*sin(s),z*sin(s)+w*cos(s)];
 }
 // Conjugation q^-1 i q, q = x + yi + zj + wk.
 const hopf=([x,y,z,w])=>[x*x+y*y-z*z-w*w,2*(y*z-x*w),2*(x*z+y*w)];
 function orientation(q){
  const [x,y,z,w]=q;
  return [hopf(q),[2*(x*w+y*z),x*x-y*y+z*z-w*w,2*(z*w-x*y)],
   [2*(y*w-x*z),2*(x*y+z*w),x*x-y*y-z*z+w*w]];
 }
 const A=([x,y,z,w])=>[-a*y,a*x,-b*w,b*z];
 function sample(u){
  const p=[sin(u)*cos(h),sin(u)*sin(h),0,cos(u)];
  const q=rotate(p,-a*u,-b*u);
  const v=add(rotate([cos(u)*cos(h),cos(u)*sin(h),0,-sin(u)],-a*u,-b*u),A(q),-1);
  const T=unit(v),speed=hypot(...v);
  const normal=reject(reject(add(mul(A(v),-2),A(A(q)),-1),q),T);
  const curvature=hypot(...normal)/(speed*speed);
  return {u,p,q,T,speed,curvature,N:curvature>1e-7?unit(normal):null};
 }
 // Minimal rotation sending x to y, applied to a vector perpendicular to x.
 const carry=(v,x,y)=>add(v,add(x,y),-dot(v,y)/(1+dot(x,y)));
 function seed(s){
  const axes=[0,1,2,3].map(i=>[0,1,2,3].map(j=>+(i===j)));
  const choose=es=>unit(axes.map(v=>es.reduce(reject,v)).sort((v,w)=>hypot(...w)-hypot(...v))[0]);
  const D=s.N||choose([s.q,s.T]);
  let E=choose([s.q,s.T,D]);
  const det=rows=>rows.length===1?rows[0][0]:rows[0].reduce((sum,x,i)=>sum+(i%2?-1:1)*x*det(rows.slice(1).map(r=>r.filter((_,j)=>i!==j))),0);
  if(det([s.q,s.T,D,E])<0)E=mul(E,-1);
  return {D,E};
 }
 function advance(prev,u){
  const s=sample(u);
  const through=v=>carry(v,prev.q,s.q);
  const tangent=through(prev.T);
  const move=v=>reject(reject(carry(through(v),tangent,s.T),s.q),s.T);
  s.D=unit(move(prev.D));s.E=unit(reject(move(prev.E),s.D));
  s.length=prev.length+(u-prev.u)*(s.speed+prev.speed)/2;
  return s;
 }
 const start=sample(0);Object.assign(start,seed(start),{length:0});
 const samples=[start],du=2*PI/steps;
 for(let i=1;i<=steps*turns;i++)samples.push(advance(samples.at(-1),du*i));
 const at=u=>advance(samples[Math.min(samples.length-1,Math.floor(u/du))],u);
 const director=(s,twist)=>add(mul(s.D,cos(twist*s.length)),s.E,sin(twist*s.length));
 const offset=(s,d,r)=>add(mul(s.q,cos(r)),d,sin(r));
 // Stereographic pole chosen off the equal-spin torus for every heading.
 function stereo(q){
  const [x,y,z,w]=rotate(q,-h,0),den=1-(x+z)*Math.SQRT1_2;
  if(den<1e-8)return null;
  return [y/den,w/den,(x-z)*Math.SQRT1_2/den];
 }
 return {samples,at,du,rotate,hopf,orientation,director,offset,stereo,dot};
}
