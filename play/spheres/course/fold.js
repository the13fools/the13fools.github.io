const BoundaryFold=(()=>{
  'use strict';
  const {PI,sin,cos,abs,sqrt,hypot,min,max,round,atan2}=Math;
  const {camera,pen,gold,ink,colors}=Hemispheres;
  const $=id=>document.getElementById(id),rad=PI/180;
  const paint=$('caps'),surface=paint.getContext('2d');
  const el=$('sewing'),ctx=el.getContext('2d'),p=pen(ctx);
  const sample=$('templatePair'),key=sample.getContext('2d'),mini=pen(key);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let open=false,balls=false,f=0,w=0,angle=125,yaw=0,pitch=0,manual=false;
  let W,H,ratio,pixels,depth,drag=null,frame=0,last=0,mode='',delay=0;
  const all=()=>balls&&$('cages').checked;
  const at=(fn,n=100)=>Array.from({length:n+1},(_,i)=>fn(2*PI*i/n));
  const bound=x=>min(1,max(0,x));
  function resize(){
    if(!open||!el.clientWidth)return;
    W=el.clientWidth;H=el.clientHeight;
    ratio=min(devicePixelRatio||1,1.65,Math.sqrt(710000/(W*H)));
    for(const c of [el,paint,sample]){
      c.width=round(c.clientWidth*ratio);
      c.height=round(c.clientHeight*ratio);
    }
    pixels=surface.createImageData(paint.width,paint.height);
    depth=new Float32Array(pixels.width*pixels.height);
    for(const c of [ctx,key]){
      c.setTransform(ratio,0,0,ratio,0,0);
      c.lineJoin=c.lineCap='round';
    }
    draw();
  }

  function miniature(){
    const width=sample.clientWidth,height=sample.clientHeight;
    const r=min(width*.196,height*.394),cy=height/2;
    key.clearRect(0,0,width,height);
    const view=balls?camera(.39,-.45):camera(0,0);
    const c=sqrt(max(0,1-w*w));
    for(const side of [-1,1]){
      const x=(2+side)*width/4,col=side<0?'#11765e':'#7355af';
      const pos=(a,b,z=0)=>{
        const [u,v,t]=view([-side*a,b,z]);
        return [x+r*u,cy-r*v,t];
      };
      mini.disc([x,cy],r,col+'16',col+'8c',1.4);
      if(balls){
        for(let j=0;j<4;j++){
          const a=j*PI/4;
          mini.wire(at(t=>pos(sin(t)*cos(a),sin(t)*sin(a),cos(t))),col);
        }
        for(const z of [-.66,0,.66]){
          const u=sqrt(1-z*z);
          mini.line(at(t=>pos(u*cos(t),u*sin(t),z)),col+'40');
        }
      }
      const rim=t=>pos(c*cos(t),c*sin(t),w);
      mini.line(at(rim),col,2);
      key.fillStyle=col+'30';key.fill();
      if(!balls){
        for(let j=0;j<6;j++){
          const a=j*PI/6;mini.line([rim(a),rim(a+PI)],col+'50');
        }
        mini.disc([x,cy],r/2,null,col+'55');
      }
      if(!balls||w===0){
        const a=pos(1,0),b=pos(-1,0);
        for(const [pt,n] of [[a,'1'],[b,'2']]){
          mini.disc(pt,7.7,ink);mini.label(pt,n,'white',10);
        }
      }
      mini.bead(rim(angle*rad),6.3);
    }
  }
  function draw(){
    if(!open||!pixels)return;
    const g=FoldGeometry.shape(f),S=g.S,C=g.C;
    // The optional oblique projection displaces a section according to w.
    // Within each section the camera remains exactly orthographic.
    const cage=all(),dx=cage?.55:0,dy=cage?.26:0;
    if(!manual){
      yaw=.09+.27*S*S;
      pitch=.15+1.03*sin(min(1,f*1.4)*PI/2);
    }
    const view=camera(yaw,pitch);
    // Each bent half fits in a unit ball about its rim center. Include
    // the displaced layers when bounding the projection after a drag.
    const [ex,ey]=view([1,0,0]);
    const halfWidth=max(1+C,hypot(1,dx)+C*abs(ex));
    const halfHeight=max(1.04,hypot(1,dy)+C*abs(ey));
    const scale=min((W/2-17)/halfWidth,(H/2-16)/halfHeight);
    const origin=[W*.5,H*.5];
    const project=([x,y,z,k])=>{
      const [a,b,c]=view([x,y,z]);
      return [origin[0]+scale*(a+k*dx),origin[1]-scale*(b+k*dy),c];
    };
    const small=W<480;
    FoldGeometry.shade(pixels,depth,g,w,view,scale*ratio,
      (origin[0]+scale*dx*w)*ratio,(origin[1]-scale*dy*w)*ratio);
    surface.putImageData(pixels,0,0);
    ctx.clearRect(0,0,W,H);
    const hidden=([x,y,z])=>{
      const i=Math.floor(x*ratio),j=Math.floor(y*ratio);
      return i>=0&&j>=0&&i<pixels.width&&j<pixels.height&&depth[i+j*pixels.width]>z+.024;
    };
    // The front part of a curve is solid. Only the seam gets a dashed
    // continuation through the far side of the surface.
    function line(pts,color,thick=1,rear=null){
      let start=0,back=hidden(pts[0]);
      for(let i=1;i<pts.length;i++){
        const next=hidden(pts[i]);
        if(next!==back||i===pts.length-1){
          if(!back||rear)p.line(pts.slice(start,i+1),back?rear:color,back?1.25:thick,back?[3,5]:[]);
          start=i;back=next;
        }
      }
    }
    const sides=[-1,1];
    const rim=(s,t,k=w)=>project(g.circle(s,t,k));
    const seam=f===1?[1]:sides;
    if(cage){
      // The ball boundaries are two copies of S² indexed by (t,w).
      // Every neighboring layer folds at the same angle as the active one.
      for(const s of seam){
        const col=f===1?'#ffdc9a':colors[(s+1)/2];
        for(let i=-3;i<=3;i++){
          const k=sin(i*PI/8);
          if(abs(k-w)>.02)p.line(at(t=>rim(s,t,k),72),col+'55',1);
        }
        for(let i=0;i<5;i++){
          const a=i*PI/5;
          p.line(at(t=>project(g.lift(s,cos(t)*cos(a),cos(t)*sin(a),sin(t))),84),col+'5d',1);
        }
      }
    }
    for(const s of sides){
      const surfacePoint=(t,k)=>project(g.grid(s,t,k,w));
      const count=cage?4:8;
      for(let j=1;j<=4;j++)line(at(t=>surfacePoint(t,j/5),108),cage?'#f2faff3d':'#f2faff6b',1);
      for(let j=0;j<2*count;j++){
        const t=j*PI/count;
        line(Array.from({length:42},(_,i)=>surfacePoint(t,i/41)),cage?'#f7fff83d':'#f7fff85c',1);
      }
      const center=surfacePoint(0,0);
      if(abs(w)<.995&&!hidden(center))p.disc(center,4.1,'#fffced',ink,1.25);
    }
    for(const s of seam){
      const curve=at(t=>rim(s,t),192),color=f===1?'#ffe197':colors[(1+s)/2];
      line(curve,'#0b2536cf',4.6);
      line(curve,color,2.65,color+'ca');
    }
    const ringRadius=sqrt(1-w*w);
    // Retain several witnesses around the rim so the meeting of the
    // entire boundary can be seen even when the chosen pair is behind it.
    const hues=['#f9ffff','#ff9988','#a4eeff','#ffdc95','#ffaccb','#f4a6ef','#b5f595','#afaaff'];
    const markers=[];
    if(ringRadius>.19){
      for(let i=0;i<8;i++){
        const t=i*PI/4;
        for(const s of i===0&&w===0?[1]:seam){
          const pt=rim(s,t);
          markers.push({pt,color:hues[i],n:w===0?(i===0?'1':i===4?'2':''):''});
        }
      }
    }
    markers.sort((a,b)=>a.pt[2]-b.pt[2]);
    const selected=sides.map(s=>rim(s,angle*rad));
    for(const {pt,color,n} of markers){
      if(selected.some(q=>hypot(q[0]-pt[0],q[1]-pt[1])<(small?14:19)))continue;
      ctx.globalAlpha=hidden(pt)?.59:1;
      if(n){
        p.disc(pt,small?8:10,ink,color,1.4);p.label(pt,n,color,small?10:12);
      }else p.disc(pt,small?3.5:4.8,color,ink,1.25);
      ctx.globalAlpha=1;
    }
    const gap=2*C*(1-ringRadius*cos(angle*rad));
    if(gap>1e-7)p.link(...selected);
    for(const q of gap>1e-7?selected:[selected[0]]){
      if(hidden(q)){
        p.disc(q,small?6:8,ink,gold,2.3);p.disc(q,2,gold);
      }else p.bead(q,small?6.5:8);
    }
    miniature();
    const singular=abs(w)===1;
    $('separation').textContent=gap<1e-7?'Together':'Gap '+(gap<.005?'< 0.01':gap.toFixed(2));
    $('around').disabled=singular;
    $('cutRead').textContent=w===0?'Middle':'w = '+w.toFixed(2);
    const percent=f===1?100:min(99,round(100*f));
    $('amount').value=f===1?1000:min(999,round(1000*f));
    $('amount').setAttribute('aria-valuetext',percent+'% folded');
    $('percent').textContent=percent+'%';
    $('bend').textContent=mode==='fold'?'Ⅱ Pause':f===1?'↺ Replay':f===0?'▶ Fold':'▶ Continue';
    $('scan').textContent=mode==='scan'?'Pause':'Sweep';
    $('sliceDepth').value=round(w*100);
    $('matchHint').textContent=singular?'At this depth each disk is a point. Move back toward the middle to see a rim again.':
      f===1?'Move the gold mark. Each pair has become one point, but different pairs still occupy different places.':
      'Follow the two gold marks. The dashed line measures their separation. A hollow mark is on the far side.';
    $('foldCaption').textContent=singular?
      (f===1?'At this extreme the two tips have met. This cut contains just one point.':'At this extreme the cut through each ball is just one point.'):
      f===1?(balls?'Each cut closes into a sphere. Sweep through the depths to see the spheres that make up S³.':'Every pair has met. Drag the globe to follow the gold equator all the way around.') :
      f===0?(balls?'The colored disks are cuts through two solid balls. Fold them together, then move the cut.':'The disks touch at 1. Watch the matching dots on the two rims as the disks bend.') :
      f>.82?'Almost there. The two rims are closing along their entire length.':
      w!==0?'Away from the middle, the two smaller disks begin apart. Their rims will still meet.':
      'Point 1 stays together. The two copies of 2 travel farthest. Drag to look around the bend.';
    $('cutHint').textContent=cage?'The wire grids trace the two spherical boundaries. The solid colors show one cut through the interiors.':
      'One cut is visible. At the middle this is exactly the fold of the two disks.';
    for(const b of document.querySelectorAll('[data-bend]'))b.setAttribute('aria-pressed',abs(+b.dataset.bend/1000-f)<.001);
  }
  function stop(){
    cancelAnimationFrame(frame);mode='';last=0;delay=0;
  }
  function tick(now){
    const dt=last?min(.09,(now-last)/1000):0;
    last=now;
    if(delay>0)delay-=dt;
    else if(mode==='fold'){
      f=min(1,f+dt/7);
      if(f===1)stop();
    }else if(mode==='scan'){
      w=min(1,w+dt/5.6);
      if(w===1)stop();
    }
    draw();if(mode)frame=requestAnimationFrame(tick);
  }
  function play(kind){
    const same=mode===kind;
    stop();
    if(!same){
      if(kind==='fold'&&f===1)f=0;
      if(kind==='scan'&&w>=.999)w=-1;
      mode=kind;delay=kind==='fold'&&f===0?.85:0;
      frame=requestAnimationFrame(tick);
    }
    draw();
  }
  function activate(stage){
    stop();drag=null;
    open=stage===2||stage===3;
    if(!open)return;
    balls=stage===3;
    f=w=yaw=pitch=0;manual=false;
    $('cages').checked=true;
    $('cutControls').hidden=!balls;
    $('diskHint').hidden=balls;
    $('pieces').textContent=balls?'On the original balls':'On the original disks';
    $('foldNext').href=balls?'#s3':'#fold3';
    $('foldNext').textContent=balls?'Next · Cross the seam on S³ →':'Next · Fold two solid balls →';
    resize();
    if(!reduce.matches)play('fold');
  }
  $('bend').onclick=()=>play('fold');
  $('amount').oninput=e=>{stop();f=+e.target.value/1000;draw()};
  for(const b of document.querySelectorAll('[data-bend]'))b.onclick=()=>{stop();f=+b.dataset.bend/1000;draw()};
  $('around').oninput=e=>{angle=+e.target.value;draw()};
  $('central').onclick=()=>{if(mode==='scan')stop();w=0;draw()};
  $('scan').onclick=()=>{if(mode!=='scan'&&w===0)w=-1;play('scan')};
  $('sliceDepth').oninput=e=>{if(mode==='scan')stop();w=+e.target.value/100;draw()};
  $('cages').onchange=draw;
  $('front').onclick=()=>{manual=false;draw()};
  $('edgeView').onclick=()=>{manual=true;yaw=0;pitch=1.42;draw()};
  function spin(x,y){
    manual=true;yaw+=x*.01;pitch+=y*.01;draw();
  }
  el.onpointerdown=e=>{
    el.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  el.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    spin(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
  };
  el.onpointercancel=el.onlostpointercapture=()=>{drag=null};
  el.onkeydown=e=>{
    const change={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
    if(change){e.preventDefault();spin(...change)}
  };
  function pick(e){
    if(abs(w)>=1)return;
    const box=sample.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
    const s=x<box.width/2?-1:1;
    const r=min(box.width*.196,box.height*.394),k=sqrt(1-w*w);
    const turn=balls?camera(.39,-.45):camera(0,0);
    let dist=Infinity;
    for(let i=0;i<360;i++){
      const [u,v]=turn([-s*k*cos(i*rad),k*sin(i*rad),w]);
      const size=hypot(x-(2+s)*box.width/4-u*r,y-box.height/2+v*r);
      if(size<dist){dist=size;angle=i}
    }
    $('around').value=angle;draw();
  }
  sample.onpointerdown=e=>{sample.setPointerCapture(e.pointerId);pick(e)};
  sample.onpointermove=e=>{if(sample.hasPointerCapture(e.pointerId))pick(e)};
  const observer=new ResizeObserver(resize);observer.observe(el);observer.observe(sample);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&open){stop();draw()}});
  return {activate,pause:()=>{if(open){stop();draw()}}};
})();
