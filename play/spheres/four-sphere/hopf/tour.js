// The landing page and the guide draw the same great circle.
(()=>{
 const el=id=>document.getElementById(id),canvas=el('scene'),ctx=canvas.getContext('2d');
 const preview=!el('steps'),{sin,cos,PI}=Math,TAU=2*PI;
 const gold='#ffca58',blue='#54dcd6';
 const chapters=[
  ['s2','S² · The ordinary sphere','Where does the dot go?',
   'Press Play. The gold dot travels straight ahead along the surface of a globe. The gold line shows its whole route.',
   'Jump halfway around','The dot is now on the opposite side. Drag the globe until the dot faces you again.',
   'The dim part of the line is on the far side. One lap takes the dot back to its starting point.',
   'A straight path on a round sphere follows a great circle. Cut the globe with a plane through its center and the edge of the cut traces one such circle. In the lab, Heading changes which great circle the particle follows.'],
  ['cross','S² · Two great circles','Can two paths miss each other?',
   'The gold dot follows its original route. The turquoise line shows a second route on the same globe. Look for places where the paths meet.',
   'Mark the crossings','The white rings mark two opposite points. Turn the globe to see the second one.',
   'Drag to rotate the globe. One crossing is near you and one is on the far side.',
   'Each great circle comes from a plane through the center. Two different such planes intersect in a line. That line meets the sphere in two points. A shared point on two paths only becomes a collision if both particles arrive together.'],
  ['s3','S³ · Two Hopf fibers','Linked, but do they meet?',
   'Now the dot lives on a three-dimensional sphere. We’ve drawn two of its great circles in ordinary space. They thread through each other like two links in a chain.',
   'Turn the link','Trace the gold circle past the turquoise one. It goes in front at one crossing and behind at the other.',
   'Drag to look from another angle. The crossing moves on the screen. The circles stay apart.',
   'These are two circles from the Hopf fibration. Each circle has its own address on an ordinary sphere. Stereographic projection gives this 3D drawing. The full lab lets you change the gold path with Hopf tilt and watch its address change.'],
  ['s4','S⁴ · A moving slice','Where did the circles go?',
   'The dot now travels toward a pole of a four-sphere. We follow it by showing just its current slice. The two loops from the previous step show how big that slice is.',
   'Jump to the north pole','Here the entire slice is a single point. Press Play to pass the pole and watch the slice grow again.',
   'Play one lap. The loops shrink twice, once at each pole. They mark the size of the slice. The dot moves between slices.',
   'Fix the fifth coordinate h. The remaining four coordinates form a three-sphere of radius √(1 − h²). At h = ±1 only a point remains. The dot here follows a great circle through both poles. In the full lab, set Climb to 90° on the first particle for this experiment.']
 ];
 const chapterIndex=()=>Math.max(0,chapters.findIndex(c=>'#'+c[0]===location.hash));
 let index=0,phase=0,rx=0,ry=0,drag,playing=false,frame,last,tried=false;
 const front=[0,0,1],start=[.8,0,.6,0];
 function path(i,j){
  const p=i<2?front:[.8,0,j?-.6:.6,0];
  const u=i<2?Orbits.tangent(front,0,j?-140:-68):Orbits.hopf(p);
  return {p,u,birth:0};
 }
 const meridian={p:[...start,0],u:[0,0,0,0,1],birth:0};
 const curves=[0,2].map(i=>[0,1].map(j=>{
  const orbit=path(i,j);
  return Array.from({length:241},(_,n)=>Orbits.project(Orbits.at(orbit,n*TAU/240),1));
 }));
 function dot(x,y,r,fill,stroke,width=1){
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
 }
 function line(a,b,color,width){
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  }
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  const size=Math.min(w,h),globe=index<2,angle=phase*TAU;
  const R=size*(preview?.435:globe?.37:.193),x=w/2,y=h/2;
  const pos=Orbits.at(index===3?meridian:path(index,0),angle);
  const scale=index===3?Orbits.radii(pos).ball:1;
  const c=cos(rx),s=sin(rx),C=cos(ry),S=sin(ry);
  const project=([u,v,k],factor=1)=>{
   const z=s*v+c*k;
   return [x+R*factor*(C*u+S*z),y-R*factor*(c*v-s*k),C*z-S*u];
  };
  if(globe){
   const light=ctx.createRadialGradient(x-.31*R,y-.44*R,0,x,y,R);
   light.addColorStop(0,preview?'#61b5b5':'#4597a2');light.addColorStop(.62,'#1e6573');light.addColorStop(1,'#10303f');
   dot(x,y,R,light,'#7fc9cc',1.3);
   for(let j=-5;j<=5;j++){
    const a=j*PI/12;
    for(const long of [false,true]){
     let prev;
     for(let k=0;k<=112;k++){
      const b=k*TAU/112;
      const q=project(long?[cos(a)*cos(b),sin(b),sin(a)*cos(b)]:[cos(a)*cos(b),sin(a),cos(a)*sin(b)]);
      if(prev&&q[2]>0&&prev[2]>0)line(prev,q,'#c1f6ef4d',1);
      prev=q;
     }
    }
   }
  }
  const segments=[];
  for(let j=0;j<=(index?1:0);j++){
   let prev;
   for(const point of curves[globe?0:1][j]){
    const q=project(point,scale);
    if(prev)segments.push([prev,q,(prev[2]+q[2])/2,j]);
    prev=q;
   }
  }
  ctx.lineCap='round';
  segments.sort((a,b)=>a[2]-b[2]);
  for(const [a,b,z,j] of segments){
   if(globe&&z<0)ctx.globalAlpha=.24;
   else ctx.globalAlpha=index===3?.72:1;
   if(!globe){
    ctx.lineCap='butt';line(a,b,'#0c2734',8);ctx.lineCap='round';
   }
   line(a,b,j?blue:gold,globe?3.6:4.5);
  }
  ctx.globalAlpha=1;
  if(index===1&&tried)for(const sign of [1,-1]){
   const [u,v,z]=project(front,sign);
   ctx.globalAlpha=z<0?.62:1;dot(u,v,13,null,'white',2);ctx.globalAlpha=1;
  }
  const [u,v,z]=project(Orbits.project(pos,1));
  ctx.globalAlpha=globe&&z<0?.73:1;
  dot(u,v,10,'#092433','#fff',1.6);dot(u,v,7,gold);dot(u-2,v-2,2.6,'#fff7db');
  ctx.globalAlpha=1;
  if(!preview){
   el('state').textContent=index===3?'Slice radius '+scale.toFixed(2):globe?(z<0?'Far side':'Near side'):'Two separate circles';
   el('phase').value=phase*1000;
   el('progress').textContent=Math.round(phase*100)+'%';
  }
 }
 function run(on){
  playing=on;cancelAnimationFrame(frame);
  if(on&&phase>=1)phase=0;
  el('play').textContent=on?'Ⅱ  Pause':phase===1?'↻ Replay':preview?'▶ Watch one lap':'▶ Play';
  if(!on)return;
  if(!preview&&index!==1){tried=false;el('result').textContent=chapters[index][6]}
  last=performance.now();
  function tick(now){
   phase=Math.min(1,phase+(now-last)/14000);last=now;draw();
   if(phase===1)run(false);else frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 function reset(){rx=index<2?-.28:-.65;ry=index<2?-.52:.42;draw()}
 function load(){
  index=preview?0:chapterIndex();
  phase=0;tried=false;run(false);
  if(!preview){
   const [id,label,title,summary,action,,result,math]=chapters[index];
   document.title=title+' · Particle lab';
   document.querySelectorAll('#steps a').forEach(a=>{
    if(a.hash==='#'+id)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');
   });
   el('chapter').textContent='Experiment '+(index+1)+' of 4';
   el('label').textContent=label;el('heading').textContent=title;el('summary').textContent=summary;
   el('try').textContent=action;el('result').textContent=result;el('math').textContent=math;
   el('more').href=el('sandbox').href='sandbox.html?lesson='+id+'#'+(index<2?'s2':id);
   el('previous').hidden=index===0;
   if(index)el('previous').href='#'+chapters[index-1][0];
   el('previous').textContent='← Previous';
   el('next').textContent=['Add a second path →','Try S³ →','Try S⁴ →','Explore the full lab →'][index];
   el('next').href=index<3?'#'+chapters[index+1][0]:el('sandbox').href;
   document.querySelector('details').open=false;
  }
  reset();
 }
 el('play').onclick=()=>run(!playing);
 if(!preview){
  for(const a of [el('more'),el('next'),el('sandbox')]){
   a.addEventListener('click',()=>{
    const url=new URL(a.href);
    if(!url.searchParams.has('lesson'))return;
    url.searchParams.set('lap',phase.toFixed(6));
    url.searchParams.set('camera',[rx,ry].map(x=>x.toFixed(5)).join(','));
    a.href=url.href;
   });
  }
  el('phase').oninput=e=>{
   phase=+e.target.value/1000;run(false);
   if(index!==1){tried=false;el('result').textContent=chapters[index][6]}
   draw();
  };
  el('reset').onclick=reset;
  el('try').onclick=()=>{
   run(false);tried=true;reset();
   if(index===0)phase=.5;
   if(index===1)phase=.15;
   if(index===2)ry+=PI/2;
   if(index===3)phase=.25;
   el('result').textContent=chapters[index][5];
   run(false);draw();
  };
  window.addEventListener('hashchange',()=>{load();window.scrollTo(0,0)});
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,rx,ry]};
 canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return;
  rx=drag[2]+(e.clientY-drag[1])*.009;ry=drag[3]+(e.clientX-drag[0])*.009;draw();
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)run(false)});
 load();new ResizeObserver(draw).observe(canvas);
})();
