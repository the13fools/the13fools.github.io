// The film and the live instrument share one path. Angles are in degrees.
// The frame number is taken from the video clock, including during seeks.
const AcrossCues=(()=>{
  const clamp=t=>Math.min(1,Math.max(0,t));
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  const peak=FoldGeometry.globe(65,45).peak;
  function at(time){
    const t=Math.floor(24*time+1e-6)/24;
    const move=(a,b)=>ease((t-a)/(b-a));
    const over=move(12.5,16),seam=move(39.5,41);
    const start=65*over,heading=30+15*over+45*seam;
    // Stop at each exact contact so a viewer can find both copies.
    let phase=22+68*move(6.5,9.45)-51*move(16.25,18);
    phase+=53*(move(9.93,11.75)-move(11.96,12.64));
    phase+=51*move(26,28.5)+(peak-90)*move(30.1,34.25);
    phase+=(270-peak)*move(35.6,39)+157*move(41,44.5);
    if(t>=2&&t<6.5)phase=22-258*(1-move(2,5.96));
    const pull=move(4.97,6.5),turn=move(17.4,20);
    const camera=t<6.5?
      [.17-.215*pull+.2*Math.sin(t*1.07)*(1-pull),.28]:
      t<22?[-.045-.4*over+.445*turn,.28+.27*move(7.5,10)-.26*over+.39*turn]:
      [-.41*move(22,24.07)+.56*move(34.5,41),.68-.42*move(22,24.07)+.17*move(41,43)];
    return {start,heading,phase:(phase+360)%360,camera};
  }
  return {at,clamp,ease};
})();
