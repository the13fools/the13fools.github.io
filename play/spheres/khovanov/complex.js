// Closed braid combinatorics, shared by the renderer and the chain complex.
// Lane zero is innermost. Positive generators pass the inner strand over.
const links = {
  trefoil: {name:'Trefoil', lanes:2, word:[1,1,1]},
  hopf: {name:'Hopf link', lanes:2, word:[1,1]},
  unknot: {name:'Unknot', lanes:1, word:[]},
  unlink: {name:'Unlink', lanes:2, word:[]},
  curl: {name:'Unknot with a twist', lanes:2, word:[1]},
  eight: {name:'Figure-eight', lanes:3, word:[1,-2,1,-2]},
  torus: {name:'Solomon’s link', lanes:2, word:[1,1,1,1]},
  cinquefoil: {name:'Cinquefoil', lanes:2, word:[1,1,1,1,1]}
};
function resolve(link,bits){
  const {lanes,word}=link, n=word.length;
  // Each port is the midpoint between adjacent crossings. Pair ports
  // within each crossing region, then walk the resulting 2-regular graph.
  const arcs=[], incident=Array.from({length:Math.max(1,n)*lanes},()=>[]);
  for(let k=0;k<Math.max(1,n);k++){
    const a=Math.abs(word[k])-1, sign=Math.sign(word[k]);
    const l=k*lanes, r=n?(k+1)%n*lanes:0;
    function arc(from,to,type,side){
      const e={from,to,type,k,side,sign};
      incident[from].push(e);incident[to].push(e);arcs.push(e);
    }
    for(let t=0;t<lanes;t++){
      if(t!==a && t!==a+1) arc(l+t,r+t,'lane',t);
    }
    if(!n)continue;
    if(bits===null){
      arc(l+a,r+a+1,'cross',-1);
      arc(l+a+1,r+a,'cross',1);
    }else if((bits[k]==='0')===(sign===1)){
      arc(l+a,r+a,'parallel',-1);
      arc(l+a+1,r+a+1,'parallel',1);
    }else{
      arc(l+a,l+a+1,'cap',-1);
      arc(r+a,r+a+1,'cap',1);
    }
  }
  const owner=[],loops=[];
  for(const e of arcs){
    if(e.used)continue;
    let p=e.from;
    const loop=[];
    for(;;){
      const edge=incident[p].find(x=>!x.used);
      if(!edge)break;
      edge.used=true;
      owner[p]=loops.length;
      loop.push({edge,reverse:edge.from!==p});
      p=edge.from===p?edge.to:edge.from;
    }
    loops.push(loop);
  }
  return {bits,loops,owner,arcs,c:loops.length};
}
function edgeMap(link,s,t,k){
  const a=Math.abs(link.word[k])-1, left=k*link.lanes+a;
  const right=(k+1)%link.word.length*link.lanes+a;
  const ports=[left,left+1,right,right+1];
  const touched=r=>[...new Set(ports.map(p=>r.owner[p]))];
  const src=touched(s), dst=touched(t);
  const merge=src.length===2;
  const sign=s.bits.slice(0,k).split('1').length%2?1:-1;
  const unchanged=t.loops.map((_,j)=>s.owner[t.owner.indexOf(j)]);
  function apply(mask){
    // A set bit means X, an unset bit means 1 in A = F[X]/(X²).
    let m=0;
    unchanged.forEach((i,j)=>{
      if(!dst.includes(j) && (mask>>i&1))m|=1<<j;
    });
    const count=src.reduce((sum,i)=>sum+(mask>>i&1),0);
    if(merge)return count===2?[]:[m|(count<<dst[0])];
    const x=1<<dst[0], y=1<<dst[1];
    return count?[m|x|y]:[m|x,m|y];
  }
  return {s,t,k,merge,sign,apply};
}
function complex(link,mod2){
  const n=link.word.length, neg=link.word.filter(x=>x<0).length;
  const groups=new Map(), states=[], byBits=new Map(), edges=[];
  const get=(i,j)=>groups.get(i+','+j);
  for(let v=0;v<2**n;v++){
    const bits=n?v.toString(2).padStart(n,'0'):'';
    const s=resolve(link,bits);
    states.push(s);byBits.set(bits,s);
    const h=bits.split('1').length-1;
    s.h=h;s.i=h-neg;s.gens=[];s.edges=[];
    for(let m=0;m<2**s.c;m++){
      const i=s.i,j=h+n-3*neg+s.c-2*(m.toString(2).split('1').length-1);
      if(!get(i,j)) groups.set(i+','+j,{i,j,gens:[],image:[],cycles:[],reps:[]});
      const g=get(i,j), b={s,m,g,index:g.gens.length,out:[]};
      s.gens.push(b);g.gens.push(b);
    }
  }
  for(const s of states)for(let k=0;k<n;k++){
    if(s.bits[k]==='1')continue;
    const t=byBits.get(s.bits.slice(0,k)+'1'+s.bits.slice(k+1));
    const edge=edgeMap(link,s,t,k);
    s.edges.push(edge);edges.push(edge);
    for(const b of s.gens)for(const m of edge.apply(b.m)){
      const dest=t.gens[m];
      if(dest.g.j!==b.g.j)throw Error('Differential changed quantum degree');
      b.out.push({dest,coeff:mod2?1:edge.sign});
    }
  }
  // Eliminate columns separately in each bidegree. Record changes of
  // basis so a zero column gives an actual cycle. Over Q we keep integer
  // multiples using fraction-free elimination for these small examples.
  function insert(pivots,v,w){
    for(let j=0;j<v.length;j++){
      if(!v[j])continue;
      const p=pivots[j];
      if(!p){pivots[j]={v,w};return true}
      const a=p.v[j],b=v[j];
      function reduce(x,y){
        for(let z=0;z<x.length;z++){
          x[z]=mod2?x[z]^y[z]:a*x[z]-b*y[z];
          if(!Number.isSafeInteger(x[z]))throw Error('Matrix coefficient overflow');
        }
      }
      reduce(v,p.v);
      if(w)reduce(w,p.w);
    }
    return false;
  }
  for(const g of groups.values()){
    const target=get(g.i+1,g.j);
    const basis=[];
    for(const gen of g.gens){
      const column=Array(target?.gens.length||0).fill(0);
      for(const {dest,coeff} of gen.out)column[dest.index]=coeff;
      const w=Array(g.gens.length).fill(0);w[gen.index]=1;
      if(insert(basis,column.slice(),w))target.image.push(column);
      else g.cycles.push(w);
    }
  }
  let rank=0;
  for(const g of groups.values()){
    const pivots=[];
    for(const v of g.image)insert(pivots,v.slice());
    for(const v of g.cycles)if(insert(pivots,v.slice()))g.reps.push(v);
    g.dim=g.reps.length;rank+=g.dim;
  }
  return {states,byBits,groups,get,rank,neg,edges,n,original:resolve(link,null)};
}
if(typeof module!=='undefined')module.exports={links,complex};
