'use strict';
// Polar coordinates for the nested S³ and S² sections. The normalized
// inner height is preserved when the outer sweep moves off a pole.
function section(v,t){
  const R=Math.sqrt(Math.max(0,1-v*v));
  const w=R*t;
  return {v,w,R,r:R*Math.sqrt(Math.max(0,1-t*t)),t};
}
// Orthonormal pairs (A, B) in R^5 defining great circles q(theta) = A cos + B sin.
const orbits={
  oblique:{name:'Oblique 5D',A:[.6,0,0,0,.8],B:[0,.48,.36,.8,0]},
  equator:{name:'Equatorial S³ (v = 0)',A:[.8,0,.6,0,0],B:[0,.6,0,.8,0]},
  meridian:{name:'Boundary seam (w = 0)',A:[0,0,0,0,1],B:[.8,.6,0,0,0]},
  elliptic:{name:'Elliptic (v, w)',A:[0,0,.6,0,.8],B:[.6,.64,0,.48,0]}
};
function orbitAt(preset,theta){
  const {A,B}=typeof preset==='string'?orbits[preset]:preset;
  const c=Math.cos(theta),s=Math.sin(theta);
  const q=A.map((a,i)=>{const val=a*c+B[i]*s;return Math.abs(val)<1e-12?0:val});
  const v=q[4],w=q[3],R=Math.sqrt(Math.max(0,1-v*v));
  return {...section(v,R>1e-12?Math.max(-1,Math.min(1,w/R)):0),xyz:[q[0],q[1],q[2]],q};
}
function greatCircle(theta){
  return orbitAt(orbits.oblique,theta);
}
// Equation (2.3), Table 2 signs, and §2 rim words (attached in order 1, 2, 3, 0).
const circuits=[
  {slots:['03','06','57','05'],word:'da',cancels:'a',order:4,jumps:[
    ['Self-match on seam 0',2,1,'06'],['Bar 67',1,-1,'57'],
    ['Self-match on seam 5',2,1,'05'],['Bar 03',1,1,'03']]},
  {slots:['13','23'],word:'b⁻¹',cancels:'b',order:1,jumps:[
    ['Self-match on seam 3',1,1,'23'],['Change basis at x₉',2,1,'23'],
    ['Bar 12',1,-1,'13'],['Change basis at x₈',2,1,'13']]},
  {slots:['14','17','46'],word:'d⁻¹',cancels:'d',order:2,jumps:[
    ['Self-match on seam 1',1,1,'17'],['Bar 67',1,-1,'46'],['Self-match on seam 4',1,1,'14']]},
  {slots:['24','25'],word:'c⁻¹',cancels:'c',order:3,jumps:[
    ['Self-match on seam 2',0,1,'25'],['Bar 45',0,-1,'24']]}
];
function transport(circuit,n){
  let a=1,b=0,c=0,d=1;
  for(const [,k,e] of circuit.jumps.slice(0,n)){
    // Left multiplication by e T(k), acting on column vectors.
    [a,b,c,d]=[e*(k*a+c),e*(k*b+d),-e*a,-e*b];
  }
  return [a,b,c,d].map(v=>v||0);
}
if(typeof module!=='undefined')module.exports={section,orbits,orbitAt,greatCircle,circuits,transport};
