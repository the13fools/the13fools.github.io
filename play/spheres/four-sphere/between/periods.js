// Pull back two integer 1-cocycles by a simplicial approximation to the
// inclusion of the cut. Each polygon vertex goes to the first vertex of
// its supporting triangle in the mesh. Pair their wedge with the fiber.
function classes(D){
  const N=D.labels.length,co=new Map(),zero=[0,0];
  for(const [i,j,a,b] of D.cocycles){
    co.set(N*i+j,[a,b]);co.set(N*j+i,[-a,-b]);
  }
  const orient=Int8Array.from(atob(D.orient),c=>c.charCodeAt(0));
  const tri=v=>[Math.floor(v/(N*N)),Math.floor(v/N)%N,v%N];
  const edge=(a,b)=>co.get(a*N+b)||zero;
  function area([i,j,k]){
    const [x,y]=D.xy[i],[X,Y]=D.xy[j],[u,v]=D.xy[k];
    return (X-x)*(v-y)-(Y-y)*(u-x);
  }
  function period(cycle){
    let p=0,q=0;
    for(const [u,row] of cycle)for(const [v,n]of row)if(u<v){
      const [a,b]=edge(tri(u)[0],tri(v)[0]);
      p+=a*n;q+=b*n;
    }
    return [p,q];
  }
  function measure(r,s){
    const vertices=Array.from(s.triVertMap.keys(),tri);
    const counts=s.comps.map(()=>0),signs=[];
    for(const [i,f] of s.polyVerts.entries()){
      const T=vertices[f[0]],t=T.slice();
      // Add in order the two new barycentric coordinates seen on the
      // outgoing and incoming polygon edges. This gives its orientation
      // relative to the ordered 4-simplex and the oriented base plane.
      for(const w of [f[1],f.at(-1)])t.push(vertices[w].find(v=>!T.includes(v)));
      let sign=orient[r.cellIds[s.activeCells[i]]]*Math.sign(area(T));
      for(let a=0;a<5;a++)for(let b=0;b<a;b++)if(t[b]>t[a])sign*=-1;
      signs.push(sign);
      const root=T[0];
      for(let j=2;j<f.length;j++){
        const [a,b]=edge(root,vertices[f[j-1]][0]),[c,d]=edge(root,vertices[f[j]][0]);
        counts[s.polyRoleRank[i]]+=sign*(a*d-b*c);
      }
    }
    return {counts:counts.map(v=>v/2),signs};
  }
  return {measure,period};
}
window.classes=classes;
