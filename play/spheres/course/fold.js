const BoundaryFold=(()=>{
  'use strict';
  const {PI,sin,cos,abs,sqrt,hypot,min,max,round}=Math;
  const {camera,pen,gold,ink,colors}=Hemispheres;
  const $=id=>document.getElementById(id),rad=PI/180;
  const paint=$('caps'),surface=paint.getContext('2d');
  const el=$('sewing'),ctx=el.getContext('2d'),p=pen(ctx);
  const sample=$('templatePair'),key=sample.getContext('2d'),mini=pen(key);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let open=false,balls=false,f=0,w=0,angle=125,yaw=0,pitch=0,manual=false;
  let W,H,ratio,pixels,depth,drag=null,frame=0,last=0,paintKey='';
  let phase=198,moving=false,bending=false,scanning=false,delay=0,slow=0,path;
  const following=()=>balls&&$('followCut').checked;
  const bead=()=>FoldGeometry.orbit(phase,balls);
  const inspector=()=>$('rimInspector').open;
  const distance=a=>(a+720)%360;
  const all=()=>balls&&$('cages').checked;
  const at=(fn,n=100)=>Array.from({length:n+1},(_,i)=>fn(2*PI*i/n));
  function resize(){
    if(!open||!el.clientWidth)return;
    W=el.clientWidth;H=el.clientHeight;
    ratio=min(devicePixelRatio||1,1.65,Math.sqrt(710000/(W*H)));
    for(const c of [el,paint,sample]){
      c.width=round(c.clientWidth*ratio);
      c.height=round(c.clientHeight*ratio);
    }
    pixels=surface.createImageData(paint.width,paint.height);
    paintKey='';
    depth=new Float32Array(pixels.width*pixels.height);
    for(const c of [ctx,key]){
      c.setTransform(ratio,0,0,ratio,0,0);
      c.lineJoin=c.lineCap='round';
    }
    draw();
  }

  // Each trail is clipped to the side where that part of the trip took
  // place. Even its oldest sample moves with the current fold.
  function track(pen,position,tiny=false,offCut=false,stroke=null){
    const q=bead(),now=position(q),r=tiny?5.4:W<480?7:9;
    const age=distance(phase-270),approach=distance(270-phase);
    const pulse=max(0,1-min(age,approach)/29);
    const ends=path.map(arc=>arc.map(position));
    for(let i=0;i<2;i++){
      const arc=path[i],pts=ends[i];
      const tail=pts.filter((_,j)=>distance(phase-arc[j].degrees)<=47);
      if(arc[0].side===q.side)tail.push(now);
      if(stroke){
        stroke(pts,'#0b1d32b0',5.4);
        stroke(pts,'#ffe2a3',2.3,'#ffecc5cd');
        if(tail.length>1)stroke(tail,'#ffb43f',4.4,'#ffd260');
      }else{
        pen.line(pts,tiny?'#fffcf3':'#0b1d32b0',tiny?4:5.4);
        pen.line(pts,tiny?'#9a5621':'#ffe2a3',tiny?1.5:2.2);
        pen.line(tail,tiny?'#c4650a':'#ffb43f',tiny?3:4.4);
      }
    }
    const one=ends[0].at(-1),two=[ends[0][0],ends[1].at(-1)];
    function pin(pt,n,side){
      const radius=tiny?7:W<480?8:10;
      const sy=n===1?1:-1;
      const v=radius+(tiny?8:16);
      const sizeX=tiny?sample.clientWidth:W,sizeY=tiny?sample.clientHeight:H;
      const y=max(radius+1,min(sizeY-radius-1,pt[1]+sy*v));
      const x=side*v*.42+(abs(y-pt[1])<r+radius+2?(side||1)*v:0);
      const loc=[max(radius+1,min(sizeX-radius-1,pt[0]+x)),y];
      pen.line([pt,loc],n===1?'#d6f8ff':'#ffbdd0',1.2);
      pen.disc(loc,radius,ink,n===1?'#c5f1ed':'#ffafc2',1.45);
      pen.label(loc,String(n),'white',radius+2);
    }
    if(tiny)pin(ends[1][0],1,1);
    pin(one,1,tiny?-1:0);
    const near=hypot(two[1][0]-two[0][0],two[1][1]-two[0][1])<(tiny?14:20);
    if(near)pin([(two[0][0]+two[1][0])/2,(two[0][1]+two[1][1])/2],2,0);
    else for(let i=0;i<2;i++)pin(two[i],2,i*2-1);
    if(!tiny&&f<1&&pulse>0){
      ctx.save();ctx.globalAlpha=pulse;
      for(const pt of two)pen.disc(pt,r+11-6*pulse,null,'#ffb8ca',2.3);
      ctx.restore();
    }
    if(offCut){
      pen.disc(now,r,ink,gold,2.6);pen.disc(now,2.5,gold);
    }else{
      pen.disc(now,r+2,'#fff6c9',ink,1.4);
      pen.bead(now,r);
    }
  }

  function miniature(){
    const width=sample.clientWidth,height=sample.clientHeight;
    const r=min(width*.196,height*.394),cy=height/2;
    key.clearRect(0,0,width,height);
    const view=balls?camera(.27,-.39):camera(0,0);
    const maps={};
    for(const side of [-1,1]){
      const x=(2+side)*width/4,col=side<0?'#11765e':'#7355af';
      const pos=(a,b,z=0)=>{
        const [u,v,t]=view([-side*a,b,z]);
        return [x+r*u,cy-r*v,t];
      };
      maps[side]=pos;
      mini.disc([x,cy],r,col+'1d',col+'8c',1.4);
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
      const rim=t=>pos(cos(t),sin(t),0);
      mini.line(at(rim),col,1.3);
      if(!balls){
        for(let j=0;j<6;j++){
          const a=j*PI/6;mini.line([rim(a),rim(a+PI)],col+'50');
        }
        mini.disc([x,cy],r/2,null,col+'55');
      }
    }
    track(mini,q=>maps[q.side](...q.v.map(x=>x*q.radius)),true);
  }
  function draw(){
    if(!open||!pixels)return;
    const g=FoldGeometry.shape(f),S=g.S,C=g.C;
    const current=g.carry(bead());
    if(following())w=current[3];
    const offCut=balls&&abs(current[3]-w)>.00001;
    // The optional oblique projection displaces a section according to w.
    // Within each section the camera remains exactly orthographic.
    const cage=all(),dx=balls?.36:0,dy=balls?.26:0;
    if(!manual){
      yaw=.04+.07*S;
      pitch=.27+1.41*S;
    }
    const view=camera(yaw,pitch);
    // Each bent half fits in a unit ball about its rim center. Include
    // the displaced layers when bounding the projection after a drag.
    const [ex,ey]=view([1,0,0]);
    const halfWidth=max(1+C,hypot(1,dx)+C*abs(ex));
    const halfHeight=max(1.04,hypot(1,dy)+C*abs(ey));
    const scale=min((W/2-18)/halfWidth,(H/2-(W<480?28:36))/halfHeight);
    const origin=[W*.5,H*.5];
    const project=([x,y,z,k])=>{
      const [a,b,c]=view([x,y,z]);
      return [origin[0]+scale*(a+k*dx),origin[1]-scale*(b+k*dy),c];
    };
    const nextKey=[f,w,yaw,pitch,balls].join('/');
    if(nextKey!==paintKey){
      FoldGeometry.shade(pixels,depth,g,w,view,scale*ratio,
        (origin[0]+scale*dx*w)*ratio,(origin[1]-scale*dy*w)*ratio);
      surface.putImageData(pixels,0,0);paintKey=nextKey;
    }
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
        for(let i=-2;i<=2;i++){
          const k=sin(i*PI/6);
          p.line(at(t=>rim(s,t,k),72),col+'48',1);
        }
        for(let i=0;i<5;i++){
          const a=i*PI/5;
          p.line(at(t=>project(g.lift(s,cos(t)*cos(a),cos(t)*sin(a),sin(t))),84),col+'46',1);
        }
      }
    }
    for(const s of sides){
      const surfacePoint=(t,k)=>project(g.grid(s,t,k,w));
      const count=cage?4:6;
      for(let j=1;j<4;j++)line(at(t=>surfacePoint(t,j/4),108),cage?'#f2faff2d':'#f2faff54',1);
      for(let j=0;j<2*count;j++){
        const t=j*PI/count;
        line(Array.from({length:42},(_,i)=>surfacePoint(t,i/41)),cage?'#f7fff83d':'#f7fff85c',1);
      }
    }
    for(const s of seam){
      const curve=at(t=>rim(s,t),192),color=f===1?'#c5e8ef':colors[(1+s)/2];
      line(curve,'#0b2536cf',4.6);
      line(curve,color,2.65,color+'ca');
    }
    if(inspector()){
      const pair=sides.map(s=>rim(s,angle*rad));
      const gap=2*C*(1-sqrt(1-w*w)*cos(angle*rad));
      const pink='#ff9abc';
      if(gap>1e-7)p.line(pair,pink,1.5,[3,5]);
      for(const pt of pair)p.disc(pt,6,pink,ink,1.5);
      $('separation').textContent=gap<1e-7?'Together':'Gap '+(gap<.005?'< 0.01':gap.toFixed(2));
      $('around').disabled=abs(w)>=1;
    }
    track(p,q=>project(g.carry(q)),false,offCut,balls?null:line);
    miniature();
    controls(C,offCut);
  }
  function text(id,value){
    if($(id).textContent!==value)$(id).textContent=value;
  }
  function controls(C,offCut){
    const pct=f===1?100:min(99,round(100*f));
    $('orbit').value=phase;
    $('amount').value=f===1?1000:min(999,round(1000*f));
    $('amount').setAttribute('aria-valuetext',pct+'% folded');
    const place=abs(phase-90)<.05?'At 1':abs(phase-270)<.05?'At 2':bead().side<0?'South':'North';
    $('orbit').setAttribute('aria-valuetext',place+' · '+round(phase)+'°');
    text('whichHalf',place);
    text('moveBead',moving?'Ⅱ Bead':'▶ Bead');
    text('percent',pct+'%');
    text('bend',bending?'Ⅱ Fold':f===1?'↺ Fold':'▶ Fold');
    text('gap2',f===1?'Closed':(C<.005?'<1':round(C*100))+'% left');
    $('gapTrack').style.setProperty('--gap',(C*48)+'%');
    text('watchCrossing',slow>0?'Resume normal speed':'Watch 2 in slow motion');
    const nearTwo=abs(phase-270)<20;
    text('foldCaption',f===1?'One closed path. The bead now passes through 2 without jumping.':
      nearTwo?(phase<=270?'At 2 the bead leaves the purple half. Look for the matching 2 on the green half.':
        'The bead has crossed to green. The space between the two marks is a gap in the drawing.'):
      f===0?'The bead crosses at 1 without a jump. The two copies of 2 are still far apart.':
      'The two copies of 2 are coming together. Each lap brings a shorter jump.');
    text('comparisonHint',f===1?'The small maps still show a jump at 2. In the large picture those two points have met.':
      'The small maps stay open. Compare the same crossing in both pictures.');
    if(balls){
      text('scan',scanning?'Pause sweep':'Sweep');
      $('sliceDepth').value=round(w*100);
      text('cutRead','w = '+(abs(w)<.005?0:w).toFixed(2));
      text('cutHint',offCut?'The hollow bead is outside this cut. Select Follow bead to bring the cut to it.':
        'The colored cut contains the bead. The gold line shows its full route through both balls.');
    }
    for(const b of document.querySelectorAll('[data-bend]'))b.setAttribute('aria-pressed',+b.dataset.bend===+$('amount').value);
  }
  // The orbit, bending and independent depth sweep are separate transports.
  // In particular, finishing a fold leaves the bead clock running.
  function pause(){
    cancelAnimationFrame(frame);
    frame=last=0;moving=bending=scanning=false;
    draw();
  }
  function schedule(){
    if(moving||bending||scanning){
      if(!frame)frame=requestAnimationFrame(tick);
    }else{
      cancelAnimationFrame(frame);frame=last=0;
    }
  }
  function update(){
    draw();schedule();
  }
  function tick(now){
    frame=0;
    const dt=last?min(.1,(now-last)/1000):0;
    last=now;
    const step=slow>0&&moving?dt/3:dt;
    if(moving){
      phase=(phase+step*48)%360;
      slow=max(0,slow-dt);
    }
    if(bending){
      if(delay>0)delay-=step;
      else f=min(1,f+step/10.8);
      if(f===1)bending=false;
    }
    if(scanning){
      w=min(1,w+dt/6);
      if(w===1)scanning=false;
    }
    update();
  }
  function movie(start=198,run=true){
    manual=false;
    f=w=yaw=pitch=slow=0;
    phase=start;
    $('followCut').checked=true;$('cages').checked=true;
    scanning=false;
    moving=bending=run;
    // Let the first open crossing happen before the two halves curl up.
    delay=start===198?2.1:.65;
    update();
  }
  function activate(stage,start){
    cancelAnimationFrame(frame);frame=last=0;
    drag=null;moving=bending=scanning=false;
    open=stage===2||stage===3;
    if(!open)return;
    balls=stage===3;
    path=FoldGeometry.route(balls);
    $('cutControls').hidden=!balls;
    $('diskHint').hidden=balls;
    $('pieces').textContent=balls?'Same bead · Open balls':'Same bead · Open disks';
    $('foldNext').href=balls?'#s3':'#fold3';
    $('foldNext').textContent=balls?'Next · Explore the separate balls →':'Next · Fold two solid balls →';
    pixels=null;
    movie(start,!reduce.matches);
    resize();
  }
  $('restartMovie').onclick=()=>movie();
  $('moveBead').onclick=()=>{moving=!moving;if(!moving)slow=0;update()};
  $('orbit').oninput=e=>{moving=false;slow=0;phase=+e.target.value;update()};
  $('watchCrossing').onclick=()=>{
    if(slow>0)slow=0;
    else {phase=233;slow=4.7}
    moving=true;update();
  };
  $('bend').onclick=()=>{
    if(f===1)f=0;
    bending=!bending;delay=0;update();
  };
  function setFold(value){bending=false;delay=0;f=value;update()}
  $('amount').oninput=e=>setFold(+e.target.value/1000);
  for(const b of document.querySelectorAll('[data-bend]'))b.onclick=()=>setFold(+b.dataset.bend/1000);
  $('around').oninput=e=>{angle=+e.target.value;draw()};
  $('rimInspector').ontoggle=draw;
  function setCut(value){
    $('followCut').checked=false;scanning=false;w=value;update();
  }
  $('central').onclick=()=>setCut(0);
  $('scan').onclick=()=>{
    if(!scanning){
      if(following()||w===0||w>=.999)w=-1;
      $('followCut').checked=false;
    }
    scanning=!scanning;update();
  };
  $('sliceDepth').oninput=e=>setCut(+e.target.value/100);
  $('followCut').onchange=()=>{scanning=false;update()};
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
  const observer=new ResizeObserver(resize);observer.observe(el);observer.observe(sample);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&open)pause()});
  return {activate,pause,current:()=>open?{phase,running:moving}:null};
})();
