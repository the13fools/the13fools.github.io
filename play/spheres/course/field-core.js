// Real 1-cochains on closed meshes. The display chart never enters the solve.
const FieldMesh=(()=>{
  'use strict';
  const {sqrt,sin,cos,PI,hypot,abs,max,min}=Math;
  const dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0);
  const mul=(a,c)=>a.map(x=>x*c);
  const minus=(a,b)=>a.map((x,k)=>x-b[k]);
  const unit=a=>mul(a,1/(hypot(...a)||1));
  const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const zero=n=>new Float64Array(n);
  function oct(level){
    const p=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    let c=list(8,i=>[i&1,2+(i>>1&1),4+(i>>2)]);
    for(let j=0;j<level;j++){
      const seen=new Map();
      function mid(i,k){
        const key=min(i,k)*100000+max(i,k);
        if(!seen.has(key))seen.set(key,p.push(unit(p[i].map((v,a)=>v+p[k][a])))-1);
        return seen.get(key);
      }
      c=c.flatMap(([a,b,d])=>{
        const x=mid(a,b),y=mid(b,d),z=mid(d,a);
        return [[a,x,z],[b,y,x],[d,z,y],[x,y,z]];
      });
    }
    return {p,c};
  }
  // n steps along each octahedron edge, sharing the four equator seams
  // and the quadrant boundaries by signed integer coordinates.
  function refined(n){
    const p=[],c=[],idx=new Map();
    for(let octant=0;octant<8;octant++){
      const id=(i,j)=>{
        const a=[i,j,n-i-j].map((x,k)=>(octant>>k)&1?-x:x),key=a.join(',');
        if(!idx.has(key))idx.set(key,p.push(unit(a))-1);
        return idx.get(key);
      };
      for(let i=0;i<n;i++)for(let j=0;i+j<n;j++){
        const x=id(i+1,j),y=id(i,j+1);
        c.push([id(i,j),x,y]);
        if(i+j+1<n)c.push([x,y,id(i+1,j+1)]);
      }
    }
    return {p,c};
  }
  const major=.695,minor=.305;
  function torus(nu,nv){
    const p=[],c=[],uv=[];
    const id=(i,j)=>(i%nu)*nv+j%nv;
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const u=2*PI*i/nu,v=2*PI*j/nv,r=major+minor*cos(v);
      p.push([r*cos(u),r*sin(u),minor*sin(v)]);uv.push([i,j]);
      const a=id(i,j),b=id(i+1,j),d=id(i,j+1),q=id(i+1,j+1);
      if((i+j)%2)c.push([a,b,d],[b,q,d]);else c.push([a,b,q],[a,q,d]);
    }
    return {p,c,uv,nu,nv};
  }
  // Order each prism by the global vertex numbers so neighbors cut its walls alike.
  function suspend(base,n){
    const width=base.p.length,p=[],c=[],degree=base.p[0].length;
    const south=p.push([...list(degree,()=>0),-1])-1;
    for(let k=1;k<n;k++){
      const t=k*PI/n;
      for(const x of base.p)p.push([...mul(x,sin(t)),-cos(t)]);
    }
    const north=p.push([...list(degree,()=>0),1])-1;
    const at=(k,i)=>k===0?south:k===n?north:1+(k-1)*width+i;
    for(const face of base.c){
      const order=face.slice().sort((a,b)=>a-b);
      let below=order.map(i=>at(1,i));
      c.push([south,...below]);
      for(let k=2;k<n;k++){
        const above=order.map(i=>at(k,i));
        for(let j=0;j<order.length;j++)c.push([...below.slice(0,j+1),...above.slice(j)]);
        below=above;
      }
      c.push([...below,north]);
    }
    return {p,c,n,at};
  }
  function solve(A,b){
    const a=A.map((r,i)=>[...r,b[i]]),n=b.length;
    for(let j=0;j<n;j++){
      let r=j;
      for(let i=j+1;i<n;i++)if(abs(a[i][j])>abs(a[r][j]))r=i;
      [a[r],a[j]]=[a[j],a[r]];
      const d=a[j][j];
      if(abs(d)<1e-12)throw Error('Singular chart');
      for(let k=j;k<=n;k++)a[j][k]/=d;
      for(let i=0;i<n;i++)if(i!==j){
        const t=a[i][j];
        for(let k=j;k<=n;k++)a[i][k]-=t*a[j][k];
      }
    }
    return a.map(r=>r[n]);
  }
  function create(kind,fine=false){
    const dim=kind==='s4'?4:kind==='s3'?3:2,ring=kind==='torus';
    const nu=fine?48:36,nv=fine?24:16;
    const base=ring?torus(nu,nv):fine?refined(dim===2?12:dim===3?6:5):oct(dim===2?3:2);
    const space=dim>2?suspend(base,10):null;
    const mesh=dim===4?suspend(space,8):space||base;
    const {p,c}=mesh,N=p.length,mapping=new Map(),a=[],b=[];
    for(const cell of c)for(let j=1;j<cell.length;j++)for(let k=0;k<j;k++){
      const x=min(cell[j],cell[k]),y=max(cell[j],cell[k]),key=x*N+y;
      if(!mapping.has(key)){mapping.set(key,a.length);a.push(x);b.push(y)}
    }
    const E=a.length,ds=Uint32Array.from(a),dt=Uint32Array.from(b);
    const edge=(f,s,t)=>s<t?f[mapping.get(s*N+t)]:-f[mapping.get(t*N+s)];
    const delta=list(E,i=>minus(p[b[i]],p[a[i]]));
    const mid=list(E,i=>p[a[i]].map((v,j)=>v+delta[i][j]/2));
    function d(f){
      const r=zero(E);
      for(let i=0;i<E;i++)r[i]=f[dt[i]]-f[ds[i]];
      return r;
    }
    function adj(v){
      const r=zero(N);
      for(let i=0;i<E;i++){r[ds[i]]-=v[i];r[dt[i]]+=v[i]}
      return r;
    }
    function energy(v){let s=0;for(let x of v)s+=x*x;return s}
    // Conjugate gradients on the mean-zero right-hand side of the graph Laplacian.
    function exact(v){
      const r=adj(v),u=zero(N),z=zero(N);
      // Constants span the nullspace. Remove roundoff in this direction,
      // especially when the input is already balanced at every vertex.
      function center(x){
        let sum=0;
        for(let i=0;i<N;i++)sum+=x[i];
        for(let i=0;i<N;i++)x[i]-=sum/N;
      }
      center(r);
      const g=r.slice();
      let rr=energy(r),limit=max(rr*1e-20,energy(v)*1e-24);
      for(let step=0;rr>limit&&step<400;step++){
        z.fill(0);
        for(let i=0;i<E;i++){
          const x=ds[i],y=dt[i],t=g[x]-g[y];z[x]+=t;z[y]-=t;
        }
        let gz=0;
        for(let j=0;j<N;j++)gz+=g[j]*z[j];
        if(gz<=0)break;
        const alpha=rr/gz;
        for(let j=0;j<N;j++){u[j]+=alpha*g[j];r[j]-=alpha*z[j]}
        center(r);
        let next=0;
        for(let j=0;j<N;j++)next+=r[j]*r[j];
        for(let j=0;j<N;j++)g[j]=r[j]+next/rr*g[j];
        rr=next;
      }
      return d(u);
    }
    // Alternating diagonals make both unwrapped coordinate increments balanced.
    const periods=ring?[nu,nv].map((n,k)=>Float64Array.from(a,(s,i)=>{
      const x=base.uv[b[i]][k]-base.uv[s][k];return (x-n*Math.round(x/n))*2*PI/n;
    })):[];
    function split(all){
      const ex=exact(all),ha=zero(E);
      for(const t of periods){
        const coeff=dot(t,all)/energy(t);
        for(let i=0;i<E;i++)ha[i]+=coeff*t[i];
      }
      const co=all.map((x,i)=>x-ex[i]-ha[i]);
      const fields={all,ex,co,ha},power={};
      for(const [k,v] of Object.entries(fields))power[k]=energy(v);
      return {fields,power};
    }
    function preset(key){
      const gradient=d(p.map(x=>x[1]*.62+x[2]*.18));
      const turn=(i,j)=>Float64Array.from(a,(s,k)=>p[s][i]*p[b[k]][j]-p[s][j]*p[b[k]][i]);
      const rot=turn(0,1),other=dim>2?turn(2,3):zero(E);
      const swirl=rot.map((x,i)=>x+other[i]*.84);
      if(key==='pull')return gradient;
      if(key==='blank')return zero(E);
      if(key==='long')return mul(periods[0],.68);
      if(key==='short')return mul(periods[1],.30);
      if(key==='through')return turn(0,4);
      if(key==='spin')return split(swirl).fields.co;
      if(ring)return gradient.map((x,i)=>x+.51*periods[0][i]+.42*rot[i]);
      if(dim===4){
        const tilt=turn(0,4);
        return swirl.map((x,i)=>x+.65*tilt[i]+.47*gradient[i]);
      }
      return swirl.map((x,i)=>x+gradient[i]*(dim===3?.45:1));
    }
    function paint(v,x,dir,radius,erase){
      const cutoff=radius*radius;
      for(let i=0;i<E;i++){
        let q=0,y=0;
        for(let j=0;j<=dim;j++){q+=(mid[i][j]-x[j])**2;y+=dir[j]*delta[i][j]}
        if(q<cutoff){
          const h=1-q/cutoff,w=h*h*(3-2*h);
          v[i]=v[i]*(1-w)+(erase?0:y*w);
        }
      }
    }
    function normal(x){
      if(!ring)return x;
      const r=hypot(x[0],x[1]);
      return unit([x[0]*(1-major/r),x[1]*(1-major/r),x[2]]);
    }
    // Cache the inverse local least-squares matrices. The normal equations
    // depend on the mesh only, even while the user is repainting the field.
    const normals=p.map(normal);
    let inverses;
    function prepare(){
      const l=dim+1,M=normals.map(n=>n.map(y=>mul(n,y)));
      for(let i=0;i<E;i++)for(let k=0;k<2;k++){
        const j=k?a[i]:b[i],n=normals[j],q=dot(n,delta[i]),e=delta[i].map((x,h)=>x-q*n[h]);
        for(let h=0;h<l;h++)for(let t=0;t<l;t++)M[j][h][t]+=e[h]*e[t];
      }
      // Pseudoinverse restricted to the tangent space.
      const I=list(l,j=>list(l,i=>+(i===j)));
      return M.map((A,i)=>I.map((row,j)=>solve(A,minus(row,mul(normals[i],normals[i][j])))));
    }
    function arrows(v){
      if(!inverses)inverses=prepare();
      const R=list(N,()=>Array(dim+1).fill(0));
      for(let i=0;i<E;i++){
        const u=R[ds[i]],w=R[dt[i]],e=delta[i];
        for(let h=0;h<=dim;h++){
          const x=v[i]*e[h];u[h]+=x;w[h]+=x;
        }
      }
      return R.map((r,i)=>inverses[i].map(x=>dot(x,r)));
    }
    // dω integrates to the edge sum. Reconstruct the constant two-form in
    // an oriented orthonormal chart of a chosen Euclidean 4-simplex.
    function curvature(v,id){
      const cells=c[id],origin=p[cells[0]],U=cells.slice(1).map(i=>minus(p[i],origin)),basis=[];
      for(const e of U){
        let x=e;
        for(const b of basis)x=minus(x,mul(b,dot(x,b)));
        basis.push(unit(x));
      }
      // Outward normal first. Only the sign of the determinant matters.
      const m=[origin,...basis].map(x=>x.slice());let sign=1;
      for(let k=0;k<5;k++){
        let i=k;
        for(let j=k+1;j<5;j++)if(abs(m[j][k])>abs(m[i][k]))i=j;
        if(k!==i){[m[k],m[i]]=[m[i],m[k]];sign*=-1}
        sign*=Math.sign(m[k][k]);
        for(let j=k+1;j<5;j++){
          const f=m[j][k]/m[k][k];
          for(let h=k;h<5;h++)m[j][h]-=f*m[k][h];
        }
      }
      basis[3]=mul(basis[3],sign);
      const axes=U.map(u=>basis.map(x=>dot(x,u)));
      const pairs=[[0,1],[0,2],[0,3],[2,3],[3,1],[1,2]];
      const A=pairs.map(([i,j])=>pairs.map(([s,t])=>axes[i][s]*axes[j][t]-axes[i][t]*axes[j][s]));
      const flux=pairs.map(([i,j])=>{
        const [a,b,d]=[cells[0],cells[i+1],cells[j+1]];
        return 2*(edge(v,a,b)+edge(v,b,d)+edge(v,d,a));
      });
      const f=solve(A,flux),pm=s=>list(3,i=>(f[i]+s*f[i+3])/sqrt(2));
      return {f,plus:pm(1),minus:pm(-1),flux,A};
    }
    function testLoop(v,tube=false){
      const route=ring?(tube?list(nv,j=>nv*(3*nu/4)+j):list(nu,i=>i*nv)):
        list(N,i=>i).filter(i=>p[i][2]===0).sort((a,b)=>Math.atan2(p[a][1],p[a][0])-Math.atan2(p[b][1],p[b][0]));
      const sum=ids=>ids.reduce((s,i,k)=>s+edge(v,i,ids[(k+1)%ids.length]),0);
      const largest=max(...c.map(f=>abs(sum(f))));
      return {path:route.map(i=>p[i]),total:sum(route),largest};
    }
    return {kind,fine,dim,ring,base,space,mesh,p,c,ds,dt,N,E,split,preset,arrows,normal,paint,periods,curvature,testLoop,d,adj,edge,energy};
  }
  return {create,unit,mul,dot,list,major,minor,minus};
})();
if(typeof module!=='undefined')module.exports=FieldMesh;
