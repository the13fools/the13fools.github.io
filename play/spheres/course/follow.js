(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const {PI,cos,sin,abs,hypot,max,min,round}=Math, TAU=2*PI;
  const {orbit,radius,shell,fiber,openView,ball,ringInBall}=SliceLesson;
  const mint='#7df1ce',gold='#ffcb68',pink='#ff90ae',ink='#092431';
  const pages={
    2:{
      lead:'Imagine a bead moving on a globe. The mint line is its circle of latitude seen edge-on.',
      side:'Globe from the side',slice:'Circle from above',heading:'One mark, two points',
      explain:'One point on the front and one on the back line up perfectly. Watch them separate. The length of the mint line is the diameter of the circle.',
      start:'Edge-on',end:'From above',replay:'Replay the turn',next:'Next · Follow a sphere →',
      whyLabel:'From S² to S³',why:'What if the bead could go sideways?',
      whyText:'Keep the height and the horizontal position fixed. On the globe, the bead has just two choices, front and back. Give it one more direction to move in. Now it can travel from front to back around a circle.',
      tryNext:'Switch to S³. The two pink points will be connected by all those new positions. The left picture stays the same.'
    },
    3:{
      lead:'The bead’s slice is now the surface of a sphere. Keeping only horizontal position and height still gives us a line.',
      side:'S³ from the side',slice:'Sphere in the slice',heading:'One mark, a circle',
      explain:'The two pink points from before now lie on a ring. You can go all the way around that ring without changing the mark on the left.',
      start:'Two points',end:'A ring',replay:'Grow the rings again',next:'Next · Build the ball →',
      whyLabel:'From S³ to S⁴',why:'How do the rings make a sphere?',
      whyText:'Picture the skin of an orange. Start at the left tip, trace a tiny ring, then a wider ring. At the middle the ring is widest. Keep going until the rings shrink to the other tip. You’ve covered the skin.',
      tryNext:'Sweep the line, then switch to S⁴. Each ring gains another direction and becomes a spherical surface. We need a new way to arrange all those surfaces.'
    },
    4:{
      lead:'One height now gives us a whole three-dimensional space, S³. We can draw that space inside a ball.',
      side:'S⁴ from the side',slice:'S³ as a ball',heading:'One mark, a sphere',
      explain:'Move the ring to the center, then turn it to trace a shell. Sweep the line to nest all the shells inside the ball.',
      start:'A ring',end:'A shell',replay:'Build the shell again',
      next:'Follow A in the particle lab →',
      whyLabel:'Reading the ball',why:'Why does the rim count as one point?',
      whyText:'Think back to the rings on the orange. The last ring shrank to a tip. Here the last sphere also shrinks to a point. In the drawing we spread that one point across the rim so that you can see all the other shells inside.',
      tryNext:'Move the pink mark almost to the right end. The drawn shell is huge, but its true radius is nearly zero. Continue to the particle lab to see this trip with arrows and trails. The lab zooms each slice to fit.'
    }
  };
  const canvas=$('pair'),ctx=canvas.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let W,H,L,C,B,R,small,dimension,time=48,held=null,mark=null,tilt=1;
  let mode='',raf=0,last=0,elapsed=0,linger=0;
  const clamp=x=>max(-1,min(1,x));
  const degree=h=>Math.round(Math.asin(h)*180/PI)+'°';
  function size(){
    W=canvas.clientWidth;H=canvas.clientHeight;
    const scale=min(2.5,devicePixelRatio||1);
    canvas.width=round(W*scale);canvas.height=round(H*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.lineCap=ctx.lineJoin='round';
    L=W/4;B=3*L;C=H/2;R=min(W*.209,H*.439);small=R<105;
    draw();
  }
  const xy=(cx,x,y)=>[cx+R*x,C-R*y];
  function path(ps,color,w=1,dash=[]){
    ctx.beginPath();ctx.setLineDash(dash);
    for(const p of ps)ctx.lineTo(p[0],p[1]);
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  function dot([x,y],r,fill,stroke,width=1.5){
    if(r<=0)return;
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.setLineDash([]);ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function glow([x,y],r,mid,edge){
    const g=ctx.createRadialGradient(x-.27*r,y-.42*r,0,x,y,r);
    g.addColorStop(0,mid);g.addColorStop(1,edge);
    dot([x,y],r,g);
  }
  function tag([x,y],str,col){
    ctx.font='600 '+(small?10:13)+'px system-ui,sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=col;ctx.fillText(str,x,y);
  }
  function bead(p){
    const a=small?6:8;
    dot(p,a+5,'#ffcb6826');dot(p,a,gold,ink,2);
    dot([p[0]-a*.27,p[1]-a*.31],a*.22,'#fff6cd');
    const side=p[0]>W-24?-1:1;
    tag([p[0]+side*(a+9),p[1]-a-3],'A',gold);
  }
  function probe(p){
    dot(p,small?5:6.5,pink,ink,1.7);
  }
  function arc(fn,a=0,b=TAU,n=96){
    return Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n));
  }
  // Split at the apparent horizon so the far side reads through the front.
  function wire(ps,front,back,w=1){
    let start=0;
    for(let i=1;i<ps.length;i++){
      if(i===ps.length-1||(ps[i][2]<0)!==(ps[start][2]<0)){
        const far=ps[start][2]<0;
        path(ps.slice(start,i+1),far?back:front,far?w*.78:w,far?[3,4]:[]);
        start=i;
      }
    }
  }
  function overview(p,h,r,s,on){
    const pos=(x,y)=>xy(L,x,y),a=pos(-r,h),b=pos(r,h);
    glow([L,C],R,'#417087aa','#123143cc');
    dot([L,C],R,null,'#92d5efb5',1.35);
    for(const f of [-.866,-.5,0,.5,.866]){
      path([pos(-radius(f),f),pos(radius(f),f)],f?'#93bfd841':'#a8dbe997',1,f?[]:[4,5]);
    }
    for(const f of [-.63,0,.63]){
      path(arc(t=>pos(f*cos(t),sin(t)),-PI/2,PI/2),'#92bed639');
    }
    path(arc(t=>{const q=orbit(t);return pos(q.x,q.h)}),'#f1c688ae',1.4,[3,5]);
    const here=pos(p.x,p.h),cursor=pos(s*r,h);
    const t=time/480*TAU;
    path(arc(a=>{const q=orbit(a);return pos(q.x,q.h)},t-.52,t,30),gold,2.2);
    if(!on)path([here,pos(r*clamp(p.x/r),h)],'#ffdfa4b0',1.4,[3,4]);
    path([a,b],'#74f9d82b',small?7:11);
    path([a,b],mint,small?2.1:3);
    if(mode==='sweep')path([a,cursor],pink,3.5);
    for(const e of [a,b])dot(e,small?3:4,mint,ink,1);
    const near=hypot(here[0]-cursor[0],here[1]-cursor[1])<12;
    if(near)dot(cursor,small?8:10,null,pink,2.6);
    else probe(cursor);
    bead(here);
    if(!small){
      const edge=W/2;
      path([b,[edge-10,b[1]],[edge-10,C],[edge+11,C]],'#91e6d19c',1.35,[3,4]);
      path([[edge+5,C-4],[edge+11,C],[edge+5,C+4]],mint,1.75);
    }
  }
  function slice(p,h,r,s,on,d=dimension,t=tilt){
    const open=q=>openView(q,h/r,d,t);
    const pos=q=>{
      const [x,y,z]=open(q);
      return [...xy(B,r*x,r*y),z];
    };
    const edge=d===2&&t<.001;
    if(d===2&&t<1){
      ctx.globalAlpha=1-t;dot([B,C],R,'#33596b40','#96d6f29e',1.4);ctx.globalAlpha=1;
    }
    const ring=(a,k=1)=>pos([cos(a),k*sin(a),0]);
    const pair=[pos(fiber(s)),pos(fiber(s,PI))];
    if(edge){
      path([pos([-1,0,0]),pos([1,0,0])],mint,3);
    }else if(d===2||t===0){
      const ellipse=arc(t=>ring(t));
      path(ellipse,'#86ffdd22',9);ctx.fillStyle='#75dfcd15';ctx.fill();
      path(arc(t=>ring(t),PI,TAU),mint,small?2:3,[5,5]);
      path(arc(t=>ring(t),0,PI),mint,small?2:3);
      path([pos([-1,0,0]),pos([1,0,0])],'#9bd6ed57',1,[3,5]);
      if(mode==='sweep')for(const sign of [1,-1]){
        path(arc(t=>ring(t,sign),PI,Math.acos(s)),pink,2.8);
      }
      path(pair,'#ffafc6b0',1.6,[3,4]);
    }else{
      // Each of the two old points grows a pair of arcs. At u=±π/2
      // they meet to complete a ring in the newly available direction.
      const extent=t*PI/2;
      const bands=(x,fn)=>{
        for(const center of [0,PI]){
          fn(arc(u=>pos(fiber(x,u)),center-extent,center+extent,56));
        }
      };
      glow([B,C],r*R,'#5bbaa87d','#15515194');
      dot([B,C],r*R,null,mint,1.6);
      for(let i=1;i<=11;i++){
        const x=-cos(i*PI/12),lit=mode==='sweep'&&x<s;
        bands(x,ps=>wire(ps,lit?'#ff94acd9':'#8fe4d4ac','#96d5d73b',lit?1.7:1));
      }
      for(let i=-3;i<=3;i++){
        const u=i*extent/3;
        wire(arc(a=>pos([cos(a),sin(a)*cos(u),sin(a)*sin(u)])),'#88e5cb80','#a2dac630');
      }
      if(dimension===4)return;
      bands(s,ps=>{
        path(ps,'#ff789329',7);
        wire(ps,pink,'#ffadbeda',small?2:3.1);
      });
    }
    for(const q of pair)probe(q);
    if(on){
      const q=pos([p.x/r,p.y/r,0]);
      if(mark===null)dot(q,small?8:10,null,pink,2.5);
      bead(q);
    }
  }
  function room(p,h,r,s,on){
    const shift=min(1,tilt*2),fan=max(0,tilt*2-1);
    if(shift<1){
      ctx.save();ctx.globalAlpha=1-shift;
      slice(p,h,r,s,false,3,1);
      ctx.restore();
    }
    const ring=(x,u,v=0)=>{
      const [a,b,z]=ringInBall(x,u,v,shift);
      return [...xy(B,r*a,r*b),z];
    };
    const cam=([x,y,z])=>{
      const a=x*cos(.33)+z*sin(.33),b=z*cos(.33)-x*sin(.33);
      return [...xy(B,r*a,r*(y*cos(.46)+b*sin(.46))),b*cos(.46)-y*sin(.46)];
    };
    const center=[B,C],size=r*R,k=shell(s);
    const meridian=(u,v)=>cam([u*cos(v),u*sin(v),0]);
    function globe(u,active){
      if(u<1e-6)return;
      if(active)glow(center,size*u,'#ff9aaa36','#de567830');
      const a=active?'#ffa8bfca':'#9eead78f',b=active?'#ff9ab972':'#96e0dc47';
      dot(center,size*u,null,active?pink:mint,active?2.4:1.3);
      for(let i=0;i<(active?5:3);i++){
        const angle=i*PI/(active?5:3);
        wire(arc(t=>cam([u*cos(t)*cos(angle),u*sin(t),u*cos(t)*sin(angle)])),a,b,active?1.25:1);
      }
      for(const f of [-.65,0,.65]){
        const v=radius(f);
        wire(arc(t=>cam([u*cos(t)*v,u*f,u*sin(t)*v])),a,b,active?1.25:1);
      }
    }
    ctx.save();ctx.globalAlpha=shift;
    glow(center,size,'#488a8799','#1f545885');globe(1,false);
    for(const f of [.2,.4,.6,.8]){
      const lit=mode==='sweep'&&f<k;
      dot(center,size*f,null,lit?'#ffaaac92':'#9aeacc55',1);
      path(arc(t=>meridian(f,t)),lit?'#ffaaac80':'#9aeacc38',1);
    }
    dot(center,3,mint,ink,1);
    ctx.restore();
    if(fan>0||s===1){
      ctx.save();ctx.globalAlpha=s===1?shift:fan;
      globe(k,true);ctx.restore();
    }
    if(s<1||shift<1){
      wire(arc(u=>ring(s,u)),pink,'#ffc1d3',2);
      if(fan>0&&fan<1)path(arc(u=>ring(s,u,PI*fan)),pink,2.6);
      for(const u of [0,PI])probe(ring(s,u));
    }
    if(on){
      const q=shift===1?cam(ball([p.x/r,p.y/r,0,0])):ring(p.x/r,0);
      if(mark===null)dot(q,small?8:10,null,pink,2.5);
      bead(q);
    }
  }
  function draw(){
    if(!W||!dimension)return;
    const p=orbit(TAU*time/480);
    const h=held??p.h,r=radius(h),on=abs(p.h-h)<1e-7;
    const s=mark??clamp(p.x/r);
    ctx.clearRect(0,0,W,H);
    overview(p,h,r,s,on);
    if(dimension===4)room(p,h,r,s,on);
    else slice(p,h,r,s,on);
    const same=mark===null&&on;
    $('time').value=round(time);
    $('tilt').value=round(100*tilt);
    $('mark').value=round(1000*s);
    $('leftRead').textContent='A at '+degree(p.h);
    $('rightRead').textContent='Slice at '+degree(h);
    $('sliceTitle').textContent=tilt>.995?pages[dimension].slice:
      tilt<.005?['','','Same line','Circle from above','Sphere in the slice'][dimension]:
      dimension===2?'Turning the circle':dimension===3?'Growing the rings':tilt<.5?'Moving the ring':'Turning the ring';
    $('result').textContent=abs(s)>=1?
      dimension===4?(s>0?'One point. The whole pink rim stands for this endpoint.':'One point. The left endpoint sits at the center of the ball.'):
        'Just one point. At the tip there’s no room left to move.':
      dimension===2?(tilt<.005?'Two points are lined up. Open the view to separate them.':same?'A shares its mark with one other point on the circle.':'Both pink points cast the same shadow on the left.'):
      dimension===3?(same?'A is one of the points on the pink ring.':'The entire pink ring lands on the same mark on the left.'):
      'True sphere radius '+(r*radius(s)).toFixed(2)+' · drawn at '+round(shell(s)*100)+'% of the way to the rim.';
    $('motion').textContent=mode==='turn'||tilt<1?
      dimension===2?'Watch the same mint line turn. The front and back of the circle separate.':
      dimension===3?'Each pair of points grows into a ring. All the rings together form the surface of a sphere.':
      tilt<.5?'We’re changing how we draw the ring. Its horizontal position now tells us how far out to place it.':
      'Turn the pink ring around the two marked points. It traces a whole spherical surface.':
      mode==='sweep'?'Time is paused. Each pink mark reveals '+({2:'a pair of points on the circle.',3:'a ring on the sphere.',4:'a shell in the ball.'})[dimension]:
      !on?'A is '+(p.h>h?'above':'below')+' the fixed slice. Press Follow A to bring it back into view.':
      held!==null?(mode==='run'?'A is crossing the fixed slice. Watch for the gold dot on the right.':'The slice is fixed at this height. Press Play and watch A leave it.'):
      mode==='run'?'The slice '+(sin(time*TAU/240)>0?'shrinks as A moves away from the equator.':'grows as A returns to the equator.')+' Its radius is '+r.toFixed(2)+'.':
      'The slice follows A. '+(dimension===2?'Press Play and watch the circle change size.':dimension===3?'The bead travels on the surface of this sphere.':'The bead travels through the interior of the ball.');
    $('run').textContent=mode==='run'?'Ⅱ Pause':'▶ Play';
    $('sweep').textContent=mode==='sweep'?'Stop sweep':'Sweep the line';
    $('replay').textContent=mode==='turn'?'Pause here':tilt<1?'Continue building':pages[dimension].replay;
    $('follow').setAttribute('aria-pressed',held===null);
    $('hold').setAttribute('aria-pressed',held!==null);
    const url='fields.html?particles=1&lesson='+time.toFixed(3)+'#s4';
    $('labLink').href=url;
    if(dimension===4)$('next').href=url;
  }
  function stop(){
    cancelAnimationFrame(raf);mode='';last=0;elapsed=0;linger=0;
  }
  function tick(now){
    const dt=last?min(.08,(now-last)/1000):0;
    last=now;elapsed+=dt;
    if(mode==='run'&&now>=linger){
      let next=time+dt*30;
      // A held latitude is met only at isolated instants. Land exactly on
      // each one so the bead remains visible even at low frame rates.
      if(held!==null){
        const a=Math.asin(clamp(held/Math.sqrt(.75)))*480/TAU;
        for(const crossing of [a,240-a,480+a,720-a]){
          if(crossing>time+1e-7&&crossing<=next){
            next=crossing;linger=now+1100;break;
          }
        }
      }
      time=next%480;
    }
    if(mode==='turn'){
      tilt=.5-.5*cos(PI*min(1,max(0,(elapsed-.42)/(dimension===4?5:2.5))));
      if(tilt===1)stop();
    }
    if(mode==='sweep'){
      mark=-cos(PI*min(1,elapsed/6));
      if(elapsed>=6)stop();
    }
    draw();if(mode)raf=requestAnimationFrame(tick);
  }
  function start(which){
    const toggle=mode===which;
    stop();
    if(!toggle){
      mode=which;
      if(which==='turn'){
        if(tilt===1)tilt=0;
        else elapsed=.42+Math.acos(1-2*tilt)/PI*(dimension===4?5:2.5);
      }
      if(which==='sweep'){tilt=1;mark=-1}
      if(which==='run'){tilt=1;if(held===null)mark=null}
      raf=requestAnimationFrame(tick);
    }
    draw();
  }
  function change(){
    stop();
    dimension=({s3:3,s4:4})[location.hash.slice(1)]||2;
    const page=pages[dimension];
    for(const key of ['lead','heading','explain','whyLabel','why','whyText','tryNext','next'])$(key).textContent=page[key];
    $('sideTitle').textContent=page.side;
    $('step').textContent='0'+(dimension-1)+' / 03';
    $('ballNote').hidden=dimension!==4;
    $('tiltStart').textContent=page.start;
    $('tiltEnd').textContent=page.end;
    for(const a of document.querySelectorAll('.chapters a')){
      if(a.hash==='#s'+dimension)a.setAttribute('aria-current','step');
      else a.removeAttribute('aria-current');
    }
    if(dimension<4)$('next').href='#s'+(dimension+1);
    if(abs(mark)===1)mark=null;
    tilt=1;
    if(!reduce.matches)start('turn');
    else draw();
    const nav=document.querySelector('.chapters');
    if(nav.getBoundingClientRect().top<0)nav.scrollIntoView({block:'start'});
  }
  $('run').onclick=()=>start('run');
  $('replay').onclick=()=>start('turn');
  $('sweep').onclick=()=>start('sweep');
  $('tilt').oninput=e=>{stop();tilt=+e.target.value/100;draw()};
  $('time').oninput=e=>{stop();tilt=1;time=+e.target.value;draw()};
  $('mark').oninput=e=>{stop();tilt=1;mark=+e.target.value/1000;draw()};
  $('hold').onclick=()=>{
    if(mode!=='run')stop();
    tilt=1;
    const p=orbit(TAU*time/480);
    held=p.h;
    if(mark===null)mark=p.x/radius(held);
    draw();
  };
  $('follow').onclick=$('atA').onclick=()=>{
    if(mode!=='run')stop();
    tilt=1;held=null;mark=null;draw();
  };
  function inspect(e,begin){
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    const h=held??orbit(TAU*time/480).h;
    if(begin){
      if(abs(x-L)>R*radius(h)+16||abs(y-C+h*R)>24)return;
      canvas.setPointerCapture(e.pointerId);
    }
    stop();tilt=1;mark=clamp((x-L)/(R*radius(h)));draw();
  }
  canvas.onpointerdown=e=>inspect(e,true);
  canvas.onpointermove=e=>{
    if(canvas.hasPointerCapture(e.pointerId))inspect(e,false);
    else canvas.style.cursor=e.clientX-canvas.getBoundingClientRect().left<W/2?'ew-resize':'default';
  };
  window.addEventListener('hashchange',change);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();draw()}});
  new ResizeObserver(size).observe(canvas);
  size();change();
})();
