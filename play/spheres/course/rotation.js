'use strict';
const $=id=>document.getElementById(id);
const {sin,cos,PI}=Math,rad=PI/180;
let sphere=false,raf=0,then=0;
function draw(){
 const t=+$('flight').value/1000,w=+$('spin').value*rad,h=+$('heading').value*rad;
 $('angle').value=$('spin').value+'°';
 $('bearing').value=$('heading').value+'°';
 $('elapsed').value=Math.round(100*t)+'%';
 $('left').textContent=sphere?'Great circle · pole to equator':'Straight line · center to rim';
 $('right').textContent='Ground turns '+Math.round(Math.abs(w*t/rad))+'° '+(w>0?'↺':w<0?'↻':'');
 $('note').textContent=sphere?'Try the same flight with zero spin. A great circle may look curved in projection. Compare the trails against the painted meridians.':'Reverse the spin halfway through the picture. The slider recalculates the entire flight, including the part you’ve already seen.';
 for(const rider of [false,true]){
  const c=$(rider?'rider':'fixed').getContext('2d'),tilt=sphere?.52:0;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,936,720);
  c.translate(468,360);c.scale(313,-313);
  const ground=rider?0:w*t;
  function point(r,a){
   const d=sphere?sin(r*PI/2):r,z=sphere?cos(r*PI/2):0,y=d*sin(a);
   return [d*cos(a),y*cos(tilt)+z*sin(tilt),z*cos(tilt)-y*sin(tilt)];
  }
  function path(f,color,width,back=false){
   c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';
   c.beginPath();let pen=false;
   for(let i=0;i<=160;i++){
    const [x,y,z]=f(i/160);
    if((z<-.00001)!==back){pen=false;continue}
    if(pen)c.lineTo(x,y);else c.moveTo(x,y);
    pen=true;
   }
   c.stroke();
  }
  function disk(x,y,r,fill){
   c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }
  const g=c.createRadialGradient(-.36,.45,0,0,0,1);
  g.addColorStop(0,'#36787e');g.addColorStop(1,sphere?'#0b2435':'#1d4858');
  disk(0,0,1,g);
  path(u=>[cos(2*PI*u),sin(2*PI*u),0],'#85c3cd',.006);
  const end=sphere?2:1;
  for(let i=1;i<end*6;i++)path(u=>point(i/6,2*PI*u),'#78bbc088',.005);
  for(let i=0;i<16;i++)path(u=>point(end*u,ground+i*PI/8),'#83c5cf88',.005);
  path(u=>point(u,ground),'#ff886e',.022);
  const flight=u=>point(u,h-(rider?w*u:0));
  path(u=>flight(u*t),'#ffcf6870',.014,true);
  path(u=>flight(u*t),'#ffdb7a',.018);
  for(let i=0;i<=t*12;i++){
   const [x,y,z]=flight(i/12);disk(x,y,.017,z<0?'#ffdb7a66':'#fff2c2');
  }
  const [x,y,z]=flight(t);
  disk(x,y,.061,'#0c222e');disk(x,y,.045,z<0?'#967943':'#ffd056');
 }
}
function pause(){cancelAnimationFrame(raf);raf=0;$('go').textContent='Play'}
function play(){
 if(raf)return pause();
 if(+$('flight').value===1000)$('flight').value=0;
 then=performance.now()-6*+$('flight').value;
 $('go').textContent='Pause';
 function tick(now){
  $('flight').value=Math.round((now-then)/6);draw();
  if(+$('flight').value>=1000)pause();else raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
}
$('go').onclick=play;
$('reset').onclick=()=>{pause();$('flight').value=0;play()};
$('flight').oninput=()=>{pause();draw()};
$('spin').oninput=$('heading').oninput=draw;
$('reverse').onclick=()=>{$('spin').value=-$('spin').value||-145;draw()};
$('still').onclick=()=>{$('spin').value=0;draw()};
for(const id of ['globe','flat'])$(id).onclick=()=>{
 sphere=id==='globe';
 $('globe').setAttribute('aria-pressed',sphere);$('flat').setAttribute('aria-pressed',!sphere);
 draw();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
draw();
