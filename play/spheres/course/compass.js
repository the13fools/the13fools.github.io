'use strict';
const $=id=>document.getElementById(id),{cos,sin,PI,atan2,hypot}=Math,tau=2*PI;
const unit=t=>[cos(t),sin(t)],arg=([x,y])=>atan2(y,x),wrap=t=>arg(unit(t));
const add=([x,y],[u,v],k=1)=>[x+k*u,y+k*v],mul=([x,y],[u,v])=>[x*u-y*v,x*v+y*u];
const scale=(x,k)=>x.map(t=>t*k),bar=([x,y])=>[x,-y];
const div=(a,b)=>scale(mul(a,bar(b)),1/hypot(...b)**2);
const local=(a,b)=>div(add(b,a,-1),add([1,0],mul(bar(a),b),-1));
const world=(a,v)=>div(add(a,v),add([1,0],mul(bar(a),v)));
function along(a,b,t){
 const v=local(a,b),d=hypot(...v);
 return world(a,scale(v,Math.tanh(t*Math.atanh(d))/d));
}
const turn=(a,x)=>2*arg(add([1,0],mul(bar(a),x),-1));
const aim=(x,s)=>arg(local(x,unit(s)));
function triangle(r){
 const v=[0,1,2].map(i=>scale(unit(PI/3+i*tau/3),r));
 let area=PI;
 for(let i=0;i<3;i++)area-=Math.abs(wrap(arg(local(v[i],v[(i+1)%3]))-arg(local(v[i],v[(i+2)%3]))));
 const loop=[];
 let graph=0,span=0;
 for(let i=0;i<=2048;i++){
  const s=unit(i*tau/2048);
  const [a,b,c]=v.map(x=>Math.log((1-r*r)/hypot(...add(x,s,-1))**2));
  const x=b-a,y=c-a;
  if(i)graph+=(loop[i-1][0]*y-loop[i-1][1]*x)/2;
  loop.push([x,y]);span=Math.max(span,Math.abs(x),Math.abs(y));
 }
 return {v,area,loop,span,graph:Math.abs(graph)};
}
function stroke(c,points,color,width=2,fill){
 c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));
 if(fill){c.fillStyle=fill;c.fill()}
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function dot(c,p,r,col){c.beginPath();c.arc(...p,r,0,tau);c.fillStyle=col;c.fill()}
function arrow(c,p,a,l,col,width){
 const tip=add(p,unit(-a),l);
 stroke(c,[p,tip,add(tip,unit(-a+.52),-.23*l),tip,add(tip,unit(-a-.52),-.23*l)],col,width);
}
const disk=$('disk'),mint='#67f9d7',gold='#ffd271',pixel=([x,y])=>[450+366*x,410-366*y];
let data=triangle(.62),sky=false,star=.26,frame=0,origin;
function draw(){
 const t=$('progress').value/1000,{v,loop,area,graph,span}=data;
 const s=sky?t*tau:star,c=disk.getContext('2d'),center=pixel([0,0]);
 c.clearRect(0,0,900,820);c.lineCap=c.lineJoin='round';
 const gradient=c.createRadialGradient(390,350,5,450,410,366);gradient.addColorStop(0,'#255965');gradient.addColorStop(1,'#081f2c');
 dot(c,center,366,gradient);c.strokeStyle='#6da8b5';c.lineWidth=3;c.stroke();
 if($('field').checked)for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
  const p=[i*.169,j*.169];if(hypot(...p)<.93)arrow(c,pixel(p),aim(p,s),32,'#a0c7ce95',3);
 }
 const full=[],walked=[];
 let walker=v[0],rotation=0;
 for(let i=0;i<3;i++){
  const a=v[i],b=v[(i+1)%3],u=Math.max(0,Math.min(1,3*t-i));
  for(let j=0;j<=96;j++){
   const p=pixel(along(a,b,j/96));full.push(p);
   if(j/96<=u)walked.push(p);
  }
  if(u>0){walker=along(a,b,u);rotation+=turn(a,walker)}
 }
 stroke(c,full,'#a1c9d6',4,'#55d8c820');
 if(!sky)stroke(c,walked,mint,6);
 c.font='bold 30px system-ui';c.textAlign='center';
 v.forEach((p,i)=>{
  dot(c,pixel(p),8,'white');c.fillStyle='white';const [x,y]=pixel(scale(p,1+.079/hypot(...p)));c.fillText('ABC'[i],x,y+10);
  if(sky)arrow(c,pixel(p),aim(p,s),62,gold,6);
 });
 const sun=pixel(unit(s));
 dot(c,sun,33,'#ffc85038');
 stroke(c,Array.from({length:11},(_,i)=>add(sun,unit(i*PI/5-PI/2),i%2?11:25)),gold,2,gold);
 $('plot').hidden=!sky;
 if(!sky){
  const p=pixel(walker),theta=aim(walker,s),base=aim(v[0],s);
  stroke(c,Array.from({length:51},(_,i)=>pixel(world(walker,scale(unit(theta),i/50)))),gold+'99',3);
  arrow(c,p,base+rotation,111,mint,10);arrow(c,p,theta,86,gold,7);dot(c,p,12,'white');
  $('title').textContent=t===1?'Back at A':'Carry one direction';
  $('caption').textContent=t===1?'Gold is back at its starting angle. Mint has turned clockwise by '+(-rotation*180/PI).toFixed(1)+'°. Compare its turn in radians with the area.':'Gold always points at the star. Mint never steers. Watch what each arrow does at a corner, then complete the loop.';
  $('numbers').value='Mint turn '+rotation.toFixed(3)+' rad · Area '+area.toFixed(3);
 }else{
  const plot=$('plot').getContext('2d'),xy=([x,y])=>[310+150*x/span,175-150*y/span];
  plot.clearRect(0,0,620,350);plot.font='23px system-ui';plot.fillStyle='#b3dadc';
  stroke(plot,[[100,175],[520,175]],'#668e99');stroke(plot,[[310,10],[310,340]],'#668e99');
  plot.fillText('B − A',528,181);plot.fillText('C − A',327,24);
  const path=loop.map(xy),i=Math.round(t*2048);
  stroke(plot,path,'#90bec788',3);stroke(plot,path.slice(0,i+1),gold,6,t===1?'#ffd27130':null);dot(plot,path[i],10,gold);
  $('title').textContent='Three views of one star';
  $('caption').textContent='The graph compares how far B and C have advanced toward the star relative to A. Its full loop encloses 2π times the triangle area.';
  $('numbers').value='Loop '+graph.toFixed(3)+' · 2π × area '+(tau*area).toFixed(3);
 }
 $('radius').value=($('size').value/100).toFixed(2);
}
function pause(){cancelAnimationFrame(frame);frame=0;$('play').textContent=+$('progress').value===1000?'Replay':'Play'}
function play(){
 if(frame)return pause();
 if(+$('progress').value===1000)$('progress').value=0;
 origin=performance.now()-10*$('progress').value;$('play').textContent='Pause';
 function tick(now){
  $('progress').value=(now-origin)/10;draw();
  if(+$('progress').value>=1000)pause();else frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}
function set(t){$('progress').value=t;pause();draw()}
$('walk').onclick=$('sky').onclick=e=>{
 sky=e.target===$('sky');$('walk').setAttribute('aria-pressed',!sky);$('sky').setAttribute('aria-pressed',sky);
 set(0);play();
};
$('play').onclick=play;$('finish').onclick=()=>set(1000);$('start').onclick=()=>set(0);
$('progress').oninput=()=>set($('progress').value);
$('size').oninput=()=>{data=triangle($('size').value/100);draw()};
$('field').onchange=draw;
function move(e){
 const r=disk.getBoundingClientRect(),a=atan2(r.top+r.height/2-e.clientY,e.clientX-r.left-r.width/2);
 if(sky)set((a+tau)%tau/tau*1000);else{star=a;draw()}
}
disk.onpointerdown=e=>{disk.setPointerCapture(e.pointerId);move(e)};
disk.onpointermove=e=>{if(disk.hasPointerCapture(e.pointerId))move(e)};
draw();
