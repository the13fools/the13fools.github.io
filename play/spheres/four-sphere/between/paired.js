// One base polygon, independent PL fibers. Winding is evaluated from the
// integer cocycles on each actual cut, independently of the drawing.
(function(){
'use strict';
const tau=2*Math.PI;
const diff=(a,b)=>[a[0]-b[0],a[1]-b[1]],norm=p=>Math.hypot(...p);
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const angle=(a,b)=>Math.atan2(cross(a,b),a[0]*b[0]+a[1]*b[1]);
const interpolate=(a,b,t)=>a.map((x,k)=>x+t*(b[k]-x));
const circle=(x,y,r,n=12)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*tau/n),y+r*Math.sin(i*tau/n)]);
const presets={
  handle:circle(-.22,.2,.025),
  tori:circle(-.32,.265,.026),
  marks:circle(0,0,.365,28),
  sphere:circle(.26,-.4,.025)
};
const sides=(window.PAIR_DATA||[]).map(d=>({d,atlas:createAtlas(d),transport:createTransport(d),forms:classes(d),
  xy:d.xy.map(p=>p.map(x=>x/1e8))}));
function loop(points,radius=.53){
  if(points.length<3)throw Error('Choose at least three corners.');
  const legs=[];
  let length=0,theta=Math.atan2(points[0][1],points[0][0]),clearance=Infinity;
  const start=theta;
  points.forEach((p,i)=>{
    if(!Number.isFinite(norm(p))||norm(p)>radius)throw Error('Keep the path inside the atlas disk.');
    const q=points[(i+1)%points.length],v=diff(q,p),d=norm(v);
    if(d<1e-9)return;
    const s=Math.min(1,Math.max(0,-(p[0]*v[0]+p[1]*v[1])/(d*d)));
    clearance=Math.min(clearance,norm(interpolate(p,q,s)));
    legs.push({p,q,d,start:length,theta});
    theta+=angle(p,q);length+=d;
  });
  if(legs.length<3)throw Error('Choose at least three corners.');
  return {points,legs,length,winding:Math.round((theta-start)/tau),clearance};
}
function position(path,x){
  const dist=x*path.length;
  let k=path.legs.findIndex(leg=>dist<=leg.start+leg.d);
  if(k<0)k=path.legs.length-1;
  const leg=path.legs[k],t=Math.max(0,Math.min(1,(dist-leg.start)/leg.d));
  const p=interpolate(leg.p,leg.q,t);
  return {k,t,p,theta:leg.theta+angle(leg.p,p)};
}
function segmentDistance(p,a,b){
  const v=diff(b,a),w=diff(p,a);
  const t=Math.max(0,Math.min(1,(w[0]*v[0]+w[1]*v[1])/(v[0]*v[0]+v[1]*v[1])));
  return norm(diff(p,interpolate(a,b,t)));
}
function matrixColumns(M){
  const n=Math.sqrt(M.length);
  return Array.from({length:n},(_,k)=>Array.from({length:n},(_,i)=>M[i*n+k]));
}
function makeSide(path,side){
  const {xy,d,atlas,forms,transport}=side;
  const events=[],legs=[];
  let matrix=null,initial=null,columns=null,carry=null,active=null,total=0;
  function line(i){
    const {p,q}=path.legs[i];return atlas.line(p,q,true);
  }
  // Detect crossings before trying to transport. At a surgery there is
  // no ordinary return matrix, even if the starting surface reappears.
  for(const [i,{p,q,d:len,start}] of path.legs.entries()){
    if(xy.some(v=>segmentDistance(v,p,q)<1e-10))throw Error('The path hits a mesh vertex. Move a corner slightly.');
    const step=[],v=diff(q,p);
    for(const [a,b] of d.critical){
      const h=diff(xy[b],xy[a]),f=diff(xy[a],p),z=cross(v,h);
      if(!z)continue;
      const t=cross(f,h)/z,s=cross(f,v)/z;
      if(s>=0&&s<=1&&t>=0&&t<=1){
        if(Math.min(t,1-t)<1e-9)throw Error('A corner is on a critical edge. Move it slightly.');
        const e={x:(start+t*len)/path.length,i,t};
        step.push(e);events.push(e);
      }
    }
    legs.push({step:step.sort((a,b)=>a.t-b.t)});
  }
  events.sort((a,b)=>a.x-b.x);
  // The same triangle keys identify the endpoints of successive legs.
  // Keep only the cycle chains at joins, not each full slicer.
  function prepare(i){
    if(events.length)return;
    const r=line(i);
    if(r.events.length)throw Error('Ambiguous crossing. Try moving a corner.');
    total+=r.edges.length;
    legs[i].input=carry?.dest;
    carry=transport.carry(r,legs[i].input);
    if(!i){
      initial=carry.cycles;
      columns=forms?initial.map(forms.period):null;
    }
    if(i===legs.length-1){
      const after=forms?carry.dest.map(forms.period):null;
      if(JSON.stringify(columns)!==JSON.stringify(after))throw Error('Transport changed an ambient period.');
      // Verify the output in the original basis even if a different
      // orientation of the slicing line changed the local ordering.
      const start=transport.basis(line(0).sliceAt(0));
      const c=carry.dest.map(chain=>start.coordinates(chain));
      matrix=c.flatMap((_,j)=>c.map(col=>col[j]));
    }
  }
  function sample(pos){
    if(!active||active.i!==pos.k){
      const r=line(pos.k);
      if(r.events.length!==legs[pos.k].step.length)throw Error('Unresolved crossing. Please adjust the path.');
      active={r,i:pos.k,move:events.length?null:transport.carry(r,legs[pos.k].input)};
    }
    const {r,move}=active,cut=r.sliceAt(-pos.t*r.step);
    const counts=forms?forms.measure(r,cut).counts:[];
    const degree=Math.abs(counts.reduce((a,b)=>a+b,0));
    return {r,cut,degree,counts,cycles:move?.at(cut)};
  }
  return {side,events,legs,prepare,sample,get matrix(){return matrix},get periods(){return columns},get crossings(){return total}};
}
// Model on one disk over a fixed core point. Continue each root using
// the lifted argument along the path rather than re-sorting each frame.
function marks(path,x,order){
  if(path.clearance<1e-8)throw Error('The loop hits zero. Draw around the red point instead.');
  const laps=Math.floor(x),pos=position(path,x-laps);
  const theta=pos.theta+tau*path.winding*laps,r=norm(pos.p)**(1/order);
  return Array.from({length:order},(_,k)=>{
    const t=(theta+k*tau)/order;
    return [r*Math.cos(t),r*Math.sin(t)];
  });
}
window.Paired={marks,norm,circle,loop,position,makeSide,matrixColumns,sides,presets};
})();
