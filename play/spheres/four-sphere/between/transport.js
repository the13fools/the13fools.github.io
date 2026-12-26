// Integral cycles on a regular orientable surface fiber. A node in the slice is identified
// by the triangle of the 4-mesh on which it lies, independently of the camera.
(function(){
'use strict';
function create(D){
const V=D.labels.length;
function key(a,b,c){
  if(a>b)[a,b]=[b,a];
  if(b>c)[b,c]=[c,b];
  if(a>b)[a,b]=[b,a];
  return (a*V+b)*V+c;
}
const decode=v=>[Math.floor(v/V/V),Math.floor(v/V)%V,v%V];
function check(ok){if(!ok)throw Error('Could not certify cycle transport')}
const I=[1,0,0,1],det=([a,b,c,d])=>a*d-b*c;
const mul=([a,b,c,d],[x,y,z,w])=>[a*x+b*z,a*y+b*w,c*x+d*z,c*y+d*w];
function inv(M){
  const [a,b,c,d]=M,k=det(M);
  check(Math.abs(k)===1);
  return [d*k,-b*k,-c*k,a*k].map(x=>x||0);
}
// A cycle is a sparse skew-symmetric edge flow with integer coefficients.
function add(flow,u,v,n){
  if(!n)return;
  function put(x,y,m){
    const row=flow.get(x)||new Map(),z=(row.get(y)||0)+m;
    if(z)row.set(y,z);else row.delete(y);
    if(row.size)flow.set(x,row);else flow.delete(x);
  }
  put(u,v,n);put(v,u,-n);
}
function each(chain,f){
  for(const [x,row] of chain)for(const [y,n] of row)if(x<y)f(x,y,n);
}
function clone(chain){
  return new Map(Array.from(chain,([x,row])=>[x,new Map(row)]));
}
function basis(cut){
  const rank=2*cut.comps.reduce((n,c)=>n+c.g,0);
  // Primal spanning tree, then a dual spanning tree disjoint from it.
  const nodes=[...cut.triVertMap.keys()],faces=cut.polyVerts,N=nodes.length;
  const edges=new Map(),adj=nodes.map(()=>[]);
  const edge=(x,y)=>Math.min(x,y)*N+Math.max(x,y);
  for(const [i,f] of faces.entries())for(let j=0;j<f.length;j++){
    const x=f[j],y=f[(j+1)%f.length],k=edge(x,y);
    if(!edges.has(k)){
      edges.set(k,[]);adj[x].push(y);adj[y].push(x);
    }
    edges.get(k).push(i);
  }
  const available=new Set(edges.keys()),parent=new Map(cut.comps.map(c=>[faces[c.faces[0]][0],-1]));
  for(const v of parent.keys())for(const w of adj[v])if(!parent.has(w)){
    parent.set(w,v);available.delete(edge(v,w));
  }
  const dual=new Map(cut.comps.map(c=>[c.faces[0],null]));
  for(const i of dual.keys()){
    const f=faces[i];
    for(let j=0;j<f.length;j++){
      const x=f[j],y=f[(j+1)%f.length],k=edge(x,y);
      if(!available.has(k))continue;
      const [a,b]=edges.get(k),other=a===i?b:a;
      if(!dual.has(other)){
        dual.set(other,[nodes[x],nodes[y]]);available.delete(k);
      }
    }
  }
  check(parent.size===N&&dual.size===faces.length&&available.size===rank);
  const pivots=[...available].map(e=>[Math.floor(e/N),e%N]);
  const cycles=pivots.map(([x,y])=>{
    const c=new Map();
    add(c,nodes[x],nodes[y],1);
    for(let v=x;parent.get(v)>=0;v=parent.get(v))add(c,nodes[v],nodes[parent.get(v)],-1);
    for(let v=y;parent.get(v)>=0;v=parent.get(v))add(c,nodes[v],nodes[parent.get(v)],1);
    return c;
  });
  // Reduce modulo face boundaries starting at the root of the dual tree.
  function coordinates(chain,filling){
    const c=clone(chain);
    for(const [i,xy] of dual){
      if(!xy)continue;
      const [x,y]=xy,n=c.get(x)?.get(y);
      if(!n)continue;
      const f=faces[i];
      const sign=nodes[f[(f.indexOf(cut.triVertMap.get(x))+1)%f.length]]===y?-1:1;
      if(filling)filling.set(i,-n*sign);
      for(let j=0;j<f.length;j++)add(c,nodes[f[j]],nodes[f[(j+1)%f.length]],n*sign);
      check(!c.get(x)?.has(y));
    }
    const pair=pivots.map(([x,y])=>c.get(nodes[x])?.get(nodes[y])||0);
    pair.forEach((m,k)=>each(cycles[k],(a,b,n)=>add(c,a,b,-m*n)));
    check(c.size===0);
    return pair;
  }
  return {cycles,coordinates};
}
// The link of the crossed mesh edge is a triangulated 2-sphere. Verify
// that the level in this link is one circle. Each side is then a disk.
function patch({a,b,old,fresh,triangles},reverse){
  if(reverse)[old,fresh]=[fresh,old];
  const boundary=new Map(),sides=new Map(),graph=new Map(),links=new Map();
  for(const v of fresh)graph.set(key(a,b,v),[]);
  for(const tri of triangles){
    const mixed=[];
    for(let j=0;j<3;j++){
      const x=tri[j],y=tri[(j+1)%3],e=Math.min(x,y)*V+Math.max(x,y);
      sides.set(e,(sides.get(e)||0)+1);
      const z=tri[(j+2)%3];
      if(!links.has(z))links.set(z,new Map());
      const fan=links.get(z);
      for(const v of [x,y]){
        if(!fan.has(v))fan.set(v,[]);
        fan.get(v).push(v===x?y:x);
      }
      if(old.has(x)!==old.has(y))mixed.push(e);
      if(fresh.has(x)&&fresh.has(y)){
        const u=key(a,b,x),v=key(a,b,y);
        graph.get(u).push(v);graph.get(v).push(u);
      }
    }
    for(const e of mixed){
      if(!boundary.has(e))boundary.set(e,[]);
      boundary.get(e).push(mixed.find(i=>i!==e));
    }
  }
  check(old.size+fresh.size-sides.size+triangles.length===2);
  check([...sides.values()].every(n=>n===2)&&boundary.size>0);
  function tree(g){
    const parent=new Map([[g.keys().next().value,null]]);
    for(const v of parent.keys())for(const w of g.get(v))if(!parent.has(w))parent.set(w,v);
    check(parent.size===g.size);
    return [...parent].reverse();
  }
  // Two incident triangles per edge and one circular fan at each vertex.
  // Connectedness follows from one rim and connected signed sides.
  for(const fan of links.values())tree(fan);
  tree(boundary);
  const joins=tree(graph);
  const all=new Map([...links].map(([v,fan])=>[v,[...fan.keys()]]));
  tree(all);
  const removed=new Set(Array.from(old,v=>key(a,b,v)));
  // Contract the disappearing patch, keep the flow across its rim, then
  // reconnect through a tree in the new disk. A different tree changes the
  // representative only by boundaries in that disk.
  return function move(chain){
    const balance=new Map();
    for(const u of removed){
      const row=chain.get(u);if(!row)continue;
      for(const [v,n] of [...row]){
        add(chain,u,v,-n);
        if(removed.has(v))continue;
        const z=decode(v).find(k=>fresh.has(k));
        check(z!==undefined);
        const w=key(a,b,z);
        add(chain,w,v,n);balance.set(w,(balance.get(w)||0)+n);
      }
    }
    for(const [u,p] of joins){
      const n=balance.get(u)||0;
      if(p===null){check(!n);break}
      if(!n)continue;
      add(chain,p,u,n);balance.set(p,(balance.get(p)||0)+n);
    }
  };
}
function carry(r,initial){
  check(r.events.length===0);
  const reverse=!!r.original,base=r.original||r;
  const moves=base.patches.map(p=>patch(base.link(p),reverse));
  if(reverse)moves.reverse();
  const cycles=initial||basis(r.sliceAt(0)).cycles;
  function advance(pair,lo,hi){
    for(let i=lo;i<hi;i++)for(const c of pair)moves[i](c);
  }
  const dest=cycles.map(clone);
  advance(dest,0,moves.length);
  const end=basis(r.sliceAt(-r.step));
  // Each certificate is a signed 2-chain. Its boundary is the arrived
  // cycle minus its winding combination of the endpoint basis.
  const fillings=dest.map(()=>new Map());
  const columns=dest.map((chain,i)=>end.coordinates(chain,fillings[i]));
  check(dest.length===end.cycles.length);
  const M=columns.flatMap((_,i)=>columns.map(col=>col[i]));
  if(dest.length===2)check(Math.abs(det(M))===1);
  let pair=cycles.map(clone),cursor=0;
  function at(cut){
    // cut.px lives on the canonical strip, even in reverse.
    let i=0;
    while(i<base.edges.length&&base.edges[i]>cut.px)i++;
    if(reverse)i=moves.length-i;
    if(i<cursor){cursor=0;pair=cycles.map(clone)}
    advance(pair,cursor,i);cursor=i;
    return pair;
  }
  return {M,cycles,advance,dest,at,fillings,reference:end.cycles};
}
return {basis,carry,I,inv,mul,det,each,clone,add};
}
window.createTransport=create;
if(window.ATLAS_DATA)window.Transport=create(window.ATLAS_DATA);
})();
