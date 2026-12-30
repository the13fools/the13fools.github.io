// An upright unit square at each of twelve unit steps in the horizontal plane.
// Each step turns clockwise at the next hinge. The overall heading is arbitrary.
const Strip = (() => {
  'use strict';
  const rad=Math.PI/180;
  const count=12;
  function build(bends) {
    let heading=bends.reduce((s,b)=>s+b,0)/2;
    const points=[[0,0]];
    for (let i=0; i<count; ++i) {
      const [x,y]=points[i];
      points.push([x+Math.cos(heading),y+Math.sin(heading)]);
      if(i<bends.length) heading-=bends[i];
    }
    const [dx,dy]=points[count],gap=Math.hypot(dx,dy);
    return {points,bends,gap,energy:.5*gap*gap};
  }
  const uniform=degrees=>build(Array(count-1).fill(degrees*rad));
  // Increasing bend j rotates the suffix about hinge j clockwise. Its endpoint
  // velocity is (dy - y_j, x_j - dx). Any overall rotation preserves the gap.
  function gradient({points,bends}) {
    const [dx,dy]=points[count];
    return bends.map((_,i)=>{
      const [x,y]=points[i+1];
      return dy*x-dx*y;
    });
  }
  // Cache accepted iterations to allow the viewer to step backward or replay.
  function solve(initial) {
    const frames=[initial];
    let model=initial;
    // A perfectly straight strip is stationary at a maximum. Start it bending.
    if(model.bends.every(a=>a===0)) frames.push(model=uniform(.25));
    for(let i=0; i<220 && model.gap>1e-7; i++) {
      const g=gradient(model);
      let step=.002, trial;
      do {
        trial=build(model.bends.map((a,j)=>a-step*g[j]));
        step*=.5;
      } while(trial.energy>=model.energy && step>1e-12);
      if(trial.energy>=model.energy) break;
      frames.push(model=trial);
    }
    return frames;
  }
  function walk(model,s) {
    const i=Math.min(Math.floor(s),count-1);
    return model.points[i].map((a,k)=>a+(s-i)*(model.points[i+1][k]-a));
  }
  return {count,build,uniform,solve,gradient,walk};
})();
