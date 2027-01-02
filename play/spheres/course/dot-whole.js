// A depth-tested drawing of every shared face of the moving wave.
// Run the same drawing code on the live canvas and the film canvas.
const DotWhole=(()=>{
  'use strict';
  const M=typeof module!=='undefined'?require('./dot-mesh.js'):DotMesh;
  const {PI,cos,sin,abs,min,max,sqrt,floor,ceil}=Math;
  const rad=PI/180;

  // Express each point in the camera basis of the two open charts.
  // z is restored by the fold. For fixed fold the two changes of view
  // are ordinary orthogonal rotations in disjoint coordinate planes.
  function projection(n,view){
    const shape=M.foldFrame(view.fold,.86);
    const z=view.spinZ*rad,w=n===4?view.spinW*rad:0;
    const cz=cos(z),sz=sin(z),cw=cos(w),sw=sin(w),v=sqrt(1-.35**2);
    const turn=M.camera(view.orbitCamera);
    function rotate(p){
      const x=-p.x,y=v*p.y-.35*p.d,d=-v*p.d-.35*p.y;
      const [a,b]=shape.profile(x,p.z,0);
      return [cz*a-sz*b,cw*y-sw*p.w,d,sz*a+cz*b,sw*y+cw*p.w];
    }
    // A second camera replaces the first visible axis with its hidden
    // partner. It looks along the old first axis, a quarter-turn away.
    function screen(r,side,second=false){
      const [x,y,d]=turn([second?-r[3]:r[0],r[1],r[2]]);
      return [x+side*shape.gap,y,d];
    }
    return {rotate,screen,gap:shape.gap};
  }

  function geometry(model,now,view){
    const frame=M.seamFrame(now),project=projection(model.n,view);
    const pieces=[],pins=[],sample=new Map(),rim=new Set();
    const point=p=>{
      if(!sample.has(p))sample.set(p,project.rotate(model.n===4?p.q:M.spherical(p.q)));
      if(!p.sign)rim.add(sample.get(p));
      return sample.get(p);
    };
    const steps=now.length>64?2:now.length>16?3:5;
    // Each edge is curved once, then shared, including across the seam.
    const curves=new Map();
    function edge(a,b){
      const key=p=>p.i*now.length+p.j;
      if(key(a)>key(b))return edge(b,a).slice().reverse();
      const k=key(a)*now.length*now.length+key(b);
      if(!curves.has(k)){
        const pts=[point(a)];
        for(let j=1;j<steps;j++)pts.push(project.rotate(M.spherical(a.q,b.q,j/steps)));
        pts.push(point(b));curves.set(k,pts);
        if(!a.sign&&!b.sign)for(const p of pts)rim.add(p);
      }
      return curves.get(k);
    }
    function face(poly,side,cap,id){
      if(poly.length<3)return;
      // Tetrahedra are affine cells. Keep their barycentric cuts flat:
      // normalizing the insides of individual faces independently would
      // make neighboring tetrahedra overlap near the silhouette.
      if(model.n===4){
        const loop=poly.map(point);
        const center=loop[0].map((_,k)=>loop.reduce((sum,p)=>sum+p[k],0)/loop.length);
        pieces.push({loop,center,side,cap,id});
        return;
      }
      const loop=[];
      for(let j=0;j<poly.length;j++){
        const pts=edge(poly[j],poly[(j+1)%poly.length]);
        for(let k=0;k<pts.length-1;k++)loop.push(pts[k]);
      }
      const q={x:0,d:0,y:0,z:0,w:0};
      for(const p of poly)for(const k of ['x','d','y','z','w'])q[k]+=p.q[k];
      pieces.push({loop,center:project.rotate(M.spherical(q)),side,cap,id});
    }
    const joined=view.fold===1;
    for(const [i,ids] of model.mesh.faces.entries()){
      const tri=ids.map(j=>frame.vertices[j]);
      for(const side of [-1,1]){
        if(!tri.some(a=>side*a.sign<0)&&tri.some(a=>a.sign))continue;
        face(frame.clip(tri,side),side,false,i+1);
      }
    }
    // Open tetrahedra also have exposed triangular or quadrilateral ends.
    // At closure these become internal, and both extra copies go away.
    if(model.n===4&&!joined){
      for(const [i,cell] of model.mesh.cells.entries()){
        const cut=frame.split(cell);
        if(cut.split)for(const side of [-1,1])face(cut.border,side,true,i+1+model.mesh.faces.length);
      }
    }
    for(const p of frame.vertices)for(const side of [-1,1]){
      if(p.sign*side<=0&&!(joined&&!p.sign&&side>0))pins.push({id:p.i,r:point(p),side});
    }
    return {pieces,pins,project,rim};
  }

  // The moving wave lies in P.q = cos(theta), P the rotated launch point.
  // At W = h its first four coordinates have fixed component along
  // P[0..3]. Remove just that component. The three quaternionic partners
  // of its unit vector give continuous orthonormal axes in the cut.
  // Thus lengths in the cut survive, even when the old camera was edge on.
  function section(model,now,view){
    const project=projection(4,{...view,fold:1});
    const P=project.rotate(model.start),L=Math.hypot(...P.slice(0,4));
    const parallel=L<1e-10;
    const [a,b,c,d]=parallel?[1,0,0,0]:P.slice(0,4).map(x=>x/L);
    const axes=[[-b,a,-d,c],[-c,d,a,-b],[-d,-c,b,a]];
    const turn=M.camera(view.orbitCamera);
    function coords(r){
      return [...turn(axes.map(v=>M.dot(v,r))),r[4]];
    }
    const dots=now.map(p=>coords(project.rotate(p)));
    const h=view.followCut?dots[view.dotIndex][3]:view.cutHeight;
    const low=min(...dots.map(q=>q[3])),high=max(...dots.map(q=>q[3]));
    const collapsed=now.every(p=>p.x===now[0].x&&p.d===now[0].d&&p.y===now[0].y&&p.z===now[0].z&&p.w===now[0].w);
    const all=high-low<1e-10&&abs(h-low)<1e-10;
    const cut=all||parallel?{points:[],origins:[],cells:[]}:
      M.cutPolygons({points:dots,cells:model.mesh.cells},h);
    if(all&&collapsed)cut.points.push(dots[0].slice(0,3));
    const kind=all&&!collapsed?'coincident':cut.cells.length?'surface':
      cut.points.length>1?'edge':cut.points.length?'point':'empty';
    const angle=view.openCut*rad,s=sin(angle),k=cos(angle);
    // Same X, depth and scale on both sides. Raising the left cut to
    // 90 degrees gives exactly the right image of every intersection.
    const left=([x,y,z,w])=>[x,k*w+s*y,z];
    const screen=r=>left(coords(r));
    const triangles=[];
    for(const patch of cut.cells){
      const [i,j,k,l]=patch.ids;
      triangles.push({ids:[i,j,k],source:patch.source});
      if(l!==undefined)triangles.push({ids:[i,k,l],source:patch.source});
    }
    return {...cut,triangles,dots,h,low,high,left,screen,kind,collapsed};
  }

  // In a projection out of four or five coordinates, neighboring faces
  // can exchange depth within a single polygon. A painter sort flickers.
  // Resolve visibility per pixel, then ink only actual cell boundaries.
  function raster(makeCanvas){
    const scale=.9,width=1440,height=666;
    const canvas=makeCanvas(width,height),ctx=canvas.getContext('2d');
    const data=ctx.createImageData(width,height);
    const pixels=new Uint32Array(data.data.buffer);
    const depth=new Float32Array(pixels.length),ids=new Int32Array(pixels.length);
    const rgb=(r,g,b)=>(255<<24)|(b<<16)|(g<<8)|r;
    const outline=rgb(26,42,53),seam=rgb(237,53,114);
    const wires=[];
    let ceiling=Infinity;
    function triangle(a,b,c,tone,key){
      const x=a[0],y=a[1],u=b[0]-x,v=b[1]-y,l=c[0]-x,m=c[1]-y;
      const det=u*m-l*v;
      if(abs(det)<.001)return;
      const za=b[2]-a[2],zb=c[2]-a[2];
      const dx=(za*m-zb*v)/det,dy=(zb*u-za*l)/det;
      const top=max(0,ceil(min(y,b[1],c[1]))),end=min(height,ceil(max(y,b[1],c[1])));
      for(let j=top;j<end;j++){
        let left=Infinity,right=-Infinity;
        if((y>j)!==(b[1]>j))left=right=x+(j-y)*u/v;
        if((y>j)!==(c[1]>j)){
          const q=x+(j-y)*l/m;
          left=min(left,q);right=max(right,q);
        }
        if((b[1]>j)!==(c[1]>j)){
          const q=b[0]+(j-b[1])*(l-u)/(m-v);
          left=min(left,q);right=max(right,q);
        }
        const start=max(0,ceil(left)),last=min(width,ceil(right));
        let z=a[2]+dx*(start-x)+dy*(j-y),idx=j*width+start;
        for(let i=start;i<last;i++,idx++,z+=dx)if(z>depth[idx]&&z<=ceiling){
          depth[idx]=z;ids[idx]=key;pixels[idx]=tone;
        }
      }
    }
    function paint(geo,view,cx,cy,r,second){
      const positions=new Map();
      const transform=(p,side)=>{
        let pair=positions.get(p);
        if(!pair){pair=[];positions.set(p,pair)}
        const slot=side>0?1:0;
        if(!pair[slot]){
          const [x,y,z]=geo.project.screen(p,side,second);
          pair[slot]=[(cx+r*x)*scale,(cy-r*y)*scale,z];
        }
        return pair[slot];
      };
      const marks=geo.pins.map(p=>({id:p.id,xyz:transform(p.r,p.side)}));
      let lo=1,hi=-1;
      for(const {xyz} of marks){lo=min(lo,xyz[2]);hi=max(hi,xyz[2])}
      ceiling=second||!view.peel?Infinity:hi-(hi-lo)*view.peel;
      const plain=view.fold===1&&!view.showCut;
      const borders=[];
      for(const {loop,center,side,cap,id} of geo.pieces){
        const pts=loop.map(p=>transform(p,side)),a=transform(center,side);
        let nx=0,ny=0,nz=0;
        for(let i=0;i<pts.length;i++){
          const b=pts[i],c=pts[(i+1)%pts.length];
          const cut=geo.rim.has(loop[i])&&geo.rim.has(loop[(i+1)%pts.length]);
          if(cut&&!plain&&!cap)borders.push([b,c]);
          if(view.xray&&!second&&!cap&&(!cut||!plain)){
            let start=b,end=c;
            if(start[2]>end[2])[start,end]=[end,start];
            if(start[2]<=ceiling){
              const t=end[2]<=ceiling?1:(ceiling-start[2])/(end[2]-start[2]);
              wires.push([start[0],start[1],start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t]);
            }
          }
          const u=b[0]-a[0],v=b[1]-a[1],h=(b[2]-a[2])*r*scale;
          const l=c[0]-a[0],m=c[1]-a[1],k=(c[2]-a[2])*r*scale;
          nx+=v*k-h*m;ny+=h*l-u*k;nz+=u*m-v*l;
        }
        const len=sqrt(nx*nx+ny*ny+nz*nz)||1;
        const light=(nz<0?-1:1)*(-.45*nx-.64*ny+.47*nz)/len;
        const t=max(0,min(1,.4+.39*light+.16*a[2]+.1*sin(id*3.33)));
        const tone=cap?rgb(164+88*t,50+102*t,90+90*t):
          plain?rgb(28+97*t,80+121*t,128+119*t):
          side<0?rgb(7+119*t,95+140*t,111+109*t):rgb(174+81*t,45+124*t,31+106*t);
        for(let i=0;i<pts.length;i++){
          triangle(a,pts[i],pts[(i+1)%pts.length],tone,plain?id:side*id);
        }
      }
      // A change of color may just be an occlusion. Ink only the actual
      // shared cut, and only along the part visible from this camera.
      for(const [a,b] of borders){
        const dx=b[0]-a[0],dy=b[1]-a[1],steps=ceil(max(abs(dx),abs(dy)));
        for(let i=0;i<steps;i++){
          const t=i/steps,z=a[2]+t*(b[2]-a[2]);
          if(z>ceiling)continue;
          const j=Math.round(a[1]+dy*t)*width+Math.round(a[0]+dx*t);
          if(z+.006<depth[j])continue;
          if(view.fold===1){
            // A hidden cut can lie just behind the outside of a tet.
            // On the glued surface a visible seam separates both signs.
            const lo=min(ids[j],ids[j-1],ids[j+1],ids[j-width],ids[j+width]);
            const hi=max(ids[j],ids[j-1],ids[j+1],ids[j-width],ids[j+width]);
            if(lo>=0||hi<=0)continue;
          }
          // Mark the center of the line before the black outline pass.
          pixels[j]=seam;
          if(!second)pixels[j-1]=pixels[j+1]=pixels[j-width]=pixels[j+width]=seam;
        }
      }
      // Include a small footprint around corners on a silhouette.
      return marks.map(({id,xyz:[x,y,z]})=>{
        const j=Math.round(y)*width+Math.round(x);
        return {id,x:x/scale,y:y/scale,z,cut:z>ceiling,visible:z<=ceiling&&
          z+.025>=min(depth[j],depth[j+1],depth[j-1],depth[j+width],depth[j-width])};
      }).sort((a,b)=>a.z-b.z);
    }
    function draw(g,geo,view,other,layout=[800,386,325]){
      depth.fill(-2);ids.fill(0);pixels.fill(0);
      wires.length=0;
      const main=paint(geo,view,...layout,false);
      const mini=other?paint(geo,view,1380,386,155,true):[];
      for(let i=width;i<pixels.length-width;i++){
        const id=ids[i];
        if(!id||pixels[i]===(seam>>>0))continue;
        const a=ids[i-1],b=ids[i+1],c=ids[i-width],d=ids[i+width];
        if(a===id&&b===id&&c===id&&d===id)continue;
        pixels[i]=outline;
      }
      ctx.putImageData(data,0,0);
      g.save();if(view.xray)g.globalAlpha=.36;
      g.drawImage(canvas,0,0,width/scale,height/scale);g.restore();
      if(wires.length){
        g.save();g.beginPath();
        for(const [x,y,u,v] of wires){
          g.moveTo(x/scale,y/scale);g.lineTo(u/scale,v/scale);
        }
        g.lineWidth=1.9;g.strokeStyle='#16273b77';g.stroke();g.restore();
      }
      return {main,mini};
    }
    return draw;
  }
  return {geometry,projection,section,raster};
})();
if(typeof module!=='undefined')module.exports=DotWhole;
