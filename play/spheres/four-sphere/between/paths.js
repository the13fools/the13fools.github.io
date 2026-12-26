// A path is a walk in the atlas graph. Dot numbers stay internal. The URL
// records a starting dot and a sequence of cardinal directions.
(function(){
'use strict';
const {dots,neighbors}=Atlas;
const directions='RULD',arrows='→↑←↓';
const index=(i,j)=>neighbors[i].indexOf(j);
const sign=(i,j)=>arrows[index(i,j)];
const changes=(i,j)=>ATLAS_DATA.counts[i][index(i,j)];
function encode(ids){
  return ids[0]+'.'+ids.slice(1).map((j,k)=>directions[index(ids[k],j)]).join('');
}
function decode(code){
  const m=/^(\d{1,3})\.([RULD]+)$/.exec(code);
  if(!m||!dots[+m[1]])return null;
  const ids=[+m[1]];
  for(const d of m[2]){
    const next=neighbors[ids.at(-1)][directions.indexOf(d)];
    if(next<0)return null;
    ids.push(next);
  }
  return ids;
}
// Fill skipped dots in a fast drag with a staircase following the stroke.
// "Close loop" looks for a regular return first, if requested.
function connect(start,end,regular=false){
  const prev=new Map([[start,-1]]);
  const [x,y]=dots[start],[a,b]=dots[end];
  const distance=i=>Math.abs((dots[i][0]-x)*(b-y)-(dots[i][1]-y)*(a-x));
  for(const i of prev.keys()){
    if(i===end){
      const path=[];
      for(let j=end;j!==start;j=prev.get(j))path.push(j);
      return path.reverse();
    }
    const options=neighbors[i].filter(j=>j>=0&&!prev.has(j)&&(!regular||!changes(i,j)));
    for(const j of options.sort((s,t)=>distance(s)-distance(t)))prev.set(j,i);
  }
  return [];
}
function stats(ids){
  const counts=ids.slice(1).map((j,k)=>changes(ids[k],j));
  const total=counts.reduce((a,b)=>a+b,0);
  return {counts,total,size:counts.length,loop:ids.length>1&&ids[0]===ids.at(-1)};
}
function movie(ids){
  const result=stats(ids);
  if(!result.size||result.counts.some(n=>!(n>=0)))throw Error('Disconnected walk');
  const {counts,size,total}=result,regular=!total;
  const frames=[],cache=new Map();
  // Keep a checkpoint at each reached dot, but only a few full slicers.
  // Adjacent steps share the exact same edge chains at the join.
  function leg(k){
    if(cache.has(k))return cache.get(k);
    const first=regular?Math.min(k,frames.length):k;
    for(let i=first;i<=k;i++){
      const r=Atlas.route(ids[i],ids[i+1]);
      if(regular){
        r.transport=Transport.carry(r,i?frames[i-1]:null);
        frames[i]=r.transport.dest;
      }
      cache.set(i,r);
      if(cache.size>5)cache.delete(cache.keys().next().value);
    }
    return cache.get(k);
  }
  return {...result,ids,leg,regular};
}
window.Paths={encode,decode,connect,stats,movie,sign};
})();
