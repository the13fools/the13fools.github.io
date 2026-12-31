(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const {PI,sin,cos,hypot,abs,min,max,sqrt,round,atan2}=Math,rad=PI/180;
  const {orbit,camera,pen,ink,gold,colors,times,unit,cross,dot}=Hemispheres;
  const stages={
    2:{
      lead:'Cut a globe at the equator. Flatten each hemisphere into a disk. The bead leaves one disk and enters the other at the very same spot.',
      heading:'One globe, two maps',context:'The uncut surface',
      explain:'Both disks share the same equator. Try “Join at 1” to watch the bead go straight across. It comes back through 2.',
      action:'Pick a different crossing',hint:'Tap either disk to move crossing 1 around its rim. Its twin moves with it.',
      next:'Next · Two solid balls →'
    },
    3:{
      lead:'Give each disk one more dimension. It becomes a solid ball. The shared equator grows from a circle into a whole spherical surface.',
      heading:'One trip through S³',context:'A 2D section through the route',
      explain:'Each surface point has one twin on the other ball. Try “Join at 1” to roll straight across. The little globe shows one surface inside S³ that contains this trip.',
      action:'Look around the seam',hint:'Drag to turn both balls. Tap either ball to put crossing 1 on the near surface. Even a point that looks central can be on the front.',
      next:'Next · Move the slice through S⁴ →'
    },
    4:{
      lead:'Together the two balls show one S³ slice of S⁴. The slice changes size as the bead changes height. The same two surfaces still meet.',
      heading:'What changes in S⁴?',context:'A side view of S⁴',
      explain:'The horizontal line marks the current slice. Each half of the line represents a solid ball. The bead changes balls at the middle of the line.',
      action:'Watch two motions',hint:'The bead moves inside the slice. Meanwhile the slice moves up and down. Watch both balls shrink together near the top and bottom.',
      next:'Try two balls in the particle lab →'
    }
  };
  const canvases=['maps','key','routes'].map(id=>{
    const el=$(id),ctx=el.getContext('2d');
    return {el,ctx,...pen(ctx)};
  });
  const [main,key,compare]=canvases;
  let stage=2,t=49,latitude=0,yaw=0,pitch=0,d,e,drag=null;
  let running=false,north=false,raf=0,last=0,linger=0,layout,joined=false;
  const flat=()=>stage===2;
  const turn=()=>flat()?camera(0,0):camera(yaw,pitch);
  const point=a=>orbit(a*rad,d,e,stage===4);
  function reset(){
    joined=false;
    const a=.59;
    d=[cos(a),sin(a),0];e=[-sin(a),cos(a),0];
    yaw=.36;pitch=-.27;
  }
  function resize(){
    const scale=min(2.5,devicePixelRatio||1);
    for(const c of canvases){
      const {el,ctx}=c;
      c.w=el.clientWidth;c.h=el.clientHeight;
      el.width=round(c.w*scale);el.height=round(c.h*scale);
      ctx.setTransform(scale,0,0,scale,0,0);
      ctx.lineJoin=ctx.lineCap='round';
    }
    render();drawMaps();
  }
  function drawPair(p){
    const {w,h,ctx,line,disc,label,bead,map,link}=main;
    ctx.clearRect(0,0,w,h);
    const r=min(w*.202,h*.425)*p.r,cx=w*.25,cy=h/2,small=w<490;
    const view=turn(),m={},z=cross(d,e);
    layout={cx,cy,r,view};
    for(const side of [-1,1]){
      // Align d with the point where both outlines touch. Reflect the
      // normal direction on the other map, leaving tangent motion intact.
      const tangent=flat()?camera(0,0):camera(0,-.31);
      const face=v=>tangent([-side*dot(v,d),dot(v,e),dot(v,z)]);
      const at=map([2*cx+side*(joined?r:cx),cy],r,joined?face:view,side,flat(),!p.side||side===p.side);
      m[side]=at;
      // Each half of the same great circle lives on just one map.
      const path=[];
      for(let j=0;j<=90;j++)path.push(at(point(90*side+2*j).v));
      // The two intervals are [-90,90] (south) and [90,270] (north).
      line(path,'#071b2db8',4);
      line(path,'#ffdf99bf',1.9,[3,5]);
      const past=[];
      for(let j=62;j>=0;j--){
        const u=point(t-j);
        if(u.side===side||!u.side)past.push(at(u.v));
      }
      line(past,gold,small?2.5:3.3);
    }
    const n=sin(t*rad)>=0?1:-1;
    if(abs(p.x/p.r)<.29&&!(joined&&n===1)){
      const pts=[m[-1](times(d,n)),m[1](times(d,n))];
      link(...pts);
    }
    for(const side of [-1,1]){
      for(const k of [1,-1]){
        const pos=m[side](times(d,k)),a=small?8:11;
        const dist=hypot(...p.v.map((v,i)=>v-d[i]*k));
        const near=dist*r<22&&(joined||!p.side||p.side===side);
        // When looking almost end-on, antipodal points can share a pixel.
        // Offset their numbered labels so the far crossing remains legible.
        const stacked=hypot(pos[0]-(2*cx+side*cx),pos[1]-cy)<19&&!joined;
        const f=k===1?'#fff0bc':'#ffd4dd';
        disc(pos,a+1,ink,f,1.4);
        if(near||stacked){
          const offset=stacked?(pos[1]===cy?k:Math.sign(pos[1]-cy)):(pos[1]>cy?-1:1);
          const loc=[pos[0],pos[1]+offset*(small?18:24)];
          if(stacked)line([pos,loc],f,1);
          disc(loc,a,ink,f);label(loc,k===1?'1':'2',f,small?10:12);
        }else label(pos,k===1?'1':'2',f,small?10:12);
      }
    }
    for(const side of [-1,1]){
      if(!p.side||p.side===side)bead(m[side](p.v),small?6:8.5);
    }
    if(!p.side&&w>520&&!joined){
      const y=cy+(n>0?.69:-.69)*r;
      label([2*cx,y],'same point',gold,12);
    }
  }
  function drawKey(p){
    const {ctx,w,h,disc,bead,line,curve,label,wire}=key;
    ctx.clearRect(0,0,w,h);
    const cx=w/2,cy=h/2,r=min(h*.431,w*.325);
    const project=(x,y,z=0)=>[cx+r*x,cy-r*y,z];
    disc([cx,cy],r,'#e7f0eb','#547f7a',1.5);
    if(stage===4){
      for(const a of [-.72,0,.72]){
        const k=sqrt(1-a*a);
        line([project(-k,a),project(k,a)],'#728e916e',1,[4,4]);
      }
      line([project(0,1),project(0,-1)],'#537b826b',1,[3,4]);
      const pos=q=>project(q.x,q.h);
      line(curve(a=>pos(point(a/rad))),'#b0772e',1.6,[3,4]);
      const left=project(-p.r,p.h),right=project(p.r,p.h),mid=project(0,p.h);
      line([left,mid],'#0b9174',4);line([mid,right],'#7858b2',4);
      disc(mid,3,ink);
      bead(pos(p),6);
      label([cx-r-14,cy],'S',ink);label([cx+r+14,cy],'N',ink);
    }else{
      // The great circle and polar axis lie in span{x,d,e}, a true
      // round S² in S³. Use that section for the small globe.
      const view=camera(.33,-.23);
      const pos=(x,u,v)=>project(...view([u,x,v]));
      const route=q=>pos(q.x,dot(q.u,d),dot(q.u,e));
      for(const x of [-.75,-.45,.45,.75]){
        const a=sqrt(1-x*x);
        wire(curve(t=>pos(x,a*cos(t),a*sin(t))),'#5a8580');
      }
      for(let i=0;i<4;i++){
        const a=i*PI/4;
        wire(curve(t=>pos(cos(t),sin(t)*cos(a),sin(t)*sin(a))),'#5a8580');
      }
      line(curve(t=>pos(0,cos(t),sin(t))),'#157662',2);
      line(curve(t=>route(point(t/rad))),'#a66617',2.2);
      for(const i of [-1,1]){
        const q=pos(0,i,0);
        disc(q,3.2,ink);label([q[0]+i*14,q[1]],i>0?'1':'2',ink,12);
      }
      bead(route(p),6.5);
    }
  }
  function render(){
    if(!main.w)return;
    const p=point(t),k=sin(t*rad)>=0?1:2;
    drawPair(p);drawKey(p);
    const place=(p.side<0?'south':'north')+(flat()?' disk':' ball');
    $('meet').setAttribute('aria-pressed',joined);
    $('meet').textContent=joined?'Separate':'Join at 1';
    $('where').textContent=joined&&t>=45&&t<=135?'Crossing 1 lines up here. The two copies of 2 still match, even though we draw them apart.':
      !p.side?'Crossing '+k+'. Both gold dots show one bead at the same place.':
      'The bead is in the '+place+'. '+(p.side<0?'It will cross to the north at 1.':'It will return to the south at 2.');
    $('time').value=t;
    $('time').setAttribute('aria-valuetext',round(t)+' degrees. '+$('where').textContent);
    $('run').textContent=running?'Ⅱ Pause':'▶ Play';
    for(const b of document.querySelectorAll('[data-stop]'))b.setAttribute('aria-pressed',abs(+b.dataset.stop-t)<.01);
  }
  // Three meridians. In the original polar chart the equator is halfway
  // out. In the two charts it is the shared boundary.
  function drawMaps(){
    const {w,h,ctx,line,disc,map,label}=compare;
    if(!w)return;
    ctx.clearRect(0,0,w,h);
    const r=min(w*.13,h*.39),cy=h*.46;
    const view=flat()?camera(0,0):camera(.25,-.32);
    const center=i=>[(i+.5)*w/3,cy];
    const one=map(center(0),r,view,-1,flat());
    const south=map(center(1),r,view,-1,flat(),latitude<=0);
    const northMap=map(center(2),r,view,1,flat(),latitude>=0);
    disc(center(0),r*.5,null,'#fffcecaa',1.4);
    line([[w/3,h*.1],[w/3,h*.9]],'#dcf5f231');
    const f=(latitude+90)/180;
    const size=w<480?3.9:6.6;
    for(const [i,color] of ['#ffd56f','#ff89a3','#95d6ff'].entries()){
      const angle=PI/2+i*PI*2/3;
      const v=[cos(angle),sin(angle),0];
      for(const [at,k,visible] of [[one,f,true],[south,2*f,latitude<=0],[northMap,2-2*f,latitude>=0]]){
        const a=at([0,0,0]),b=at(v),pos=at(times(v,k));
        line([a,b],color+'aa',1.4,[3,3]);
        if(visible){
          line([at===northMap?b:a,pos],color,2);
          disc(pos,size,color,ink,1.3);
        }
      }
    }
    if(latitude===90||latitude===-90){
      const x=latitude===90?2:1;
      disc(center(x),size+2,'#fff8dd',ink,1.5);
      if(x===1)disc(center(0),size+2,'#fff8dd',ink,1.5);
    }
    for(let i=0;i<3;i++){
      label([center(i)[0],cy+r+14],['One map','South','North'][i],['#ebf3f4',...colors][i],w<490?11:14);
    }
    $('north').textContent=north?'Ⅱ Pause':latitude===90?'Replay':'Go north';
    $('latitude').value=latitude;
    $('report').textContent=latitude===90?'North pole. The three dots on the old rim all name the single white dot in the north map.':
      latitude===-90?'South pole. All three start together at the center of the old map and the center of the south map.':
      latitude===0?'Equator. Each color is halfway out on the old map. On the two maps each color appears twice, once on each boundary.':
      latitude>0?'Moving north. On the old map the dots spread apart. On the north map they are closing in on one point.':
      'In the southern half the travelers spread out from the same starting point in both drawings.';
  }
  function stop(){
    cancelAnimationFrame(raf);running=false;north=false;last=0;linger=0;
  }
  function tick(now){
    const dt=last?min(.08,(now-last)/1000):0;
    last=now;
    if(now>=linger&&running){
      const target=t<90?90:t<270?270:450;
      const next=t+dt*23;
      if(next>=target){t=target;linger=now+1850}
      else t=next%360;
      render();
    }else if(now>=linger&&north){
      const a=latitude+dt*21;
      if(latitude<0&&a>=0){latitude=0;linger=now+800}
      else if(a>=90){latitude=90;stop()}
      else latitude=a;
      drawMaps();
    }
    if(running||north)raf=requestAnimationFrame(tick);
  }
  function go(a){stop();t=a;render();drawMaps()}
  $('run').onclick=()=>{
    const play=!running;stop();running=play;render();drawMaps();
    if(play)raf=requestAnimationFrame(tick);
  };
  $('time').oninput=ev=>go(+ev.target.value);
  $('cross').onclick=()=>go(t<90||t>=270?90:270);
  for(const b of document.querySelectorAll('[data-stop]'))b.onclick=()=>go(+b.dataset.stop);
  $('reset').onclick=()=>{reset();go(49)};
  $('meet').onclick=()=>{
    joined=!joined;
    if(joined){
      go(58);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('run').click();
    }else go(t);
  };
  $('north').onclick=()=>{
    BoundaryFold.pause();
    const play=!north;stop();north=play;
    if(north&&latitude===90)latitude=-90;
    render();drawMaps();
    if(play)raf=requestAnimationFrame(tick);
  };
  function parallel(a){stop();latitude=a;render();drawMaps()}
  $('latitude').oninput=ev=>parallel(+ev.target.value);
  $('middle').onclick=()=>parallel(0);
  $('end').onclick=()=>parallel(90);
  function rotate(dx,dy){
    joined=false;
    yaw+=dx*.012;pitch+=dy*.012;
    render();
  }
  const el=main.el;
  el.onpointerdown=ev=>{
    if(drag)return;
    drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,moved:false};
    el.setPointerCapture(ev.pointerId);
  };
  el.onpointermove=ev=>{
    if(drag?.id!==ev.pointerId)return;
    const x=ev.clientX-drag.x,y=ev.clientY-drag.y;
    if(!drag.moved&&hypot(x,y)<5)return;
    drag.moved=true;drag.x=ev.clientX;drag.y=ev.clientY;
    if(!flat())rotate(x,y);
  };
  el.onpointerup=ev=>{
    if(drag?.id!==ev.pointerId)return;
    const moved=drag.moved;drag=null;
    if(moved)return;
    if(joined){joined=false;render();return}
    const {cx,cy,r,view}=layout;
    const rect=el.getBoundingClientRect(),u=ev.clientX-rect.left;
    const x=(u-(u<2*cx?cx:3*cx))/r,y=(cy-ev.clientY+rect.top)/r;
    if(hypot(x,y)>1.08||(flat()&&hypot(x,y)<.03))return;
    d=unit(view.undo([x,y,flat()?0:sqrt(max(0,1-x*x-y*y))]));
    const normal=abs(d[2])<.95?[0,0,1]:[1,0,0];
    e=unit(cross(normal,d));
    go(90);
  };
  el.onpointercancel=el.onlostpointercapture=()=>{drag=null};
  el.onkeydown=ev=>{
    const delta={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[ev.key];
    if(delta&&!flat()){ev.preventDefault();rotate(...delta)}
  };
  let savedFold=null,nextMovie=false;
  $('foldNext').addEventListener('click',e=>{
    nextMovie=!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&stage<4;
  });
  function change(){
    if(location.hash==='#pole'&&compare.w&&GrowingCaps.current()===null){BoundaryFold.pause();return}
    const old=stage,previous=BoundaryFold.current(),angle=GrowingCaps.current();
    const seam=location.hash==='#seam4';
    const folding=seam||/^#fold[234]$/.test(location.hash);
    const why=/^#why[234]$/.test(location.hash);
    stage=seam?4:location.hash==='#pole'?3:+(location.hash.match(/^#(?:s|fold|why)([234])$/)?.[1]||2);
    $('foldLab').hidden=$('rimInspector').hidden=!folding;
    $('foldNotes').hidden=!folding||stage===4;
    $('levelStrip').hidden=$('fourNotes').hidden=!folding||stage!==4||seam;
    $('seamNotes').hidden=$('seamCard').hidden=!seam;
    if(seam)$('rimInspector').hidden=true;
    $('tripLab').hidden=folding||why;
    $('capLesson').hidden=!why;
    $('pole').hidden=$('gluingNotes').hidden=why||seam;
    $('capSources').hidden=stage===4&&!folding&&!why;
    const link=document.querySelector('.intro .inline');
    link.href=why?'https://arxiv.org/pdf/gr-qc/0106033#page=4':'#pole';
    link.textContent=why?'See the two-ball diagram ↗':'Why was the old rim one point? ↓';
    if(stage===4&&folding){
      link.href=seam?'#fold4':'#seam4';
      link.textContent=seam?'← Back to the fold':'See the shared S³ →';
    }
    $('travelMode').href='#s'+stage;
    $('foldMode').href='#fold'+stage;
    $('whyMode').href='#why'+stage;
    $('travelMode').setAttribute('aria-current',!folding&&!why?'page':'false');
    $('foldMode').setAttribute('aria-current',folding?'page':'false');
    $('whyMode').setAttribute('aria-current',why?'page':'false');
    document.querySelector('h1').textContent=why?'Two caps, one sphere':folding?(stage===4?'Folding two 4-balls into S⁴':'Where did the jump go?'):'Crossing the equator';
    if(old!==2&&stage===2&&abs(d[2])+abs(e[2])>.0001)reset();
    const page=stages[stage];
    for(const k of Object.keys(page))$(k).textContent=page[k];
    if(folding)$('lead').textContent=stage===2?
      'The disks touch at 1. Watch the jump at 2 shrink as they fold into a sphere.':
      stage===3?'Each colored disk cuts through a solid ball. Fold the balls into S³ and watch the jump at 2 shrink.':
      'Follow the bead through one 3D slice at a time. Each pair of solid balls folds into a slice of S⁴.';
    if(why)$('lead').textContent=stage===2?
      'Keep the globe still and grow two round patches on it. When do their edges meet all the way around?':
      stage===3?'On S³ the patches are solid balls. Start with a slice through both centers, then move it through the fourth dimension.':
      'Each cap is a 4-ball. Pick a height through S⁴, then a second cut through the S³ at that height.';
    if(seam){
      document.querySelector('h1').textContent='Inside the seam of S⁴';
      $('lead').textContent='The fold is complete. Turn the camera to see the gold sphere where the two halves meet at this height.';
    }
    $('leftName').textContent=flat()?'South disk':'South ball';
    $('rightName').textContent=flat()?'North disk':'North ball';
    $('singleName').textContent=flat()?'One disk':'One ball';
    $('doubleName').textContent=flat()?'Two disks':'Two balls';
    $('next').href=stage<4?'#s'+(stage+1):'fields.html?particles=1&pair=1#s4';
    $('maps').style.cursor=flat()?'crosshair':'grab';
    const nav=document.querySelector('.chapters');
    for(const [i,a] of [...nav.querySelectorAll('a')].entries()){
      a.href=(why?'#why':folding?'#fold':'#s')+(i+2);
      if(i+2===stage)a.setAttribute('aria-current','step');
      else a.removeAttribute('aria-current');
    }
    if(nav.getBoundingClientRect().top<0&&location.hash!=='#pole')nav.scrollIntoView({block:'start'});
    const fromMaps=compare.w&&!previous&&angle===null&&stage===old;
    if(previous&&!folding){t=previous.phase;savedFold={...previous,stage:old}}
    // A dimension tab compares the same instant. The lesson's Next link
    // instead plays the new example from its beginning.
    let state=nextMovie?null:previous;
    nextMovie=false;
    if(folding&&fromMaps&&savedFold?.stage===stage){
      state={...savedFold,phase:t,running,slow:0};
    }
    if(folding&&angle!==null){
      // Use the central section for the comparison. A fixed height on
      // the unit sphere can lie completely outside the zoomed-in caps.
      $('pathCut').checked=$('cages').checked=true;
      state={f:angle,phase:savedFold?.phase??270,running:false,bending:false,scanning:false,
        freeDepth:0,yaw:0,pitch:0,manual:false,slow:0,delay:0,resume:null};
    }
    const frame=Number(new URLSearchParams(location.search).get('frame'));
    const shot=Number.isInteger(frame)&&frame>=144&&frame<1422?GapCues.at(frame/24):null;
    if(shot){
      $('gapWatch').href='globe.html?frame='+frame+'#gap';
      $('gapWatch').textContent='← Back to Mind the Gap';
    }
    if(shot&&folding&&!seam&&shot.stage===stage&&!previous&&angle===null&&!fromMaps){
      state={...shot,shot,running:false,bending:false,scanning:false,manual:false,
        freeDepth:0,slow:0,delay:0,resume:null,four:stage===4,height:0,levelMotion:'ride'};
      $('pathCut').checked=$('cages').checked=true;
      $('lead').textContent=stage===4?'The large picture follows the bead. Choose a small frame to hold a height while the bead keeps moving.':
        'The film’s A is crossing 2 here. Select any colored mark to find its twin, then slide the fold to bring them together.';
    }
    stop();resize();
    BoundaryFold.activate(folding?stage:0,fromMaps?t:undefined,state,seam);
    GrowingCaps.activate(why?stage:0,previous?.f);
    if(previous?.running&&!folding&&!why)$('run').click();
  }
  addEventListener('hashchange',change);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)go(t)});
  const observer=new ResizeObserver(resize);
  for(const c of canvases)observer.observe(c.el);
  reset();change();
})();
