// Smooth display interpolation on a triangle surface or a polar 3-ball chart.
const FieldChart=(()=>{
  'use strict';
  const {sqrt,PI,cos,sin,max,min,abs,hypot,atan2}=Math;
  const {list,dot,mul,minus,unit,major,minor}=FieldMesh;
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  const mix=(a,b,w)=>a.map((x,i)=>x+w*(b[i]-x));
  const wrap=x=>x-Math.floor(x);
  function create(m){
    const {dim,ring,base,mesh,space}=m,volume=dim>2;
    // A radial ray hits one triangle. Its three barycentric weights
    // are proportional to its scalar products with these rows.
    const table=ring?null:base.c.map(face=>{
      const u=face.map(i=>base.p[i]);
      const rows=u.map((p,i)=>cross(u[(i+1)%3],u[(i+2)%3]));
      return {face,rows:rows.map((r,j)=>mul(r,1/dot(r,u[j])))};
    });
    const bins=list(8,()=>[]);
    if(table)for(const t of table){
      const a=t.face.map(i=>base.p[i]);
      bins[list(3,k=>+(a[0][k]+a[1][k]+a[2][k]<0)<<k).reduce((s,b)=>s+b,0)].push(t);
    }
    const quick=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    function locate(x){
      if(ring){
        const [a,b,c]=x,{nu,nv}=base;
        const u=wrap(atan2(b,a)/(2*PI))*nu,v=wrap(atan2(c,hypot(a,b)-major)/(2*PI))*nv;
        const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
        const id=(k,h)=>(k%nu)*nv+h%nv;
        return [[id(i,j),id(i+1,j),id(i,j+1),id(i+1,j+1)],[(1-s)*(1-t),s*(1-t),(1-s)*t,s*t]];
      }
      const bin=bins[+(x[0]<0)+2*(x[1]<0)+4*(x[2]<0)];
      for(const {face,rows} of bin){
        const a=quick(rows[0],x);if(a<-1e-8)continue;
        const b=quick(rows[1],x);if(b<-1e-8)continue;
        const c=quick(rows[2],x);if(c<-1e-8)continue;
        const s=a+b+c;return [face,[a/s,b/s,c/s]];
      }
      throw Error('Outside sphere');
    }
    function fit(p){
      if(volume)return p;
      if(!ring)return unit(p);
      const [a,b,c]=p,r=hypot(a,b),q=hypot(r-major,c),s=(major+minor*(r-major)/q)/r;
      return [a*s,b*s,c*minor/q];
    }
    function chart(v,depth,slice){
      const theta=(slice||4)*PI/8,st=sin(theta),ct=cos(theta),end=volume?depth/9:1;
      const id=(k,i)=>dim===4?mesh.at(slice,space.at(k,i)):volume?space.at(k,i):i;
      const points=[],layers=[];
      const nr=volume?9:0;
      for(let k=0;k<=nr;k++){
        const t=k*PI/10,r=k/9,cth=cos(t),sth=sin(t);
        layers.push(base.p.map((u,i)=>{
          const a=v[id(k,i)];
          if(!volume){points.push({x:u,v:a});return [...a,0]}
          const w=dim===4?st*a[4]+ct*dot(a.slice(0,4),m.p[id(k,i)].slice(0,4))/st:0;
          const h=dim===4?a.slice(0,4).map((y,j)=>(y-ct*w*m.p[id(k,i)][j]/st)/st):a;
          const f=h.slice(0,3),z=dot(f,u),along=cth*z+sth*h[3];
          const draw=k===0?mul(f,10/(9*PI)):u.map((y,j)=>y*along*10/(9*PI)+(f[j]-z*y)*r/sth);
          if(k<=depth&&(k>0||i===0))points.push({x:mul(u,r),v:draw,w});
          return [...draw,w];
        }));
      }
      function sample(x){
        const r=hypot(...x);
        if(volume&&r<1e-8)return layers[0][0];
        const [ids,weights]=locate(x),y=[0,0,0,0];
        const t=volume?min(9,r*9):0,k=Math.floor(t),h=t-k;
        for(let j=0;j<ids.length;j++){
          const a=layers[k][ids[j]],b=h?layers[k+1][ids[j]]:a;
          for(let d=0;d<4;d++)y[d]+=weights[j]*(a[d]+h*(b[d]-a[d]));
        }
        if(!volume){
          const n=m.normal(x),q=quick(y,n);
          for(let d=0;d<3;d++)y[d]-=q*n[d];
        }
        return y;
      }
      function lift(x,inside=false){
        if(!volume)return fit(x);
        const t=(inside?min(depth,hypot(...x)*9):depth)*PI/10,y=[...mul(unit(x),sin(t)),-cos(t)];
        return dim===4?[...mul(y,st),-ct]:y;
      }
      const speed=p=>hypot(...p.v);
      const speeds=points.map(speed).sort((a,b)=>a-b);
      const floor=max(1e-14,v.reduce((r,x)=>max(r,hypot(...x)),0)*1e-8);
      const scale=max(floor,speeds[Math.floor(.93*speeds.length)]||speeds.at(-1));
      const ws=max(...points.map(p=>abs(p.w||0)));
      const still=speeds.at(-1)<floor;
      return {sample,lift,points,end,scale,ws,depth,slice,st,still,crossing:still&&ws>floor};
    }
    // Follow the component tangent to the selected S³, never advect the
    // section itself. Fade the trails rather than joining unrelated endpoints.
    function trails(h){
      const result=[],n=m.fine?(volume?110:ring?158:138):(volume?88:ring?124:104);
      const step=volume?.021:.024;
      function follow(start,sign){
        const out=[];let x=start;
        for(let j=0;j<34;j++){
          if(volume&&hypot(...x)>h.end)break;
          const a=h.sample(x),speed=hypot(a[0],a[1],a[2]);
          if(speed<h.scale*.037)break;
          const dl=sign*step*min(1,speed/h.scale*2);
          out.push({x,w:a[3],speed});
          const mid=fit(x.map((y,i)=>y+.5*dl*a[i]/speed));
          const b=h.sample(mid),d=hypot(b[0],b[1],b[2]);
          if(d<.02*h.scale||quick(a,b)<0)break;
          x=fit(x.map((y,i)=>y+dl*b[i]/d));
        }
        return out;
      }
      for(let i=0;i<n;i++){
        const u=i*2.39996323,z=1-2*(i+.5)/n,r=sqrt(1-z*z);
        let p=[r*cos(u),r*sin(u),z];
        if(ring){
          const v=2*PI*i/n,d=major+minor*cos(v);
          p=[d*cos(u),d*sin(u),minor*sin(v)];
        }else if(volume)p=mul(p,h.end*(.25+.72*sqrt(wrap(i*.354953))));
        const left=follow(p,-1),right=follow(p,1);
        const seq=left.reverse().concat(right.slice(1));
        if(seq.length>4)result.push({seq,at:left.length-1});
      }
      return result;
    }
    return {chart,fit,volume,trails,locate};
  }
  return {create};
})();
