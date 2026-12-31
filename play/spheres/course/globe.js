(()=>{
  'use strict';
  const {sin,cos,PI,sqrt,hypot,abs,min,max,round,atan2}=Math;
  const {camera,pen,ink,orbitHeight:k}=Hemispheres;
  const colors=['#42d5ce','#ff6847'],gold='#ffd037';
  const $=id=>document.getElementById(id);
  const world=$('world'),ctx=world.getContext('2d'),brush=pen(ctx);
  const chart=$('chart'),graph=chart.getContext('2d'),plot=pen(graph);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=matchMedia('(max-width:675px)');
  const cases=[[0,30],[65,45],[65,90]];
  const pink='#ff9dbb',blue='#7bdcff',white='#fffdeb',TAU=2*PI;
  const text=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
  const pressed=(el,on)=>{if(el.getAttribute('aria-pressed')!==String(on))el.setAttribute('aria-pressed',on)};
  const fmt=n=>abs(n)<.005?'0.00':(n<0?'−':'+')+abs(n).toFixed(2);
  const clamp=(t,lo=0,hi=1)=>min(hi,max(lo,t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const sample=(fn,n=96,start=0,end=TAU)=>Array.from({length:n+1},(_,i)=>fn(mix(start,end,i/n)));
  const dist=(x,y)=>abs(((x-y+540)%360)-180);
  const mapPt=(turn,x,y,r)=>p=>{
    const [a,b,c]=turn(p);
    return [x+r*a,y-r*b,c];
  };
  const coord=(p,q,t)=>p.map((x,i)=>mix(x,q[i],t));
  let globe,route,phase=52,running=false,slow=false,copy=null,linger=0;
  let width,height,scale,split,layout,drag,frame=0,last=0;
  const home=[[-.41,.26],[.19,.23]];
  const angles=home.map(v=>v.slice());
  const shade=document.createElement('canvas'),cache=shade.getContext('2d');
  let shadeKey='';
  function resize(){
    scale=clamp(devicePixelRatio||1,1.5,2.5);
    width=world.clientWidth;height=world.clientHeight;
    if(!width||!height)return;
    for(const canvas of [world,chart]){
      canvas.width=round(scale*canvas.clientWidth);canvas.height=round(scale*canvas.clientHeight);
      const c=canvas.getContext('2d');
      c.setTransform(scale,0,0,scale,0,0);c.lineJoin=c.lineCap='round';
    }
    const stack=narrow.matches;
    split=parseFloat(getComputedStyle($('pictures')).getPropertyValue('--left'))/100;
    const gw=stack?width:width*split,gh=stack?height*split:height;
    const bx=stack?0:gw,by=stack?gh:0,bw=width-bx,bh=height-by;
    const top=stack?23:32;
    layout={
      x:gw/2,y:(gh+top)/2,r:min((gh-top)/2-8,gw*.455),
      bx,bw,by,cy:by+(bh+top-16)/2,br:min((bh-top-30)/2,bw*.222)
    };
    render();
  }

  // Color the actual near hemisphere by the sign of x, even when viewed
  // along the seam. The texture only changes when the viewer turns it.
  function globeSurface(turn){
    const {x,y,r}=layout,N=round(2*r*scale);
    const key=[N,...angles[0]].join('/');
    if(shadeKey!==key){
      shadeKey=key;shade.width=shade.height=N;
      const image=cache.createImageData(N,N),d=image.data;
      const [ax,ay,az]=turn([1,0,0]);
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){
        const u=(2*i+1)/N-1,v=1-(2*j+1)/N,z2=1-u*u-v*v;
        if(z2<0)continue;
        const z=sqrt(z2),south=ax*u+ay*v+az*z<0;
        const light=max(0,-.44*u+.69*v+.62*z);
        const sheen=max(0,-.287*u+.395*v+.873*z)**23;
        const edge=(1-z)**2,bounce=max(0,.53*u-.72*v-.32*z)**3;
        const grain=((Math.imul(i+1,58320791)^Math.imul(j+83,1010923))>>>8)%17-8;
        const f=.21+.75*light+.24*edge+.19*bounce;
        const glint=13*light**4+55*sheen+62*edge+38*bounce+grain;
        const h=(j*N+i)*4;
        d[h]=(south?24:255)*f+glint;
        d[h+1]=(south?205:75)*f+glint+3;
        d[h+2]=(south?193:41)*f+glint+10;
        d[h+3]=255;
      }
      cache.putImageData(image,0,0);
    }
    ctx.drawImage(shade,x-r,y-r,2*r,2*r);
    brush.disc([x,y],r,null,'#d6f7efba',1.25);
  }
  function depthLine(points,col,weight,back){
    let i=0;
    for(let j=1;j<points.length;j++){
      if(j===points.length-1||(points[i][2]<0)!==(points[j][2]<0)){
        const far=points[i][2]<0;
        if(!far||back)brush.line(points.slice(i,j+1),far?back:col,weight,far?[3,5]:[]);
        i=j;
      }
    }
  }
  function diamond(pt,r){
    ctx.save();ctx.translate(pt[0],pt[1]);ctx.rotate(PI/4);
    ctx.fillStyle=pink;ctx.strokeStyle='#392437';ctx.lineWidth=1.6;ctx.setLineDash([]);
    ctx.fillRect(-r,-r,2*r,2*r);ctx.strokeRect(-r,-r,2*r,2*r);ctx.restore();
  }
  function pin(pt,color,r=4){
    brush.disc(pt,r,color,ink,1.4);
  }
  function ball(side,section,turn){
    const {bx,bw,br,cy,by}=layout;
    const color=colors[(side+1)/2],x=bx+bw*(2+side)/4,r=br*section.r;
    const pos=mapPt(turn,x,cy,br);
    const active=!section.side||section.side===side;
    const center=[x,cy];
    const wash=ctx.createRadialGradient(x-r*.34,cy-r*.4,r*.03,x,cy,r);
    wash.addColorStop(0,color+'53');wash.addColorStop(.67,color+'20');
    wash.addColorStop(.96,color+'37');wash.addColorStop(1,color+'60');
    brush.disc(center,r,wash,active?color:color+'98',active?2:1.4);
    const at=([a,b,c])=>pos([a*section.r,b*section.r,c*section.r]);
    for(let i=0;i<5;i++){
      const a=i*PI/5;
      brush.wire(sample(t=>at([sin(t)*cos(a),cos(t),sin(t)*sin(a)])),color);
    }
    for(const z of [-.7,0,.7]){
      const b=sqrt(1-z*z);
      brush.wire(sample(t=>at([b*cos(t),z,b*sin(t)])),color);
    }
    const disk=sample(t=>at([cos(t),sin(t),0]));
    ctx.beginPath();for(const [a,b] of disk)ctx.lineTo(a,b);
    ctx.fillStyle=color+(active?'21':'12');ctx.fill();
    brush.line(disk,color+'b8',1.5);
    const name=side<0?'South':'North';
    brush.label([x,by+(height-by)-10],active?'●  '+name:name,active?color:'#afc2cc',narrow.matches?12:14);
    return pos;
  }
  // A copy of each semicircle travels to its own ball. Its start and
  // finish are exact projections. Interpolating between them is a guide.
  function mapRing(arcs,targets,section){
    const t=copy,ease=x=>clamp(x)**2*(3-2*clamp(x));
    ctx.save();
    ctx.globalAlpha=clamp(t*9)*clamp((1-t)*7);
    for(let i=0;i<2;i++){
      const s=ease((t-.08-.065*i)/.47),bow=1-ease((t-.66)/.24);
      const first=targets[i][0],end=targets[i].at(-1);
      const span=min(layout.br*.54,layout.br*section.span);
      const tilt=atan2(first[1]-end[1],first[0]-end[0]);
      const pts=arcs[i].map((p,j)=>{
        const q=coord(p,targets[i][j],s),a=j*PI/(arcs[i].length-1);
        const rise=sin(a)*span*s*bow;
        q[0]-=sin(tilt)*rise;q[1]+=cos(tilt)*rise;
        q[narrow.matches?0:1]+=(i===0?-1:1)*sin(s*PI)*min(40,width*.09);
        return q;
      });
      brush.line(pts,ink,8);
      brush.line(pts,colors[i],5);
      for(let j=10;j<pts.length-1;j+=10)pin(pts[j],white,3);
      pin(pts[0],pink,5.5);pin(pts.at(-1),blue,5.5);
      if(!section.side||section.side===2*i-1){
        const j=round(atan2(abs(section.p[0]),section.p[2])*(pts.length-1)/PI);
        brush.bead(pts[j],narrow.matches?6:8);
      }
    }
    ctx.restore();
  }
  function scene(section){
    ctx.clearRect(0,0,width,height);
    const {x,y,r}=layout,view=camera(...angles[0]),turn=camera(...angles[1]);
    const pos=mapPt(view,x,y,r),spot=pos(section.p);
    globeSurface(view);
    for(let i=1;i<8;i++){
      const a=i*PI/8;
      depthLine(sample(t=>pos([sin(a)*sin(t),cos(t),cos(a)*sin(t)])),'#e0fff144',1);
    }
    for(let i=1;i<8;i++){
      const a=i*PI/8;
      depthLine(sample(t=>pos([sin(a)*sin(t),cos(a),sin(a)*cos(t)])),'#e0fff14d',1);
    }
    const seam=sample(t=>pos([0,cos(t),sin(t)]),150);
    depthLine(seam,'#14283b99',4);
    depthLine(seam,'#edfff9',2.1,'#ecfff93d');
    const track=route.map(pos);
    depthLine(track,'#192439b0',5);
    depthLine(track,gold,2.8,'#ffda8e95');
    for(let i=10;i>0;i--){
      const pt=pos(globe.point(phase-3.2*i));
      ctx.save();ctx.globalAlpha=(.74-.06*i)*(pt[2]<0?.55:1);
      brush.disc(pt,(10-i*.63)*(narrow.matches?.38:.55),gold);ctx.restore();
    }
    const tail=sample(a=>pos(globe.point(a)),18,phase-12,phase);
    depthLine(tail,gold,4.4,'#ffbf5ed4');
    const sides=[-1,1],balls=sides.map(side=>ball(side,section,turn));
    const cuts=sides.map(side=>sample(t=>section.cut(side,t),60,0,PI));
    const arcs=cuts.map(points=>points.map(pos));
    const targets=cuts.map((points,i)=>points.map(p=>balls[i](globe.lift(p).slice(1,4))));
    for(let i=0;i<2;i++){
      depthLine(arcs[i],'#113248ba',4.8);
      depthLine(arcs[i],white,2.2,'#ffffffbb');
      brush.line(targets[i],'#122c40',5);
      brush.line(targets[i],white,2.4);
    }
    for(const points of [arcs[0],...targets]){
      pin(points[0],pink);pin(points.at(-1),blue);
    }
    layout.mark=pos(globe.point(90));
    diamond(layout.mark,r<100?4.2:5.5);
    const rad=narrow.matches?6.7:8.6;
    const hit=!section.side;
    const pulse=clamp(1-abs(section.p[0])*6);
    if(pulse>0)for(const line of targets){
      const pt=section.ball[0]<0?line.at(-1):line[0];
      ctx.save();ctx.globalAlpha=pulse;brush.disc(pt,rad+5,null,gold,2);ctx.restore();
    }
    if(copy!==null)mapRing(arcs,targets,section);
    brush.bead(spot,rad);
    for(let i=0;i<2;i++){
      if(hit||sides[i]===section.side)brush.bead(balls[i](section.ball),rad);
    }
  }
  function heightChart(s){
    const w=chart.clientWidth,h=chart.clientHeight;
    const x=a=>8+(w-16)*a/360,y=v=>h/2-(h/2-8)*v/k;
    graph.clearRect(0,0,w,h);
    const point=[x(phase),y(s.h)];
    graph.save();graph.beginPath();graph.roundRect(0,0,w,h,7);graph.clip();
    for(const [a,b,shade] of [[0,90,colors[0]],[90,270,colors[1]],[270,360,colors[0]]]){
      graph.fillStyle=globe.onSeam?'#bbdfe923':shade+'29';
      graph.fillRect(a?x(a):0,0,x(b)-x(a)+(a?0:8)+(b===360?8:0),h);
    }
    plot.line([[0,y(0)],[w,y(0)]],'#def3ff5c');
    plot.line(route.map((p,i)=>[x(i*2),y(p[1]*k)]),'#fad990c9',2);
    if(!globe.onSeam){
      for(const t of [90,270]){
        plot.line([[x(t),0],[x(t),h]],'#efffed99',1,[2,3]);
        plot.disc([x(t),y(globe.point(t)[1]*k)],4.5,t===90?pink:blue,ink,1.4);
      }
    }
    if(!globe.constant)plot.disc([x(globe.peak),y(globe.high)],4,null,white,1.5);
    plot.line([[point[0],0],[point[0],h]],'#ffda89',1.7);
    plot.bead(point,6.1);
    graph.restore();
  }
  function caption(s){
    if(copy!==null)return 'Follow the two arcs. Each flattens to a line in its own ball. The colored ends match across both maps.';
    if(globe.onSeam)return 'The whole path lies on the seam. Both gold dots mark the same bead on the two outer surfaces.';
    if(globe.constant)return 'The bead changes balls twice on each lap, all at height zero. The two balls stay the same size.';
    if(!s.side){
      if(abs(s.dh)<1e-7)return 'Here the white ring shrinks to a point. The bead changes balls just as it turns. Try Still climbing.';
      return 'One bead, shown twice. Both dots mark the same point on the seam. The bead is still '+(s.dh>0?'climbing.':'descending.');
    }
    if(dist(phase,globe.peak)<2)return 'The bead reaches its highest slice inside the '+(s.side>0?'north':'south')+' ball. Now it starts down.';
    if(dist(phase,globe.peak+180)<2)return 'The bead reaches its lowest slice. Watch the two balls grow again as it climbs.';
    if(dist(phase,90)<1.9||dist(phase,270)<1.9)return 'The bead passes through the seam. The two surfaces meet point for point.';
    if(phase>90&&phase<globe.peak)return 'Already in the north ball, still climbing. Watch the white ring rise a little farther.';
    if(phase>270&&phase<globe.peak+180)return 'Already in the south ball, still descending. The bead will turn farther down.';
    return 'Follow the gold bead. The white ring cuts the globe at the bead’s height. Find its two halves in the balls.';
  }
  function render(){
    if(!globe||!layout)return;
    const s=globe.frame(phase);
    scene(s);heightChart(s);
    text('level','h = '+fmt(s.h)+(abs(s.dh)<1e-6?' ·':s.dh>0?' ↑':' ↓'));
    text('caption',caption(s));
    $('phase').value=phase;
    $('phase').setAttribute('aria-valuetext',(s.side?s.side<0?'South':'North':'Seam')+', height '+fmt(s.h));
    text('play',running?'Ⅱ Pause':'▶ Play');
    text('copy',copy!==null?'End mapping':'Map the white ring');
    pressed($('copy'),copy!==null);
    pressed($('pass'),!running&&dist(phase,90)<1e-6);
    pressed($('peak'),!running&&!globe.constant&&dist(phase,globe.peak)<1e-6);
    pressed($('slow'),slow);
    $('copy').disabled=s.span<.025&&copy===null;
  }
  function configure(m=+$('start').value,a=+$('heading').value){
    globe=FoldGeometry.globe(m,a);
    route=sample(globe.point,180,0,360);
    text('startVal',round(m*10)/10+'°');text('angleVal',round(a*10)/10+'°');
    for(const el of document.querySelectorAll('[data-path]')){
      const [u,v]=cases[el.dataset.path];
      pressed(el,m===u&&a===v);
    }
    text('pass',globe.onSeam?'Start':'At seam');
    $('peak').disabled=globe.constant;
    const angle=round(globe.peak-90);
    text('pathText',globe.onSeam?'Every point is shared. Look for the same gold dot in both balls.':
      globe.constant?'The bead stays at height zero for the whole trip.':
      globe.peak===90?'Crossing and highest point coincide. Compare At seam with At top.':
      'The bead travels '+(angle||'less than 1')+'° past the seam before reaching its highest slice. Compare At seam with At top.');
  }
  function schedule(){
    render();
    if(running||copy!==null){
      if(!frame)frame=requestAnimationFrame(tick);
    }else{
      cancelAnimationFrame(frame);frame=last=0;
    }
  }
  function tick(now){
    frame=0;
    const dt=last?min(.1,(now-last)/1000):0;last=now;
    if(copy!==null){
      copy+=dt/4.5;
      if(copy>=1)copy=null;
    }else if(linger>0){
      linger-=dt;
    }else if(running){
      const next=phase+dt*(slow?15:32);
      // Include the exact crossing and peak between clock ticks. Hold
      // each for a moment so both copies can be compared before leaving.
      const stops=globe.onSeam?[]:[90,270];
      if(!globe.constant&&(globe.onSeam||globe.peak-90>5))stops.push(globe.peak,globe.peak+180);
      const hit=stops.sort((a,b)=>a-b).find(a=>phase<a&&next>=a);
      phase=hit??next%360;
      if(hit!==undefined)linger=slow?1.35:.76;
      if(phase===360)phase=0;
      if(slow&&phase>=(globe.peak??90)+23)slow=running=false;
    }
    schedule();
  }
  function stop(at){
    running=slow=false;copy=null;phase=at;linger=0;
    schedule();
  }
  function preset(i,play){
    const [m,a]=cases[i];
    $('start').value=m;$('heading').value=a;
    configure();
    phase=play?52:90;running=play;slow=false;copy=null;last=linger=0;
    schedule();
  }
  $('play').onclick=()=>{
    if(copy!==null){copy=null;running=true}
    else running=!running;
    if(!running)slow=false;
    linger=0;
    schedule();
  };
  $('slow').onclick=()=>{
    if(slow){slow=false;schedule();return}
    phase=58;copy=null;running=slow=true;last=linger=0;
    schedule();
  };
  $('pass').onclick=()=>stop(90);
  $('peak').onclick=()=>stop(globe.peak);
  $('phase').oninput=e=>stop(+e.target.value);
  $('copy').onclick=()=>{
    running=slow=false;
    copy=copy===null?0:null;last=0;
    schedule();
  };
  for(const btn of document.querySelectorAll('[data-path]'))btn.onclick=()=>preset(+btn.dataset.path,!reduced.matches);
  for(const id of ['start','heading'])$(id).oninput=()=>{
    configure();copy=null;slow=false;linger=0;
    schedule();
  };
  $('restore').onclick=()=>{angles.forEach((_,i)=>angles[i]=home[i].slice());render()};
  function rotate(i,x,y){
    angles[i][0]+=x*.012;angles[i][1]=clamp(angles[i][1]+y*.012,-1.55,1.55);render();
  }
  const nearMark=e=>hypot(e.offsetX-layout.mark[0],e.offsetY-layout.mark[1])<16;
  world.onpointerdown=e=>{
    world.setPointerCapture(e.pointerId);
    const first=narrow.matches?e.offsetY<layout.by:e.offsetX<layout.bx;
    drag={id:e.pointerId,i:first?0:1,x:e.clientX,y:e.clientY,mark:nearMark(e)};
  };
  world.onpointermove=e=>{
    world.style.cursor=nearMark(e)?'crosshair':'';
    if(drag?.id!==e.pointerId)return;
    if(drag.mark){
      const {x,y,r}=layout,at=mapPt(camera(...angles[0]),x,y,r);
      let best=Infinity,degree=0;
      for(let i=0;i<=90;i++){
        const m=i*PI/180,[a,b]=at([0,cos(m),sin(m)]);
        const d=hypot(a-e.offsetX,b-e.offsetY);
        if(d<best){degree=i;best=d}
      }
      $('start').value=degree;$('start').oninput();return;
    }
    rotate(drag.i,e.clientX-drag.x,e.clientY-drag.y);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  world.onpointercancel=world.onlostpointercapture=()=>{drag=null};
  world.onkeydown=e=>{
    if(e.key===' '){e.preventDefault();if(!e.repeat)$('play').click();return}
    const d={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];
    if(d){e.preventDefault();rotate(e.shiftKey?1:0,...d)}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(phase)});
  reduced.onchange=()=>{if(reduced.matches)stop(phase)};
  const observer=new ResizeObserver(resize);
  observer.observe(world);observer.observe(chart);
  // Leave the experiment paused, with the same geometry the film used.
  function enterFrame(time){
    const cue=AcrossCues.at(time);
    angles[0]=cue.camera;angles[1]=home[1].slice();
    $('start').value=cue.start;$('heading').value=cue.heading;
    configure(cue.start,cue.heading);stop(cue.phase);
  }
  const video=$('short');
  let pending=null,atFrame=null,cinema=false,gap=false,duration=48;
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
  function liveFold(time){
    const frame=time>=6&&time<59.25?Math.floor(time*24+.00001):462;
    return 'across.html?frame='+frame+'#fold'+GapCues.at(frame/24).stage;
  }
  function updateReel(){
    const time=pending??video.currentTime;
    $('seek').value=round(24*time);
    $('seek').setAttribute('aria-valuetext',clock(time)+' of '+clock(duration));
    text('stamp',clock(time));
    const playable=gap?time>=6&&time<59.25:time>=2&&time<44.5;
    text('take',playable?'Try this frame →':gap?'Try the fold →':'Try the path →');
    if(gap)$('labLink').href=$('take').href=liveFold(time);
    text('roll',video.ended?'↺ Replay':video.paused?'▶ Play':'Ⅱ Pause');
    $('projection').hidden=!(video.ended||video.paused&&time===0);
    $('projection').querySelector('span').textContent=video.ended?'↺  Replay':'▶  Play film';
  }
  function seek(time){
    video.pause();
    if(video.readyState>=1){pending=null;video.currentTime=time}
    else{pending=time;if(video.preload!=='auto'){video.preload='auto';video.load()}}
    updateReel();
  }
  function toggleFilm(){
    if(!video.paused){video.pause();return}
    if(video.ended)video.currentTime=0;
    video.play().catch(e=>{if(e.name!=='AbortError')$('projectionError').hidden=false});
  }
  $('roll').onclick=$('projection').onclick=toggleFilm;
  video.onclick=()=>{if(!video.controls)toggleFilm()};
  video.onloadedmetadata=()=>{if(pending!==null)seek(pending)};
  video.onerror=()=>{$('projectionError').hidden=false};
  for(const name of ['timeupdate','play','pause','ended','seeked'])video.addEventListener(name,updateReel);
  $('seek').oninput=e=>seek(+e.target.value/24);
  $('sound').onclick=()=>{video.muted=!video.muted;text('sound',video.muted?'Unmute':'Mute')};
  $('expand').onclick=async()=>{
    video.controls=true;
    try{
      if(video.requestFullscreen)await video.requestFullscreen();
      else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();
      else window.open(video.src,'_blank','noopener');
    }catch{video.controls=false;window.open(video.src,'_blank','noopener')}
  };
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)video.controls=false});
  video.addEventListener('webkitendfullscreen',()=>{video.controls=false});
  for(const btn of document.querySelectorAll('[data-cue]'))btn.onclick=()=>{
    seek(+btn.dataset.cue);$('screen').scrollIntoView({block:'nearest'});
  };
  function selectFrame(e){
    if(!(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))video.pause();
    const time=pending??video.currentTime;
    if(gap)e.currentTarget.href=liveFold(time);
    else if(e.currentTarget===$('take'))atFrame=time>=2&&time<44.5?time:29;
  }
  $('take').onclick=selectFrame;
  $('labLink').onclick=e=>{if(gap)selectFrame(e)};
  function chooseFilm(){
    const file=gap?'mind-the-gap':'across-up',title=gap?'Mind the Gap':'Across & Up';
    if(video.getAttribute('src')===file+'.mp4')return;
    video.pause();pending=null;
    duration=gap?64:48;
    $('gapProgram').hidden=!gap;$('acrossProgram').hidden=gap;
    $('projectionError').hidden=true;
    $('projectionError').querySelector('a').href=file+'.mp4';
    $('cinema').setAttribute('aria-label',title+', a '+duration+'-second film');
    $('projection').setAttribute('aria-label','Play '+title+' with sound');
    video.setAttribute('aria-label',title+'. Instrumental music with on-screen text. A description follows the player.');
    $('seek').max=duration*24-1;
    video.poster=file+'.jpg';video.preload='none';video.src=file+'.mp4';
    const frame=Number(new URLSearchParams(location.search).get('frame'));
    if(gap&&Number.isInteger(frame)&&frame>0&&frame<duration*24){
      pending=frame/24;video.preload='auto';
    }
    video.load();
  }
  document.addEventListener('keydown',e=>{
    if(!cinema||e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,a,button,video'))return;
    if(e.key===' '){
      e.preventDefault();if(!e.repeat)toggleFilm();
    }else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      const frame=round((pending??video.currentTime)*24)+(e.key==='ArrowLeft'?-1:1);
      seek(clamp(frame,0,duration*24-1)/24);
    }
  });
  function setPage(){
    gap=location.hash==='#gap';
    cinema=location.hash==='#film'||gap;
    document.title=(gap?'Mind the Gap':cinema?'Across & Up':'A globe inside S⁴')+' · Spheres & Knots';
    $('gapLink').setAttribute('aria-current',gap?'page':'false');
    $('screenLink').setAttribute('aria-current',cinema&&!gap?'page':'false');
    $('labLink').href=gap?liveFold(0):'#lab';
    $('take').href=gap?liveFold(0):'#lab';
  }
  function switchView(){
    setPage();
    $('labLink').setAttribute('aria-current',cinema?'false':'page');
    $('cinema').hidden=!cinema;$('instrument').hidden=cinema;
    if(cinema){
      if(globe)stop(phase);
      chooseFilm();
      updateReel();
    }else{
      video.pause();
      if(atFrame!==null){enterFrame(atFrame);atFrame=null}
      else if(!globe||location.hash==='#original')preset(location.hash==='#original'?0:1,!reduced.matches);
      resize();
    }
    if(location.hash==='#lab'||cinema)scrollTo(0,0);
  }
  window.addEventListener('hashchange',switchView);
  switchView();
})();
