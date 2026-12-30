(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {min,max,sin,cos,PI,abs,hypot}=Math;
  const S=S3Transport,V=THREE.Vector3,room=S3Room.create($('roomCanvas'));
  const hashes=['#room','#order','#spin','#seam'];
  const colors=['#be6609','#05795d','#8554b6'],ink='#18343e';
  const clamp=(n,a,b)=>max(a,min(b,n));
  const degrees=r=>Number((r*180/PI).toFixed(1))+'°';
  const number=n=>Math.abs(n)<.005?'0':String(+n.toFixed(2)).replace('-','−');
  const axes=S.axes;
  const startDirections=()=>[axes[2],axes[0],axes[1]].map(v=>v.clone());
  let directions=startDirections(),depth=[0,0,0],selected=2;
  let model,pair,part,travel=0,order=0,opening=.5,side=false,showBand=false,axisView=false;
  let bandView,drag,animation,task,warning;
  const end=()=>part===3?2:1;
  const symbol=i=>'ABCD'[i];

  function svgLine(a,b,c,w,dash='') {
    return '<path d="M'+a+'L'+b+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'" stroke-linecap="round"/>';
  }
  function lab(x,y,str,c=ink,size=12) {
    return '<text text-anchor="middle" dominant-baseline="middle" font-family="system-ui,sans-serif" font-size="'+size+'" font-weight="600" x="'+x+'" y="'+y+'" fill="'+c+'">'+str+'</text>';
  }
  function compass(q,cx,cy,r) {
    const screen=v=>{const [x,y]=room.screen(v);return [cx+r*x,cy+r*y];};
    let html='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#fffef9" stroke="#c8d9d1"/>';
    for(let i=0;i<3;i++) {
      const v=axes[i];
      html+=svgLine(screen(v.clone().negate()),screen(v),'#91aaa8',1.25,'3 4');
      const [x,y]=room.screen(v);
      const norm=hypot(x,y);
      if(norm>.16)html+=lab(cx+x*(r+10)/norm,cy+y*(r+10)/norm,'XYZ'[i],ink,11);
    }
    for(const i of [2,1,0]) {
      const p=screen(axes[i].clone().applyQuaternion(q));
      const dx=p[0]-cx,dy=p[1]-cy,k=min(.30,7/max(1,hypot(dx,dy)));
      if(hypot(dx,dy)<5) {
        html+='<circle cx="'+cx+'" cy="'+cy+'" r="8" stroke="'+colors[i]+'" stroke-width="3" fill="none"/>';
        continue;
      }
      html+=svgLine([cx,cy],p,colors[i],3.5);
      for(const s of [-.56,.56])html+=svgLine(p,[p[0]-k*(dx+s*dy),p[1]-k*(dy-s*dx)],colors[i],3);
    }
    return html+'<circle cx="'+cx+'" cy="'+cy+'" r="3.5" fill="'+ink+'"/>';
  }
  function axisText(v,unoriented=false) {
    if(!v)return 'Any axis';
    const xyz=v.toArray(),i=xyz.findIndex(n=>abs(n)>1-1e-8);
    if(i>=0)return (xyz[i]<0&&!unoriented?'−':'')+'XYZ'[i];
    return '('+xyz.map(number).join(', ')+')';
  }
  function spinPlot(q) {
    const nums=[q.w,q.x,q.y,q.z],labels=['1','i','j','k'];
    let html=svgLine([156,9],[156,129],'#728c8a',1.3);
    for(let i=0;i<4;i++) {
      const y=21+i*32,n=nums[i];
      html+=lab(17,y,labels[i],ink,14)+svgLine([52,y],[260,y],'#d7e5df',7);
      if(abs(n)>.0001)html+=svgLine([156,y],[156+104*n,y],n>=0?colors[1]:colors[2],9);
      html+=lab(293,y,number(n),ink,13);
    }
    return html;
  }
  function describe() {
    let svg,cap,name1,name2,v1,v2,note;
    if(part===0) {
      cap='At A · before and after';
      svg=compass(new THREE.Quaternion(),80,61,43)+compass(model.turn,240,61,43);
      svg+=lab(80,126,'Start')+lab(240,126,'Return')+lab(160,60,'→',ink,19);
      name1='Return turn';v1=degrees(model.radians);
      name2='Fixed axis';v2=axisText(model.axis,true);
      const cOnly=depth[0]===0&&depth[1]===0&&directions.every((p,i)=>p.distanceTo(startDirections()[i])<1e-8);
      note=axisView?'You’re looking along the fixed axis. Perpendicular arrows turn in the plane of the screen.':cOnly?depth[2]===0?'Z stays fixed. The gold X arrow comes home pointing along Y.':
        depth[2]===90?'At the center, Y stays fixed. The gold arrow finishes along −Z.':
        'The turn is still 90°. Its axis has tilted from Z toward Y.':
        'The dotted axes are the starting directions. The solid arrows show where each one finishes.';
    } else if(part<3) {
      cap='At A · compare both orders';
      svg='';
      for(let i=0;i<2;i++) {
        const x=i?240:80;
        if(i===order)svg+='<rect x="'+(x-73)+'" y="1" width="146" height="136" rx="11" fill="#dceee4"/>';
        svg+=compass(pair[i].turn,x,61,43);
        svg+=lab(x,124,i?'Inner first':'Outer first',i===order?colors[1]:ink);
      }
      name1='Outer first';name2='Inner first';
      if(part===1) {
        v1='X → '+axisText(axes[0].clone().applyQuaternion(pair[0].turn));
        v2='X → '+axisText(axes[0].clone().applyQuaternion(pair[1].turn));
      note=order?'Inner first sends X to −Z. The outer loop then turns around Z, so −Z stays put.':
        'Outer first sends X to Y. The inner loop then turns around Y, so Y stays put.';
      } else {
        const angle=degrees(2*Math.acos(clamp(pair[0].ends[0].q.w,-1,1)));
        $('angle').textContent=angle;
        if(opening===.5) {
          v1='spin +i';v2='spin −i';
          note='The frames match. Both signs, +i and −i, describe a half turn about X. The spin lift remembers which way you got there.';
        } else {
          name1='Frames differ by';v1=degrees(2*Math.acos(clamp(abs(pair[0].turn.dot(pair[1].turn)),0,1)));
          name2='Each loop turns by';v2=angle;
          note='Move the slider to 180°. Watch the two frames approach each other.';
        }
      }
    } else {
      cap='Spin lift · four quaternion components';
      const state=model.at(travel),sign=state.q.w;
      svg=spinPlot(state.q);
      name1='Circuits';v1=String(+travel.toFixed(3));
      name2='Frame turn';v2=degrees(2*Math.acos(min(1,abs(sign))));
      note=travel===0?'Start at +1. Follow the gold tip on the band, or switch to the actual path in the ball.':
        travel===1?'The frame is back, but the lift is −1. The gold tip reached the opposite end of the bar.':
        travel===2?'Back at +1. The gold tip has now traced the entire edge of the Möbius strip.':
        'The four bars give the actual spin lift. The band spreads the half-twist evenly to show the seam.';
    }
    $('caption').textContent=cap;
    $('summary').innerHTML=svg;
    $('summary').setAttribute('aria-label',cap+'. '+name1+' '+v1+'. '+name2+' '+v2);
    $('name1').textContent=name1;$('name2').textContent=name2;
    $('reading1').textContent=v1;$('reading2').textContent=v2;
    $('observation').textContent=note;
  }

  function draw() {
    if(showBand)bandView.render(travel,false,-1,false);
    else room.render(travel,part===0?selected:-1,directions[selected]);
  }
  function sync() {
    const state=model.at(travel),index=Math.floor(state.i/3);
    const route=model.paths[index].map(symbol).join(' → ');
    const done=travel===end();
    $('where').textContent=part===3&&Number.isInteger(travel)?(travel===1?'Spin −1':'Spin +1'):
      part===0?degrees(model.radians)+' · '+(done?'Back at A':symbol(state.leg.from)+' → '+symbol(state.leg.to)):
      (index+1)+'/'+model.paths.length+' · '+route;
    $('walk').textContent=task==='walk'?'Ⅱ Pause':done?'↺ Replay':!travel?'▶ Walk':part===3&&travel===1?'▶ Lap 2':'▶ Resume';
    $('step').textContent=done?'Start':part===0?'Next corner':'Next loop';
    $('progress').value=Math.round(travel*1200);
    $('lap').textContent=part===3?Number(travel.toFixed(2))+' / 2':Math.round(100*travel)+'%';
    if(part===3)describe();
    draw();
  }
  function rebuild() {
    if(part===0) {
      const pts=directions.map((d,i)=>S.atDepth(d,depth[i]));
      model=S.route(pts,[S.outer]);
      $('depthName').textContent=symbol(selected)+' · w';
      $('depth').value=Math.round(depth[selected]*10);
      $('w').textContent=pts[selected].w.toFixed(2);
      $('inside').textContent=task==='depth'?'Ⅱ Pause':depth[selected]===90?'Bring '+symbol(selected)+' back':'Bring '+symbol(selected)+' inside';
      for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',String(+b.dataset.v===selected));
    } else if(part===3)model=S.circuit();
    else {
      pair=S.twoLoops(part===1?0:opening);
      model=pair[order];
      for(const b of document.querySelectorAll('[data-order]'))b.setAttribute('aria-pressed',String(order===+b.dataset.order));
    }
    if(part===0) {
      if(!model.axis)axisView=false;
      $('axis').disabled=!model.axis;
      if(axisView)room.along(model.axis,true);
      $('axis').textContent=axisView?'Center view':'Axis view';
    }
    room.change(model);
    describe();sync();
  }
  function warn(message) {
    clearTimeout(warning);$('notice').hidden=false;$('notice').textContent=message;
    warning=setTimeout(()=>$('notice').hidden=true,2100);
  }
  function halt() {cancelAnimationFrame(animation);task=null;}
  function tween(name,ms,apply) {
    const begin=performance.now();
    halt();task=name;
    function tick(now) {
      const t=clamp((now-begin)/ms,0,1);
      if(t===1)task=null;
      apply(t);
      if(task)animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
    rebuild();
  }
  function setTravel(t){halt();travel=t;rebuild();}
  $('walk').onclick=()=>{
    if(task==='walk'){halt();sync();return;}
    if(travel===end())travel=0;
    const start=travel,finish=part===3&&travel>=1?2:1;
    tween('walk',max(260,(finish-start)*[7700,10600,10600,14400][part]),t=>{
      travel=t===1?finish:start+(finish-start)*t;
      sync();
    });
  };
  $('step').onclick=()=>{
    if(travel===end())return setTravel(0);
    const offset=travel>=1?1:0;
    const marks=part===0?model.corners:model.ends.map(e=>e.length/model.length);
    const target=marks.find(t=>offset+t>travel+1e-6);
    setTravel(offset+(target??1));
  };
  $('progress').oninput=()=>setTravel(+$('progress').value/1200);
  $('once').onclick=()=>setTravel(1);
  $('twice').onclick=()=>setTravel(2);
  function updateCorner(dir,angle) {
    const points=directions.map((d,i)=>i===selected?S.atDepth(dir,angle):S.atDepth(d,depth[i]));
    if(!S.valid(points)){
      halt();warn('Keep the corners distinct and away from opposite points.');rebuild();return;
    }
    directions[selected]=dir;depth[selected]=angle;
    $('notice').hidden=true;rebuild();
  }
  for(const b of document.querySelectorAll('[data-v]'))b.onclick=()=>{
    halt();selected=+b.dataset.v;rebuild();
  };
  $('depth').oninput=()=>{halt();updateCorner(directions[selected],+$('depth').value/10);};
  $('inside').onclick=()=>{
    if(task==='depth'){halt();rebuild();return;}
    const from=depth[selected],to=from===90?0:90;
    tween('depth',1900,t=>updateCorner(directions[selected],t===1?to:from+(to-from)*t*t*(3-2*t)));
  };
  for(const b of document.querySelectorAll('[data-order]'))b.onclick=()=>{
    halt();order=+b.dataset.order;rebuild();
  };
  $('area').oninput=()=>{halt();opening=+$('area').value/1000;rebuild();};

  function toggleBand(show) {
    showBand=show;
    $('bandOptions').hidden=!show;
    $('roomCanvas').hidden=show;
    $('gl').hidden=$('overlay').hidden=!show;
    $('switch').textContent=show?'Show path':'Show band';
    $('colors').hidden=show;
    $('colors').classList.toggle('tight',part===3);
    $('side').textContent=show||side?'Center view':'Side view';
    $('help').textContent=show?'One circuit per lap':part===0?'Drag a corner or orbit.':'Drag to orbit';
    if(show) {
      // This is the abstract parameter circle of the four-loop path. The
      // actual transport data always comes from S3Transport.circuit().
      if(!bandView) {
        bandView=HolonomyView.create($('gl'),$('overlay'));
        const family=Globe.family(Globe.octant());
        const circle=Globe.triangle(family.sample(1));
        bandView.change(circle,Globe.ribbon(circle));
        bandView.center();
      }
      bandView.resize();
    } else room.resize();
  }
  $('switch').onclick=()=>{toggleBand(!showBand);sync();};
  $('axis').onclick=()=>{
    side=false;axisView=!axisView;
    $('side').textContent='Side view';
    if(axisView)room.along(model.axis,false);else room.center(part,false);
    rebuild();
  };
  $('side').onclick=()=>{
    axisView=false;$('axis').textContent='Axis view';
    if(showBand)bandView.center();
    else {side=!side;room.center(part,side);$('side').textContent=side?'Center view':'Side view';}
    describe();draw();
  };
  function choose(n) {
    halt();part=n;travel=0;side=axisView=false;order=0;drag=null;
    if(part===2){opening=.5;$('area').value=500;}
    hashes.forEach((h,i)=>{
      $('part'+i).hidden=i!==part;
      const a=document.querySelector('.chapters a[href="'+h+'"]');
      if(i===part)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');
    });
    $('notice').hidden=true;
    $('prev').hidden=part===0;
    $('progress').max=end()*1200;
    $('switch').hidden=part!==3;
    $('axis').hidden=part!==0;
    $('next').textContent=['Swap the order →','Try two half turns →','Follow the sign →','How does it work? ↓'][part];
    room.center(part,false);
    toggleBand(part===3);
    rebuild();
  }
  function route(){choose(max(0,hashes.indexOf(location.hash)));}
  function move(n) {
    if(n===4){halt();sync();$('lesson').scrollIntoView();return;}
    location.hash=hashes[n];
    const nav=document.querySelector('.chapters');
    if(nav.getBoundingClientRect().top<0)nav.scrollIntoView();
  }
  $('reset').onclick=()=>{directions=startDirections();depth=[0,0,0];selected=2;if(bandView)bandView.center();choose(part);};
  $('prev').onclick=()=>move(part-1);
  $('next').onclick=()=>move(part+1);
  window.addEventListener('hashchange',route);

  function orbit(dx,dy) {
    if(showBand)bandView.orbit(dx,dy);
    else {
      axisView=false;$('axis').textContent='Axis view';
      room.orbit(dx,dy);describe();
    }
    draw();
  }
  for(const canvas of [$('roomCanvas'),$('overlay')]){
    const cursor=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
    canvas.onpointerdown=e=>{
      if(drag||e.button!==0)return;
      const p=cursor(e),i=part===0?room.pick(p):-1;
      const loc=i>=0?room.location(i):p;
      drag={...p,id:e.pointerId,i,dx:loc.x-p.x,dy:loc.y-p.y,side:loc.z<0?-1:1};
      canvas.setPointerCapture(e.pointerId);
      if(i>=0){halt();axisView=false;selected=i;rebuild();}
    };
    canvas.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const p=cursor(e);
      if(drag.i===-1){
        orbit(p.x-drag.x,p.y-drag.y);
      } else {
        const r=S.project(model.points[drag.i]).length();
        if(r<.02)warn('Move the depth slider toward the surface to drag this corner.');
        else updateCorner(room.direction(p.x+drag.dx,p.y+drag.dy,r,drag.side),depth[selected]);
      }
      Object.assign(drag,p);
    };
    canvas.onlostpointercapture=()=>{drag=null;};
    canvas.onkeydown=e=>{
      if(part===0&&/^[abc]$/i.test(e.key)){halt();selected='ABC'.indexOf(e.key.toUpperCase());rebuild();return;}
      const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
      if(!delta)return;
      e.preventDefault();
      const [x,y]=delta;
      if(part===0&&!e.shiftKey) {
        halt();updateCorner(room.nudge(directions[selected],x*.04,y*.04),depth[selected]);
      } else orbit(x*15,y*15);
    };
  }
  route();
  new ResizeObserver(()=>{(showBand?bandView:room).resize();draw();}).observe($('view'));
})();
