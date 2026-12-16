// Intersect each 4-simplex directly with (v,w)=(a,b). A polygon vertex
// lies on a triangular face. Solve the 2x2 barycentric system there.
function section(D,frame,a,b){
  function unpack(encoded,T){
    return new T(Uint8Array.from(atob(encoded),v=>v.charCodeAt(0)).buffer);
  }
  const f=D.frames[frame];
  const P=f.points??=Float64Array.from(unpack(f.X,Int16Array),x=>D.scale*x);
  const source=D.pent?D:SHELL4;
  const T=source.cells??=unpack(source.pent,source===SHELL4?Int32Array:Uint16Array);
  // Resolve a plane passing exactly through a grid face consistently.
  a+=1.39e-6;b+=2.17e-6;
  const coords=[],edges=[],offsets=[];
  const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
  const sub=(u,v)=>[u[0]-v[0],u[1]-v[1],u[2]-v[2]];
  const L=new Int32Array(5);
  for(let s=0;s<T.length;s+=5){
    let mask=0;
    for(let i=0;i<5;i++){
      const j=L[i]=5*T[s+i];
      mask|=(P[j+3]>a?1:2)|(P[j+4]>b?4:8);
    }
    if(mask!==15)continue;
    const q=[];
    for(let i=0;i<3;i++)for(let j=i+1;j<4;j++)for(let k=j+1;k<5;k++){
      const x=L[i],y=L[j],z=L[k];
      const u=P[y+3]-P[x+3],v=P[y+4]-P[x+4],r=P[z+3]-P[x+3],t=P[z+4]-P[x+4];
      const det=u*t-v*r;
      if(Math.abs(det)<1e-15)continue;
      const h=a-P[x+3],g=b-P[x+4],m=(h*t-r*g)/det,n=(u*g-v*h)/det;
      if(m<0||n<0||m+n>1)continue;
      q.push([0,1,2].map(d=>(1-m-n)*P[x+d]+m*P[y+d]+n*P[z+d]));
    }
    if(q.length<3)continue;
    const center=[0,1,2].map(i=>q.reduce((sum,p)=>sum+p[i],0)/q.length);
    const U=sub(q[0],center);
    let N=[0,0,0];
    for(const p of q){
      const normal=cross(U,sub(p,center));
      if(dot(normal,normal)>dot(N,N))N=normal;
    }
    const norm=Math.hypot(...N);
    if(norm<1e-16)continue;
    const V=cross(N.map(x=>x/norm),U);
    const angle=p=>Math.atan2(dot(sub(p,center),V),dot(sub(p,center),U));
    q.sort((p,r)=>angle(p)-angle(r));
    for(let i=2;i<q.length;i++){
      for(const p of [q[0],q[i-1],q[i]]){
        coords.push(...p);
        offsets.push(Math.hypot(...p,a,b)/f.r-1);
      }
      edges.push(1,0,0,0,1,0,0,0,1);
    }
  }
  return {coords,edges,offsets};
}
if(typeof module!=='undefined')module.exports=section;
