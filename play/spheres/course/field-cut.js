// A plane in the same 3D coordinates used by the renderer and streamline tracer.
const FieldCut=(()=>{
  'use strict';
  const {dot,major,minor}=FieldMesh;
  const {PI,hypot,abs,sqrt,min,max}=Math;
  const axes={
    x:[[0,1,0],[0,0,1],[1,0,0]],
    y:[[0,0,1],[1,0,0],[0,1,0]],
    z:[[1,0,0],[0,1,0],[0,0,1]]
  };
  function section(m,h,basis,offset,flip){
    const [u,v,n]=basis;
    const extent=m.ring?major*hypot(n[0],n[1])+minor:h.end;
    const d=extent*offset,sign=flip?-1:1;
    const at=(x,y)=>u.map((e,i)=>x*e+y*v[i]+d*n[i]);
    const dist=p=>dot(p,n)-d;
    const project=p=>[dot(u,p),dot(v,p)];
    const radius=sqrt(max(0,h.end*h.end-d*d));
    const lines=[],samples=[],volume=m.dim>2;
    function take(x,y,skip=false){
      const p=at(x,y),a=h.sample(p);
      samples.push({x,y,p,dir:project(a),normal:dot(n,a),fourth:a[3],skip});
    }
    if(!m.ring){
      const angle=t=>[radius*Math.cos(t),radius*Math.sin(t)];
      for(let i=0;i<144;i++)lines.push([angle(i*PI/72),angle((i+1)*PI/72)]);
      if(volume){
        const step=h.end/(m.fine?7:6);
        for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
          if(hypot(i,j)*step<radius*.982)take(i*step,j*step,!!(i%2||j%2));
        }
      }else{
        const count=max(12,Math.round(36*radius));
        for(let j=0;j<count;j++)take(...angle(j*2*PI/count),!!(j%2));
      }
    }else{
      // Trace the zero of the smooth torus in plane coordinates. Solve each
      // crossing by bisection. A tilted plane can have multiple components.
      const value=([x,y])=>{
        const a=x*u[0]+y*v[0]+d*n[0],b=x*u[1]+y*v[1]+d*n[1],z=x*u[2]+y*v[2]+d*n[2];
        return (hypot(a,b)-major)**2+z*z-minor*minor;
      };
      function root(a,b,negative){
        for(let i=0;i<12;i++){
          const c=[(a[0]+b[0])/2,(a[1]+b[1])/2];
          if((value(c)<0)===negative)a=c;else b=c;
        }
        return a;
      }
      const size=120,coord=i=>2.02*(i/size-.5);
      let prev;
      for(let i=0;i<=size;i++){
        const row=Array.from({length:size+1},(_,j)=>[coord(i),coord(j)]);
        const neg=row.map(p=>value(p)<0);
        if(i)for(let j=0;j<size;j++){
          const mask=[prev.neg[j],neg[j],neg[j+1],prev.neg[j+1]];
          if(mask.every(v=>v===mask[0]))continue;
          const corners=[prev.row[j],row[j],row[j+1],prev.row[j+1]],points=[];
          for(let k=0;k<4;k++)if(mask[k]!==mask[(k+1)%4])points.push(root(corners[k],corners[(k+1)%4],mask[k]));
          if(points.length===4&&(value([coord(i-.5),coord(j+.5)])<0)!==mask[0])points.push(points.shift());
          for(let k=0;k<points.length;k+=2){
            const [x,y]=points[k];lines.push([points[k],points[k+1]]);
            if(!samples.some(a=>(a.x-x)**2+(a.y-y)**2<.15**2))take(x,y);
          }
        }
        prev={neg,row};
      }
    }
    const span=h.end*(volume?1.10:1.22);
    return {lines,samples,at,n,u,v,radius,span,d,dist,project,sign,volume,extent,h};
  }
  // Nearest intersection on the retained side. A volumetric cut can also
  // be painted in its interior. A surface has no material inside its rim.
  function pick(m,h,plane,origin,forward){
    const at=t=>origin.map((v,i)=>v+forward[i]*t);
    const z2=h.end*h.end-dot(origin,origin);if(z2<0)return null;
    let hi=sqrt(z2),lo=-hi;
    if(plane){
      const a=plane.sign*dot(plane.n,forward),b=plane.sign*plane.dist(origin);
      if(abs(a)<1e-10){if(b>1e-8)return null}
      else if(a>0)hi=min(hi,-b/a);
      else lo=max(lo,-b/a);
      if(lo>hi+1e-9)return null;
    }
    if(!m.ring){
      if(m.dim>2)return h.lift(at(hi),true);
      // The front may have been cut away, exposing the other side.
      return h.lift(at(hi<sqrt(z2)-1e-8?-sqrt(z2):hi));
    }
    for(let i=0;i<130&&hi>=lo-1e-7;i++){
      const p=at(hi),dist=abs(hypot(hypot(p[0],p[1])-major,p[2])-minor);
      if(dist<.00005)return h.lift(p);
      hi-=dist;
    }
    return null;
  }
  function plot(canvas,cut,empty,showFourth){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    const {radius,volume,lines,samples,h,span}=cut;
    const k=min(width,height)/(2*span),ratio=min(2,devicePixelRatio||1);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    const ctx=canvas.getContext('2d');
    ctx.setTransform(ratio,0,0,-ratio,width*ratio/2,height*ratio/2);
    ctx.lineCap=ctx.lineJoin='round';
    const disk=(x,y,r,color)=>{
      ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=color;ctx.fill();
    };
    function line(x,y,p,q,color,w){
      ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(p,q);ctx.stroke();
    }
    if(volume){
      disk(0,0,radius*k,'#123d4f');
      ctx.save();ctx.beginPath();ctx.arc(0,0,radius*k,0,2*PI);ctx.clip();
      const r=k*h.end;
      for(let i=-4;i<=4;i++){
        line(-r,i*r/4,r,i*r/4,'#aadbe82e',1);line(i*r/4,-r,i*r/4,r,'#aadbe82e',1);
      }
      ctx.restore();
    }
    ctx.beginPath();
    for(const [p,q] of lines){ctx.moveTo(k*p[0],k*p[1]);ctx.lineTo(k*q[0],k*q[1])}
    ctx.strokeStyle=volume?'#93dfee':'#87cbdd';ctx.lineWidth=volume?1.6:2.3;ctx.stroke();
    if(empty)return;
    const scale=max(1e-9,...samples.map(s=>hypot(...s.dir)));
    const normalScale=showFourth?max(1e-8,h.ws):max(1e-9,...samples.map(s=>abs(s.normal)));
    const sparse=k*h.end<108&&radius>.48*h.end;
    const len=min(26,k*h.end*(volume?.125:.14)*(sparse?1.75:1)),threshold=max(1e-9,scale*.02);
    for(const a of samples){
      if(sparse&&a.skip)continue;
      const x=a.x*k,y=a.y*k,[dx,dy]=a.dir,s=hypot(dx,dy),z=(showFourth?a.fourth:a.normal)/normalScale;
      if(s>threshold){
        const ux=dx/s,uy=dy/s,t=len*(.30+.70*s/scale),l=t*(volume?.18:.32);
        const ex=x+(t-l)*ux,ey=y+(t-l)*uy,b=min(5,t*.41);
        line(x-l*ux,y-l*uy,ex,ey,'#84f2d0',1.6);
        for(const sign of [-1,1])line(ex,ey,ex-b*(ux-.54*sign*uy),ey-b*(uy+.54*sign*ux),'#84f2d0',1.6);
      }
      if(abs(z)>.07){
        const r=(1.35+2.05*abs(z))*min(1,max(.73,k*h.end/125));
        disk(x,y,r+1,'#0a2636');
        if(z>0)disk(x,y,r,'#ffb164');
        else for(const d of [-1,1])line(x-r,y+d*r,x+r,y-d*r,'#d3b3ff',1.8);
      }
    }
  }
  return {section,pick,plot,axes};
})();
