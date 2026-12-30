// Stereographic coordinates u = (x,y,z)/(1+w) on the unit 3-sphere.
// The fourth coordinate is never dropped during geodesic interpolation.
const S3Transport=(()=>{
  'use strict';
  const {Vector3:V,Quaternion:Q}=THREE;
  const {PI,acos,abs,sin,cos,hypot,sqrt,min,max}=Math;
  const deg=PI/180;
  const axes=[new V(1,0,0),new V(0,1,0),new V(0,0,1)];
  const dot=(p,q)=>p.xyz.dot(q.xyz)+p.w*q.w;
  const atDepth=(towards,degrees)=>({xyz:towards.clone().normalize().multiplyScalar(cos(degrees*deg)),w:sin(degrees*deg)});
  const project=p=>p.xyz.clone().divideScalar(1+p.w);
  const valid=points=>points.every((p,i)=>points.slice(i+1).every(q=>abs(dot(p,q))<cos(2*deg)));
  const angle=(p,q)=>acos(max(-1,min(1,dot(p,q))));
  function arc(p,q,t,length=angle(p,q)) {
    if(t<=0)return p;
    if(t>=1)return q;
    const a=sin((1-t)*length)/sin(length), b=sin(t*length)/sin(length);
    return {xyz:p.xyz.clone().multiplyScalar(a).addScaledVector(q.xyz,b),w:a*p.w+b*q.w};
  }
  // In conformal chart frames the short-arc spin lift is proportional to
  // (scalar 1+u·v, vector u×v). The scalar is positive in our closed ball
  // except at excluded antipodes. Never canonicalize the accumulated sign.
  function lift(p,q) {
    const u=project(p),v=project(q),c=new V().crossVectors(u,v);
    return new Q(c.x,c.y,c.z,1+u.dot(v)).normalize();
  }
  function route(points,paths) {
    const legs=[],turn=new Q(),ends=[];
    let length=0;
    for(const path of paths) {
      for(let k=1;k<path.length;k++) {
        const from=path[k-1],to=path[k],p=points[from],q=points[to];
        const d=angle(p,q);
        if(d<1e-8||PI-d<1e-8)throw Error('Ambiguous geodesic');
        legs.push({p,q,from,to,length:d,start:length,base:turn.clone()});
        turn.premultiply(lift(p,q)).normalize();
        length+=d;
      }
      ends.push({length,q:turn.clone()});
    }
    const corners=legs.map(e=>(e.start+e.length)/length);
    // At the seam of the second circuit retain the first circuit's lift.
    function at(laps) {
      const extra=laps>1, f=extra?laps-1:laps, distance=length*f;
      const i=legs.findIndex((e,j)=>j===legs.length-1||distance<=e.start+e.length+1e-11);
      const e=legs[i],s=min(1,max(0,(distance-e.start)/e.length));
      const p=arc(e.p,e.q,s,e.length);
      const q=lift(e.p,p).multiply(e.base);
      if(extra)q.multiply(turn);
      return {p,q:q.normalize(),i,s,leg:e};
    }
    const mag=hypot(turn.x,turn.y,turn.z);
    const axis=mag<1e-9?null:new V(turn.x,turn.y,turn.z).divideScalar(mag);
    return {points,paths,legs,length,ends,corners,at,turn,axis,radians:2*Math.atan2(mag,turn.w)};
  }
  const outer=[0,1,2,0],inner=[0,1,3,0];
  // A = north, B = +x. At s=0 these are octants on two different great
  // 2-spheres. At s=1/2, 1+A·B+B·C+C·A vanishes and each area is pi.
  function pair(s=0) {
    const h=sqrt(1-2*s*s);
    return [atDepth(axes[2],0),atDepth(axes[0],0),
      {xyz:new V(-s,h,-s),w:0},{xyz:new V(-s,0,-s),w:h}];
  }
  function twoLoops(s) {
    const points=pair(s);
    return [route(points,[outer,inner]),route(points,[inner,outer])];
  }
  function circuit() {
    return route(pair(.5),[outer,inner,[...outer].reverse(),[...inner].reverse()]);
  }
  return {axes,atDepth,dot,angle,valid,project,arc,lift,route,pair,outer,inner,twoLoops,circuit};
})();
