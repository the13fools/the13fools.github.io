// A slice of a closed mesh. The input order first lists the complete
// exterior. Only after slicing do we use that order to color the pieces.
(function(){
'use strict';
const D=WHOLE_DATA;
const cache=new Map();
function chart(name){
  if(cache.has(name))return cache.get(name);
  const xy=D.xy[name],second=name.startsWith('XL');
  const d={labels:xy.map((_,i)=>i),xy,dots:[],critical:D.critical[name],
    z:D.z[name].map(p=>p.map(v=>v/1000)),packed:[D.exterior,D.fillings[+second]]};
  const s={name,d,atlas:createAtlas(d),transport:createTransport(d),xy:xy.map(p=>p.map(v=>v/1e8))};
  cache.set(name,s);
  return s;
}
const names={common:['twincommon','XLcommon'],blind:['twinblind','XLblind'],control:['twinblind','twincontrol']};
const presets={
  common:Paired.circle(0,0,1,16).map(([x,y])=>[.61008-.003*x,-.61358-.00045*y]),
  blind:Paired.circle(.588,.272,.00138,12),
  control:Paired.circle(.588,.272,.00138,12)
};
function countEdges(cut,r){
  const outer=cut.activeCells.map(c=>r.cellIds[c]<D.boundary);
  const edges=new Map(),seam=[],ptr=new Map();
  const chart=[0,1].map(()=>({f:0,e:0,v:new Set(),cc:0}));
  const parent=outer.map((_,i)=>i);
  const find=i=>parent[i]===i?i:parent[i]=find(parent[i]);
  for(const [i,f] of cut.polyVerts.entries()){
    const part=chart[+!outer[i]];
    part.f++;part.cc++;
    for(let j=0;j<f.length;j++){
      const a=f[j],b=f[(j+1)%f.length],key=Math.min(a,b)*cut.totalV+Math.max(a,b);
      part.v.add(a);
      if(!edges.has(key)){edges.set(key,i);part.e++;continue}
      const k=edges.get(key);
      edges.delete(key);
      if(outer[i]===outer[k]){
        const x=find(i),y=find(k);
        if(x!==y){parent[x]=y;part.cc--}
      }else{
        part.e++;seam.push([a,b]);
        for(const [x,y] of [[a,b],[b,a]]){
          if(!ptr.has(x))ptr.set(x,[]);
          ptr.get(x).push(y);
        }
      }
    }
  }
  if(edges.size)throw Error('An open polygon edge remains.');
  let rims=0;
  for(const row of ptr.values())if(row.length!==2)throw Error('The seam is singular here. Move the path off this vertex.');
  while(ptr.size){
    const stack=[ptr.keys().next().value];rims++;
    while(stack.length){
      const v=stack.pop();
      if(ptr.has(v)){stack.push(...ptr.get(v));ptr.delete(v)}
    }
  }
  for(const p of chart){p.chi=p.f-p.e+p.v.size;p.g=(2*p.cc-rims-p.chi)/2}
  if(chart[0].chi+chart[1].chi!==cut.totalChi)throw Error('The two cut pieces do not close.');
  const disk=chart[0].cc===1&&rims===1&&chart[0].g===0&&chart[1].cc===1;
  return {outer,chart,rims,seam,disk};
}
function path(points){
  if(points.length>48||points.some(p=>p.length!==2||p.some(x=>!Number.isFinite(x)||Math.abs(x)>1)))throw Error('Draw 3 to 48 corners inside the map.');
  return Paired.loop(points,1.42);
}
function model(s){
  const {cut,r}=s;
  return {...s,...countEdges(cut,r)};
}
function types(t){
  const a=(1-t)/6;
  return [[a,a],[a,-.5],[-.5,(2+t)/12],[-.5,-.5]];
}
window.Closed={chart,names,presets,path,model,types};
})();
