// Integral, inhomogeneous bar chains. A map [m,p,q] means x ↦ mx + pa + qb.
function buildBridge(){
 const a=[1,1,0],b=[1,0,1],mul=([m,p,q],[n,r,s])=>[m*n,p+m*r,q+m*s];
 const single=(...x)=>[[1,...x]],times=(k,X)=>X.map(([m,...x])=>[k*m,...x]);
 const plus=(...x)=>x.flat(),minus=X=>times(-1,X);
 const P=(n,X)=>X.map(([k,...xs])=>[k,...xs.map(([m,p,q])=>[m,n*p,n*q])]);
 const H=(n,X)=>X.flatMap(([k,...xs])=>xs.concat([null]).map((_,i)=>
   [i%2?k:-k,...P(n,single(...xs.slice(0,i)))[0].slice(1),[n,0,0],...xs.slice(i)]));
 // Signed shuffle, used only for commuting translations.
 function cross(X,Y){
   const terms=[];
   function rec(k,x,y,z){
     if(!x.length||!y.length){terms.push([k,...z,...x,...y]);return}
     rec(k,x.slice(1),y,z.concat([x[0]]));
     rec(x.length%2?-k:k,x,y.slice(1),z.concat([y[0]]));
   }
   for(const [i,...x] of X)for(const [j,...y] of Y)rec(i*j,x,y,[]);
   return terms;
 }
 const A=single(a),B=single(b),sigma=cross(A,B);
 const L=(n,x)=>Array.from({length:n-1},(_,i)=>[1,x,P(i+1,single(x))[0][1]]);
 const grid=n=>plus(cross(L(n,a),P(n,B)),times(-n,cross(A,L(n,b))));
 const F=n=>plus(H(n,sigma),grid(n));
 function K(x){
   return [[1,1,1,2],[1,1,1,4],[-1,1,2,3],[-1,1,1,3]].map(([k,...p])=>[k,...p.map(i=>P(i,single(x))[0][1])]);
 }
 const pieces=[
   H(2,H(3,sigma)),H(2,grid(3)),minus(H(3,grid(2))),
   cross(K(a),P(6,B)),times(6,cross(A,K(b))),
   times(2,cross(L(3,a),P(3,L(2,b)))),times(-3,cross(L(2,a),P(2,L(3,b))))
 ];
 const key=xs=>xs.join(',');
 function boundary(X){
   return X.flatMap(([k,...xs])=>Array.from({length:xs.length+1},(_,i)=>{
     const v=xs.slice();
     if(i===0)v.shift();else if(i===xs.length)v.pop();else v.splice(i-1,2,mul(xs[i-1],xs[i]));
     return [i%2?-k:k,...v];
   }));
 }
 function same(X,Y){
   const m=new Map();
   for(const [k,...xs] of plus(X,minus(Y)))m.set(key(xs),(m.get(key(xs))||0)+k);
   return [...m.values()].every(v=>v===0);
 }
 function check(ok,what){if(!ok)throw Error('Chain check failed: '+what)}
 // Use the two fillings literally from the preceding page.
 const old=affineFilling();
 const filling=(i,j)=>old.combine(i,j).cells.map(({x,y,z,sign})=>[sign,x,y,z]);
 const start=filling(2,5),end=filling(-1,-3);
 const W=pieces.flat();
 check(same(F(2),filling(0,-1))&&same(F(3),filling(1,0)),'original chains');
 check(same(boundary(start),sigma)&&same(boundary(end),sigma),'both fillings');
 for(const x of [a,b])check(same(boundary(K(x)),plus(times(2,L(3,x)),P(3,L(2,x)),times(-3,L(2,x)),minus(P(2,L(3,x))))),'edge correction');
 check(same(boundary(W),plus(start,minus(end))),'four-dimensional boundary');
 const cells=pieces.flatMap((block,part)=>block.flatMap(([k,...xs])=>
   Array.from({length:Math.abs(k)},()=>({part,term:[Math.sign(k),...xs]}))));
 return {cells,boundary,start,end,sigma,same,check,key};
}

// Subtract the boundary of one oriented simplex at a time. Entries in the
// frontier retain their source, including multiplicity, until actually used.
function sweepBridge(m,seed=1){
 const {cells,boundary,start,end,sigma,same,check}=m;
 const steps=[],items=[],live=new Map();
 const id=(k,x)=>k+':'+x.join(',');
 function add(term,born,facet){
   const [k,...x]=term,tag=id(k,x),list=live.get(tag)||[];
   const item={term,born,facet,dies:null,index:items.length};
   list.push(item);items.push(item);live.set(tag,list);return item;
 }
 for(const term of start)add(term,0,null);
 const remaining=cells.map(({part,term},number)=>({part,term,number,faces:boundary([term]).map(([k,...x],i)=>({key:id(k,x),out:[-k,...x],i}))}));
 const current=()=>[...live.values()].flat().map(o=>o.term);
 const rng=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 while(remaining.length){
   let best=-Infinity,index=-1;
   for(let j=0;j<remaining.length;j++){
     const {faces}=remaining[j];let score=0;
     for(let i=0;i<5;i++){
       const list=live.get(faces[i].key);if(!list?.length)continue;
       let repeats=0;for(let l=0;l<i;l++)if(faces[l].key===faces[i].key)repeats++;
       if(list.length>repeats)score++;
     }
     const merit=(score===0||score===5?-10:score)+rng();
     if(merit>best){index=j;best=merit}
   }
   const cell=remaining.splice(index,1)[0],n=steps.length+1,I=[],J=[];
   for(const f of cell.faces){
     const item=live.get(f.key)?.pop();
     if(item){item.dies=n;item.removedBy=f.i;I.push(f.i);f.index=item.index}
     else J.push(f.i);
   }
   for(const i of J){
     const f=cell.faces[i];f.index=add(f.out,n,i).index;
   }
   steps.push({...cell,I,J,total:current().length});
 }
 check(same(current(),end),'movie endpoint');
 return {steps,items};
}

// Preserve even the cancelling pairs in the stated expression for C′.
// Undo selected pairings late in the sweep, without changing any signed sum.
function movie(m){
 const {steps,items}=sweepBridge(m);
 const {check,boundary,same,sigma}=m;
 const need=new Map();
 function count(t,k){const key=t.join(',');need.set(key,(need.get(key)||0)+k)}
 m.end.forEach(t=>count(t,1));
 for(const item of items)if(!item.dies)count(item.term,-1);
 for(let n=steps.length;n>0;n--){
   const s=steps[n-1];
   for(const i of [...s.I]){
     const f=s.faces[i],old=items[f.index];
     if(s.I.length<2||!(need.get(old.term.join(','))>0&&need.get(f.out.join(','))>0))continue;
     count(old.term,-1);count(f.out,-1);old.dies=null;delete old.removedBy;
     f.index=items.length;items.push({term:f.out,born:n,facet:i,dies:null,index:items.length});
     s.I.splice(s.I.indexOf(i),1);s.J.push(i);
   }
 }
 check([...need.values()].every(v=>!v),'literal endpoint');
 const active=new Set(m.start.map((_,i)=>i));
 const frames=[Array.from(active)];
 for(const [i,s] of steps.entries()){
   const bd=boundary([s.term]);
   check(s.I.length>0&&s.I.length<5,'nonempty sides');
   for(const f of s.faces){
     const item=items[f.index],incoming=s.I.includes(f.i);
     const [k,...xs]=bd[f.i];
     check(item.term.join(',')===[incoming?k:-k,...xs].join(','),'orientation');
     if(incoming)check(active.delete(f.index),'present input');
     else{check(!active.has(f.index),'fresh output');active.add(f.index)}
   }
   frames.push([...active]);s.total=active.size;
   check(same(boundary([...active].map(k=>items[k].term)),sigma),'torus at step '+(i+1));
 }
 check([...active].map(k=>items[k].term.join(',')).sort().join(';')===m.end.map(t=>t.join(',')).sort().join(';'),'endpoint terms');
 return {steps,items,frames};
}
