// The scene, the on-screen pauses and the live fold use one clock.
// Phase is the parameter of FoldGeometry.orbit, in degrees.
const GapCues=(()=>{
  function at(seconds){
    const t=Math.floor(seconds*24+1e-5)/24;
    const move=(a,b)=>{
      const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
      return x*x*(3-2*x);
    };
    let stage,f,phase,yaw,pitch;
    if(t<29.75){
      stage=2;
      phase=105+165*move(6,9.3)+82*(move(9.6,11.45)-move(12,14));
      phase+=360*move(23.25,29);
      f=move(18.5,22.65);
      yaw=.37*f-.8*move(23.5,26)+.69*move(26,29.75);
      pitch=.05+1.1*f+.23*move(23.6,27)-.18*move(27,29.75);
    }else if(t<44){
      stage=3;
      phase=270+450*move(35,43.75);
      f=1-move(30,33.5)+move(37,43.5);
      yaw=.26-.49*move(33.5,37)+.5*move(37,43.5);
      pitch=.79+.41*f;
    }else{
      stage=4;
      f=1-move(44,48)+move(49,56);
      // One lap begins in the central section. Stop at each of the two
      // extrema just long enough to see the matched points at that level.
      phase=90*move(44.4,47.5)+180*move(48.2,51.8)+90*move(52.3,54);
      phase+=90*move(54,56)+180*move(56.25,58.5)+90*move(58.5,60);
      yaw=.27-.34*move(44,48)+.4*move(49,56);
      pitch=.79+.41*f;
    }
    return {stage,phase:phase%360,f,yaw,pitch};
  }
  // A mark has one address (angle,w), represented in both halves.
  const palette=['#f7d44a','#ff94bc','#a0e794','#fff2c8'];
  function pairs(stage){
    const solid=stage===3;
    return Array.from({length:solid?18:12},(_,j)=>({
      angle:(solid?j%6/6:j/12)*Math.PI*2+.02,
      w:solid?[-.69,0,.69][Math.floor(j/6)]:0,
      color:palette[j%4],time:solid?33.5+(j%6)*.24:14+.5*j,
      focus:solid?j===10:j===5
    }));
  }
  function tint(pixels,grain){
    const a=pixels.data;
    for(let i=0;i<a.length;i+=4){
      if(!a[i+3])continue;
      const left=a[i]<a[i+1];
      const tone=left?(a[i+1]-a[i])/136:(a[i+2]-a[i+1])/96;
      const gloss=a[i+1]-(left?199:143)*tone;
      const noise=Math.imul(i^(i>>>12),-1640531535);
      const ink=((Math.imul(noise^(noise>>>16),2246822519)>>>24)/18-7)*grain;
      const f=tone*(1.16-.32*i/a.length*grain);
      const haze=gloss*.9+ink;
      a[i]=(left?27:248)*f+haze;a[i+1]=(left?210:76)*f+haze;
      a[i+2]=(left?192:46)*f+haze+7;
    }
  }
  return {at,pairs,tint};
})();
