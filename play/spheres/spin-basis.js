// Definitions 4.1 and 4.9. Restrict to the two hands, with both circle
// factors trivial. A vector is eight quaternions in the paper's U1 model.
const SpinBasis=(()=>{
'use strict';
const {cos,sin,PI,SQRT1_2}=Math,D=PI/180;
const zero=[0,0,0,0],one=[1,0,0,0],i=[0,1,0,0],j=[0,0,1,0],k=[0,0,0,1];
const scale=(q,s)=>q.map(v=>v*s);
const add=(q,v)=>q.map((u,n)=>u+v[n]);
const mul=([a,b,c,d],[e,f,g,h])=>[
 a*e-b*f-c*g-d*h, a*f+b*e+c*h-d*g,
 a*g-b*h+c*e+d*f, a*h+b*g-c*f+d*e
];
const J=q=>mul(j,q);
const unit=t=>[cos(t*D),0,sin(t*D),0];
const dot=(a,b)=>a.reduce((s,x,l)=>s+x.reduce((r,v,m)=>r+v*b[l][m],0),0);
// Two triples indexed by X,Y,Z, then the doublet. Only four entries
// are nonzero before moving the frames.
const seed=[i,zero,zero,zero,scale(j,SQRT1_2),scale(k,SQRT1_2),one,zero];
const axes=[i,j,k];
function rotation(B){
 const q=unit(-B),inv=unit(B);
 // Columns of Ad(q) on imaginary quaternions. Do the actual sandwich.
 return axes.map(v=>mul(mul(q,v),inv).slice(1));
}
function mixTriples(v,columns){
 return v.map((q,n)=>{
  if(n>=6)return q;
  const row=n-n%3;
  return columns.reduce((p,col,l)=>add(p,scale(v[row+l],col[n%3])),zero);
 });
}
function act(A,B,v=seed){
 const a=unit(A);
 return mixTriples(v,rotation(B)).map(q=>mul(q,a));
}
// Spectral decomposition of the second action, in the complex structure J.
// In general these projectors have rank > 1. Each projection of the seed
// picks out ONE complex line, invariant also under the first action.
function split(v){
 const fixed=v.map((q,n)=>n>=6||n%3===1?q:zero);
 const circular=sign=>[0,3].flatMap(n=>{
  const X=scale(add(v[n],scale(J(v[n+2]),sign)),.5);
  return [X,zero,scale(J(X),-sign)];
 }).concat([zero,zero]);
 return [fixed,circular(1),circular(-1)];
}
const reference=split(seed);
// Differentiate the two actions at zero, in radians. On a line with
// angular speed w, the derivative is w Jv. Read w by orthogonal projection.
const generator=axes.map(v=>add(scale(J(v),-1),mul(v,j)).slice(1));
const weights=reference.map(v=>{
 const dA=v.map(q=>mul(q,j));
 const dB=mixTriples(v,generator).slice(0,6).concat([zero,zero]);
 return [dA,dB].map(d=>dot(v.map(J),d)/dot(v,v));
});
function read(A,B){
 const all=act(A,B),parts=split(all);
 const modes=parts.map((v,l)=>{
  const ref=reference[l],length=Math.sqrt(dot(ref,ref));
  const x=dot(v,ref)/length,y=dot(v,ref.map(J))/length;
  // atan2 reads the phase from the data. Use the speeds to unwrap full turns.
  const angle=Math.atan2(y,x)/D,[a,b]=weights[l];
  return {x,y,phase:angle+360*Math.round((a*A+b*B-angle)/360),length};
 });
 return {all,parts,modes};
}
// Complex charts for the occupied entries: z in span(1,j), or w in w*i
// with w in span(1,j). In the latter chart j*i = -k.
const chart=(q,n)=>n>=6||n%3===1?[q[0],q[2]]:[q[1],-q[3]];
return {seed,rotation,act,split,read,weights,chart,generator};
})();
