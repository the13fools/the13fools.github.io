// The same sampled S³ curves drive the cut, the two hemisphere charts and
// the stereographic preview. A fixed rotation in the (u,w) plane makes
// circular braid lanes transverse to regular slices, even for the unknot.
const RadiusModel=(()=>{
  const angle=.21, c=Math.cos(angle), s=Math.sin(angle);
  const axis=V(1,.47,0).normalize();
  function vertex(point){
    const {xyz,w}=lift(point), u=axis.dot(xyz);
    xyz.addScaledVector(axis,(c-1)*u-s*w);
    const height=s*u+c*w;
    return {xyz,w:Math.abs(height)<1e-12?0:height};
  }
  // Interpolate in height, then put the sample exactly on the S² leaf.
  function at(a,b,w){
    return a.xyz.clone().lerp(b.xyz,(w-a.w)/(b.w-a.w)).setLength(Math.sqrt(1-w*w));
  }
  function curve(points,color){
    const loop=points.map(vertex), samples=[];
    for(let i=0;i<loop.length;i++){
      const a=loop[i],b=loop[(i+1)%loop.length];
      samples.push(a);
      if(a.w*b.w<0)samples.push({xyz:at(a,b,0),w:0});
    }
    const heights=samples.map(p=>p.w);
    return {samples,color,min:Math.min(...heights),max:Math.max(...heights)};
  }
  function section(curves,w){
    const hits=[];
    for(const {samples,min,max} of curves){
      if(w<min||w>max)continue;
      for(let i=0;i<samples.length;i++){
        const a=samples[i],b=samples[(i+1)%samples.length];
        // Count exact vertices once, including isolated tangencies.
        if(a.w===w)hits.push(a.xyz);
        else if((a.w-w)*(b.w-w)<0)hits.push(at(a,b,w));
      }
    }
    return hits;
  }
  function split({samples}){
    // Start at a sign change and walk edges, so no circular run is split
    // at an arbitrary index. Both charts share the very same seam vertices.
    const n=samples.length;
    const signs=samples.map((p,i)=>Math.sign(p.w||samples[(i+1)%n].w));
    const start=signs.findIndex((sign,i)=>sign!==signs[(i+n-1)%n]);
    if(start<0)return [{sign:signs[0],points:samples.map(p=>p.xyz),closed:true}];
    const parts=[];
    let part;
    for(let j=0;j<n;j++){
      const i=(start+j)%n;
      if(!part||part.sign!==signs[i]){
        part={sign:signs[i],points:[samples[i].xyz],closed:false};
        parts.push(part);
      }
      part.points.push(samples[(i+1)%n].xyz);
    }
    return parts;
  }
  // xyz/(1-w) in a single R³ chart, scaled to frame the largest loop.
  const stereoRadius=w=>Math.sqrt((1+w)/(1-w));
  const project=({xyz,w},scale)=>xyz.clone().multiplyScalar(scale/(1-w));
  return {curve,split,section,stereoRadius,project};
})();
