// A vector in an oriented 4-cell chart is a quaternion [real,i,j,k].
// A spin element is a pair [L,R], acting by x -> L x conjugate(R).
const FourMesh=(()=>{
  'use strict';
  const {sqrt,acos,atan2,cos,sin,hypot,PI}=Math;
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const scale=(a,s)=>a.map(x=>x*s);
  const add=(a,b)=>a.map((x,i)=>x+b[i]);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const unit=a=>scale(a,1/hypot(...a));
  const real=[1,0,0,0],axis=[1,0,0];
  const conj=([a,b,c,d])=>[a,-b,-c,-d];
  const neg=q=>scale(q,-1);
  function mul([a,b,c,d],[w,x,y,z]){
    return [a*w-b*x-c*y-d*z,a*x+b*w+c*z-d*y,a*y-b*z+c*w+d*x,a*z+b*y-c*x+d*w];
  }
  const angle=q=>atan2(hypot(...q.slice(1)),q[0]);
  const exp=(u,t)=>[cos(t),...scale(u,sin(t))];
  const power=(q,t)=>exp(hypot(...q.slice(1))<1e-12?axis:unit(q.slice(1)),angle(q)*t);
  const identity=()=>[real.slice(),real.slice()];
  const inverse=p=>p.map(conj);
  const compose=(p,q)=>p.map((a,i)=>unit(mul(a,q[i])));
  const action=([l,r],q)=>mul(mul(l,q),conj(r));
  const product=list=>list.reduce((p,q)=>compose(q,p),identity());
  const other=(id,k)=>id^(1<<k);
  const odd=id=>{let b=0;for(;id;id>>=1)b^=id&1;return b;};

  // Five unit normals, each with dot product -1/4 against the others.
  // The corresponding unit-edge vertices are sqrt(2/5) times these.
  // ABC lies parallel to span(1,i). The normals E and D span (j,k).
  const E=[0,0,1,0],D=[0,0,-.25,sqrt(15)/4];
  const foot=scale(add(D,E),-1/3);
  const normals=[0,1,2].map(i=>{
    const a=i*2*PI/3;
    return add(foot,scale([cos(a),sin(a),0,0],sqrt(5/6)));
  }).concat([D,E]);
  const vertex=(id,k)=>{
    const p=scale(normals[k],sqrt(2/5));
    if(odd(id))p[0]*=-1;
    return p;
  };
  // In folded coordinates the face map is the reflection -n conjugate(x) n.
  // Reflect the real coordinate in odd cells to get oriented charts.
  // A link sign counts earlier minus signs. Its product around every
  // square is -1, selecting the small-deficit lift at every triangle.
  function link(id,k) {
    const n=normals[k],t=odd(id)?[n,conj(n)]:[conj(n),n];
    return odd(id&((1<<k)-1))?t.map(neg):t;
  }
  const triangles=[];
  for(let i=4;i>=1;i--)for(let j=i-1;j>=0;j--){
    const label=[...'ABCDE'].filter((_,k)=>k!==i&&k!==j).join('');
    triangles.push({label,i,j});
  }
  function loop(start=0,label='ABC',reverse=false) {
    const {i,j}=triangles.find(t=>t.label===label);
    const order=reverse?[j,i,j,i]:[i,j,i,j];
    let id=start;
    const path=order.map(k=>{
      const step={id,k,to:other(id,k),pair:link(id,k)};
      id=step.to;
      return step;
    });
    const pair=product(path.map(s=>s.pair));
    const sector=acos(-dot(normals[i],normals[j]));
    return {start,label,path,pair,sector,gap:2*PI-4*sector};
  }
  function create(){
    const frames=Array.from({length:32},identity);
    const faces=[];
    for(let id=0;id<32;id++)for(let k=0;k<5;k++)if(other(id,k)>id)
      faces.push({id,k,to:other(id,k),pair:link(id,k)});
    function crossing(s) {
      return compose(inverse(frames[s.to]),compose(s.pair,frames[s.id]));
    }
    function match(s){frames[s.to]=compose(s.pair,frames[s.id]);}
    function turn(id,side,axis,t){
      // Replace a frame instead of mutating earlier slider snapshots.
      const f=frames[id].slice();
      f[side]=unit(mul(f[side],exp(axis,t)));
      frames[id]=f;
    }
    function mix(seed){
      function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
      for(let i=0;i<32;i++)frames[i]=[0,1].map(()=>exp(unit([rnd()-.5,rnd()-.5,rnd()-.5]),PI*rnd()));
    }
    // 1 - tr(U)/4 = 1 - Re(L) Re(R). Body angular gradients
    // follow by differentiating exp(-b) U exp(a) in each factor.
    function cost(force){
      let e=0;
      for(const s of faces){
        const u=crossing(s);
        e+=1-u[0][0]*u[1][0];
        if(force)for(const side of [0,1]){
          const g=scale(u[side].slice(1),u[1-side][0]);
          force[s.id][side]=sub(force[s.id][side],g);
          force[s.to][side]=add(force[s.to][side],g);
        }
      }
      return e;
    }
    function step(){
      const force=frames.map(()=>[[0,0,0],[0,0,0]]);
      cost(force);
      force.forEach((f,id)=>f.forEach((g,side)=>{
        const m=hypot(...g);
        if(m>1e-12)turn(id,side,scale(g,1/m),.14*m);
      }));
    }
    mix(82);
    return {frames,faces,crossing,match,turn,mix,cost,step};
  }
  return {create,link,vertex,loop,triangles,other,identity,conj,neg,mul,angle,power,action,product,compose,inverse,exp,sub,add,dot,unit,scale};
})();
