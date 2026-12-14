'use strict';
// Polar coordinates for the nested S³ and S² sections. The normalized
// inner height is preserved when the outer sweep moves off a pole.
function section(v,t){
  const R=Math.sqrt(Math.max(0,1-v*v));
  const w=R*t;
  return {v,w,R,r:R*Math.sqrt(Math.max(0,1-t*t)),t};
}
function greatCircle(theta){
  const c=Math.cos(theta),s=Math.abs(Math.sin(theta))<1e-12?0:Math.sin(theta);
  const v=.8*c,w=.8*s;
  return {...section(v,w/Math.sqrt(1-v*v)),xyz:[.6*c,.48*s,.36*s]};
}
// Equation (2.3) and the signs in Table 2. The middle steps of
// circuit 1 use the extra sections x9 and x8, not additional slots.
const circuits=[
  {slots:['03','06','57','05'],jumps:[
    ['Self-match on seam 0',2,1,'06'],['Bar 67',1,-1,'57'],
    ['Self-match on seam 5',2,1,'05'],['Bar 03',1,1,'03']]},
  {slots:['13','23'],jumps:[
    ['Self-match on seam 3',1,1,'23'],['Change basis at x₉',2,1,'23'],
    ['Bar 12',1,-1,'13'],['Change basis at x₈',2,1,'13']]},
  {slots:['14','17','46'],jumps:[
    ['Self-match on seam 1',1,1,'17'],['Bar 67',1,-1,'46'],['Self-match on seam 4',1,1,'14']]},
  {slots:['24','25'],jumps:[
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
if(typeof module!=='undefined')module.exports={section,greatCircle,circuits,transport};
