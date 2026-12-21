const chapters=[
 ['s2','Build a sphere from circles',
 'Think of the surface of Earth. Start at the South Pole and move north. Each line of latitude is a circle. Play the sweep to see how those circles fit together.',
 'The gold ring is the same circle in both views. You need two numbers to locate a point on the surface — a height and an angle around its circle.',
 'Build S³ →'],
 ['slices','Build S³ from ordinary spheres',
 'Keep the same sweep. This time every gold slice is an entire spherical surface. The extra height points in a fourth direction, so we show the two halves separately.',
 'The centers are different poles. The two outer skins are the same equator. At height zero, match every point on one skin with its twin on the other. You’ve built one continuous S³.',
 'Hopf fibers →'],
 ['s3','Look inside the same S³',
 'Switch from slicing to sorting. Give every point of S³ an address on S². All the points with one address form a circle, called a Hopf fiber. Play the bead, then choose Two.',
 'A latitude in step 1 was a single circle. Here each dot on that latitude names its own circle. Choose Whole latitude to see a sample of the circles that together form a torus.',
 'Build S⁴ →'],
 ['s4','Build S⁴ from copies of S³',
 'Now the entire space you just explored is one slice. Play Pole to pole. Each height has its own copy of S³, except at the ends where everything shrinks to one point.',
 'The colored loops show a sample of each S³. Height adds one more coordinate. Together all the slices form the standard four-sphere. The next question is how its smooth structure could change.',
 'Exotic spheres →']
];
let step=0,sweepFrame=0,startTime=0;
const cut=$('cut'),gold='#ffc353',blue='#7ad7d8';
function surface(id){
 const el=$(id),d=Math.min(devicePixelRatio,2),w=el.clientWidth,h=el.clientHeight;
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=w*d;el.height=h*d}
 const c=el.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
 c.translate(w/2,h/2);
 return {c,w,h};
}
function oval(c,x,y,a,b,color,width=1,fill=null,angle=0){
 c.beginPath();c.ellipse(x,y,a,b,angle,0,2*pi);
 if(fill){c.fillStyle=fill;c.fill()}
 if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
}
function line(c,x,y,u,v,color,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function textAt(c,s,x,y,color='#d7eef0'){
 c.fillStyle=color;c.textAlign='center';c.font='13px system-ui';c.fillText(s,x,y);
}
function globeSlice(c,r,color,filled){
 if(r<1){oval(c,0,0,4,4,color,0,color);return}
 const shine=c.createRadialGradient(-r*.35,-r*.4,0,0,0,r);
 shine.addColorStop(0,'#ffe6a7');shine.addColorStop(.58,'#d79329');shine.addColorStop(1,'#673810');
 oval(c,0,0,r,r,color,1.8,filled?shine:null);
 for(let j=-3;j<4;j++){
  const y=j*.24*r;
  oval(c,0,y,sqrt(r*r-y*y),.14*r,color+'75');
 }
 for(const k of [.34,.73])oval(c,0,0,r*k,r,color+'80');
}
function showSweep(){
 if(step>1)return;
 const h=+cut.value,r=sqrt(Math.max(0,1-h*h));
 const {c:p,w:pw,h:ph}=surface('piece'),R=Math.min(pw*.39,ph*.35);
 p.setLineDash([3,5]);oval(p,0,0,R,R,'#acc8d085');p.setLineDash([]);
 if(step)globeSlice(p,R*r,gold,true);
 else if(r){
  oval(p,0,0,R*r,R*r,gold,3);
  line(p,0,0,R*r,0,'#f9dfb6',1.6);
  oval(p,0,0,2,2,gold,0,gold);
  oval(p,R*r,0,4,4,'white',0,'white');
 }else oval(p,0,0,4,4,gold,0,gold);
 const {c,w,h:H}=surface('whole');
 $('read').textContent='Height '+h.toFixed(2)+' · Radius '+r.toFixed(2);
 $('pieceName').textContent=!r?'A single point':step?'S² · Sphere':'S¹ · Circle';
 if(step===0){
  const a=Math.min(w*.39,H*.373),tilt=.31;
  const shade=c.createRadialGradient(-a*.32,-a*.41,0,0,0,a);
  shade.addColorStop(0,'#377381');shade.addColorStop(1,'#102b39');
  oval(c,0,0,a,a,'#8edade',1.5,shade);
  // Orthographic view tilted above the equator. Split each latitude by depth.
  function latitude(y,active){
   const s=sqrt(Math.max(0,1-y*y));
   if(!s){oval(c,0,-a*y*cos(tilt),4,4,gold,0,gold);return}
   for(const front of [false,true]){
    let pen=false;c.beginPath();
    for(let j=0;j<=160;j++){
     const u=j*pi/80,z=s*sin(u),x=a*s*cos(u),v=a*(-y*cos(tilt)+z*sin(tilt));
     if((z*cos(tilt)+y*sin(tilt)>=0)!==front){pen=false;continue}
     if(pen)c.lineTo(x,v);else c.moveTo(x,v);pen=true;
    }
    c.strokeStyle=active?gold:y<=h?blue:'#a8bec6';
    c.globalAlpha=front?(active?1:y<=h?.84:.4):active?.65:.14;
    c.setLineDash(front?[]:[4,5]);c.lineWidth=active?3.5:1.2;c.stroke();
   }
   c.globalAlpha=1;c.setLineDash([]);
  }
  for(let k=-9;k<=9;k++)latitude(sin(k*pi/20),false);
  latitude(h,true);
  const x=a+19;
  line(c,x,-a*cos(tilt),x,a*cos(tilt),'#8cacb5');
  oval(c,x,-h*a*cos(tilt),4,4,gold,0,gold);
  textAt(c,'N',x,-a*cos(tilt)-9);textAt(c,'S',x,a*cos(tilt)+18);
 }else{
  const a=Math.min(w*.208,H*.314);
  for(const side of [-1,1]){
   const current=h*side>=0;
   c.save();c.translate(side*w*.247,0);
   oval(c,0,0,a,a,h===0?gold:blue,1.5,'#124354');
   for(let j=1;j<8;j++)oval(c,0,0,a*j/8,a*j/8,'#72c5d64d');
   for(let j=0;j<4;j++)oval(c,0,0,a,a*.26,'#73cddb55',1,null,j*pi/4);
   if(current)globeSlice(c,a*r,gold,true);
   textAt(c,side<0?'South half':'North half',0,a+22,current?gold:'#a0b8c0');
   c.restore();
  }
  textAt(c,'↔',0,4);
 }
 $('wholeTip').textContent=step?(h===0?'Both gold skins are one equator':h<0?'Outward from the south center':'Inward to the north center'):'Gold is the current latitude · Dashes are behind';
}
function stopSweep(){
 cancelAnimationFrame(sweepFrame);sweepFrame=0;$('sweepPlay').textContent='Play sweep';
}
$('sweepPlay').onclick=()=>{
 if(sweepFrame){pauseSweep();return}
 const offset=$('sweepPlay').textContent==='Resume'?Math.acos(-cut.value):0;
 startTime=performance.now()-offset*9000/pi;
 function tick(now){
  const t=Math.min(pi,(now-startTime)*pi/9000);
  cut.value=-cos(t);showSweep();
  if(t===pi)stopSweep();else sweepFrame=requestAnimationFrame(tick);
 }
 $('sweepPlay').textContent='Pause';sweepFrame=requestAnimationFrame(tick);
};
function pauseSweep(){
 if(sweepFrame){stopSweep();$('sweepPlay').textContent='Resume'}
}
cut.oninput=()=>{stopSweep();showSweep()};
$('middle').onclick=()=>{stopSweep();cut.value=0;showSweep()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseSweep()});
const tabs=Array.from(document.querySelectorAll('.path a'));
const demos=$('demos'), saved=[];
const indexFor=hash=>chapters.findIndex(([id])=>'#'+id===hash);
let ready=false;

function remember(){
 if(!ready)return;
 saved[step]=step<2?{height:cut.value,resume:Boolean(sweepFrame)||$('sweepPlay').textContent==='Resume'}:
  {height:$('height').value,lat:$('lat').value,lon:$('lon').value,motion:step===2&&$('motion').value==='stack'?'bead':$('motion').value,
   count,rx,ry,phase,time,stackStart};
}
function savePage(){
 remember();
 history.replaceState({sphereChapters:saved},'');
}
function chapter(i,{restore=false,focus=true}={}){
 demos.open=false;
 if(ready&&i===step&&!restore){
  window.scrollTo(0,0);
  if(focus)$('title').focus({preventScroll:true});
  return;
 }
 if(!restore){
  savePage();
  history.pushState({sphereChapters:saved},'','#'+chapters[i][0]);
 }
 stopSweep();play(false);
 step=i;
 const state=saved[i];
 const [,title,lead,note,next]=chapters[i];
 tabs.forEach((tab,j)=>{
  if(i===j)tab.setAttribute('aria-current','step');
  else tab.removeAttribute('aria-current');
 });
 document.title=title+' · Building spheres';
 document.querySelectorAll('.lab').forEach(a=>a.href='particles.html#s'+[2,3,3,4][i]);
 $('title').textContent=title;$('lead').textContent=lead;
 $('progress').textContent='Chapter '+(i+1)+' of '+chapters.length;
 $('takeaway').textContent=note;
 $('previous').hidden=i===0;
 if(i>0){
  $('previous').href=tabs[i-1].hash;
  $('previous').textContent='← '+['Build S²','Build S³','Hopf fibers'][i-1];
 }
 $('advance').href=i===3?'../gallery/index.html':tabs[i+1].hash;
 $('advance').textContent=next;
 for(const k of ['early','sweepBox'])$(k).hidden=i>1;
 for(const k of ['fibers','fiberTools','projection'])$(k).hidden=i<2;
 $('notes').hidden=i!==2;$('heightBox').hidden=i!==3;
 if(i<2){
  $('wholeName').textContent=i?'S³ · Two halves, one equator':'S² · Stack of circles';
  $('piece').setAttribute('aria-label',i?'Current sphere slice':'Current circle slice');
  $('whole').setAttribute('aria-label',$('wholeName').textContent);
  cut.value=state?.height??(Math.abs(+cut.value)===1?-.55:cut.value);
  if(state?.resume)$('sweepPlay').textContent='Resume';
  showSweep();
 }else{
  $('height').value=state?.height??0;
  stackStart=state?.stackStart??true;
  if(state){
   $('lat').value=state.lat;$('lon').value=state.lon;
   ({rx,ry,phase,time}=state);
  }
  mode(i===3);
  if(state)$('motion').value=state.motion;
  choose(state?.count??(i===2?1:28));resize();
 }
 ready=true;
 if(focus){
  window.scrollTo(0,0);
  $('title').focus({preventScroll:true});
 }
}
// Keep real links for copying, opening new tabs and navigating without a pointer.
document.addEventListener('click',e=>{
 if(!demos.contains(e.target))demos.open=false;
 const a=e.target.closest('a');
 if(!a||e.button||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(a.id==='toTop'){e.preventDefault();chapter(step);return}
 if(!a.getAttribute('href')?.startsWith('#')){savePage();return}
 const i=indexFor(a.hash);
 if(i>=0){e.preventDefault();chapter(i)}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&demos.open){
  demos.open=false;demos.querySelector('summary').focus();return;
 }
 if(demos.open||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
    e.target.closest('input,select,textarea,[contenteditable]'))return;
 const offset=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
 if(!offset)return;
 e.preventDefault();
 if(tabs[step+offset])chapter(step+offset);
});
demos.addEventListener('focusout',e=>{if(e.relatedTarget&&!demos.contains(e.relatedTarget))demos.open=false});
window.addEventListener('pagehide',()=>{demos.open=false;savePage();pauseSweep();play(false)});
new ResizeObserver(showSweep).observe($('whole'));
history.scrollRestoration='manual';
function followHistory(){
 const target=Math.max(0,indexFor(location.hash));
 if(ready&&step===target)return;
 remember();
 // The live tab has the most recent settings. History fills gaps after a reload.
 for(const [i,state] of (history.state?.sphereChapters??[]).entries())if(state&&!saved[i])saved[i]=state;
 chapter(target,{restore:true,focus:ready});
}
window.addEventListener('popstate',followHistory);
window.addEventListener('hashchange',followHistory);
followHistory();
