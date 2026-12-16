// Weinberger's vector form of Durán's map. Only integer powers give maps
// on the whole sphere. The intermediate frames evaluate individual points.
const TwistGeometry=(()=>{
 const {PI,sin,cos,hypot,atan2,sqrt}=Math;
 const tau=2*PI,rad=PI/180;
 const norm=a=>hypot(...a);
 const mul=(a,k)=>a.map(x=>x*k);
 const add=(a,b)=>a.map((x,i)=>x+b[i]);
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 function rotate(p,axis,angle){
  const r=norm(axis);
  if(!r)return p.slice();
  const n=mul(axis,1/r),c=cos(angle);
  return add(add(mul(p,c),mul(cross(n,p),sin(angle))),mul(n,(1-c)*dot(n,p)));
 }
 // Orient u vertically. The third control changes the angle between u and v.
 function sample(r,theta,beta=90){
  const d=sqrt((1-r)*(1+r));
  return {t:d*cos(theta*rad),u:[0,theta===180?0:d*sin(theta*rad),0],
    v:[0,r*cos(beta*rad),r*sin(beta*rad)]};
 }
 function axis({t,u,v}){
  if(!norm(u)&&!t)return null;
  return rotate(v,u,2*atan2(norm(u),t));
 }
 function evaluate(p,n=1){
  const w=axis(p);
  if(!w)return Number.isInteger(n)?p:null;
  const angle=tau*n*norm(p.v);
  return {t:p.t,u:rotate(p.u,w,angle),v:rotate(p.v,w,angle)};
 }
 const vector=({t,u,v})=>[t,...u,...v];
 function distance(p,q){
  const b=vector(q);
  return norm(vector(p).map((x,i)=>x-b[i]));
 }
 function approaches(e,f){
  // Both limits have v = e_z. A has u=0, B has u=t e_y.
  const r=sqrt(1-e*e),a={t:e,u:[0,0,0],v:[0,0,r]},
   b={t:e/Math.SQRT2,u:[0,e/Math.SQRT2,0],v:[0,0,r]};
  const A=evaluate(a,f),B=evaluate(b,f);
  return {a,b,A,B,input:distance(a,b),output:distance(A,B)};
 }
 // Fix Durán’s generator as +1 in the oriented mapping class group.
 const residue=n=>((n%28)+28)%28;
 function twistClass(n){
  const k=residue(n);
  let order=1;
  while(residue(k*order))order++;
  return {k,inverse:residue(-k),order};
 }
 return {twistClass,rad,tau,norm,mul,add,dot,cross,rotate,sample,axis,evaluate,vector,distance,approaches};
})();
if(typeof module!=='undefined')module.exports=TwistGeometry;
