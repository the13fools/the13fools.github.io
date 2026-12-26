// Run with Node. On the original filling, compare the discriminant against all
// grid steps and recompute a finer loop. For the local map, sample onto three
// independent four-dimensional grids with the SAME vertex IDs at the seam.
'use strict';
const assert=require('node:assert/strict');
const base='../play/spheres/four-sphere/between/';
global.window=global;
require(base+'atlas-data.js');
require(base+'critical-data.js');
function engine(){
  for(const s of ['slice','transport']){
    const path=require.resolve(base+s+'.js');delete require.cache[path];require(path);
  }
}
function verify(ps,expected){
  let chain,t,n=0,first;
  for(const [i,p] of ps.entries()){
    const r=Atlas.line(p,ps[(i+1)%ps.length]);
    assert.deepEqual(r.sliceAt(0).comps.map(c=>c.g),[1]);
    assert.equal(r.events.length,0);
    t=Transport.carry(r,chain);chain=t.dest;
    first??=t.cycles;
    n+=r.edges.length;
  }
  assert.deepEqual(first,t.reference);
  assert.deepEqual(t.M.map(x=>x||0),expected);
  console.log(n,'link crossings, return',t.M);
}
engine();
let count=0;
for(const [i,row] of Atlas.neighbors.entries())for(const j of row)if(j>i){
  const [x,y]=Atlas.dots[i].map(x=>x*13000000);
  const [X,Y]=Atlas.dots[j].map(x=>x*13000000);
  const predicted=CRITICAL.filter(([a,b])=>{
    const [u,v]=ATLAS_DATA.xy[a],[s,t]=ATLAS_DATA.xy[b];
    const L=(u-x)*(Y-y)-(v-y)*(X-x),R=(s-x)*(Y-y)-(t-y)*(X-x);
    const U=(x-u)*(t-v)-(y-v)*(s-u),V=(X-u)*(t-v)-(Y-v)*(s-u);
    return (L>0)!==(R>0)&&(U>0)!==(V>0);
  });
  assert.equal(predicted.length,ATLAS_DATA.counts[i][row.indexOf(j)]);
  count+=predicted.length;
}
assert.equal(count,966);
verify([[.2651,.1011],[.2921,.0741],[.4232,.2001],[.3962,.2271]],Transport.I);
const point=[.35132924,.15724019];
assert.deepEqual(Atlas.line(point,[.352,.157]).sliceAt(0).comps.map(c=>c.g),[2]);

// A periodic angle and three ordinary transverse coordinates. No reflection
// in the gluing. Lift intensities to [.2,1] and add a reproducible generic
// perturbation to avoid collinear projected faces at the cutoff. The outer
// boundary maps inside radius .204, disjoint from each path below.
function trial(M,rad){
 const N=16;
  const D={xy:[],z:[],labels:[],dots:[]},C=[];
  const m=M+1,h=m**3;
  function id(i,j,k,l){return (i%N)*h+j*m*m+k*m+l}
  function perm(p,t){if(!t.length)return [p];return t.flatMap(i=>perm([...p,i],t.filter(x=>x!==i)))}
  const perms=perm([],[0,1,2,3]);
  let seed=6345;function rand(){seed=Math.imul(1664525,seed)+1013904223|0;return seed/2147483648}
  for(let i=0;i<N;i++)for(let j=0;j<m;j++)for(let k=0;k<m;k++)for(let l=0;l<m;l++){
   const a=2*Math.PI*i/N,v=[i,j,k,l],x=j*4/M-2,y=k*4/M-2,z=l*4/M-2;
   const b=y*Math.cos(a/2)+z*Math.sin(a/2),c=-y*Math.sin(a/2)+z*Math.cos(a/2);
   const d=(Math.hypot(x,b)-1)**2+c*c;
   const f=.2+.8*(d<.64?Math.exp(-d/(.64-d)):0);
   D.xy.push([Math.cos(a)*f+.002*rand(),Math.sin(a)*f+.002*rand()].map(x=>Math.round(1e8*x)));
   D.z.push([x,y,z].map(u=>u*10000));D.labels.push(D.labels.length);
   if(j===M||k===M||l===M)continue;
   for(const p of perms){
    const w=v.slice(),cell=[id(...w)];
    for(const u of p){w[u]++;cell.push(id(...w))}
    C.push(...cell.sort((a,b)=>a-b));
   }
  }
  D.packed=Buffer.from(Uint16Array.from(C).buffer).toString('base64');
  assert(m**3*N<65536);
  global.ATLAS_DATA=D;engine();
  const ps=Array.from({length:N},(_,i)=>{
    const a=(i+.43)*2*Math.PI/N;
    return [Math.cos(a)*rad,Math.sin(a)*rad];
  });
  console.log('Grid',N,'x',M,'x',M,'x',M);
  verify(ps,[-1,0,0,-1]);
  if(M===8)verify([...ps,...ps],Transport.I);
}
trial(8,.62);trial(10,.60);trial(12,.62);
