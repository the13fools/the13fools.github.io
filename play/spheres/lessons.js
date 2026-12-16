'use strict';
(()=>{
 const byId=id=>document.getElementById(id);
 const {sin,cos,PI,atan2,hypot}=Math, rad=PI/180;
 const pt=(r,a)=>[r*cos(a),-r*sin(a)];
 const choose=(buttons,selected)=>buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===selected));
 // For q = u^(n-2) du², horizontal trajectories are the pullbacks of
 // horizontal lines in u^(n/2). The n half-planes meet at the prongs.
 function stripes(n,radius,limit,count){
  let html='';
  for(let i=0;i<n;i++){
   const a=i*2*PI/n;
   for(let j=1;j<=count;j++){
    const v=j/(count+1)*limit**(n/2),m=Math.sqrt(limit**n-v*v);
    const points=Array.from({length:101},(_,k)=>{
     const u=(k/50-1)*m;
     return pt(radius*hypot(u,v)**(2/n),a+2*atan2(v,u)/n).map(x=>x.toFixed(2)).join(',');
    });
    html+=`<polyline points="${points.join(' ')}" stroke="#63e1cf" stroke-width="${j%4?1:1.8}" opacity="${.88-.76*(j/count)}"/>`;
   }
   html+=`<path d="M0 0L${pt(radius*limit,a)}" stroke="#ffa17f" stroke-width="2.7"/>`;
  }
  return html;
 }
 byId('stripes').innerHTML=stripes(3,144,1.95,36);
 function move(el,n,r,a){
  el.setAttribute('transform',`translate(${pt(r,a*rad)}) rotate(${(n/2-1)*a})`);
 }
 function showAngle(){
  const a=+byId('angle').value;
  move(byId('traveler'),3,85,a);
  byId('turn').textContent=a===360?'Reversed!':`Arrow ${a?-Math.round(a/2):0}°`;
 }
 let frame;
 function pause(){
  cancelAnimationFrame(frame);frame=null;
  byId('lap').textContent=+byId('angle').value===360?'↻ Replay':'▶ Trace one lap';
 }
 byId('angle').oninput=()=>{pause();showAngle()};
 byId('lap').onclick=()=>{
  if(frame){pause();return}
  const start=performance.now(),from=+byId('angle').value%360;
  byId('lap').textContent='Ⅱ Pause';
  function tick(now){
   const angle=Math.min(360,from+(now-start)*.068);
   byId('angle').value=angle;showAngle();
   if(angle<360)frame=requestAnimationFrame(tick);else pause();
  }
  frame=requestAnimationFrame(tick);
 };
 showAngle();
 for(const [id,n] of [['wedge',1],['trident',3]]){
  byId(id).innerHTML=`<g fill="none">${stripes(n,96,1,n===1?12:14)}
    <circle r="57" stroke="#f8d793" stroke-dasharray="3 4"/></g>
    <path d="M-15 0H17M9 -6L17 0 9 6" stroke="#ffce5a" stroke-width="4" fill="none"/>`;
 }
 function walk(){
  const a=+byId('walk').value;
  move(byId('wedge').lastElementChild,1,57,a);
  move(byId('trident').lastElementChild,3,57,a);
  byId('walked').textContent=a+'°';
 }
 byId('walk').oninput=walk;walk();

 // The non-central path in the two cone calculations.
 function openCone(){
  const a=Number(byId('aperture').value),[x,y]=pt(110,a*rad);
  byId('sector').setAttribute('d',`M128 133H238A110 110 0 0 0 ${128+x} ${133+y}Z`);
  byId('cone-angle').textContent=a+'°';
  byId('lift-angle').setAttribute('transform',`rotate(${-a/2})`);
  byId('lift-deg').textContent=a/2+'°';
  byId('cone-note').textContent=a===120?'At the start, three 120° turns bring the disk home. Three 60° turns take the second pointer only halfway around, from +1 to −1.':a===180?'At the end, the sector is a half-disk. The lift has turned 90°. This is the endpoint where the papers identify a single solution in the selected case.':`In E the parameter x is ${(a/720).toFixed(3)}. In X the parameter y is ${(.5-a/360).toFixed(3)}. The angle is ${a/2}° either way.`;
 }
 byId('aperture').oninput=openCone;openCone();

 const tabs=[...document.querySelectorAll('.lesson-nav button')];
 const lessons=[...document.querySelectorAll('.lesson')];
 let current=0;
 function openLesson(i){
  current=i;
  choose(tabs,i);
  lessons.forEach((p,j)=>p.hidden=i!==j);
  byId('back').disabled=!i;
  byId('next').textContent=i===3?'To the construction →':'Next exercise →';
 }
 tabs.forEach((b,i)=>b.onclick=()=>openLesson(i));
 function advance(i){
  if(i===4){location.hash='construction';byId('construction').scrollIntoView();return}
  openLesson(i);tabs[i].focus({preventScroll:true});
  byId('exercises').scrollIntoView({block:'start'});
 }
 byId('next').onclick=()=>advance(current+1);
 byId('back').onclick=()=>advance(current-1);
 for(const box of document.querySelectorAll('.answers:not(#slopes)')){
  const feedback=box.nextElementSibling;
  [...box.children].forEach((button,i,buttons)=>button.onclick=()=>{
   choose(buttons,i);feedback.textContent=feedback.dataset[button.hasAttribute('data-right')?'yes':'no'];
  });
 }

 // Each face meets its two neighbors on the perimeter and its opposite.
 const faces=['15','24','35','14','25','13','45','23'];
 const board=byId('faces'),graph=board.querySelector('svg');
 const pos=i=>pt(129,PI/2-i*PI/4).map(x=>x+160);
 const found=new Set();
 const status=byId('neighbors');
 const initial=status.textContent;
 for(let i=0;i<8;i++){
  for(const j of [(i+1)%8,...(i<4?[i+4]:[])]){
   graph.innerHTML+=`<path data-edge="${i}-${j}" d="M${pos(i)}L${pos(j)}"/>`;
  }
  const button=document.createElement('button'),[x,y]=pos(i);
  button.textContent=faces[i];button.style.left=x/3.2+'%';button.style.top=y/3.2+'%';
  button.disabled=!i;board.append(button);
  button.onclick=()=>{
   const link=graph.querySelector(`[data-edge="0-${i}"],[data-edge="${i}-0"]`);
   if(!link){status.textContent=faces[i]+' has no direct edge to 15. Trace a line without changing direction at a crossing.';return}
   found.add(i);button.setAttribute('aria-pressed','true');link.classList.add('lit');
   status.textContent=found.size===3?'All three! 23, 24 and 25 meet 15. These lines record contact before any new gluing.':found.size+' of 3 found. Remember to follow the long line straight through the middle.';
  };
 }
 byId('clear').onclick=()=>{
  found.clear();status.textContent=initial;
  board.querySelectorAll('button').forEach(b=>b.removeAttribute('aria-pressed'));
  graph.querySelectorAll('path').forEach(p=>p.classList.remove('lit'));
 };
 // Start on the left edge. Draw each continuous segment inside one tile.
 let wraps=3;
 function trace(){
  const f=byId('travel').value/300;
  let html='',x,y;
  const yAt=t=>wraps===1?126:16+220*t;
  for(let i=0;i<wraps;i++){
   const s=i/wraps,e=Math.min(f,(i+1)/wraps);
   x=50+220*wraps*(e-s);y=yAt(e);
   html+=`<path d="M50 ${yAt(s)} L270 ${yAt((i+1)/wraps)}" stroke="#5a8985" stroke-width="2" stroke-dasharray="3 4"/>
   <path d="M50 ${yAt(s)}L${f<s?50:x} ${yAt(Math.max(e,s))}" stroke="#bf4923" stroke-width="4"/>`;
  }
  x=50+220*(f*wraps%1);y=yAt(f);
  byId('trail').innerHTML=html+`<circle cx="50" cy="${yAt(0)}" r="7" fill="#163534"/><circle cx="${x}" cy="${f===1?yAt(0):y}" r="6" fill="#ffc04e" stroke="#173735" stroke-width="2"/>`;
  byId('percent').textContent=Math.round(f*100)+'%';
  byId('loop-report').textContent=f===1?(wraps===1?'Back at the start after one width. This is the original meridian z.':'Back at the start! The four corners are one point. The three segments form one closed loop on the torus.'):wraps===1?'The meridian z crosses the square once. It goes around the tube.':'Follow the gold dot. Each time it exits on the right, find it at the same height on the left.';
 }
 [...byId('slopes').children].forEach((b,i,buttons)=>b.onclick=()=>{
  choose(buttons,i);wraps=i?3:1;byId('travel').value=0;trace();
 });
 byId('travel').oninput=trace;trace();
})();
