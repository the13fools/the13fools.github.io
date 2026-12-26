// Orthographic CPU rasterizer. Test each pixel against depth, including the
// outline of each cut polygon. No dependence on WebGL or polygon sort order.
(function(){
'use strict';
const clampRange=(a,b,x)=>Math.min(b,Math.max(a,x));
const clamp=x=>Math.max(0,Math.min(x,1));
const ease=x=>(x=clamp(x),x*x*(3-2*x));
const gold=[244,174,73],red=[255,108,86],mint=[65,220,200],blue=[152,156,255];
const palette=[red,mint,blue,[240,145,210]];
function camera(canvas,kind) {
  const overview=kind==='model';
  const ctx=canvas.getContext('2d');
  let w,h,depth,frame;
  const cam={yaw:overview?-.24:-.18,tilt:overview ? .70 : -2.61,zoom:1};
  const initial={...cam};
  cam.reset=()=>Object.assign(cam,initial);
  cam.begin=(moving,diam,origin)=>{
    const dpr=moving?1.12:Math.min(2.5,Math.max(2,devicePixelRatio));
    const W=Math.round(canvas.clientWidth*dpr),H=Math.round(canvas.clientHeight*dpr);
    if(w!==W||h!==H){
      canvas.width=w=W;canvas.height=h=H;
      frame=ctx.createImageData(w,h);depth=new Float32Array(w*h);
    }else frame.data.fill(0);
    depth.fill(-Infinity);
    const buf=frame.data, ca=Math.cos(cam.yaw),sa=Math.sin(cam.yaw),cb=Math.cos(cam.tilt),sb=Math.sin(cam.tilt);
    const scale=cam.zoom*Math.min(w/diam[0],h/diam[1]);
    function vertex(x,y,z){
      x-=origin[0];y-=origin[1];z-=origin[2];
      const v=x*sa+y*ca;
      return [w*.5+scale*(x*ca-y*sa),h*.5-scale*(v*cb-z*sb),v*sb+z*cb];
    }
    function shade(nx,ny,nz,rgb,ink=1){
      const dot=nx*sa+ny*ca, u=nx*ca-ny*sa,v=dot*cb-nz*sb,b=dot*sb+nz*cb;
      return lit(u,v,b,rgb,ink);
    }
    function lit(x,y,z,rgb,ink){
      const inv=(z<0?-1:1)/(Math.hypot(x,y,z)||1);x*=inv;y*=inv;z*=inv;
      const key=Math.max(0,.78*z+.49*y-.39*x);
      const back=Math.max(0,-.55*y+.8*x+.18*z);
      const shine=Math.pow(Math.max(0,.91*z+.34*y-.23*x),30)*83;
      const rim=30*(1-z)**3;
      const l=(.32+.76*key+.21*back)*ink;
      return [rgb[0]*l+shine+rim*.5,rgb[1]*l+shine+rim+back*12,rgb[2]*l+shine+rim*1.6+back*24];
    }
    function triangle(a,b,c,A,B,C,mask=0){
      const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1];
      const det=bx*cy-cx*by;
      if(Math.abs(det)<1e-7)return;
      const lo=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),hi=Math.min(w-1,Math.max(a[0],b[0],c[0]));
      const end=Math.min(h-1,Math.max(a[1],b[1],c[1]));
      const line=.52*dpr/Math.abs(det);
      const edgeAB=mask&1?line*Math.hypot(bx,by):0;
      const edgeBC=mask&2?line*Math.hypot(bx-cx,by-cy):0;
      const edgeCA=mask&4?line*Math.hypot(cx,cy):0;
      for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));y<=end;y++){
        let p=((lo-a[0])*cy-(y-a[1])*cx)/det,q=((y-a[1])*bx-(lo-a[0])*by)/det;
        for(let x=lo;x<=hi;x++,p+=cy/det,q-=by/det){
          const r=1-p-q;
          if(p< -1e-7||q< -1e-7||r< -1e-7)continue;
          const k=y*w+x,z=r*a[2]+p*b[2]+q*c[2];
          if(z<depth[k])continue;
          depth[k]=z;
          const f=mask&&(q<edgeAB||r<edgeBC||p<edgeCA) ? .4 : 1;
          const j=k*4;
          buf[j]=f*(r*A[0]+p*B[0]+q*C[0]);buf[j+1]=f*(r*A[1]+p*B[1]+q*C[1]);
          buf[j+2]=f*(r*A[2]+p*B[2]+q*C[2]);buf[j+3]=255;
        }
      }
    }
    function finish(point){
      ctx.putImageData(frame,0,0);
      if(!point)return;
      const [x,y]=vertex(...point);
      ctx.save();ctx.translate(x,y);ctx.scale(dpr,dpr);
      ctx.beginPath();ctx.arc(0,0,11,0,2*Math.PI);
      ctx.lineWidth=4;ctx.strokeStyle='#071522b0';ctx.stroke();
      ctx.lineWidth=1.5;ctx.strokeStyle='#fff9e2';ctx.stroke();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,2,0,2*Math.PI);ctx.fill();
      ctx.restore();
    }
    return {vertex,shade,lit,triangle,finish,scale};
  };
  return cam;
}

function mesh(cam,cut,ev,local,moving,wire,groups){
  const {vx,vy,vz,comps,polyVerts,activeCells,polyRoleRank}=cut;
  const colors=comps.map((comp,i)=>{
    if(!i)return [110,176,201];
    return palette[groups[i].slot];
  });
  let radius=0;
  if(local)for(let i=0;i<polyVerts.length;i++)if(ev.cells.has(activeCells[i])){
    for(const v of polyVerts[i])radius=Math.max(radius,Math.hypot(vx[v]-ev.xyz[0],vy[v]-ev.xyz[1],vz[v]-ev.xyz[2]));
  }
  const span=Math.max(.16,2.16*radius);
  // One projection for the entire atlas, including shared endpoint cuts.
  const bound=[vx,vy,vz].map(q=>[Math.min(...q),Math.max(...q)]);
  const center=bound.map(([a,b])=>(a+b)/2);
  const width=Math.max(...bound.map(([a,b])=>b-a),.01);
  const render=cam.begin(moving,local?[span,span]:[width*1.24,width*1.14],local?ev.xyz:center);
  const pts=vx.map((x,i)=>render.vertex(x,vy[i],vz[i]));
  let count=0;
  for(let i=0;i<polyVerts.length;i++){
    const involved=ev?.cells.has(activeCells[i]);
    if(involved)count++;
    if(!involved&&local)continue;
    const face=polyVerts[i],a=pts[face[0]],b=pts[face[1]],c=pts[face[2]];
    const rank=polyRoleRank[i],color=involved&&!rank?gold:colors[rank];
    const bx=(b[0]-a[0])/render.scale,by=(a[1]-b[1])/render.scale,bz=b[2]-a[2];
    const cx=(c[0]-a[0])/render.scale,cy=(a[1]-c[1])/render.scale,cz=c[2]-a[2];
    const l=render.lit(by*cz-bz*cy,bz*cx-bx*cz,bx*cy-by*cx,color,1);
    for(let j=2;j<face.length;j++)
      render.triangle(a,pts[face[j-1]],pts[face[j]],l,l,l,wire?(2|(j===2?1:0)|(j===face.length-1?4:0)):0);
  }
  render.finish(ev?.xyz);
  return count;
}

// A double of a perforated planar region. H=0 is the rim. Holes pass
// through radius zero together if the PL crossing has multiplicity two.
const smoothMax=(a,b,k)=>Math.max(a,b)+Math.max(0,k-Math.abs(a-b))**2/(4*k);
function diagram(t,route){
  if(route.original)return diagram(route.end-t,route.original);
  const k=clampRange(0,route.end-1,Math.floor(t));
  const g=k?route.events[k-1].after[0].g:route.startGenus;
  let base=g,more=0,p=0;
  const e=route.events[Math.round(t)-1];
  if(e){
    const change=e.after[0].g-e.before[0].g;
    base=Math.min(e.before[0].g,e.after[0].g);
    more=Math.abs(change);
    p=(t-e.index)*Math.sign(change);
  }
  const stride=1.57,half=(base-1+more*ease((p+.46)/.42))*stride*.5;
  const R=1.18,A=.4,K=.155;
  const outer=Math.sqrt(R*R+K/(4*A)),reach=A*outer,rad2=reach**2-K/4;
  const balls=[];
  for(const obj of route.branches){
    const age=t-obj.start,remaining=obj.end-t;
    if((obj.source?age<=-.45:age<=0)||(obj.target?remaining<=-.45:remaining<=0))continue;
    const dist=Math.min(obj.source?age:1,obj.target?remaining:1);
    const blend=ease((dist+.45)/.38);
    const size=(obj.source?1:ease(age/.47))*(obj.target?1:ease(remaining/.54))*blend;
    const projection=outer+reach+(dist<0 ? .75 : .44)*Math.tanh(2.6*dist);
    let a=[-.12,Math.PI-.23,.66,Math.PI+.57][obj.slot];
    const peer=[obj.source,obj.target].find(v=>v&&v!=='main');
    if(peer){
      // In five strips a small piece branches off another small piece.
      // Place both on the same side and bring the two rims into contact.
      const d=2*reach+.42*Math.tanh(4*dist);
      const da=2*Math.asin(d/(2*(outer+reach+.44*Math.tanh(2.6))));
      a=peer.slot===0?-.12+da:Math.PI+(peer.slot===3 ? .57-da:-.23+da);
    }
    const d=peer?outer+reach+.44*Math.tanh(2.6):projection;
    const side=Math.sign(Math.cos(a)),x=side*half+d*Math.cos(a),y=d*Math.sin(a);
    let hole=-.3;
    for(const q of obj.genus){
      const z=q.g ? .036 : -.3;
      if(q.at===obj.start)hole=z;
      else if(Math.abs(t-q.at)<=.48)hole=clampRange(-.3,.036,(t-q.at)*(q.g?1:-1)*.66);
      else if(t>q.at)hole=z;
    }
    if(obj.target==='main')hole=Math.min(hole,remaining*.8);
    const small=obj.start<0&&obj.slot===1;
    const radiusFactor=small ? .55+.45*(obj.target?ease(2-remaining*2):0):1;
    balls.push({x,y,rr:rad2*size*radiusFactor,hole,rgb:palette[obj.slot],blend});
  }
  function field(x,y,tint){
    let value=A*(R*R-Math.max(0,Math.abs(x)-half)**2-y*y);
    for(let j=0;j<base+more;j++){
      const rr=j<base ? .53**2 : clampRange(-1,.53**2,p*1.03);
      const inside=(x+half-j*stride)**2+y*y-rr;
      value=-smoothMax(-value,-inside,.30);
    }
    if(tint){tint[0]=gold[0];tint[1]=gold[1];tint[2]=gold[2]}
    for(const b of balls){
      const rad=(x-b.x)**2+(y-b.y)**2;
      const v=b.hole<=-.29?b.rr-rad:-smoothMax(rad-b.rr,b.hole-rad,.064);
      if(tint){
        const mix=b.blend*ease(.5+(v-value)/(2*K));
        for(let i=0;i<3;i++)tint[i]+=(b.rgb[i]-tint[i])*mix;
      }
      value=smoothMax(value,v,K);
    }
    return value;
  }
  return {field,half,balls};
}
function model(cam,t,moving,route){
  const {field,half,balls}=diagram(t,route);
  const span=5.32+half*1.78;
  const r=cam.begin(moving,[span,3.49+half*.90],[.06,0,0]);
  const dx=moving ? .048 : .028, nx=Math.ceil((half+2.65)/dx),ny=Math.ceil((balls.some(b=>Math.abs(b.y)>.8)?1.86:1.33)/dx);
  const stride=2*nx+1, values=new Float64Array(stride*(2*ny+1));
  const nodes=new Array(values.length),tint=[0,0,0];
  function node(x,y,z){
    const dh=.00025;
    const u=field(x-dh,y)-field(x+dh,y),v=field(x,y-dh)-field(x,y+dh);
    field(x,y,tint);
    const ink=.96+.04*Math.abs(z);
    return [r.vertex(x,y,z),r.vertex(x,y,-z),r.shade(u,v,4*dh*z,tint,ink),r.shade(u,v,-4*dh*z,tint,ink)];
  }
  for(let j=-ny,i=0;j<=ny;j++)for(let k=-nx;k<=nx;k++,i++){
    const x=k*dx,y=j*dx,h=values[i]=field(x,y);
    if(h>=0)nodes[i]=node(x,y,Math.sqrt(h));
  }
  function face(a,b,c){
    for(let k=0;k<2;k++)r.triangle(a[k],b[k],c[k],a[k+2],b[k+2],c[k+2]);
  }
  // Clip each grid triangle to H >= 0, joining the two sheets at its rim.
  function edge(a,b){
    const f=values[a]/(values[a]-values[b]);
    const x=a%stride+(b%stride-a%stride)*f-nx;
    const y=Math.floor(a/stride)+(Math.floor(b/stride)-Math.floor(a/stride))*f-ny;
    return node(x*dx,y*dx,0);
  }
  function clip(a,b,c){
    const A=nodes[a],B=nodes[b],C=nodes[c];
    if(A&&B&&C)return face(A,B,C);
    if(!A&&!B&&!C)return;
    if(!A){if(B)return clip(b,c,a);return clip(c,a,b)}
    if(!B&&!C)return face(A,edge(a,b),edge(a,c));
    if(!B)return clip(c,a,b);
    const p=edge(b,c),q=edge(a,c);
    face(A,B,p);face(A,p,q);
  }
  for(let j=0;j<2*ny;j++)for(let k=0,i=j*stride;k<2*nx;k++,i++){
    clip(i,i+1,i+stride);clip(i+stride+1,i+stride,i+1);
  }
  r.finish();
}
window.Draw={camera,mesh,model,diagram,palette};
})();
