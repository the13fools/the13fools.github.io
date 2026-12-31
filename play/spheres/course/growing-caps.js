// Read the fold on its supporting unit sphere. The profile stays in
// y=h=0 while the globe can move through the parallel S² sections of S³.
const GrowingCaps=(()=>{
  'use strict';
  const {PI,cos,sin,hypot,sqrt,max,min,abs,round}=Math;
  const {pen,ink,colors,camera}=Hemispheres;
  const $=id=>document.getElementById(id),rad=PI/180;
  const profile=$('profile'),globe=$('capGlobe');
  const paper=profile.getContext('2d'),ctx=globe.getContext('2d');
  const plot=pen(paper),world=pen(ctx);
  const inset=$('seamBall').getContext('2d'),seam=pen(inset);
  inset.setTransform(2,0,0,2,0,0);inset.lineCap=inset.lineJoin='round';
  const sides=[-1,1],color=s=>colors[(s+1)/2],one='#bcf9e6',two='#ffb4c9';
  const sample=(fn,a=2*PI,n=120)=>Array.from({length:n+1},(_,i)=>fn(i*a/n));
  let active=false,balls=false,four=false,f=.5,h=0,inner=0,yaw=.21,pitch=-.52;
  let motion='',frame=0,last=0,targets=[],dwell=0,drag=null;
  let image,ratio,profileKey='';
  const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
  const format=x=>x.toFixed(1).replace(/\.0$/,'')+'°';
  function resize(){
    if(!active||!globe.clientWidth)return;
    ratio=min(2,max(1.5,devicePixelRatio||1));
    for(const c of [profile,globe]){
      c.width=round(c.clientWidth*ratio);c.height=round(c.clientHeight*ratio);
      const g=c.getContext('2d');
      g.setTransform(ratio,0,0,ratio,0,0);g.lineCap=g.lineJoin='round';
    }
    image=ctx.createImageData(globe.width,globe.height);
    profileKey='';draw();
  }
  function drawCircle(a){
    if(profileKey===f)return;
    profileKey=f;
    const w=profile.clientWidth,b=profile.clientHeight,x=w/2,y=b/2;
    const small=w<235,r=min(x,y)-(small?17:29),weight=small?5:8;
    paper.clearRect(0,0,w,b);
    const pt=(t,k=1)=>[x+r*k*sin(t),y+r*k*cos(t)];
    plot.disc([x,y],r,'#071d2c66','#74909c',1.6);
    plot.line([pt(PI),pt(0)],'#90afbf70',1,[4,5]);
    for(let i=0;i<36;i++){
      const t=i*PI/18;
      plot.line([pt(t,i%3?.965:.935),pt(t)],'#a3c3ce90',1);
    }
    for(const s of sides){
      const col=color(s),c=pt(s*a);
      paper.fillStyle=col+'20';paper.beginPath();paper.moveTo(x,y);
      for(const p of sample(t=>pt(s*t),a,48))paper.lineTo(...p);
      paper.closePath();paper.fill();
      plot.line([[x,y],c],col+'ad',1.25);
      plot.line(sample(t=>pt(s*t,.27),a,40),col,1.5);
      plot.line(sample(t=>pt(s*t),2*a),col,weight);
      if(f>.045)plot.disc(c,small?3.8:5.5,'#fffefa',ink,1.8);
    }
    plot.disc([x,y],2.6,'#e8f9ef');
    if(r>70)plot.label([x,y-.32*r],format(f*90),'#f9f4e3',min(19,r*.17));
    function label(t,n,col){
      const spot=pt(t),size=small?7:10,mark=pt(t,1+(small?9:17)/r);
      plot.line([spot,mark],col,1.5);plot.disc(spot,3.4,col,ink,1);
      plot.disc(mark,size,ink,col,1.5);plot.label(mark,n,'#ffffff',size+2);
    }
    label(0,four?'A':'1',one);
    if(f>0){
      if(sin(2*a)*r>13){
        for(const s of sides)label(2*s*a,four?'B':'2',two);
      }else{
        for(const s of sides)plot.disc(pt(2*s*a),3,two,ink,.8);
        if(f>.5)label(PI,four?'B':'2',two);
      }
    }
  }

  // The globe is an orthographic view of x²+y²+z²=1-h². Color by the
  // actual two half-space inequalities, without triangulating the rims.
  function drawGlobe(g,a){
    const w=globe.clientWidth,b=globe.clientHeight,x=w/2,y=b/2;
    const R=min(x,y)-(w<235?11:18),r=g.radius;
    const turn=camera(yaw,pitch),view=([i,j,k])=>turn([i,-k,j]);
    const screen=q=>{
      const [i,j,k]=view(q);
      return [x+R*i,y-R*j,k];
    };
    const [ix,iy,iz]=view([1,0,0]),[kx,ky,kz]=view([0,0,1]);
    const {width:W,height:H,data}=image;
    const scale=R*ratio;
    data.fill(0);
    for(let j=0;j<H;j++){
      const v=(H/2-j-.5)/scale;
      const lim=r*r-v*v;
      if(lim<=0)continue;
      const edge=scale*sqrt(lim);
      for(let i=max(0,Math.floor(W/2-edge));i<min(W,W/2+edge);i++){
        const u=(i+.5-W/2)/scale,depth=sqrt(max(0,lim-u*u));
        const X=ix*u+iy*v+iz*depth,Z=kx*u+ky*v+kz*depth;
        const hit=g.S*abs(X)+g.C*Z>=g.C;
        const light=max(0,(-.43*u+.59*v+.69*depth)/r);
        const edgeLight=1-depth/r,shine=light*light*light;
        const lum=.56+.46*light,glint=24*shine*shine*shine+24*edgeLight**3;
        const p=4*(j*W+i);
        data[p]=(hit?(X<0?51:157):53)*lum+glint;
        data[p+1]=(hit?(X<0?194:138):87)*lum+glint;
        data[p+2]=(hit?(X<0?165:235):110)*lum+glint;
        data[p+3]=255;
      }
    }
    ctx.putImageData(image,0,0);
    if(!r){world.disc([x,y],5,f===1?'#ffe1a5':'#9db6c6',ink,1.5);return}
    world.disc([x,y],R*r,null,'#c4dce5a1',1.2);
    // Keep only the front of the latitude grid. Hidden colored edges
    // use short dashes, so a cap can be located even on the far side.
    function stroke(pts,col,size,back){
      let start=0,far=pts[0][2]<-1e-8;
      for(let i=1;i<pts.length;i++){
        const next=pts[i][2]<-1e-8;
        if(far!==next||i===pts.length-1){
          if(!far||back)world.line(pts.slice(start,i+1),far?back:col,far?1.2:size,far?[3,4]:[]);
          far=next;start=i;
        }
      }
    }
    for(let i=-3;i<=3;i++){
      const z=r*sin(i*PI/8),q=r*cos(i*PI/8);
      stroke(sample(t=>screen([q*cos(t),q*sin(t),z])),'#c6e5ee42',.85);
    }
    for(let i=1;i<=7;i++){
      const d=i*PI/8;
      stroke(sample(t=>screen([r*cos(d)*sin(t),r*sin(d)*sin(t),r*cos(t)])),'#c6e5ee42',.85);
    }
    if(!h&&!inner){
      stroke(sample(t=>screen(g.meridian(t))),'#abc4cb9c',1.5,'#94b5bd60');
      for(const s of sides)stroke(sample(t=>screen(g.meridian(s*t)),2*a),color(s),2.6,color(s)+'90');
    }
    if(g.visible){
      for(const s of f===1?[1]:sides){
        const c=f===1?'#ffe2ac':color(s);
        if(g.r*R<.8)world.disc(screen(g.rim(s,0)),3,c);
        else{
          const rim=sample(t=>screen(g.rim(s,t)),2*PI,192);
          stroke(rim,'#0b27379c',4.3);
          stroke(rim,c,2.35,c+'aa');
        }
      }
    }
    if(!h&&!inner){
      for(const s of sides){
        if(f>.045)world.disc(screen(g.meridian(s*a)),w<235?3.8:5.5,'#fffefa',ink,1.8);
        if(f>0)world.disc(screen(g.meridian(2*s*a)),4,two,ink,1.3);
      }
      world.disc(screen(g.meridian(0)),4,one,ink,1.3);
    }
  }

  // At closure the seam x=0 has coordinates (y,z,h) on a unit S².
  // Its latitude h is exactly the circle separating the colored disks.
  function drawSeam(g){
    const turn=camera(.22,-.37),r=four?sqrt(max(0,1-h*h)):1;
    const pos=(y,z,height)=>{
      const [a,b,d]=turn([y,height,z]);
      return [52+45*a,52-45*b,d];
    };
    inset.clearRect(0,0,104,104);
    seam.disc([52,52],45*r,'#dbece4','#659788',1.3);
    for(let i=0;i<5;i++){
      const t=i*PI/5;
      seam.wire(sample(q=>pos(r*sin(q)*cos(t),r*sin(q)*sin(t),r*cos(q))), '#32705e');
    }
    for(const d of [-.8,-.45,0,.45,.8]){
      const l=r*sqrt(1-d*d);
      seam.wire(sample(t=>pos(l*cos(t),l*sin(t),r*d)),'#32705e');
    }
    const level=four?r*inner:h;
    const ring=sample(t=>pos(g.radius*cos(t),g.radius*sin(t),level));
    seam.line(ring,'#86591b',4);seam.line(ring,'#ffd36f',2.3);
    if(!g.radius)seam.disc(pos(0,0,level),4,'#ffd36f','#86591b',1.5);
  }
  function draw(){
    if(!active||!image)return;
    // The second coordinate is measured as a fraction of the radius
    // left after the first cut. Only their squared sum enters the test.
    const a=f*PI/2,w=inner*sqrt(max(0,1-h*h));
    const g=FoldGeometry.capSection(f,abs(inner)===1?1:hypot(h,w));
    drawCircle(a);drawGlobe(g,a);
    $('seamBall').hidden=!balls||f!==1;
    if(balls&&f===1)drawSeam(g);
    $('capAngle').value=90*f;$('height').value=h;
    text('angleRead',format(90*f));
    text('heightRead',(abs(h)<.005?0:h).toFixed(2));
    text('globeLabel',four?'Inside the S³ slice':balls?'One S² slice':'On the globe');
    $('innerDepth').value=inner;$('innerDepth').disabled=abs(h)===1;
    text('innerRead',round(inner*100)+'%');
    text('grow',motion==='grow'?'Ⅱ Pause':f===1?'↺ Grow':'▶ Grow');
    text('capSweep',motion==='sweep'?'Ⅱ Stop sweep':four?'Sweep glued S⁴':'Sweep glued S³');
    const start=four?'A':'1',end=four?'B':'2';
    text('capTitle',f===0?'One starting point':f===1?'A whole equator':f<=.5?'Keep '+start+' on both rims':'Watch the pink tips');
    text('capText',f===0?'Both caps begin at '+start+'. Press Grow to send their centers in opposite directions along the circle.':
      f===1?'Each white dot is now a quarter turn from '+start+'. Each cap covers a hemisphere. The two pink tips meet at '+end+'.':
      'Each white dot has moved '+format(90*f)+' from '+start+'. Give its cap that same angular radius. One edge stays at '+start+' while the other travels twice as far.');
    text('capRule',f===1?(four?'Each 4-ball shares its S³ boundary with the other. Sweep the heights to see one S² of that boundary at a time.':
      balls?'Each ball now shares its entire spherical boundary with the other. Sweep the slices to trace it.':
      'Turn the globe. The gold circle is the shared edge of both disks. Points 1 and 2 are just two places on it.'):
      'A cap contains every point within that angle of its center. The circle shows one route across both caps.');
    text('sliceText',!g.radius?(abs(h)===1?'At the extreme height the whole slice is one point.':'At this depth the inner cut is one point.'):
      !g.visible?'This slice misses both caps. Move toward height 0 to find them again.':
      f===1&&four?'The little sphere is the seam at this height. Its gold ring divides the two colors in the big picture.':
      f===1?'This is the shared S². Its gold ring is the same circle that divides the colors in the large slice.':
      g.r<1e-6&&(h||inner)?'This slice just grazes the two caps. Each colored patch is a point.':
      h||inner?'Only the globe changes. Choose Center to see the two caps touch at '+start+'.':
      'The central slice contains the entire circle on the left. Move the slider to cut across both balls.');
    text('compareFold',(h&&!four?'Central fold at ':'See the fold at ')+format(90*f)+' →');
    for(const b of document.querySelectorAll('[data-radius]'))b.setAttribute('aria-pressed',abs(+b.dataset.radius-90*f)<.00001);
  }
  function stop(){
    if(frame)cancelAnimationFrame(frame);
    motion='';frame=last=dwell=0;
  }
  function tick(now){
    const dt=last?min(.1,(now-last)/1000):0;
    last=now;
    if(motion==='grow'){
      f=min(1,f+dt/11);
      if(f===1)stop();
    }else if(dwell>0)dwell-=dt;
    else{
      const dist=targets[0]-h;
      h+=Math.sign(dist)*min(abs(dist),dt*.37);
      if(abs(h-targets[0])<1e-8){
        h=targets.shift();dwell=.6;
        if(!targets.length)stop();
      }
    }
    draw();
    if(motion)frame=requestAnimationFrame(tick);
  }
  function play(next){
    const paused=motion===next;
    stop();
    if(!paused){
      motion=next;
      if(next==='grow'){h=inner=0;if(f===1)f=0}
      else {f=1;inner=0;targets=[1,-1,0]}
      frame=requestAnimationFrame(tick);
    }
    draw();
  }
  $('grow').onclick=()=>play('grow');
  $('capSweep').onclick=()=>play('sweep');
  function angle(v){stop();f=v/90;draw()}
  $('capAngle').oninput=e=>angle(+e.target.value);
  for(const b of document.querySelectorAll('[data-radius]'))b.onclick=()=>angle(+b.dataset.radius);
  $('height').oninput=e=>{stop();h=+e.target.value;draw()};
  $('innerDepth').oninput=e=>{stop();inner=+e.target.value;draw()};
  $('capCenter').onclick=()=>{stop();h=inner=0;draw()};
  $('capHome').onclick=()=>{yaw=.21;pitch=-.52;draw()};
  function spin(dx,dy){yaw+=dx*.01;pitch+=dy*.01;draw()}
  globe.onpointerdown=e=>{
    globe.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  globe.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    spin(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
  };
  globe.onlostpointercapture=globe.onpointercancel=()=>{drag=null};
  globe.onkeydown=e=>{
    const delta={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
    if(delta){e.preventDefault();spin(...delta)}
    if(e.key===' '){e.preventDefault();if(!e.repeat)play(motion||'grow')}
  };
  const observer=new ResizeObserver(resize);
  observer.observe(profile);observer.observe(globe);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){stop();draw()}});
  function activate(stage,start){
    stop();active=!!stage;drag=null;
    if(!active)return;
    if(start!==undefined){f=start;h=inner=0}
    balls=stage>=3;four=stage===4;
    profile.setAttribute('aria-label','Two arcs on a great circle meeting at '+(four?'A':'1')+'. White dots mark their centers.');
    if(!four)inner=0;
    if(!balls)h=0;
    $('capFourIntro').hidden=$('insideLevel').hidden=!four;
    $('capDepth').hidden=!balls;
    $('capDisk').hidden=balls;
    $('compareFold').href='#fold'+stage;
    resize();
  }
  return {activate,current:()=>active?f:null};
})();
