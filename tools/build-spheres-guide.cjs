// Extract a lightweight storyboard from the verified regular intervals of
// the whole-mesh example. Do not load the full 4D meshes on the front page.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const root=__dirname+'/../play/spheres/';
global.window=global;
for(const lib of ['whole-data','slice','transport','paired','closed'])
  require(root+'four-sphere/between/'+lib+'.js');
const route=Closed.path(Closed.presets.common);
const surfaces=Closed.names.common.map((name,i)=>{
  const plan=Paired.makeSide(route,Closed.chart(name));
  assert.equal(plan.events.length,2);
  const stops=[0,...plan.events.map(e=>e.x),1];
  const genus=stops.slice(1).map((b,j)=>{
    const t=(stops[j]+b)/2,s=Closed.model(plan.sample(Paired.position(route,t)));
    assert(s.disk&&s.cut.comps.length===1);
    return s.cut.comps[0].g;
  });
  assert.deepEqual(genus,[i,1-i,i]);
  return {genus,changes:stops.slice(1,-1)};
});
const data={points:route.points.map(([x,y])=>[+x.toFixed(11),+y.toFixed(11)]),surfaces};
fs.writeFileSync(root+'guide-cuts.js','// Generated from the closed meshes by tools/build-spheres-guide.cjs\nwindow.GUIDE_CUTS='+JSON.stringify(data)+';\n');
