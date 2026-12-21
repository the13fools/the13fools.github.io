// Open ribbon clamped at both ends of the first outside lap. Minimize the
// torsional energy alone, with angle measured relative to the Bishop basis.
function twistChain(soft=false){
 const n=64;
 const stiffness=Array.from({length:n},(_,i)=>soft&&i>=40&&i<56?.2:1);
 const theta=Array.from({length:n+1},(_,i)=>2*Math.PI*Math.min(1,Math.max(0,(i-12)/12)));
 const torque=i=>stiffness[i]*(theta[i+1]-theta[i]);
 const energy=()=>stiffness.reduce((e,k,i)=>e+k*(theta[i+1]-theta[i])**2,0)*n/2;
 const initial=energy();
 function step(){
  // Jacobi update for the weighted heat equation. End angles stay fixed.
  const t=stiffness.map((_,i)=>torque(i));
  for(let i=1;i<n;i++)theta[i]+=.45*(t[i]-t[i-1]);
 }
 function angle(f){
  const u=Math.min(1,Math.max(0,f))*n,i=Math.min(n-1,Math.floor(u));
  return theta[i]+(u-i)*(theta[i+1]-theta[i]);
 }
 return {theta,step,angle,energy,initial,stiffness};
}
