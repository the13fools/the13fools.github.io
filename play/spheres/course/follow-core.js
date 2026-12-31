// The three experiments are coordinate inclusions of the same orbit.
// Positions on a slice are in units of its radius until the final drawing.
const SliceLesson=(()=>{
  'use strict';
  const {PI,cos,sin,sqrt,acos,max,min}=Math;
  const orbit=t=>({x:sqrt(.75)*cos(t),y:.5,h:sqrt(.75)*sin(t)});
  const radius=h=>sqrt(max(0,1-h*h));
  const shell=s=>acos(max(-1,min(1,-s)))/PI;

  // A mark s=x/R. Vary the direction of the remaining coordinates.
  // On S² use u=0,π. On S³ let u run around a circle. On S⁴ add v.
  function fiber(s,u=0,v=0){
    const r=radius(s);
    return [s,r*cos(u)*cos(v),r*sin(u)*cos(v),r*sin(v)];
  }

  // S² starts at exactly (x,h). S³ starts with that circle face-on.
  // As the new z coordinate opens, turn to see the depth of the rings.
  function openView([x,y,z],h,d,amount){
    const a=d===2?amount*PI/2:PI/2,b=d===3?.57*amount:0;
    return [cos(b)*x+sin(b)*z,cos(a)*h+sin(a)*y,cos(b)*z-sin(b)*x];
  }

  // Reposition the old ring in the polar drawing. Only the endpoints
  // of this layout transition represent the two actual coordinate maps.
  function ringInBall(s,u,v,t){
    const a=.57-.24*t,b=.46*t,k=radius(s)*(1-t)+shell(s)*t;
    const x=s*(1-t)-k*sin(v)*sin(u),y=k*cos(u),z=k*cos(v)*sin(u);
    const depth=z*cos(a)-x*sin(a);
    return [x*cos(a)+z*sin(a),y*cos(b)+depth*sin(b),depth*cos(b)-y*sin(b)];
  }

  // Polar ball, looking down the x coordinate. This choice makes
  // the preimage of every interior mark a concentric round sphere.
  function ball([x,y,z,b]){
    const r=Math.hypot(y,z,b);
    if(r<1e-10)return x>0?null:[0,0,0];
    const scale=shell(x)/r;
    return [-b*scale,y*scale,z*scale];
  }
  return {orbit,radius,shell,fiber,openView,ball,ringInBall};
})();
