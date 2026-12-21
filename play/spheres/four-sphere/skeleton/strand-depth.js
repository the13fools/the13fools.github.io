// Projected endpoints store screen x,y and depth increasing away from the eye.
// The first ray hit on a capsule may be on its shaft or either rounded end.
function strands(g,w,h,scale,bars,key){
 if(!(w>0&&h>0))return;
 const cache=g.strandCache||(g.strandCache={});
 if(!cache.layer||key===undefined||cache.key!==key){
   const layer=cache.layer||(cache.layer=document.createElement('canvas'));
   const k=2,W=Math.ceil(w*k),H=Math.ceil(h*k);
   if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H;cache.img=null};
   const ctx=layer.getContext('2d'),img=cache.img||(cache.img=ctx.createImageData(W,H));img.data.fill(0);
   if(!cache.depth||cache.depth.length!==W*H)cache.depth=new Float32Array(W*H);
   const depth=cache.depth.fill(Infinity);
   for(const [a,b,color,width] of bars){
     const R=k*width/2;
     const x0=k*a[0],y0=k*a[1],x1=k*b[0],y1=k*b[1];
     const dx=x1-x0,dy=y1-y0,dz=(b[2]-a[2])*scale*k;
     const len=dx*dx+dy*dy, rgb=color.slice(1).match(/../g).map(v=>parseInt(v,16));
     const xmin=Math.max(0,Math.floor(Math.min(x0,x1)-R-1)),xmax=Math.min(W,Math.ceil(Math.max(x0,x1)+R+1));
     const ymin=Math.max(0,Math.floor(Math.min(y0,y1)-R-1)),ymax=Math.min(H,Math.ceil(Math.max(y0,y1)+R+1));
     for(let y=ymin;y<ymax;y++)for(let x=xmin;x<xmax;x++){
       const u=x+.5-x0,v=y+.5-y0;
       const t=len?(u*dx+v*dy)/len:0;
       const off=Math.max(0,u*u+v*v-t*t*len);
       if(off>R*R)continue;
       const f=len?Math.min(1,Math.max(0,t-dz*Math.sqrt((R*R-off)/(len*(len+dz*dz))))):+(dz<0);
       const nx=u-dx*f,ny=v-dy*f,h2=R*R-nx*nx-ny*ny;
       if(h2<0)continue;
       const nz=Math.sqrt(h2),z=a[2]*scale*k+f*dz-nz,id=y*W+x;
       if(z>=depth[id])continue;
       depth[id]=z;
       const light=.59+.42*nz/R-.12*(nx+ny)/R;
       for(let c=0;c<3;c++)img.data[4*id+c]=rgb[c]*light;
       img.data[4*id+3]=rgb[3]??255;
     }
   }
   ctx.putImageData(img,0,0);cache.key=key;
 }
 g.drawImage(cache.layer,0,0,w,h);
}
