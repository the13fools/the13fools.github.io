// Dot vs. The End. The printed short and the live cut share these drawings.
// All poses can be evaluated out of order, including scrubbing backwards.
const DotArt=(()=>{
  'use strict';
  const meshTools=typeof module!=='undefined'?require('./dot-mesh.js'):DotMesh;
  const {PI,sin,cos,sqrt,abs,min,max,floor,atan2,hypot}=Math;
  const tau=2*PI,clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const radius=h=>sqrt(max(0,1-h*h));
  const sides=[-1,1],ink='#162330',paper='#f6e9c8',white='#fff8e3',blue='#079b99',
    red='#ed492d',gold='#ffcc20',pink='#e94878';
  const color=s=>s<0?blue:red;
  const heavy='Impact, "Arial Narrow", sans-serif',bold='"Arial Black", "Arial Bold", sans-serif';
  const type='"American Typewriter", "Courier New", monospace';
  // Each road has two independently bendable pieces. At bend=1 a piece
  // is a quarter circle with a vertical tangent at its outside endpoint.
  // The two copies have opposite y, so their tangents line up at a join.
  function road(side,u,left,right,span=530,r=241){
    const b=u<0?left:right,angle=PI/2*b,v=abs(u);
    const len=mix(span,r*PI/2,b);
    const x=angle?len*sin(angle*v)/angle:span*v;
    const y=angle?len*2*sin(angle*v/2)**2/angle:0;
    return [Math.sign(u)*x,side*(r-y)];
  }
  // At an open end, the last position still belongs to the road Dot
  // approached it on. Switch roads only *after* passing a joined end.
  function ride(join,lap){
    const d=(join===1?4:join>=.5?3:1)*clamp(lap);
    const side=d<=1||d>3?-1:1,u=d<=1?d:d<=3?2-d:d-4;
    const L=max(0,2*join-1),R=min(1,2*join);
    const tilt=(side>0?PI:0)-side*u*(u<0?L:R)*PI/2;
    return {side,u,tilt,point:road(side,u,L,R)};
  }
  // At a fixed vertical coordinate h, a unit disk gives an interval,
  // a ball gives a disk. An extra fixed coordinate w rescales both.
  function section(h,w=0){
    const outer=radius(w),y=h*outer;
    return {outer,y,r:outer*radius(h)};
  }
  // (x,d,z) is the actual location on the little sphere. With y and w
  // appended, the coordinates lie on a unit S³ or S⁴. h is a slider
  // fraction *within* the current row, whereas y is physical height.
  const longitude=.63;
  function traveler(h,w,a,az=longitude){
    const {outer,y,r}=section(h,w);
    return {h,w,a,az,r,y,outer,x:r*cos(a)*cos(az),d:r*cos(a)*sin(az),z:r*sin(a)};
  }
  const travelStart=113,fourStart=138,credits=173,duration=180;
  // Follow the gold meridian of each globe. Turning in longitude lets
  // Dot leave the ordinary sphere swept out by those meridians.
  function journey(t){
    const ramp=(a,b)=>ease((t-a)/(b-a));
    const a=(t-travelStart)*tau/8+.4;
    const az=longitude+tau*ramp(131,137);
    if(t<fourStart){
      const h=cos(PI/2*(ramp(113,119)+ramp(119,125)-ramp(125,131)));
      return traveler(h,0,a,az);
    }
    const both=ramp(160,163);
    const h=.9*sin(tau*ramp(142,151))+.88*both*sin((t-160)*tau/6.5);
    const w=sin(PI*ramp(151,161))-.83*both*sin((t-160)*tau/11);
    return traveler(h,w,a,az+.88*both*sin((t-160)*tau/5));
  }
  // Periodic routes for the live instrument. They agree at the ends
  // of a lap and preserve the same projection as the film.
  function lapPoint(n,lap,route,extra=0){
    // Hold the cut at u while the angle on it keeps advancing.
    const u=lap*tau,v=(lap+extra)*tau;
    if(n===2)return traveler(.86*sin(u),0,2*v+.4);
    const rows=n===4&&route!=='across';
    const cross=!rows||route==='both';
    return traveler(cross?(rows?.91:1)*sin((rows?2:1)*u):0,rows?(cross?.94:1)*sin(u):0,
      2*v+.4,longitude+(route==='both'?1.28*sin(2*v):0));
  }
  // Start on the seam (z = w = 0). In (x,d,z,y,w) coordinates
  // P = (.6,-.45,0,sqrt(7)/4,0), E = (-.6,-.8,0,0,0).
  // E, e_z and e_w are orthonormal and perpendicular to P. The two
  // launch angles choose a unit tangent V in their span. Hence this
  // is an exact great circle, with no time stepping or reprojection.
  function greatCircle(n,heading=36,tilt=45){
    const a=heading*PI/180,b=n===4?tilt*PI/180:0;
    const lateral=sin(a)*cos(b),vz=cos(a)*cos(b),vw=sin(b);
    return lap=>{
      const phase=lap-floor(lap),t=tau*phase;
      const s=phase===0||phase===.5?0:sin(t),c=cos(t);
      const x=.6*c-.6*lateral*s,d=-.45*c-.8*lateral*s;
      const z=vz*s,y=sqrt(7)/4*c,w=vw*s;
      const outer=radius(w),r=hypot(x,d,z);
      return {x,d,z,y,w,r,outer,h:outer?y/outer:0,
        az:atan2(d,x),a:atan2(z,hypot(x,d))};
    };
  }
  // Orthographic views at the same camera angle as ball() and result().
  // The row translates each globe in proportion to its true height y.
  const camera=.35,vertical=radius(camera);
  const inBall=p=>[p.x,camera*p.d-vertical*p.y];
  const onGlobe=p=>[p.x,camera*p.d-vertical*p.z];
  const inRow=p=>[800+675*p.y+55*p.x,610+55*onGlobe(p)[1]];
  const ballSize=207,ballY=293,ballX=s=>800+522*s;
  function pickBall(x,y,w=0){
    const side=x<800?-1:1;
    const a=(x-ballX(side))/ballSize,u=(y-ballY)/ballSize;
    const dist=hypot(a,u);
    if(dist>1+1e-12)return null;
    // If the press is in the dashed annulus, use the full equatorial
    // ball. Hold this choice for the entire gesture.
    const equator=dist>radius(w)+1e-12||radius(w)<1e-7;
    return {x:a,u,side,w:equator?0:w,equator:equator&&w!==0};
  }
  function ballPixel(q,side=q.z>=0?-1:1){
    const [x,u]=inBall(q);
    return [ballX(side)+ballSize*x,ballY+ballSize*u];
  }
  // Use the chart (x, screen-down, camera-depth, w). The missing
  // coordinate z fixes the hemisphere. Lift a chart velocity D with
  // V_chart = |z| D, V_z = -sign(z) (P_chart · D), then normalize.
  // This preserves the direction of the arrow even near a grazing hit.
  function throwDot(pick,dx,dy,depth=0,pitch=0,tilt=0){
    const length=hypot(dx,dy);
    if(!length)return null;
    const {side,w}=pick,R=radius(w),s=-side;
    // Use the one-sided interior limit at a silhouette. At z=0 the
    // projection loses rank and a radial screen velocity has no lift.
    const scale=min(1,R*(1-1e-7)/(hypot(pick.x,pick.u)||1e-15));
    const x=pick.x*scale,u=pick.u*scale;
    const room=sqrt(max(0,R*R-x*x-u*u));
    const f=max(-.99,min(.99,depth)),depth0=f*room,z=s*radius(f)*room;
    const coord=(a,b,d,h,k)=>[a,camera*b+vertical*d,h,-vertical*b+camera*d,k];
    const p=coord(x,u,depth0,z,w);
    const a=pitch*PI/180,b=tilt*PI/180;
    const ix=cos(b)*cos(a)*dx/length,iu=cos(b)*cos(a)*dy/length;
    const id=cos(b)*sin(a),iw=sin(b);
    const vz=-s*(x*ix+u*iu+depth0*id+w*iw);
    const v=coord(abs(z)*ix,abs(z)*iu,abs(z)*id,vz,abs(z)*iw);
    const norm=hypot(...v);
    for(let i=0;i<5;i++)v[i]/=norm;
    // Rebase time to the red-to-teal crossing. The two halves of
    // every orbit now have the same chart indices as the example.
    const angle=atan2(z,v[2]),phase=angle/tau-floor(angle/tau);
    const A=p.map((x,i)=>x*cos(angle)-v[i]*sin(angle));
    const B=p.map((x,i)=>x*sin(angle)+v[i]*cos(angle));
    A[2]=0;B[2]=hypot(z,v[2]);
    const orbit=lap=>{
      const t=lap-floor(lap),c=cos(tau*t),s=t===0||t===.5?0:sin(tau*t);
      const x=A[0]*c+B[0]*s,d=A[1]*c+B[1]*s,z=B[2]*s;
      const y=A[3]*c+B[3]*s,w=A[4]*c+B[4]*s;
      const outer=hypot(x,d,y,z),r=hypot(x,d,z);
      return {x,d,z,y,w,r,outer,h:outer?y/outer:0,az:atan2(d,x),a:atan2(z,hypot(x,d))};
    };
    return {orbit,phase,speed:min(2.5,1.8*length/ballSize+.25)/18};
  }
  // Spherical exponential map from one point. Complete the launch
  // tangent to an orthonormal basis of T_P S^n, then sample S^(n-1)
  // in that basis. All travellers use the very same arc-length clock.
  function wave(n,seed,count){
    const keys=['x','d','z','y','w'].slice(0,n+1);
    const vector=q=>keys.map(k=>q[k]);
    const inner=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
    const p=vector(seed.orbit(seed.phase)),basis=[p,vector(seed.orbit(seed.phase+.25))];
    while(basis.length<=n){
      // Pivot on the axis furthest from the existing span.
      const axes=keys.map((_,i)=>keys.map((_,j)=>+(i===j)));
      for(const axis of axes)for(const b of basis){
        const proj=inner(axis,b);
        for(let j=0;j<=n;j++)axis[j]-=proj*b[j];
      }
      const best=axes.sort((a,b)=>inner(b,b)-inner(a,a))[0];
      const length=hypot(...best);
      basis.push(best.map(x=>x/length));
    }
    const tangent=basis.slice(1),mesh=meshTools.build(n,count);
    const tracks=mesh.points.map((weights,i)=>{
      const v=keys.map((_,j)=>weights.reduce((sum,w,k)=>sum+w*tangent[k][j],0));
      const orbit=t=>{
        const theta=tau*t;
        const c=t===.25||t===.75?0:cos(theta),s=t===0||t===.5||t===1?0:sin(theta);
        return {x:p[0]*c+v[0]*s,d:p[1]*c+v[1]*s,z:p[2]*c+v[2]*s,
          y:p[3]*c+v[3]*s,w:n===4?p[4]*c+v[4]*s:0};
      };
      const crossing=atan2(-p[2],v[2])/tau;
      const seam=crossing-.5*floor(2*crossing);
      return {orbit,seam,ordinate:inner(v,tangent[0]),color:i?'hsl('+((i*137.508)%360)+', 78%, 72%)':gold};
    });
    return {n,tracks,mesh,start:tracks[0].orbit(0),end:tracks[0].orbit(.5),speed:seed.speed};
  }
  const rowBadge=(orbit,t0)=>{
    const [x]=inRow(orbit(t0)),other=inRow(orbit(t0+.5))[0];
    const sign=abs(x-other)<1e-5?(t0?-1:1):Math.sign(x-other);
    return [max(62,min(1538,x+sign*55)),536];
  };
  // Pick in screen space. The same height occurs twice per lap, so
  // inverting only the horizontal coordinate would skip the return arc.
  function rowPhase(orbit,x,y){
    let u=0,best=Infinity,[px,py]=inRow(orbit(0));
    // Test segments, not just sample points. At high tilt the two arcs
    // can be closer together than the spacing of consecutive samples.
    const count=240;
    for(let i=0;i<count;i++){
      const [nx,ny]=inRow(orbit((i+1)/count)),dx=nx-px,dy=ny-py;
      const t=clamp(((x-px)*dx+(y-py)*dy)/(dx*dx+dy*dy));
      const dist=(x-px-t*dx)**2+(y-py-t*dy)**2;
      if(dist<best){best=dist;u=(i+t)/count}
      px=nx;py=ny;
    }
    const seam=Math.round(2*u)/2;
    if(abs(u-seam)<.006)u=seam;
    return u-floor(u);
  }
  // Share the lift, bend and tilt clock with the sliders. Otherwise a
  // paused polar section is liable to reopen at the equator.
  function cue(n,t){
    const ramp=(a,b)=>ease((t-a)/(b-a));
    if(n===2){
      const h=.74*ramp(57.95,58.88)+.26*ramp(62.96,64)-2*ramp(65.04,66.03)+2*ramp(66.03,70)-ramp(70.05,72.75);
      const bend=.4*ramp(47.94,50.03)+.4*ramp(51,54.12)+.2*ramp(55.27,57.56);
      return {h,bend,all:t>=66.03,skin:t>=75.64};
    }
    if(t>=travelStart)return {...journey(t),bend:1,all:true,skin:false};
    const h=.73*ramp(94.28,95.73)-1.73*ramp(98.15,99.84)+2*ramp(99.84,112.97);
    return {h,bend:.5*ramp(87.97,90.35)+.5*ramp(90.82,93.92),all:t>=98.45,skin:false};
  }
  function studio(g,makeCanvas){
    let t=0;
    const at=(a,b)=>ease((t-a)/(b-a));
    const beat=(a,d=.36)=>{const u=clamp((t-a)/d);return sin(u*PI)*(1-u)*1.8};
    const pop=a=>at(a,a+.1)+.15*beat(a+.05);
    const on=(a,b)=>at(a,a+.13)*(1-at(b-.12,b));
    const withInk=(opacity,fn)=>{
      if(opacity<=0)return;
      g.save();g.globalAlpha*=min(opacity,1);fn();g.restore();
    };
    function place(x,y,k,rotation,fn){
      if(k<=0)return;
      g.save();g.translate(x,y);g.rotate(rotation);g.scale(k,k);fn();g.restore();
    }
    function brush(fill,stroke,width=1){
      if(fill){g.fillStyle=fill;g.fill()}
      if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
    }
    function oval(x,y,a,b,c,edge,w){
      g.beginPath();g.ellipse(x,y,abs(a),abs(b),0,0,tau);brush(c,edge,w);
    }
    function circ(x,y,r,c,edge,w){oval(x,y,r,r,c,edge,w)}
    function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
    function path(pts,c,w,fill){
      g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
      if(fill)g.closePath();brush(fill,c,w);
    }
    const run=(fn,a=0,b=1,n=64)=>Array.from({length:n+1},(_,i)=>fn(mix(a,b,i/n)));
    function label(str,x,y,size,c=ink,font=bold,align='center',mw=1520){
      g.font=(font===heavy?'':'bold ')+size+'px '+font;g.textAlign=align;
      g.textBaseline='middle';g.fillStyle=c;g.fillText(str,x,y,mw);
    }
    function tag(str,x,y,size,back=ink,fore=white,rot=-.025,mw=1490){
      g.font='bold '+size+'px '+type;
      const a=min(mw,g.measureText(str).width)/2+size*.45,b=size*.77;
      place(x,y,1,rot,()=>{
        path([[-a-4,-b+3],[a,-b],[a-5,b-3],[-a+3,b]],null,0,back);
        label(str,0,0,size,fore,type,'center',mw);
      });
    }
    function burst(x,y,k,n,col){
      place(x,y,k,0,()=>{
        path(run(i=>{const r=i%2?.69+.06*sin(i*11):1+.05*sin(i*14);return [r*cos(PI*i/n),r*sin(PI*i/n)]},0,2*n,n*2),null,0,col);
      });
    }
    // A slightly uneven screenprint on a sheet of buff paper.
    let seed=704;
    function random(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
    const stock=makeCanvas(1600,900),bg=stock.getContext('2d'),pigment=bg.createImageData(1600,900);
    for(let i=0;i<1600*900;i++){
      const x=i%1600,y=floor(i/1600);
      const v=9*(random()+random()-1)-5*((x/800-1)**2+(y/450-1)**2);
      pigment.data.set([247+v,235+v,205+v,255],i*4);
    }
    bg.putImageData(pigment,0,0);
    for(let i=0;i<3200;i++){
      bg.fillStyle=i%2?'#43341617':'#fffceb66';
      bg.fillRect(random()*1600,random()*900,random()*3,random()*1.8);
    }
    function hatch(x,y,r,a,c,step=10){
      if(r<4||a<4)return;
      g.save();oval(x,y,r,a,null);g.clip();
      // Anchor dots to the centre instead of re-starting each scanline
      // at a moving rim. Growing the shape reveals ink without shimmer.
      for(let j=-floor(a/step)*step;j<=a;j+=step){
        const dy=j/a,dx=floor(r*radius(dy)/step)*step;
        for(let i=-dx;i<=dx;i+=step)if(i>r*.08||dy>.17-i/r*.88)
          circ(x+i,y+j,step*.21,c);
      }
      g.restore();
    }
    // Dot has somewhere important to be. The eyebrows disagree.
    function dot(x,y,r,look=1,pose='run',crush=0,tilt=0,paint=gold){
      place(x,y,r/80,tilt,()=>{
        g.scale(look*(1-.59*crush),1+.46*crush);
        const angry=pose==='mad',shock=pose==='ow',smile=pose==='whee';
        circ(4,6,79,ink);circ(-2,-1,79,paint,ink,5);
        g.save();circ(-2,-1,75,null);g.clip();
        for(let j=-6;j<8;j++)for(let i=-9;i<5;i++)if(j>4.3+.43*i||i<-6)
          circ(i*10+(j%2)*4,j*11,2.65,'#ec8f17');
        g.restore();
        const shut=(t>2.55&&t<2.7)||t%3.28>3.16;
        for(const i of [-1,1]){
          const a=16+i*24,b=-17+i*2;
          if(shock){
            for(const s of sides)path([[a-13,b+14*s],[a+13,b-14*s]],ink,8);
          }else if(shut){path([[a-19,b],[a+18,b-1]],ink,6)}
          else{
            oval(a,b,22,32,white,ink,5);
            oval(a+(angry?5:10),b+(angry?3:0),9,15,ink);
          }
          if(angry)path([[a-22,b-33+10*i],[a+19,b-33-10*i]],ink,9);
        }
        if(shock)oval(22,34,13,18,ink);
        else if(smile)path([[0,27],[44,21],[38,35],[28,42],[15,42],[6,36]],ink,4,ink);
        else path([[10,35],[23,angry?27:34],[39,30]],ink,6);
        if(angry)for(let j=0;j<3;j++)path([[-63+j*13,-59-j*5],[-78+j*14,-76-j*6]],ink,5);
      });
    }
    function endpoint(p,right,k=1){
      place(...p,k,0,()=>{
        if(right){
          path([[0,-25],[25,0],[0,25],[-25,0]],ink,5,white);
          path([[0,-11],[11,0],[0,11],[-11,0]],null,0,ink);
        }else{circ(0,0,20,white,ink,5);circ(0,0,8,pink)}
      });
    }
    function impact(x,y,k,dir=1){
      place(x,y,k,0,()=>{
        g.scale(dir,1);
        for(let i=-2;i<=2;i++){
          const a=i*.56;
          const point=(n,b)=>[n*cos(a+b),n*sin(a+b)];
          path([point(34,0),point(100+19*(i%2),.08),point(115,-.065)],null,0,red);
        }
      });
    }
    // A single cartoon face is accompanied by small registration pins
    // wherever another picture shows the same event.
    function pin(x,y,r=11){
      circ(x,y,r+5,white);circ(x,y,r,gold,ink,3.5);
    }
    function rider(x,y,r,look=1,behind=false,pose='whee'){
      if(behind){
        g.save();g.setLineDash([5,6]);circ(x,y,r+7,white,ink,2.7);g.restore();
      }
      dot(x,y,r,look,pose,0,.08*sin(t*5));
    }
    function barrier(x,y,k,side){
      place(x,y,k,0,()=>{
        g.scale(side,1);
        box(-13,-101,26,143,ink);
        box(-18,-100,24,142,red);
        for(let i=0;i<5;i++)path([[-18,-70+i*25],[6,-83+i*25],[6,-96+i*25],[-18,-83+i*25]],null,0,white);
        circ(-3,-126,43,ink);circ(-6,-130,40,red,white,5);
        box(-31,-137,50,14,white);
      });
    }
    function caption(copy){
      if(!copy)return;
      const [a,b]=copy.split('|');
      if(b){
        label(a,800,770,46,ink,bold,'center',1510);
        label(b,800,837,37,ink,type,'center',1510);
      }else label(a,800,805,52,ink,bold,'center',1510);
    }
    function slate(n,name){
      tag(n+' / '+name,119,41,26,ink,white,-.024);
    }
    function title(){
      const typeBlock=(word,x,y,w,rot,c,from)=>{
        [...word].forEach((ch,i)=>{
          const k=pop(from+i*.115);
          place(x+w*i,y,k,rot+.064*sin(3*i+from),()=>{
            const letter=(u,v,col)=>label(ch,u,v,262,col,heavy,'center',w*1.07);
            letter(8,10,ink);letter(0,0,c);
          });
        });
      };
      withInk(at(0,.26),()=>tag('SPHERES & KNOTS PRESENTS',379,125,36,ink,paper,-.04));
      typeBlock('DOT',221,326,179,-.07,red,.03);
      place(797,339,pop(.5),-.18,()=>{
        burst(0,0,120,13,ink);label('vs.',0,2,65,white,type);
      });
      typeBlock('THE',238,610,158,.035,blue,.8);
      typeBlock('END',766,600,161,-.034,ink,1.35);
      const x=1215+72*at(.5,1.94)-45*beat(2.06),j=beat(1.91,.42);
      barrier(1441,373,pop(.96)*1.9,1);
      impact(1430,350,j);
      dot(x,340,159*pop(.24),1,j>.45?'ow':'mad',j,-.16+.05*sin(t*4));
      withInk(at(1.88,2.01),()=>tag('A VERY SHORT COMMUTE',1181,769,35,red,white,-.075));
    }
    function rail(points,w,c){
      path(points,ink,w+9);path(points,c,w);
    }
    function roads(override){
      const right=override?min(1,override.join*2):at(19.94,21);
      const left=override?max(0,override.join*2-1):at(29.78,31.12);
      const delivery=override?1:at(12,14.5);
      const base=415+199*(1-delivery);
      const point=(s,u)=>{
        const [x,y]=road(s,u,left,right);
        // Unroll the new track in its own lane, above the caption.
        return s===1?[800+x*delivery,415+y]:[800+x,base+y];
      };
      const join=override?0:at(16.23,16.54);
      const open=s=>s<0?1-left:1-right;
      for(const s of sides){
        if(s>0&&!delivery)continue;
        rail(run(u=>point(s,u),-1,1,96),25,color(s));
        for(const e of sides){
          const p=point(s,e);
          if(override||join){
            if(s===-1||open(e)>0)endpoint(p,e>0,1+(override?0:beat(e<0?17:17.52)));
          }else{
            const k=s===-1?1-.1*delivery:at(14.6,15);
            barrier(...p,k*(1-at(15.49,16.35)),e);
          }
        }
      }
      for(const e of sides)if(open(e)===0)endpoint(point(-1,e),e>0);
      if(override){
        const {point:[x,y],tilt}=ride(override.join,override.lap);
        dot(800+x,415+y,48,1,override.join===1?'whee':override.lap===1?'mad':'run',0,tilt);
        tag(override.join===1?'NO ENDS':override.join>=.5?'2 ENDS':'4 ENDS',800,415,39);
        return;
      }
      if(t>16&&t<31.2)for(const e of sides){
        const [x,y]=point(-1,e),b=point(1,e);
        if(b[1]-y>64)withInk(on(e<0?17:17.5,e<0?30.99:20.98)*open(e),()=>{
          g.setLineDash([5,14]);path([[x,y+32],[b[0],b[1]-32]],ink,4);g.setLineDash([]);
        });
      }
      for(const [time,e] of [[21,1],[31.05,-1]]){
        const p=point(-1,e);withInk(1-at(time+.05,time+.44),()=>impact(...p,beat(time-.03,.45),e));
      }
      const first=t<21.93,lap=t>=31.15;
      let u=-.81+1.706*clamp((t-4.95)/4.17)**1.5-.36*at(9.16,9.61);
      let s=-1,dir=1;
      if(!first){
        const travel=.536+2.35*clamp((t-21.93)/4.04)-.32*at(25.99,26.57);
        s=travel<1?-1:1;u=s<0?travel:2-travel;dir=s<0?1:-1;
      }
      if(lap){
        const k=(t-31.15)/6.82;
        const travel=(3.566+8.434*clamp(k)+at(37.97,40.42))%4;
        s=travel<2?-1:1;u=s<0?travel-1:3-travel;dir=s<0?1:-1;
      }
      const [x,y]=point(s,u);
      const squash=max(beat(9.09,.33),beat(25.94,.36));
      const d=dir===1?1:-1;
      const runTime=t>5&&t<9.15||t>22&&t<26||t>=31.15;
      const pose=squash>.15?'ow':(t>9.4&&t<21.7||t>26&&t<31.15)?'mad':lap?'whee':'run';
      if(runTime)for(let j=0;j<3;j++){
        const v=u-d*(.16+.095*j);
        if(abs(v)<=1)circ(...point(s,v),7-j*1.8,ink);
        else if(!open(Math.sign(v)))circ(...point(-s,2*Math.sign(v)-v),7-j*1.8,ink);
      }
      const turn=-s*u*(u<0?left:right)*PI/2;
      dot(x,y,47+(runTime?sin(t*25)*2.3:0),1,pose,squash,turn+(d<0?PI:0));
      impact(1333,373,beat(9.1,.54));
      impact(255,656,beat(25.94,.57),-1);
      if(t<11.98){
        tag('MEET DOT.',465,135,43,ink,white,-.04);
        withInk(at(9.4,9.47),()=>tag('MEET THE END.',1175,540,48,red,white,-.075));
      }
      if(t>=13.12&&t<16.42){
        tag('PLAN B',800,374,58,ink,paper,-.09);
        tag('ANOTHER ROAD',800,469,37,blue,white,.012);
      }
      if(t>=16.42&&t<19.9)tag('MATCH LIKE WITH LIKE',800,415,40);
      if(t>=21&&t<25.9)tag('ONE JOIN',675,415,38,ink,paper);
      if(t>=26.45&&t<29.81)place(699,416,pop(26.45),-.07,()=>tag('STILL TWO ENDS.',0,0,49,red,white));
      if(t>=31.15)place(800,408,pop(31.15),.02,()=>{
        label('S¹',0,-21,95,ink,bold);label('CIRCLE',0,62,32,ink,type);
      });
      caption(t<9.38?'Dot lives on a line segment.':t<12?'The commute is short.':
        t<16.4?'Two roads. Four dead ends. A triumph.':
        t<21?'Glue the two diamonds together.':t<25.93?'Now Dot can go right through.':
        t<29.7?'Ah.':t<31.7?'Glue the pink ends too.':t<37.9?'Two segments make one circle.':'Zero dead ends. Several laps.');
    }

    // In the two disks, matching points have the same x and height h.
    // Only the two ends of each chord belong to the boundary.
    const xc=283,yc=403,ys=s=>yc+179*s,rc=151,X=1072,Y=406,R=287;
    function disk(s,h,scale=1,k=1,outline=false){
      const x=xc,y=ys(s),r=rc*scale,c=color(s);
      place(x,y,k,0,()=>{
        circ(4,6,r,ink);circ(0,0,r,c,ink,6);hatch(0,0,r-3,r-3,'#16233042');
        const rim=outline||(t>=74&&t<81);
        circ(0,0,r,null,rim?gold:white,rim?6:3);
        if(h==null)return;
        const dx=r*radius(h),dy=-r*h,k=clamp(dx/23);
        withInk(k,()=>{
          path([[-dx,dy],[dx,dy]],ink,15);path([[-dx,dy],[dx,dy]],white,6);
          for(const i of sides)endpoint([dx*i,dy],i>0,.73*k);
        });
        withInk(1-k,()=>circ(0,dy,10,gold,ink,3));
      });
    }
    // Tip the finished wire globe toward us. The two original rims
    // trace d=0, where d is depth before the camera rotates. Its near
    // arc is v = -cos(a) sqrt(1-x²). It is the gold seam of the next act.
    function finishGlobe(a){
      const outline=(v,dir=1)=>run(u=>[X+R*cos(u),Y+R*v*sin(u)],dir>0?0:PI,dir>0?PI:0,100);
      circ(X,Y,R,red,ink,5);
      path([...outline(-1),...outline(-cos(a),-1)],ink,4,blue);
      hatch(X,Y,R,R,'#16233025');
      for(let j=-8;j<=8;j++){
        const h=j/9,r=radius(h);
        const d=r*cos(a),z=h*sin(a);
        if(z<=-abs(d))continue;
        const end=z>=abs(d)?PI:Math.acos(-z/abs(d));
        path(run(u=>[X+R*r*sin(u),Y+R*(Math.sign(d)*r*cos(u)*sin(a)-h*cos(a))],-end,end,128),ink+'6b',2.3);
      }
      path(outline(-cos(a)),ink,9);path(outline(-cos(a)),gold,5);
      circ(X,Y,R,null,ink,4);
    }
    function punch(s,h,bend,off=0){
      // Straight copies leave each disk before they bend. The top
      // road becomes the far semicircle when the circle tips away.
      const r=radius(h),span=R*r,dy=Y;
      const initY=ys(s)-h*rc;
      const pts=run(u=>{
        const [x,y]=road(s,u,bend,bend,1,1);
        return [mix(xc+u*r*rc,X+x*span,off),mix(initY,dy+y*span,off)];
      },-1,1);
      const k=clamp(span/32);
      rail(pts,13,color(s));
      endpoint(pts[0],false,.74*k);endpoint(pts.at(-1),true,.74*k);
    }
    function latitude(h,tilt,scale=1,marks=true,thin=false){
      const r=scale*R*radius(h),a=Y-scale*R*h*sqrt(max(0,1-tilt*tilt));
      const size=clamp(r/34);
      if(size<1)withInk(1-size,()=>circ(X,a,11,gold,ink,4));
      if(size<.05)return;
      for(const s of sides){
        const ring=run(v=>[X+r*cos(v),a+tilt*r*s*sin(v)],0,PI,74);
        if(thin){
          path(ring,ink,7);path(ring,color(s),4.8);
        }else withInk(size,()=>rail(ring,13*size,color(s)));
      }
      if(marks)for(const i of sides)endpoint([X+r*i,a],i>0,.74*size);
    }
    function globe(h,amount=1,tip=.32){
      const hMax=-1+2*amount,cosine=radius(tip);
      const point=(z,u)=>[X+R*radius(z)*cos(u),Y-R*cosine*z+R*tip*radius(z)*sin(u)];
      const selected=R*radius(h),size=clamp(selected/34);
      // Colour encodes the disk of origin. Depth also depends on height.
      // Split each arc exactly where z*tip + r*cosine*sin(u) changes sign.
      const heights=run(z=>z,-1,1,18).filter(z=>abs(z)<1&&z<hMax-.001&&abs(z-h)>.001);
      withInk(ease((amount-.83)/.17),()=>circ(X,Y,R,white,ink,4));
      const arc=(z,front,bold)=>{
        const k=radius(z)*cosine;
        if(k<.00001)return;
        for(const s of sides){
          const half=s>0?0:PI;
          const cut=Math.asin(min(1,max(0,-s*z*tip/k)));
          const segments=(s>0)===front?[[cut,PI-cut]]:[[0,cut],[PI-cut,PI]];
          for(const [u,v] of segments){
            if(v-u<1e-7)continue;
            const points=run(a=>point(z,a+half),u,v,72);
            if(bold)rail(points,13*size,color(s));
            else path(points,color(s),front?6:4);
          }
        }
      };
      for(const front of [false,true]){
        const start=front?0:-1,end=front?hMax:min(0,hMax);
        withInk(front?1:.3,()=>{
          for(const z of heights)arc(z,front,false);
          if(start<end)for(const a of [0,PI]){
            const seam=run(u=>point(sin(u),a),Math.asin(start),Math.asin(end));
            path(seam,ink,7);path(seam,gold,3.5);
          }
        });
        withInk(size*(front?1:.65),()=>arc(h,front,true));
      }
      if(size>0)for(const i of sides)endpoint(point(h,i<0?PI:0),i>0,.74*size);
      for(const z of [-1,1])if(hMax>=z)circ(...point(z,0),8,ink);
      withInk(1-size,()=>circ(X,Y-R*cosine*h,10,gold,ink,4));
    }
    function diskAct(manual){
      const live=!!manual;
      const {h,bend:progress,all}=manual||cue(2,t);
      const building=all||!live&&t>=65.04;
      const off=min(1,progress*2.5),bend=clamp((progress-.4)*2.5);
      const tipOver=clamp((progress-.8)*5);
      for(const s of sides)disk(s,live&&manual.skin||t<42.75&&!live?null:h,1,live?1:pop(s===-1?40.46:41.44),live&&manual.skin);
      if(!live&&t<47.94){
        const roll=on(40.45,42.73);
        withInk(roll,()=>{
          label('TWO',X,259,135,ink,heavy);
          label('PANCAKES?',X,421,157,red,heavy,'center',816);
          tag('TECHNICALLY, DISKS.',X,566,33,ink,paper,-.04);
        });
        withInk(at(42.7,42.92),()=>{
          for(let j=0;j<4;j++){
            const i=j%2?1:-1,s=j<2?-1:1;
            const pt=[xc+rc*i,ys(s)];
            endpoint(pt,i===1,.73+beat(42.72+j,.48));
            if(t>=42.72+j)impact(pt[0]+i*12,pt[1],.6*beat(42.72+j,.54),i);
          }
          label('TWO',X,242,107,ink,heavy);
          label('ROADS!',X,389,180,blue,heavy);
          tag('RIGHT THROUGH THE MIDDLE',X,553,36,ink,white);
        });
        caption(t<42.75?'Can we glue all the way around both rims?':'Pick a line across each disk at the same height.');
        return;
      }
      if(!live)slate('2','DISKS');
      if(building){
        const fill=live?1:at(66.03,70),tip=live?.34:mix(.34,.45,at(70,73));
        if(!live&&t<66.03){
          latitude(h,tip);
        }else{
          const cover=live?(manual.skin?1:0):at(74.95,75.65);
          withInk(1-cover,()=>globe(h,fill,tip));
        }
        if(!live&&t>=72.85){
          withInk(at(74.95,75.65),()=>finishGlobe(mix(Math.asin(.45),PI/2+Math.asin(.35),at(75.32,77.76))));
        }else if(live&&manual.skin)finishGlobe(PI/2+Math.asin(.35));
      }else if(abs(h)===1){
        const phase=live?tipOver:1;
        const cy=Y-R*h*sin(Math.acos(.34)*phase);
        if(off<1){
          for(const s of sides)circ(mix(xc,X,off),mix(ys(s)-rc*h,Y,off),10,gold,ink,4);
        }else circ(X,cy,11,gold,ink,4);
        if(live)return;
        impact(X+12,cy,beat(63.97,.49),1);
        tag('ONE POINT.',X,365,45);
          withInk(at(64.07,64.23),()=>tag('AHEM.',X+197,177,36,red,white,.05));
      }else if(tipOver>0){
        if(abs(h)>.01)withInk(.45*clamp(5*radius(h)),()=>latitude(0,.34,1,false,true));
        const angle=Math.acos(.34)*tipOver;
        latitude(h,cos(angle));
        if(!live&&h>.2)withInk(1-at(63.1,63.87),()=>tag('SHORTER!',X,600,40));
      }else{
        if(off>0)withInk(clamp(off*8),()=>{for(const s of sides)punch(s,h,bend,off)});
        if(bend===1&&abs(h)<.001)tag('SAME OLD CIRCLE',X,Y,32);
      }
      if(live)return;
      if(t>=70)place(X+355,158,pop(70),-.1,()=>tag('SPHERE',0,0,32));
      caption(t<51?'Lift out the two roads. Keep their ends marked.':
        t<55.27?'Pink to pink. Diamond to diamond.':
        t<57.9?'Tip the circle back. It’s our equator.':
        t<60?'Try a little higher. The roads get shorter.':
        t<62.84?'So we get a smaller circle.':
        t<65.04?'Right at the top? One measly point.':
        t<66.31?'Start at the bottom.':
        t<70?'Now do it at every height.':
        t<73.3?'Each pair makes one ring of the sphere.':
        t<75?'All those circles and the two tips make S².':
        'The two rims now form one gold seam.');
    }
    // Orthographic views of balls. Latitude in the source ball is
    // measured along its axis, projected to the vertical with cosine c.
    function ball(s,h,k=1,scale=1,show=true){
      const tilt=.35,c=radius(tilt),r=rc*scale;
      place(xc,ys(s),k,0,()=>{
        if(r<.2){circ(0,0,7,ink);return}
        circ(3,4,r,ink);circ(0,0,r,s<0?'#9dd7c6':'#f69c78',ink,5);
        hatch(0,0,r-2,r-2,'#15223026');
        for(let j=-3;j<=3;j++){
          const a=j/4;
          oval(0,-r*c*a,r*radius(a),r*tilt*radius(a),null,'#17233158',2.4);
        }
        for(const a of [0,.93,1.87]){
          path(run(u=>[r*cos(a)*sin(u),r*(tilt*sin(a)*sin(u)-c*cos(u))],0,tau),ink+'57',2.3);
        }
        if(!show)return;
        const w=r*radius(h),strength=clamp(w/24);
        withInk(strength,()=>{
          oval(0,-r*c*h,w,w*tilt,color(s),ink,8*strength);
          oval(0,-r*c*h,w,w*tilt,null,gold,4*strength);
        });
        withInk(1-strength,()=>circ(0,-r*c*h,9,gold,ink,3));
      });
    }
    // The flat cut disk becomes a cap with the very same boundary.
    // Project (x,depth,z) to (x, depth*sin(view) - z*cos(view)).
    // For z = +/- b*sqrt(1-x²-depth²), an oblate hemisphere has
    // projected vertical radius sqrt(sin(view)^2+(b*cos(view))^2).
    function cap(s,x,y,r,b,grid=true){
      const v=.35,c=radius(v),k=hypot(v,b*c);
      const edge=(z,side)=>run(a=>[x+r*cos(a),y+side*z*r*sin(a)],0,PI);
      const outline=[...edge(k,s),...edge(v,-s).reverse()];
      const weight=min(1,r/80);
      const rim=side=>{
        const curve=edge(v,side);
        path(curve,ink,9*weight);path(curve,gold,5*weight);
      };
      path(outline,ink,5*weight,color(s));
      if(grid&&r>12){
        g.save();g.clip();
        hatch(x,y,r,r*k,'#16233030',11);
        // The front-facing part has normal dot eye >= 0, i.e.
        // b*c*sin(a)*cos(u) >= s*v*sin(u). Clip each grid curve at
        // that horizon so its hidden half never sticks through a cap.
        const project=(u,a)=>[x+r*cos(a)*cos(u),y+r*(v*sin(a)*cos(u)+s*b*c*sin(u))];
        const gridLine=(fn,lo,hi)=>path(run(fn,lo,hi,80),ink+'6f',2.6*weight);
        for(const z of [.25,.5,.75,.92]){
          const limit=s*v*z/(radius(z)*b*c);
          if(limit>=1)continue;
          const start=Math.asin(max(-1,limit));
          gridLine(a=>project(Math.asin(z),a),start,PI-start);
        }
        for(let i=0;i<12;i++){
          const a=i*PI/6,limit=atan2(b*c*sin(a),v);
          if(s<0)gridLine(u=>project(u,a),max(0,-limit),PI/2);
          else if(limit>0)gridLine(u=>project(u,a),0,limit);
        }
        g.restore();
      }
      // We look down into the red bowl. Its distant lip is visible
      // only where the turquoise cap has yet to cover the opening.
      path(outline,ink,5*weight);
      if(s===1){
        if(grid)oval(x,y,r,r*v,'#f88259');
        rim(-1);
      }
      rim(1);
    }
    function result(x,y,r,bend=1,gap=0,grid=true){
      const amount=clamp(r/(grid?18:6));
      withInk(1-amount,()=>circ(x,y,grid?10:5,gold,ink,grid?4:2));
      // Use the same back-to-front order at every bend, including 1.
      withInk(amount,()=>{for(const s of [1,-1])cap(s,x,y+s*gap,r,bend,grid)});
    }
    function ballsAct(manual){
      const live=!!manual;
      const w=live?manual.w:0;
      const {h,bend:progress,all:rows}=manual||cue(3,t);
      const {outer,r}=section(h,w);
      const delivery=min(1,progress*2);
      const b=max(0,2*progress-1);
      if(!live&&t<87.97){
        for(const s of sides){
          if(t<81)disk(s,null);
          else ball(s,0,1+.07*beat(s<0?81:81.5),1,t>83.9);
        }
        if(t<81){
          tag('THE END.',X,367,95);
          withInk(at(78.97,79.07),()=>tag('OBJECTION!',X+34,414,87,red,white,-.18));
          caption('Dot would like a word about the third dimension.');
        }else if(t<83.9){
          tag('TWO SOLID BALLS',X,362,58);
          tag('YES, THE INSIDES TOO.',X,481,35,red,white,.025);
          caption('Now match every point on both skins.');
        }else{
          for(const s of sides)impact(xc+rc,ys(s),.8*beat(s<0?83.95:84.46));
          label('DISKS',X,318,153,ink,heavy);
          tag('HELLO AGAIN.',X,488,47,blue,white,.035);
          caption('Slice both balls at the same height.');
        }
        return;
      }
      if(!live)slate('3','BALLS');
      for(const s of sides)ball(s,h,1,outer);
      const reduced=rows?(live?1:at(98.45,99.94)):0;
      const size=R*(1-.32*reduced);
      const eye=Y-126*reduced;
      if(delivery>0){
        const x=mix(xc,X,delivery);
        const y=mix(yc-radius(.35)*rc*outer*h,eye,delivery);
        const gap=mix(179,size*.72*(1-b)*r,delivery);
        withInk(clamp(delivery*7),()=>{
          if(r===0&&gap>0){
            for(const s of sides)circ(x,y+s*gap,10,gold,ink,4);
          }else result(x,y,mix(rc,size,delivery)*r,b,gap);
        });
      }
      if(rows){
        withInk(live?1:at(99.8,100.12),()=>{
          const x=j=>614+91.8*j;
          for(let i=0;i<=10;i++){
            const z=i/5-1;
            if(!live&&z>h+.001)continue;
            const rd=outer*radius(z)*41;
            result(x(i),597,rd,1,0,false);
          }
          const mark=x((1+h)*5);
          path([[614,683],[1532,683]],ink,3);
          for(let i=0;i<=10;i++)path([[x(i),677],[x(i),690]],ink,4);
          path([[mark,652],[mark-11,668],[mark+11,668]],ink,3,gold);
          label('LOW',615,712,23,ink,type);label('HIGH',1524,712,23,ink,type);
        });
      }
      if(live)return;
      if(t>=111.45)tag('S³',X,439,53,ink,white,-.1);
      caption(t<90.84?'Each cut gives a disk. Gold marks its rim.':
        t<94.35?'Glue these two rims. We know this trick.':
        t<98.3?'One height gives a whole sphere.|A higher cut gives a smaller one.':
        t<104?'Each globe in the row records one height.':
        t<109?'Watch the arrow. Dot visits the heights in between.':
        'The whole family, tip to tip, makes S³.');
    }
    function diskRider(manual){
      const {h,bend:p}=manual||cue(2,t),r=radius(h),off=min(1,2.5*p),b=clamp((p-.4)*2.5);
      const start=54.12;
      // Before gluing, Dot can only pace along one of the two roads.
      const a=manual?manual.park.a:-PI/2+1.22*sin(1.26*(min(start,t)-40.42))+1.04*max(0,t-start);
      const s=sin(a)>0?1:-1,x0=xc+rc*r*cos(a),y0=ys(s)-rc*h;
      const angle=manual&&manual.skin?-Math.asin(.35):t<65.04?Math.acos(.34)*clamp((p-.8)*5):
        mix(Math.acos(mix(.34,.45,at(70,73))),-Math.asin(.35),at(75.32,77.76));
      const [u,v]=road(s,mix(cos(a),2*Math.asin(cos(a))/PI,b),b,b,1,1);
      const x=mix(x0,X+R*r*u,off);
      const y=mix(y0,Y+R*(r*v*cos(angle)-h*sin(angle)),off);
      if(off>.5){
        pin(x0,y0);
        withInk(1-clamp(8*r*abs(sin(a))),()=>pin(x0,ys(-s)-rc*h));
      }
      const back=b===1&&r*sin(a)*sin(angle)+h*cos(angle)<0;
      rider(x,y,off?32:36,s<0?1:-1,back,t>=64&&t<65.04?'mad':'whee');
    }
    function ballRider(manual){
      const {h,bend:p}=manual||cue(3,t),off=min(1,p*2),b=max(0,p*2-1);
      const a=1.56+.99*sin((min(t,93.92)-78.04)*1.13)+max(0,t-93.92)*.92;
      const q=manual?traveler(h,manual.w,manual.park.a,manual.park.az):traveler(h,0,a,longitude+.57*cos(t*1.35));
      const s=q.z>=0?-1:1,v=.35,c=radius(v),shrunk=manual?Number(manual.all):at(98.45,99.94);
      const x0=xc+rc*q.x,y0=ys(s)+rc*(q.d*(manual?v:mix(1,v,at(80.95,81.7)))-q.y*c);
      const size=R*(1-.32*shrunk);
      const x=mix(x0,X+size*q.x,off);
      const y=mix(y0,Y-126*shrunk+size*(s*.72*(1-b)*q.r+v*q.d-c*b*q.z),off);
      if(off>.5){
        pin(x0,y0);
        withInk(1-clamp(9*abs(q.z)),()=>pin(x0,ys(-s)+rc*(q.d*v-q.y*c)));
      }
      rider(x,y,34,q.x>0?-1:1,b===1&&q.d*c+q.z*v<0,!manual&&t<81?'mad':'whee');
      if(shrunk===1){
        const mx=1073+459*h;
        pin(mx,683,9);
        path([[mx,638],[mx,655]],ink,3);
      }
    }
    // The shared coordinate maps take unit-sphere samples, not screen
    // interpolations. In a row the sphere at fixed y has r²=1-w²-y².
    function dash(pts,col=ink,width=3){
      g.save();g.setLineDash([7,10]);path(pts,col,width);g.restore();
    }
    function trace(points,col=gold){
      for(const outline of [true,false])for(let i=1;i<points.length;i++){
        const k=i/points.length;
        path([points[i-1],points[i]],outline?ink:col,(outline?11:6)*k);
      }
    }
    function swatch(x,y,r,hoop=false){
      if(r<1.5){circ(x,y,2.8,ink);return}
      circ(x,y,r,red);
      const upper=run(a=>[x+r*cos(a),y-r*sin(a)],0,PI,20);
      const rim=run(a=>[x+r*cos(a),y+.35*r*sin(a)],0,PI,20);
      path([...upper,...rim.slice().reverse()],null,0,blue);
      path(rim,ink,min(2.3,r/6));circ(x,y,r,null,ink,min(2.6,r/6));
      if(hoop&&r>8){
        // The travelling pin must stay on the same meridian in the
        // thumbnail and the close-up, including the tilt of the globe.
        path(run(a=>[x+r*cos(a)*cos(longitude),
          y+r*(.35*cos(a)*sin(longitude)-radius(.35)*sin(a))],0,tau,40),white,2);
      }
    }
    function band(q,four){
      const cx=four?1164:800,cy=four?616:625;
      const span=four?335*q.outer:659,scale=four?27:48,xx=cx+q.h*span;
      // Printed samples fade under the travelling cut. Its coordinate
      // changes continuously, including in the gaps between the samples.
      for(let i=-5;i<=5;i++){
        const a=i/5,x=cx+span*a;
        const k=clamp((abs(a-q.h)-.066)/.11);
        withInk(.62*k,()=>swatch(x,cy,scale*radius(a)*q.outer,!four));
      }
      const ring=scale*q.r;
      circ(xx,cy,ring+10,gold,ink,3.2);
      swatch(xx,cy,ring,!four);
      if(ring>7)pin(xx+scale*q.x,cy+scale*(.35*q.d-radius(.35)*q.z),5);
      const y=cy+scale+29;
      path([[cx-span,y],[cx+span,y]],ink,3.4);
      for(let j=-5;j<=5;j++){
        const x=cx+j*span/5;
        path([[x,y-5],[x,y+5]],ink,3);
      }
      pin(xx,y,8.5);
      if(four)label(q.outer<.015?'ONE TIP':'ONE ROW = ONE S³',cx,714,27,ink,type);
      else{
        label('LOW',cx-span,741,23,ink,type);label('HIGH',cx+span,741,23,ink,type);
      }
    }
    function hoops(q,trail,gather){
      // In each S² keep the SAME great circle. With coordinates
      // (h, r cos(a), r sin(a)) the collection is exactly a unit S².
      const cx=412,cy=323,K=221,v=.405,c=radius(v);
      const pos=p=>[cx+K*(c*p.h+v*p.r*cos(p.a)),cy-K*p.r*sin(p.a)];
      withInk(ease((gather-.62)/.38),()=>circ(cx,cy,K,white,ink,4));
      for(const front of [false,true]){
        for(let j=-5;j<=5;j++){
          const h=j/5,r=radius(h);
          const k=ease((gather-.025*(j+5))/.75);
          const x=mix(800+659*h,cx+K*c*h,k),y=mix(625,cy,k);
          const a=mix(32,K*v,k)*r,b=mix(48,K,k)*r;
          if(!r){
            if(front)circ(x,y,6,ink);continue;
          }
          const curve=run(u=>[x+a*cos(u),y-b*sin(u)],front?-PI/2:PI/2,front?PI/2:1.5*PI);
          path(curve,front?ink:blue+'80',front?4:3);
        }
      }
      if(gather<1)return;
      const x=cx+K*c*q.h;
      oval(x,cy,K*v*q.r,K*q.r,null,ink,12);
      oval(x,cy,K*v*q.r,K*q.r,null,gold,7);
      trace(trail.map(pos));
      pin(...pos(q),13);
    }
    function rowMap(q,trail){
      // (y,w) lives in a disk. A horizontal row has half-length
      // sqrt(1-w²) and each address contains an S², except on the rim.
      const X=393,Y=394,K=279;
      const pos=p=>[X+K*p.y,Y-K*p.w];
      const [x,y]=pos(q);
      circ(X,Y,K,white,ink,4);
      for(let j=-4;j<=4;j++){
        const w=j/5,d=Y-K*w,r=radius(w);
        withInk(.59*clamp(abs(q.w-w)*8),()=>{
          path([[X-K*r,d],[X+K*r,d]],ink+'70',2.5);
          for(let i=-5;i<=5;i++){
            const h=i/5;
            swatch(X+K*r*h,d,19*r*radius(h));
          }
        });
      }
      const a=X-K*q.outer,b=X+K*q.outer;
      path([[a,y],[b,y]],ink,11);
      path([[a,y],[b,y]],gold,6);
      for(let i=-5;i<=5;i++){
        const h=i/5;
        if(abs(q.h-h)>.075)swatch(X+K*q.outer*h,y,19*q.outer*radius(h));
      }
      dash([[b,y],[712,y],[782,616],[826,616]],ink+'aa',3);
      trace(trail.map(pos));
      pin(x,y,14);
    }
    function closeUp(q,trail,four,reference=true){
      const cx=1160,cy=317,r=193;
      const c=radius(.35);
      const pos=p=>[cx+r*p.x,cy+r*(.35*p.d-c*p.z)];
      // History on this globe records directions. Earlier unit directions
      // are rescaled to the current radius; the atlas holds true heights.
      const at=(a,az)=>pos(traveler(q.h,q.w,a,az));
      if(q.r>.03)result(cx,cy,q.r*r);
      if(reference&&q.r>.11){
        const mark=Math.atan2(.35,c*sin(longitude));
        const back=run(a=>at(a,longitude),mark+PI/2,mark+1.5*PI);
        const front=run(a=>at(a,longitude),mark-PI/2,mark+PI/2);
        dash(back,white,5);path(front,ink,12);path(front,white,6.5);
      }
      if(q.r>.16)trace(trail.slice(-25).map(p=>at(p.a,p.az)));
      const [x,y]=pos(q);
      rider(x,y,37,q.x>0?-1:1,q.r>.17&&c*q.d+.35*q.z<0,q.r<.08?'mad':'whee');
    }
    function followLatitude({q,trail}){
      diskAct({h:q.h,all:true,skin:false,bend:1});
      const pos=p=>[X+R*p.r*cos(p.a),Y+R*(.34*p.z-radius(.34)*p.h)];
      trace(trail.map(pos));
      const s=q.z>0?1:-1;
      const locate=i=>pin(xc+rc*q.r*cos(q.a),ys(i)-rc*q.h);
      locate(s);withInk(1-clamp(9*abs(q.z)),()=>locate(-s));
      rider(...pos(q),35,-s,radius(.34)*q.z+.34*q.h<0);
    }
    function followBalls(q){
      tag('TWO BALL MAPS',412,50,31);
      g.save();g.translate(199,17);g.scale(.75,.75);
      for(const s of sides)ball(s,q.h);
      const locate=s=>pin(xc+rc*q.x,ys(s)+rc*(.35*q.d-radius(.35)*q.h),16);
      const s=q.z>=0?-1:1;
      locate(s);withInk(1-clamp(9*abs(q.z)),()=>locate(-s));
      g.restore();
    }
    function journeyScene(manual){
      const four=manual?manual.n===4:t>=fourStart;
      const q=manual?manual.q:journey(t);
      const start=four?fourStart:travelStart;
      const trail=manual?manual.trail:run(u=>journey(u),max(start,t-2),t,38);
      const wander=manual?manual.route==='both':t>=131;
      if(four){
        tag('S⁴  /  ALL ROWS',393,56,32);
        rowMap(q,trail);
      }else if(!wander){
        tag('ONE HOOP FROM EACH',412,50,32);
        hoops(q,trail,manual?1:at(113,118.9));
      }else if(manual){
        followBalls(q);
      }else{
        tag('ONE SPHERE',412,52,31);
        label('TWO WAYS',412,218,84,ink,heavy,'center',626);
        label('TO TURN',412,315,84,ink,heavy,'center',626);
        tag('+ A WAY TO CHANGE HEIGHT',412,442,33,red,white,-.045);
      }
      tag('DOT’S SPHERE',1164,51,31,ink,white,.015);
      closeUp(q,trail,four,!four);
      band(q,four);
      if(manual)return;
      caption(t<116?'Keep one white hoop from each globe.':
        t<119?'Fit the hoops together, in height order.':
        t<123?'The hoops form an ordinary sphere.|Both gold dots mark the same traveller.':
        t<127?'The row shows samples. Dot crosses every height.':
        t<131?'Now let Dot use the rest of each globe.':
        t<134.5?'Now Dot can step off the white hoop.':
        t<138?'Two directions on a globe. One along the row.|That makes three in S³.':
        t<142?'Another dimension? Fine. Have another row.':
        t<146?'The gold row is one whole S³.|Each little globe is a slice of that row.':
        t<151?'First, run along the row.':
        t<154?'Now change rows. Watch every globe shrink.':
        t<158?'At the very top, the entire row is a point.':
        t<161?'On the way down the globes grow back.':
        t<166?'Along the row and between rows.':
        t<170?'Two ways on the globe. Two on the map.':
        'All the rows and the two tips together make S⁴.');
    }

    // In S⁴ the chart at a given w is smaller than the unit ball.
    // Keep the projected orbit at a fixed scale. Its other points belong
    // to other cuts, so they can lie outside today's coloured region.
    function flight({n,q,orbit,progress,copy,others=[],aim,paths=false,empty=false,velocity=0}){
      const mid=ballY,size=ballSize,side=q.z>0?-1:1,seam=q.z===0;
      const tilted=n===4&&!empty&&(orbit(.25).w!==0||orbit(0).w!==0||others.length>0);
      const atSeam=progress===.5?2:1;
      const halves=[[-1,0,.5],[1,.5,1]];
      const project=(center,fn,p)=>{
        const [x,y]=fn(p);
        return [center+size*x,mid+size*y];
      };
      function badge(pt,num){
        const hit=seam&&atSeam===num;
        if(hit)circ(...pt,31,white,ink,3);
        circ(...pt,21,hit?gold:white,ink,4);
        label(String(num),pt[0],pt[1]+1,27,ink,bold);
      }
      function routeLine(pos,s,start,end){
        const curve=u=>pos(orbit(u));
        const pts=run(curve,start,end,76);
        path(pts,white,14);path(pts,ink,10);
        path(pts,s<0?'#007978':'#c53525',5.5);
        const m=(start+end)/2,[cx,cy]=curve(m),[nx,ny]=curve(m+.005);
        place(cx,cy,1,atan2(ny-cy,nx-cx),()=>{
          path([[-13,-12],[13,0],[-13,12],[-7,0]],white,3,ink);
        });
        // Clip the recent tail in parameter space, including the wrap
        // at lap zero. There is never a line across the gap between balls.
        for(const lap of [progress,progress+1]){
          const a=max(start,lap-.103),b=min(end,lap);
          if(a<b)trace(run(curve,a,b,26));
        }
      }
      // Each other traveller has its own seam clock. Draw trail pieces
      // separately on either side so no stroke teleports across the paper.
      function company(pos,s=0){
        const keep=p=>!s||p.z===0||(p.z>0?-1:1)===s;
        for(const d of others){
          if(paths){
            const line=run(u=>pos(d.orbit(u)),s===1?.5:0,s===-1?.5:1,s?48:90);
            withInk(.6,()=>{path(line,ink,6);path(line,d.color,3.5)});
          }
          const end=d.phase,tail=min(.135,d.speed*1.1);
          for(const part of s?[s]:sides){
            const a=part<0?0:.5;
            for(const t of [end,end+1]){
              const lo=max(a,t-tail),hi=min(t,a+.5);
              if(hi>lo){
                const line=run(u=>pos(d.orbit(u)),lo,hi,12);
                path(line,ink,s?10:7);path(line,d.color,s?6:4);
              }
            }
          }
        }
        for(const d of others){
          const p=d.orbit(d.phase);
          if(!keep(p))continue;
          const [x,y]=pos(p);
          if(s){
            circ(x,y,21,white);
            dot(x,y,18,d.orbit(d.phase+.004).x<p.x?-1:1,'whee',0,0,d.color);
          }else circ(x,y,10,d.color,ink,3);
        }
      }
      function vector(x,y,dx,dy){
        const len=hypot(dx,dy);
        if(len>8)place(x,y,1,atan2(dy,dx),()=>{
          const k=min(len*.45,27);
          path([[0,0],[len-k*.8,0]],ink,16);
          path([[0,0],[len-k*.8,0]],gold,8);
          path([[len,0],[len-k,-k*.6],[len-k,k*.6]],ink,5,gold);
        });
      }
      function arrow(){
        if(!aim)return;
        vector(aim.x,aim.y,aim.dx,aim.dy);
        pin(aim.x,aim.y,14);
      }
      for(const [s,start,end] of halves){
        const cx=ballX(s),active=empty||seam||side===s;
        const pos=p=>project(cx,inBall,p);
        tag(s<0?'TEAL BALL':'RED BALL',cx,48,33,active?ink:white,active?white:ink,s*.026);
        if(tilted){
          g.save();g.setLineDash([8,10]);circ(cx,mid,size,null,ink+'80',3);g.restore();
        }
        const k=size/rc;
        g.save();g.translate(cx-k*xc,mid-k*ys(s));g.scale(k,k);
        ball(s,q.h,1,q.outer,!empty);
        g.restore();
        if(empty)continue;
        routeLine(pos,s,start,end);
        const first=pos(orbit(0)),second=pos(orbit(.5));
        if(hypot(first[0]-second[0],first[1]-second[1])<55){
          for(const [pt,num] of [[first,1],[second,2]]){
            const off=[pt[0]+(num===1?36:-36),pt[1]];
            path([pt,off],ink,3);badge(off,num);
          }
        }else{badge(first,1);badge(second,2)}
        company(pos,s);
        if(active&&velocity&&!aim){
          // d/dt of a great circle is its quarter-turn times speed.
          const [vx,vy]=inBall(orbit(progress+.25));
          vector(...pos(q),vx*velocity*156,vy*velocity*156);
        }
        if(!seam&&active)pin(...pos(q),17);
      }
      if(empty){
        tag('YOUR TURN',800,130,42);
        label('DRAG',800,261,104,ink,heavy);
        label('IN EITHER BALL',800,353,46,ink,type);
        for(let i=-5;i<=5;i++)swatch(800+135*i,610,55*radius(i/5));
        caption(copy);arrow();return;
      }
      tag('DOT’S GLOBE',800,36,29,ink,white,.012);
      result(800,mid,size*q.r);
      const [dx,dy]=project(800,onGlobe,q);
      const ahead=orbit(progress+.003);
      rider(dx,dy,39,ahead.x<q.x?-1:1,vertical*q.d+camera*q.z<0);

      // This strip really is a map of the same path. A point on a
      // thumbnail is its centre (height y) plus the local globe offset.
      const center=800+675*q.y;
      for(let j=-5;j<=5;j++){
        const h=j/5,x=800+675*q.outer*h;
        withInk(.49*clamp((abs(h-q.h)-.08)/.10),()=>swatch(x,610,55*q.outer*radius(h)));
      }
      circ(center,610,55*q.r+8,gold,ink,3);
      swatch(center,610,55*q.r);
      for(const part of halves)routeLine(inRow,...part);
      for(const t0 of [0,.5]){
        const [x,y0]=inRow(orbit(t0)),loc=rowBadge(orbit,t0);
        path([loc,[x,y0]],white,7);path([loc,[x,y0]],ink,3);
        circ(x,y0,6,white,ink,3);
        badge(loc,t0?2:1);
      }
      company(inRow);
      pin(...inRow(q),12);
      const span=675*q.outer,y=695;
      if(tilted)dash([[125,y],[1475,y]],ink+'60',3);
      path([[800-span,y],[800+span,y]],ink,4);
      for(let i=-5;i<=5;i++){
        const x=800+i*span/5;
        path([[x,y-6],[x,y+6]],ink,3);
      }
      pin(center,y,9);
      label('LOW',69,y,26,ink,type);label('HIGH',1530,y,26,ink,type);
      if(!tilted){caption(copy);arrow();return}
      // The sign of w is invisible in the two balls alone. Locate the
      // current row on the (y,w) disk used in the fourth act of the film.
      const cx=173,cy=801,k=78;
      circ(cx,cy,k,white,ink,3.5);
      for(let j=-4;j<=4;j++){
        const z=j/5,half=k*radius(z);
        path([[cx-half,cy-z*k],[cx+half,cy-z*k]],ink+'55',2);
      }
      const rowY=cy-k*q.w;
      const row=[[cx-k*q.outer,rowY],[cx+k*q.outer,rowY]];
      path(row,ink,10);path(row,gold,5);
      for(const [s,a,b] of halves){
        path(run(u=>{
          const p=orbit(u);return [cx+k*p.y,cy-k*p.w];
        },a,b,36),color(s),4.5);
      }
      for(const d of others){
        const p=d.orbit(d.phase);
        circ(cx+k*p.y,cy-k*p.w,6,d.color,ink,2);
      }
      pin(cx+k*q.y,rowY,10);
      label('+w',57,747,28,ink,type);label('−w',57,854,28,ink,type);
      const [line1,line2]=copy.split('|');
      label(line1,918,770,46,ink,bold,'center',1240);
      label(line2,918,837,37,ink,type,'center',1240);
      arrow();
    }
    // The middle drawing is an orthogonal projection on span(P,V₀).
    // Every track therefore has the same horizontal coordinate −cos θ.
    // Look along P to remove the common translation P cos θ. The first
    // three tangent coordinates now give an ordinary 3D camera. For S⁴
    // either section the fourth coordinate or draw both projected sheets.
    function meshPicture(model,u,view,cx,cy,R,sheet=0){
      const {cross,sub,unit,dot:inner}=meshTools;
      const {gap}=view,cut=model.n===4&&!sheet;
      const geometry=cut?view.section:model.mesh;
      const s=sin(tau*u),size=R*abs(s),sign=s<0?-1:1;
      const turn=meshTools.camera(view);
      const xyz=geometry.points.map(p=>turn(p).map(v=>v*sign));
      const screen=p=>[cx+size*p[0],cy-size*p[1]];
      const density=sqrt(32/model.tracks.length),close=R>260;
      const stroke=max(.5,min(1.3,density))*min(1,size/96)*(close?3.5:3);
      const r=min(1,size/125)*(close?12:9)*min(1.25,density);
      const shade=(n,hue)=>{
        const light=clamp(.44-.31*n[0]+.37*n[1]+.16*n[2]);
        return 'hsl('+hue+', '+(59+14*light)+'%, '+(31+54*light)+'%)';
      };
      function bead(p,i,scale=1){
        const [x,y]=screen(p);
        if(cut)circ(x,y,r*.42,white,ink,stroke*.55);
        else{
          if(!i)circ(x,y,r*scale*1.48,white,ink,stroke*.74);
          circ(x,y,r*scale,model.tracks[i].color,ink,stroke*.85);
        }
      }
      if(!sheet){
        if(cut&&xyz.length===1){
          const [x,y]=screen(xyz[0]);
          circ(x,y,11,white,ink,3);return;
        }
        // The section is convex. Only the outward-facing polygons can
        // be visible. In particular, no fake diagonal across a four-cut.
        const visible=new Set();
        for(const f of geometry.cells){
          const n=turn(f.n).map(x=>x*sign);
          if(n[2]<=0)continue;
          const hue=cut?(f.ids.length===4?36:175):185+17*n[0]-12*n[1];
          const xy=f.ids.map(i=>screen(xyz[i]));
          path(xy,ink,stroke,shade(n,hue));
          view.hits.push({cell:cut?f.source:f,xy});
          for(const i of f.ids)visible.add(i);
        }
        for(const i of [...visible].sort((i,j)=>xyz[i][2]-xyz[j][2]))bead(xyz[i],i);
        const focus=cut?view.patch:view.selected;
        if(focus){
          const xy=focus.ids.map(i=>screen(xyz[i]));
          path(xy,ink,stroke*3,gold);path([...xy,xy[0]],pink,stroke*1.6);
          if(!cut)for(const i of focus.ids)bead(xyz[i],i);
        }
        return;
      }
      // The upper and lower hull are graphs over the SAME 3-ball.
      // Along a viewing ray the upper graph is concave and the lower
      // convex. Their directional slopes therefore give an exact painter
      // order, still valid when each tet shrinks inside its own cell.
      const cells=[];
      for(const f of geometry.cells)if(sheet*f.n[3]>0){
        const order=sign*turn(f.n)[2]/abs(f.n[3]);
        cells.push({cell:f,order});
      }
      cells.sort((a,b)=>a.order-b.order);
      for(const {cell} of cells){
        const {ids}=cell;
        const pts=ids.map(i=>xyz[i]);
        const center=pts[0].map((_,k)=>pts.reduce((sum,p)=>sum+p[k],0)/4);
        const corners=pts.map(p=>p.map((x,i)=>mix(x,center[i],gap)));
        const visible=new Set();
        for(let j=0;j<4;j++){
          const face=[(j+1)%4,(j+2)%4,(j+3)%4], [a,b,c]=face.map(k=>pts[k]);
          let normal=unit(cross(sub(b,a),sub(c,a)));
          if(inner(normal,sub(pts[j],a))>0)normal=normal.map(x=>-x);
          if(normal[2]<=0)continue;
          const xy=face.map(k=>screen(corners[k]));
          path(xy,ink,stroke*.78,shade(normal,sheet>0?174:14));
          view.hits.push({cell,xy});
          for(const k of face)visible.add(k);
        }
        for(const k of visible)bead(corners[k],ids[k],gap?.4:.8);
      }
      if(!view.selected)return;
      circ(cx,cy,size+1,paper+'a0');
      if(view.selected.n[3]*sheet<0)return;
      const pts=view.selected.ids.map(i=>xyz[i]);
      const center=pts[0].map((_,k)=>pts.reduce((sum,p)=>sum+p[k],0)/4);
      const mag=124/max(...pts.map(p=>max(abs(p[0]-center[0]),abs(p[1]-center[1]))));
      const polygon=view.patch?view.patch.ids.map(i=>turn(view.section.points[i]).map(v=>sign*v)):[];
      // Outline the selected cell even when it rotates behind other
      // cells. The inset removes translation and scale, retaining the
      // camera orientation and the exact same edge intersections.
      function detail(project,scale){
        const p=pts.map(project);
        for(let j=0;j<4;j++){
          const face=p.filter((_,i)=>i!==j);
          path(face,ink,4*scale,gold+'68');
        }
        if(polygon.length){
          const q=polygon.map(project);
          path(q,ink,8*scale,polygon.length===3?'#66e4c5':'#ff9848');
          path([...q,q[0]],pink,4*scale);
          for(const a of q)circ(...a,5*scale,white,ink,2*scale);
        }
        p.forEach((a,i)=>circ(...a,13*scale,model.tracks[view.selected.ids[i]].color,ink,3*scale));
      }
      detail(p=>screen(p.map((x,i)=>mix(x,center[i],gap))),min(.86,size/140));
      tag('TET '+(geometry.cells.indexOf(view.selected)+1),800,175,31,gold,ink);
      detail(p=>[800+mag*(p[0]-center[0]),360-mag*(p[1]-center[1])],1);
      label('DETAIL',800,531,28,ink,type);
      label(polygon.length===3?'TRIANGLE':polygon.length===4?'QUAD':'NO PATCH',800,582,32,ink,type);
    }
    // Trace a chord after normalizing it back to S^n. Dropping z first
    // would leave a gap between the two drawings of its seam point.
    function seamArc(a,b,project,steps=5){
      return run(t=>project(meshTools.spherical(a.q,b.q,t)),0,1,steps);
    }
    function boundary(loop,project,steps){
      if(loop.length===2)return seamArc(loop[0],loop[1],project,steps);
      return loop.flatMap((a,i)=>seamArc(a,loop[(i+1)%loop.length],project,steps).slice(1));
    }
    // A translucent wire drawing keeps the interior edges of the tet
    // mesh visible. Shared edges are only drawn once, even in S⁴.
    function waveWires(model,frame,s,project,hits,seam=true){
      const {vertices,hit}=frame;
      const dim=model.n,N=vertices.length,light=min(1,sqrt(32/N));
      for(const {i,j,cells} of model.mesh.edges){
        const a=vertices[i],b=vertices[j];
        if(s*a.sign>0&&s*b.sign>0)continue;
        const line=seamArc(s*a.sign>0?hit(a,b):a,s*b.sign>0?hit(a,b):b,project,N>64?3:5);
        if(hits)hits.push({line,cells});
        path(line,dim===3?ink+'8a':ink+'55',(dim===3?3.5:2.3)*light);
      }
      if(!seam)return;
      for(const c of model.mesh.cells){
        const first=vertices[c.ids[0]].sign;
        if(c.ids.every(i=>vertices[i].sign===first))continue;
        const {border}=frame.split(c);
        if(border.length<2)continue;
        const xy=boundary(border,project,5);
        path(xy,dim===3?'#9e265d':'#9e265d65',dim===3?4:2*light,border.length>=3?'#e9487809':null);
      }
    }
    // The reference cell and the two ball drawings use the same clipped
    // face lists. Only their projections differ. In particular a 2:2
    // crossing adds a quadrilateral cap to BOTH halves of a tetrahedron.
    function seamScene(model,u,view,now,copy,joined){
      const {n,tracks}=model,cell=view.cell;
      const frame=meshTools.seamFrame(now),cut=frame.split(cell);
      const {border,corners,parts}=cut;
      const f=view.fold||0,shape=meshTools.foldFrame(f,view.tiltZ??.86);
      const R=266,cy=352,middle=598,cx=s=>middle+s*R*shape.gap;
      const angle=n===4?view.wAngle:0;
      const turn=meshTools.camera(view.ballCamera);
      const project=(p,s)=>{
        const a=turn([p.x*cos(angle)+p.w*sin(angle),vertical*p.y-camera*p.d,vertical*p.d+camera*p.y]);
        return [middle+R*shape.profile(a[0],p.z,s)[0],cy-R*a[1]];
      };
      function fillPiece(j,outline){
        for(const face of parts[j]){
          if(face===border)continue;
          const poly=outline(face);
          path(poly,ink,6,j===0?'#02bbb9ae':'#fa512bb0');
          path([...poly,poly[0]],gold,2.5);
        }
      }
      function join(outline,point){
        if(border.length>1&&(cut.split||border.length<corners.length)){
          const poly=outline(border);
          if(border.length>2)poly.push(poly[0]);
          path(poly,ink,12-5*f,border.length>2?(f===1?'#ff548a65':'#ff548ac0'):null);
          path(poly,white,8-3*f);path(poly,pink,5-2*f);
        }
        for(const a of border){
          const [x,y]=point(a);
          circ(x,y,10,white,ink,3);circ(x,y,5,pink);
        }
      }
      function vertex(p,a,r){
        circ(...p,r+3,white,ink,3);
        circ(...p,r,tracks[a.i].color,ink,2);
        label(refOrder.indexOf(a.i)+1,...p,1.44*r,ink,bold);
      }
      const refOrder=cell.ids.slice().sort((a,b)=>tracks[a].seam-tracks[b].seam);
      const orient=meshTools.camera(view.tetCamera);
      const ref=n===3?[[1384,345],[1256,554],[1512,554]]:
        [[-1,-1,1],[1,1,1],[-1,1,-1],[1,-1,-1]].map(v=>{
          const [a,b]=orient(v);
          return [1384+86*a,455-84*b];
        });
      function flat(p){
        const a=ref[refOrder.indexOf(p.i)],b=ref[refOrder.indexOf(p.j)];
        return [mix(a[0],b[0],p.t),mix(a[1],b[1],p.t)];
      }
      // The small end view uses the very same transformation, restricted
      // to one diameter and the z axis. A ball becomes an interval here.
      function profile(){
        const point=(s,t)=>{
          const [x,z]=shape.profile(cos(t),-s*sin(t),s);
          return [1384+81*x,175-81*z];
        };
        label('EDGE ON',1384,43,29,ink,type);
        for(const t of [0,PI])dash(sides.map(s=>point(s,t)),pink,3);
        for(const s of sides){
          const arc=run(t=>point(s,t),0,PI,48);
          path(arc,ink,14);path(arc,s<0?blue:red,8);
          for(const t of [0,PI])circ(...point(s,t),8,pink,ink,3);
        }
      }
      function cap(s){
        const x=cx(s);
        const hull=run(t=>[x+R*cos(t)*(s*cos(t)<0?shape.innerWidth:shape.outerWidth),cy-R*sin(t)],0,tau,128);
        withInk(1-.44*f,()=>path(hull,ink+'96',4,s<0?'#77ccbc6e':'#ff835363'));
        // Latitude curves bow into the restored coordinate. The ellipse
        // marks the projected skin, shared point-for-point at closure.
        for(let i=-3;i<=3;i++){
          const v=i/4,h=radius(v);
          path(run(t=>{
            const [a]=shape.profile(h*cos(t),-s*h*sin(t),s);
            return [middle+R*a,cy-R*v];
          },0,PI,48),ink+'37',2);
        }
        for(let j=-2;j<=2;j++){
          const a=j*PI/6;
          path(run(t=>{
            const [b]=shape.profile(sin(a)*cos(t),-s*cos(a)*cos(t),s);
            return [middle+R*b,cy-R*sin(t)];
          },-PI/2,PI/2,44),ink+'37',2);
        }
        if(s<0||f<1)oval(x,cy,R*shape.c,R,null,ink+'65',3);
        const arc=run(t=>[x+s*R*cos(t)*shape.outerWidth,cy-R*sin(t)],-PI/2,PI/2);
        path(arc,ink,7);path(arc,s<0?blue:red,4);
      }
      profile();
      const closed=f===1,unmarked=closed&&view.showCut===false;
      if(closed)tag('ONE SPHERE',middle,42,34,ink,white);
      else{
        tag('TEAL  /  +z',298,42,30,ink,'#93efda',-.02);
        tag('RED  /  −z',898,42,30,ink,'#ffb698',.02);
      }
      if(unmarked){
        circ(middle,cy,R,'#fff3d6',ink,5);
        for(const k of [-.75,-.5,-.25,0,.25,.5,.75]){
          path(run(t=>[middle+R*k*cos(t),cy-R*sin(t)],-PI/2,PI/2),ink+'33',2);
          path([[middle-R*radius(k),cy+R*k],[middle+R*radius(k),cy+R*k]],ink+'33',2);
        }
      }else for(const s of sides)cap(s);
      // Draw both backgrounds, then both highlighted pieces. Never paint
      // the second ball over a fragment of the first one during closure.
      if(!joined&&!view.solo)for(const s of sides){
        const here=p=>project(p,s);
        withInk(.77-.37*f,()=>waveWires(model,frame,s,here,view.links,!unmarked));
        for(const a of frame.vertices)if(a.sign*s<=0){
          circ(...here(a.q),min(9,47/sqrt(now.length)),tracks[a.i].color,ink,2);
        }
      }
      if(!joined&&!closed&&cut.split)for(const a of border){
        const points=sides.map(s=>project(meshTools.spherical(a.q),s));
        dash(points,white,5);dash(points,pink,3);
      }
      for(const [j,s] of sides.entries()){
        const projectHere=p=>project(p,s);
        if(joined){
          if(s*now[0].z<=1e-10&&!(closed&&s>0&&abs(now[0].z)<1e-10)){
            const here=projectHere(now[0]);
            burst(...here,74,16,u===.5?pink:gold);dot(...here,44,1,'whee');
          }
          continue;
        }
        const outline=loop=>boundary(loop,projectHere,14);
        if(!unmarked)fillPiece(j,outline);
        else if(j===0){
          // At closure both copies have exactly the same map. Restore
          // the original faces and omit the artificial internal cap.
          const faces=n===3?[corners]:corners.map(a=>corners.filter(p=>p!==a));
          for(const face of faces)path(outline(face),ink,5,gold+'98');
        }
      }
      if(!joined){
        if(!unmarked)for(const s of closed?[-1]:sides){
          const here=p=>project(p,s);
          join(loop=>boundary(loop,here,14),a=>here(meshTools.spherical(a.q)));
        }
        for(const s of sides)for(const a of corners){
          if(a.sign*s<=0&&!(closed&&s>0&&!a.sign))vertex(project(a.q,s),a,18);
        }
      }
      tag((n===3?'TRIANGLE ':'TET ')+(model.mesh.cells.indexOf(cell)+1),1384,297,30,gold,ink);
      if(joined){
        label('ONE POINT',1384,420,37,ink,bold);
        label(u===.5?'−P':'P',1384,500,64,ink,type);
      }else{
        const outline=loop=>loop.map(flat);
        fillPiece(0,outline);fillPiece(1,outline);
        join(outline,flat);
        for(const a of corners)vertex(flat(a),a,17);
        const touching=n-cut.pos-cut.neg;
        label(touching?touching+' ON SEAM':cut.pos+' TEAL   '+cut.neg+' RED',1384,616,28,ink,type);
      }
      // Zoom the canvas ruler to this handoff. The main slider still
      // covers the entire lap, including the return crossing.
      const {before,after,times}=view.interval,base=u>.5?.5:0;
      const clockX=t=>155+1290*clamp((t-before)/(after-before));
      const indicator=clockX(u-base);
      view.ticks=[];
      path([[155,693],[1445,693]],ink,5);
      if(times.length){
        path([[clockX(times[0]),693],[clockX(times[times.length-1]),693]],pink,10);
        refOrder.forEach((id,j)=>{
          const x=clockX(times[j]);
          view.ticks.push({x,t:times[j]+base});
          vertex([x,693],{i:id},16);
        });
      }
      path([[indicator,668],[indicator-15,644],[indicator+15,644]],ink,4,gold);
      label(Math.round(360*(before+base))+'°',84,693,30,ink,type);
      label(Math.round(360*(after+base))+'°',1516,693,30,ink,type);
      caption(copy);
    }
    let paintWhole;
    // Display the very same polygons on the knife and facing the viewer.
    // The section of the convex wave is convex too, so outward-facing
    // patches tile the visible side without any painter-order guess.
    function sliceScene(model,view,now){
      const tools=typeof module!=='undefined'?require('./dot-whole.js'):DotWhole;
      const cut=tools.section(model,now,view);
      const {points,cells,triangles,dots,h,left,kind}=cut;
      const X=407,Y=1193,cy=376,R=298,angle=view.openCut*PI/180;
      const plane=cy-R*h*cos(angle),r=radius(h)*R;
      const xy=([x,y],cx)=>[cx+R*x,cy-R*y];
      const leftXY=p=>xy(left(p),X);
      const leftDots=dots.map(leftXY),rightPoints=points.map(p=>xy(p,Y));
      const leftPoints=points.map(p=>leftXY([...p,h]));
      const active=view.sliceTet,tracked=view.followCut;
      const magenta='#d72864',ochre='#a45814';
      const center=[0,1,2].map(k=>points.reduce((s,p)=>s+p[k],0)/(points.length||1));
      const patches=cells.map(p=>{
        const [a,b,c]=p.ids.map(i=>points[i]);
        const n=meshTools.unit(meshTools.cross(meshTools.sub(b,a),meshTools.sub(c,a)));
        if(meshTools.dot(meshTools.sub(a,center),n)<0)for(let k=0;k<3;k++)n[k]*=-1;
        return {...p,n};
      });
      const target=patches.find(p=>p.source===active);
      const front=patches.filter(p=>p.n[2]>1e-9);
      const vertex=cut.origins.findIndex(p=>p.i===view.dotIndex&&p.j===p.i);
      const behind=tracked&&kind==='surface'&&!front.some(p=>p.ids.includes(vertex));
      const signed=x=>(x>=.005?'+':x<=-.005?'−':'')+abs(x).toFixed(2);
      const labelH='W = '+signed(h);
      const quads=triangles.length-cells.length;
      const faces=triangles.length+' TRIANGLE'+(triangles.length===1?'':'S');
      const cellIndex=active?model.mesh.cells.indexOf(active)+1:0;
      const who='Dot '+(view.dotIndex+1);
      const copy=kind==='coincident'?'The whole wave is at this height.|Turn Y–W to cut across it.':
        kind==='empty'?'The knife misses the wave.|Move W toward the teal band or choose Follow Dot.':
        cut.collapsed?'All the Dots meet.|The wave and its cut have shrunk to one point.':
        kind!=='surface'?'The knife just touches the mesh.|The cut has shrunk to '+(kind==='point'?'a point.':'an edge.'):
        active?'Tetrahedron '+cellIndex+(target?(target.ids.length===4?' makes two triangles.':' makes one triangle.'):' makes no triangles here.')+
          '|'+(target?'Pink outlines the parent and its cut. Tap again to clear.':'Its four Dots are still moving. Watch for the next cut.'):
        (tracked?who+(behind?' is on the far side of the cut.':' rides the gold slice.'):'The knife stays at '+labelH+'.')+'|'+
        (view.openCut===90?'The two gold meshes match point for point.':
          view.openCut===0?'The line on the left opens into the mesh on the right.':
          behind?'The dashed ring sees through the mesh. Drag to turn it.':
          'Tip the slice to 90° to line up the two gold meshes.');
      view.sliceInfo={copy,h,kind,count:triangles.length};
      view.dotPins=leftDots.map(([x,y],id)=>({x,y,id,z:dots[id][2]})).sort((a,b)=>a.z-b.z);

      tag(model.mesh.cells.length+' TETRAHEDRA',X,39,33);
      tag(faces,Y,39,33,ink,gold,.018);
      circ(X,cy,R,white+'a6',ink+'84',3);
      circ(Y,cy,R,white+'a6',ink+'84',3);
      if(r>1&&R-r>6)dash(run(t=>[Y+r*cos(t),cy+r*sin(t)],0,tau,100),ochre+'80',2);
      // Left: a projection of the glued tetrahedral mesh. Keep the
      // original seam colors faint beneath the live, overprinted cut.
      if(!cut.collapsed){
        const geo=tools.geometry(model,now,view);
        geo.project.screen=cut.screen;
        if(!paintWhole)paintWhole=tools.raster(makeCanvas);
        withInk(.66-.35*sin(angle),()=>paintWhole(g,geo,{fold:1,showCut:true},false,[X,cy,R]));
      }
      const rail=57;
      path([[rail,cy-R],[rail,cy+R]],ink+'72',4);
      path([[rail,cy-R*cut.low],[rail,cy-R*cut.high]],blue,14);
      for(const i of [-1,0,1]){
        const y=cy-i*R;
        path([[rail-13,y],[rail+13,y]],ink,3);
        label(['−1','0','+1'][i+1],rail,y+(i>0?-26:26),23,ink,type);
      }
      const level=cy-R*h;
      path([[rail,level],[rail+25,level],[X-r,plane]],ochre,3);
      circ(rail,level,12,gold,ink,4);
      oval(X,plane,r,r*sin(angle),'#ffda3538',ochre,4);
      if(!view.openCut)path([[X-r,plane],[X+r,plane]],gold,7);

      function fillCut(pixels,main){
        if(kind==='point')circ(...pixels[0],11,gold,ink,4);
        if(kind==='edge')path(pixels,ink,6);
        if(!main&&view.openCut===0)return;
        for(const {ids,n,source} of front){
          const poly=ids.map(i=>pixels[i]);
          const v=clamp(.45-.28*n[0]+.4*n[1]+.14*n[2]);
          const tone='rgb(255,'+floor(147+98*v)+','+floor(12+114*v)+')';
          path(poly,null,0,source===active?'#ff99b0':tone);
          if(main)view.hits.push({cell:source,xy:poly});
        }
        // Ink diagonals once. Each dashed line splits one four-sided cut.
        g.save();g.beginPath();
        const visible=new Set();
        for(const {ids} of front){
          const ps=ids.map(i=>pixels[i]);
          g.moveTo(...ps[0]);for(const p of ps.slice(1))g.lineTo(...p);
          g.closePath();for(const i of ids)visible.add(i);
        }
        brush(null,ink,main?3:2.5);g.restore();
        for(const {ids} of front)if(ids.length===4)
          dash([pixels[ids[0]],pixels[ids[2]]],ink+'cd',main?3:2);
        if(main)for(const i of visible)circ(...pixels[i],3.8,ink);
        if(target){
          const ps=target.ids.map(i=>pixels[i]);
          path([...ps,ps[0]],white,10);path([...ps,ps[0]],magenta,6);
          if(ps.length===4)dash([ps[0],ps[2]],magenta,4);
        }
      }
      fillCut(leftPoints,false);
      fillCut(rightPoints,true);
      if(active)for(const i of active.ids)for(const j of active.ids)if(i<j){
        const edge=[leftDots[i],leftDots[j]];
        path(edge,white,8);path(edge,magenta,4);
      }
      const bead=min(11,58/sqrt(dots.length));
      const spread=min(1,5*(cut.high-cut.low));
      if(!cut.collapsed)for(const {id,x,y} of view.dotPins){
        const marked=active?.ids.includes(id);
        if(tracked&&id===view.dotIndex)continue;
        withInk(marked?1:spread*(.87-.6*sin(angle)**6),()=>circ(x,y,marked?14:bead,model.tracks[id].color,marked?magenta:ink,marked?5:2));
      }
      const pin=([x,y])=>{
        circ(x,y,27,white,ink,3);
        if(behind)dash(run(a=>[x+22*cos(a),y+22*sin(a)],0,tau,52),magenta,6);
        else circ(x,y,23,magenta);
        dot(x,y,17,1,'whee');
      };
      if(tracked||cut.collapsed){
        pin(leftDots[view.dotIndex]);
        if(tracked&&kind!=='coincident')pin(xy(dots[view.dotIndex],Y));
      }
      if(kind==='empty'||kind==='coincident')tag(kind==='empty'?'NO INTERSECTION':'ENTIRE WAVE',Y,cy,31,ink,white);
      label(labelH,X,704,32,ink,type);
      label(kind==='surface'?cells.length+' cuts  /  '+quads+' split quads':
        kind==='empty'?'0 cuts':kind==='coincident'?'One common height':'0 triangles',Y,704,30,ink,type);
      caption(copy);
    }
    function wholeScene(model,u,view,now,copy){
      const tools=typeof module!=='undefined'?require('./dot-whole.js'):DotWhole;
      const {tracks,n,mesh}=model,R=325,cy=386;
      const geo=tools.geometry(model,now,view),gap=geo.project.gap;
      const closed=view.fold===1;
      const together=u===0||u===.5||u===1;
      const scale=min(1,abs(sin(tau*u))*6);
      const main=(p,s)=>{
        const [x,y]=geo.project.screen(geo.project.rotate(p),s);
        return [800+R*x,cy-R*y];
      };
      // The fine circles give the unit scale. They stay put when the
      // Dots return to one point. The curved grid belongs to the seam.
      for(const s of closed?[1]:sides){
        const cx=800+s*R*gap;
        circ(cx,cy,R,white+'82',ink+'85',3);
        if(view.showCut||!closed)for(const a of [0,PI/3,-PI/3]){
          const grid=run(t=>main({x:sin(t)*cos(a),y:cos(t),d:sin(t)*sin(a),z:0,w:0},s),0,tau,70);
          path(grid,ink+'2d',2);
        }
      }
      const title=n===3?'TRIANGLES':'TETRAHEDRA';
      tag(tracks.length+' DOTS  /  '+mesh.cells.length+' '+title,800,37,30);
      if(!closed){
        withInk(min(1,gap*4),()=>{
          tag('+z',130,80,27,blue,white);tag('−z',1470,80,27,red,white);
        });
      }
      if(closed){
        circ(1380,cy,155,white,ink+'95',3);
        label('QUARTER TURN',1380,173,30,ink,type);
        label('Same Dots',1380,592,28,ink,type);
        // All Dots, including hidden ones, in the actual plane of rotation.
        const useW=n===4&&view.dialW;
        label(useW?'Y / W PLANE':'X / Z PLANE',220,173,30,ink,type);
        circ(220,cy,155,white,ink,3);
        dash([[65,cy],[375,cy]],ink+'66',2);dash([[220,cy-155],[220,cy+155]],ink+'66',2);
        const a=(useW?view.spinW:view.spinZ)*PI/180;
        const line=t=>[220+155*t*cos(a),cy-155*t*sin(a)];
        path([line(-1),line(1)],pink,4);
        for(const {id,r} of geo.pins){
          const x=220+155*r[useW?1:0],y=cy-155*r[useW?4:3];
          circ(x,y,id?min(9,48/sqrt(tracks.length)):11,tracks[id].color,ink,2.5);
        }
        label(Math.round(useW?view.spinW:view.spinZ)+'°',220,592,31,ink,type);
      }
      if(!together){
        if(!paintWhole)paintWhole=tools.raster(makeCanvas);
        const {main:marks,mini}=paintWhole(g,geo,view,closed);
        function beads(points,k){
          for(const {id,x,y,visible,cut} of points){
            if(!visible&&!view.xray)continue;
            if(cut)continue;
            const r=k*max(4,min(15,80/sqrt(tracks.length))*scale);
            withInk(visible?1:.58,()=>{
              if(!id)circ(x,y,r*1.48,white,ink,2*k);
              if(k===1&&r>10&&visible)dot(x,y,r,1,'whee',0,0,tracks[id].color);
              else circ(x,y,r,tracks[id].color,ink,2.4*k);
            });
          }
        }
        beads(marks,1);beads(mini,.48);
      }else{
        const p=now[0],s=p.z>=0?-1:1;
        const xy=main(p,s);
        burst(...xy,57,14,pink);dot(...xy,39,1,'whee');
        if(closed){
          const [x,y]=geo.project.screen(geo.project.rotate(p),s,true);
          dot(1380+155*x,cy-155*y,17,1,'whee');
        }
      }
      caption(copy);
    }
    function convergence({wave,progress:u,paths,copy,aim,view={mode:'side'}}){
      const {tracks,start,end,n}=wave,N=tracks.length;
      const joined=u===0||u===.5||u===1,arrived=u===.5;
      const target=arrived?end:start;
      const size=N<=16?19:N<=32?16:N<=64?13:10;
      const now=tracks.map(d=>d.orbit(u));
      const startTime=u<=.5?0:.5;
      const cx=800,cy=ballY,large=view.mode==='mesh';
      view.hits=[];
      view.links=[];
      if(view.mode==='slice'){
        sliceScene(wave,view,now);return;
      }
      if(view.mode==='whole'){
        wholeScene(wave,u,view,now,copy);return;
      }
      if(view.mode==='seam'){
        seamScene(wave,u,view,now,copy,joined);return;
      }
      const wires=view.mode==='maps'&&view.edges&&!joined?meshTools.seamFrame(now):null;
      const belongs=(q,s)=>s*q.z<=1e-10;
      const frameColor=arrived?pink:gold;
      function mark(x,y,finish,r=22){
        circ(x,y,r,white,ink,4);
        circ(x,y,r*.76,null,finish?pink:blue,6);
        circ(x,y,r*.27,ink);
      }
      function reunion(x,y,r){
        if(u!==0)burst(x,y,r*1.46,16,frameColor);
        circ(x,y,r+5,white,ink,3);
        dot(x,y,r,arrived?-1:1,'whee');
      }
      function strands(project,side=0,thin=false){
        for(const d of tracks){
          const trail=(from,to,width,col,segments)=>{
            if(from>=to)return;
            const cut=d.seam+(from>=d.seam?.5:0);
            function draw(a,b){
              if(side&&!belongs(d.orbit((a+b)/2),side))return;
              path(run(t=>project(d.orbit(t)),a,b,segments),col,width);
            }
            if(side&&cut>from&&cut<to){draw(from,cut);draw(cut,to)}
            else draw(from,to);
          };
          if(paths)trail(startTime,startTime+.5,thin?2:3.5,ink+(N>40?'2a':'40'),44);
          const from=max(0,u-.053);
          trail(from,u,thin?6:8,ink+'bb',7);
          trail(from,u,thin?3:4,d.color,7);
        }
      }
      if(!large)for(const s of sides){
        const x=ballX(s),project=p=>ballPixel(p,s);
        tag(s<0?'TEAL BALL':'RED BALL',x,42,31,ink,white,s*.02);
        const k=ballSize/rc;
        g.save();g.translate(x-k*xc,cy-k*ys(s));g.scale(k,k);
        ball(s,0,1,1,false);
        g.restore();
        if(wires)waveWires(wave,wires,s,project);
        strands(project,s);
        if(belongs(start,s))mark(...project(start),false);
        if(belongs(end,s))mark(...project(end),true);
        if(joined){
          if(belongs(target,s))reunion(...project(target),34);
        }else{
          for(let i=N-1;i>=0;i--){
            if(!belongs(now[i],s))continue;
            const [x,y]=project(now[i]),d=tracks[i];
            const dir=d.orbit(u+.002).x<now[i].x?-1:1;
            if(view.selected&&view.mode==='maps'&&view.selected.ids.includes(i))circ(x,y,size+13,gold,pink,5);
            else if(!i)circ(x,y,size+9,white,ink,2.5);
            dot(x,y,i?size:size+4,dir,'whee',0,0,d.color);
          }
        }
      }
      function sideView(x0,y0,L){
        const pos=(d,t)=>[x0-L*cos(tau*t),y0-L*d.ordinate*sin(tau*t)];
        circ(x0,y0,L,white,ink,4);
        dash([[x0,y0-L],[x0,y0+L]],ink+'80',3);
        for(const d of tracks){
          path(run(t=>pos(d,t),startTime,startTime+.5,52),ink+(N>32?'24':'46'),N>32?1.8:2.3);
        }
        const left=x0-L,right=x0+L;
        mark(left,y0,false,15);mark(right,y0,true,15);
        label('P',left-(large?9:65),y0-(large?77:0),31,ink,type);
        label('−P',right+(large?11:71),y0-(large?77:0),31,ink,type);
        if(joined)reunion(arrived?right:left,y0,large?23:32);
        else{
          const x=x0-L*cos(u*tau),height=L*abs(sin(u*tau));
          path([[x,y0-height],[x,y0+height]],ink,large?17:9);
          path([[x,y0-height],[x,y0+height]],gold,large?12:5);
          for(let i=N-1;i>=0;i--)circ(...pos(tracks[i],u),large?3:i?min(9,136/N+3):12,tracks[i].color,ink,large?1:2.4);
        }
      }
      function globe(x,y,r,sheet=0){
        g.save();g.setLineDash([9,10]);
        circ(x,y,r,null,ink+'63',2.5);g.restore();
        if(joined)reunion(x,y,large?48:36);
        else{
          meshPicture(wave,u,view,x,y,r,sheet);
          // Keep the meeting visible even below a screen pixel.
          withInk(1-ease(r*abs(sin(tau*u))/24),()=>dot(x,y,17,1,'whee'));
        }
      }
      if(large){
        const dial=n===3?235:800;
        if(n===3||!view.selected||joined){
          label('SIDE VIEW',dial,173,30,ink,type);
          sideView(dial,364,n===3?145:103);
          label('RADIUS',dial,561,29,ink,type);
          label(abs(sin(tau*u)).toFixed(2),dial,610,55,ink,bold);
        }
        if(n===3){
          tag('THE S² WAVE',800,43,35);
          globe(800,374,303);
          label(N,1360,258,85,ink,bold);
          label('DOTS',1360,328,32,ink,type);
          label(wave.mesh.cells.length,1360,436,85,ink,bold);
          label('TRIANGLES',1360,505,32,ink,type);
        }else{
          for(const sheet of [1,-1]){
            const x=800-sheet*457,count=wave.mesh.cells.filter(c=>c.n[3]*sheet>0).length;
            tag((sheet>0?'A':'B')+'  /  '+count+' TETS',x,43,35,ink,sheet>0?'#88edda':'#ffab87');
            globe(x,374,302,sheet);
          }
        }
      }else if(view.mode==='side'){
        tag('SIDE VIEW',cx,42,31);sideView(cx,cy,190);
      }else{
        tag(n===3?'S²  /  '+wave.mesh.cells.length+' TRIANGLES':'CUT THROUGH S³',cx,42,31);
        globe(cx,cy,213);
      }
      // The strip uses the same projection as the single-Dot view.
      // For S⁴ we superimpose the rows and also show the (y,w) disk.
      if(!large){
        const outer=n===4?radius(now[0].w):1;
        for(let i=-5;i<=5;i++){
          const h=i/5;
          withInk(.46,()=>swatch(800+675*h*outer,610,55*outer*radius(h)));
        }
        strands(inRow,0,true);
        mark(...inRow(start),false,13);mark(...inRow(end),true,13);
        if(joined)pin(...inRow(target),13);
        else for(let i=N-1;i>=0;i--)circ(...inRow(now[i]),i?8:12,tracks[i].color,ink,3);
      }
      const scrubX=125+1350*u;
      path([[125,705],[1475,705]],ink,4);
      for(let i=0;i<=4;i++)circ(125+337.5*i,705,7,i===2?pink:white,ink,3);
      pin(scrubX,705,10);
      label('0°',75,705,25,ink,type);label('360°',1538,705,25,ink,type);
      if(n===4&&!large){
        const disk=p=>[168+73*p.y,806-73*p.w];
        circ(168,806,73,white,ink,3);
        for(let i=-4;i<=4;i++){
          const w=i/5,r=radius(w);
          path([disk({y:-r,w}),disk({y:r,w})],ink+'50',2);
        }
        for(let i=N-1;i>=0;i--)circ(...disk(now[i]),i?5:8,tracks[i].color,ink,2);
        label('+w',57,756,27,ink,type);label('−w',57,852,27,ink,type);
        const [a,b]=copy.split('|');
        label(a,918,770,46,ink,bold,'center',1240);
        label(b,918,837,35,ink,type,'center',1240);
      }else caption(copy);
      if(aim){
        const {x,y,dx,dy}=aim,r=hypot(dx,dy);
        if(r>10)place(x,y,1,atan2(dy,dx),()=>{
          const k=min(r*.5,25);
          path([[0,0],[r-k,0]],ink,16);path([[0,0],[r-k,0]],gold,8);
          path([[r,0],[r-k,-k*.6],[r-k,k*.6]],ink,5,gold);
        });
      }
    }
    function ending(){
      place(800,377,1,.02,()=>{
        label('THE END',0,0,287,ink,heavy);
        withInk(at(174.45,174.55),()=>tag('REMOVED BY DOT',-12,56,97,red,white,-.131));
      });
      const k=at(173,176.05);
      dot(362+936*k,627-140*sin(k*PI)+6*sin(4*t),57+39*k,k>.96?-1:1,'whee',0,.16);
      withInk(at(176,176.2),()=>label('No dead ends. Still late.',761,776,51,ink,type));
    }
    function paint(time,manual=null){
      t=time;
      g.save();g.lineCap='round';g.lineJoin='round';
      g.drawImage(stock,0,0);
      if(manual){
        if(manual.wave){convergence(manual);g.restore();return}
        if(manual.orbit){flight(manual);g.restore();return}
        if(manual.q&&manual.n===2)followLatitude(manual);
        else if(manual.q)journeyScene(manual);
        else if(manual.n===1)roads(manual);
        else if(manual.n===2)diskAct(manual);
        else if(manual.n===4&&abs(manual.w)===1){
          circ(800,392,19,gold,ink,5);
          tag(manual.w>0?'TOP TIP':'BOTTOM TIP',800,244,38);
        }else {
          ballsAct(manual);
          if(manual.n===4){
            tag('4-BALLS SLICED',420,46,27);
            tag('BALLS SLICED AGAIN',1110,46,27);
          }
        }
        if(manual.park){
          if(manual.n===2)diskRider(manual);
          else if(abs(manual.w)===1)rider(800,392,35,1,false,'mad');
          else ballRider(manual);
        }
        caption(manual.copy);
      }else if(t<4.96)title();
      else if(t<40.42)roads();
      else if(t<78.04){diskAct();diskRider()}
      else if(t<travelStart){ballsAct();ballRider()}
      else if(t<credits)journeyScene();
      else ending();
      g.restore();
    }
    return paint;
  }
  return {road,ride,section,cue,studio,traveler,journey,lapPoint,greatCircle,inBall,onGlobe,inRow,rowPhase,
    pickBall,ballPixel,throwDot,rowBadge,wave,travelStart,fourStart,credits,duration};
})();
if(typeof module!=='undefined')module.exports=DotArt;
