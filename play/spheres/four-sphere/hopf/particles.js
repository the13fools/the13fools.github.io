const $=id=>document.getElementById(id);
const {unit,at,tangent,project,radii,address}=Orbits;
const {sin,cos,sqrt,hypot,PI}=Math,turn=2*PI;
const colors=['#ffc653','#49e2d3','#fa7d6a','#af9dff','#88b6ff','#ff96d2','#b9f474','#fbf5de'];
const axes='xyzwv';
let dim,objects=[],active,number,t=0,spinX,spinY,pole,held,playing,last,request,drag,marks=[],diskMap;
const scale=(p,k)=>p.map(x=>x*k);
const fixed=x=>Math.abs(x)<.005?'0.00':x.toFixed(2);
const position=o=>at(o,t), selectedSlice=()=>held||radii(position(active));
function recalc(o){
 o.u=tangent(o.p,o.tilt,o.bearing,o.rise);
 o.track=Array.from({length:241},(_,i)=>at(o,o.birth+turn*i/240));
}
function add(p,tilt=0,bearing=0,rise=0){
 const color=colors.find(c=>!objects.some(o=>o.color===c));
 if(!color)throw Error('There are eight particles. Remove one to make room.');
 const o={p:unit(p),tilt,bearing,rise,birth:t,color,id:++number};
 recalc(o);objects.push(o);return o;
}
function select(o){
 active=o;$('selected').replaceChildren(...objects.map(a=>new Option('Particle '+a.id,a.id,false,a===o)));
 $('remove').disabled=objects.length===1;
 document.documentElement.style.setProperty('--color',o.color);
 $('steer').textContent='Steer particle '+o.id;
 for(const key of ['tilt','bearing','rise'])if($(key)){
  $(key).value=o[key];$(key+'Val').textContent=o[key]+'°';
 }
 $('error').textContent='';draw();
}
function resetCamera(){spinX=-.57;spinY=.21;pole=1;$('zoom').value=100}
const params=new URLSearchParams(location.search);
const lesson=params.get('lesson');
function fromTour(){
 return lesson===('s'+dim)||(lesson==='cross'&&dim===2);
}
function example(){
 const guided=fromTour();
 t=number=0;objects=[];held=null;$('follow').checked=true;$('paths').checked=true;resetCamera();
 if(guided){
  if(dim===2){
   add([0,0,1],0,-68);
   if(lesson==='cross')add([0,0,1],0,-140);
  }else if(dim===3){
   add([.8,0,.6,0]);add([.8,0,-.6,0]);
  }else add([.8,0,.6,0,0],0,0,90);
  t=turn*Math.max(0,Math.min(1,Number(params.get('lap'))||0));
  const camera=(params.get('camera')||'').split(',').map(Number);
  if(camera.length===2&&camera.every(Number.isFinite))[spinX,spinY]=camera;
  $('guide').textContent=[
   'The gold dot starts where you left it. Change Heading to turn its path. The two disks show the same motion from above and below.',
   'The two loops now have a particle each. Change Hopf tilt to steer the gold path. The other drawings show the same two particles.',
   'The gold dot travels between the poles. Watch the gold outlines shrink in the two balls. Reduce Climb to see a route that misses the poles.'
  ][dim-2];
 }else if(dim===2){
  add([1,0,0],0,20);add([.5,.7,.4],0,100);add([0,1,0],0,-52);
 }else if(dim===3){
  for(let j=0;j<6;j++){
   const a=.59,phi=j*turn/6,b=j*.39;
   add([cos(a)*cos(b),cos(a)*sin(b),sin(a)*cos(phi+b),sin(a)*sin(phi+b)]);
  }
 }else{
  add([.8,0,.6,0,0],0,0,60);add([0,.9,-.3,.35,.2],25,0,-43);add([.4,-.7,-.4,-.3,-.1],0,0,23);
 }
 setCoords(objects[0].p);select(objects[0]);
}
function setCoords(p){
 $('coords').replaceChildren(...p.map((value,i)=>{
  const label=document.createElement('label');label.textContent=axes[i];
  const input=document.createElement('input');
  input.type='number';input.required=true;input.step='any';input.value=Number(value.toFixed(5));
  label.append(input);return label;
 }));
}
function init(){
 dim=location.hash==='#s4'?4:location.hash==='#s3'?3:2;
 document.querySelectorAll('#dimensions a').forEach(a=>{
  if(a.hash==='#s'+dim)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 $('return').href='particles.html#'+(fromTour()?lesson:'s'+dim);
 $('guide').textContent=[
  'Rotate the globe. Any two distinct great circles cross twice. Change a heading to move the crossings.',
  'These six paths are Hopf fibers. Tilt one particle away from the Hopf direction, then align them all again. Watch it switch balls when w changes sign.',
  'Follow a great circle through moving 3-spheres. Set climb to 90° on particle 1 to visit both poles. Uncheck Follow slice to leave an outline behind.'
 ][dim-2];
 $('plotTitle').textContent=dim===2?'Globe':'Stereographic · S³'+(dim===4?' slices':'');
 for(const id of ['balls','flip','field','tracking'])$(id).hidden=dim===2;
 $('address').hidden=dim!==3;
 $('cross').classList.toggle('solo',dim===2);
 $('explain').textContent=[
  'The globe and disks show the same particle. The two disks keep x and y and use the sign of z to choose a side. Their rims are the same equator. A dim path on the globe runs around the back.',
  'A Hopf fiber has one fixed address on S². Try a 45° tilt and watch the address move up to 90° away. Each colored curve is a great circle on S³. The large view projects from one pole. On the right, x, y and z locate the point in a ball. The sign of w chooses the ball. Its outer surface belongs to both halves.',
  'Every particle travels freely in S⁴. The large view projects each sample from its own S³ slice, scaled by the slice radius. Different heights can overlap. The balls show x, y and z, split by w. Neither chart alone records v.'
 ][dim-2];
 $('readSlice').textContent=(dim===4?'Gold outer circles in the balls track the S³ radius at the selected v. ':'')+(dim===2?'':'The dashed rings and colored disks show the S² radius at the chosen height. Dots from other slices are still projected and may lie outside the rings. Turning off Follow slice pins these guides. ')+
 'In the disks x runs right and y runs up. Color shows depth |z|. Click inside a disk to launch on that hemisphere. To choose any start, enter coordinates below the views.';
 $('steerText').textContent=dim===2?'Use Heading under the globe. Zero heads east and 90° heads north. The other orbits stay fixed.':'The slider under the main view steers this particle. Bearing chooses which way to tilt away from its Hopf direction.';
 $('field').textContent=dim===4?'Set Hopf launch directions':'Align all with Hopf';
 $('quick').replaceChildren();
 const sliders=dim===2?[['bearing','Heading',-180,180]]:[['tilt','Hopf tilt',0,180],['bearing','Bearing',-180,180]];
 if(dim===4)sliders.push(['rise','Climb',-90,90]);
 $('sliders').replaceChildren(...sliders.map(([key,name,min,max])=>{
  const label=document.createElement('label');
  label.innerHTML=`${name}<input id="${key}" min="${min}" max="${max}" type="range"><output id="${key}Val" for="${key}"></output>`;
  label.querySelector('input').oninput=e=>{
   active[key]=+e.target.value;$(key+'Val').textContent=active[key]+'°';recalc(active);draw();
  };
  return label;
 }));
 $('quick').append($(dim===2?'bearing':dim===3?'tilt':'rise').parentElement);
 example();
}
function launch(p){
 try{
  const o=add(p,active.tilt,active.bearing,active.rise);
  setCoords(o.p);select(o);play(true);
 }catch(err){$('error').textContent=err.message}
}
$('launch').onsubmit=e=>{e.preventDefault();launch([...$('coords').querySelectorAll('input')].map(el=>+el.value))};
$('random').onclick=()=>setCoords(unit(Array.from({length:dim+1},()=>Math.random()*2-1)));
$('remove').onclick=()=>{if(objects.length>1){objects=objects.filter(o=>o!==active);select(objects[0])}};
$('field').onclick=()=>{
 for(const o of objects){o.tilt=o.rise=0;recalc(o)}
 select(active);
};
$('preset').onclick=example;
$('selected').onchange=e=>select(objects.find(a=>a.id===+e.target.value));
$('follow').onchange=e=>{held=e.target.checked?null:radii(position(active));draw()};
$('reset').onclick=()=>{resetCamera();draw()};
$('flip').onclick=()=>{pole*=-1;draw()};
$('zoom').oninput=$('paths').onchange=()=>draw();
$('clock').oninput=e=>{play(false);t=turn*e.target.value/360;draw()};
$('back').onclick=()=>{play(false);t=0;for(const o of objects)o.birth=0;draw()};
function play(start){
 cancelAnimationFrame(request);playing=start;
 $('play').textContent=start?'Pause':'Play';
 if(!start)return;
 last=performance.now();
 function frame(now){
  t=(t+(now-last)*turn/16000*Number($('speed').value))%turn;
  last=now;draw();request=requestAnimationFrame(frame);
 }
 request=requestAnimationFrame(frame);
}
$('play').onclick=()=>play(!playing);
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();play(!playing)}
});
window.addEventListener('hashchange',init);

// Depth-sort short segments so projected crossings have a visible over/under order.
function surface(id){
 const el=$(id),w=el.clientWidth,h=el.clientHeight,d=Math.min(2,devicePixelRatio);
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
  el.width=Math.round(w*d);el.height=Math.round(h*d);
 }
 const c=el.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
 c.lineCap='round';return {c,w,h,el};
}
function circle(c,x,y,r,color,width=0){
 c.beginPath();c.arc(x,y,r,0,turn);
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function line(c,a,b,color,width){
 c.strokeStyle=color;c.lineWidth=width;
 c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
}
function shade(c,x,y,r,colors){
 if(r<.1)return;
 const gradient=c.createRadialGradient(x-.28*r,y-.34*r,.02*r,x,y,r);
 colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color));
 circle(c,x,y,r,gradient);
}
function marker(c,o,[x,y],size){
 const a=o===active;
 circle(c,x,y,size+1.5,'#091c29');
 if(a)circle(c,x,y,size+3.6,'#fffde7',1.4);
 circle(c,x,y,size,o.color);circle(c,x-size*.23,y-size*.26,size*.32,'#ffffffbb');
}
function rotate([x,y,z]){
 const a=y*cos(spinX)-z*sin(spinX),b=y*sin(spinX)+z*cos(spinX);
 return [x*cos(spinY)+b*sin(spinY),a,b*cos(spinY)-x*sin(spinY)];
}
function drawSpace(){
 const {c,w,h}=surface('space'),R=Math.min(w,h)*($('zoom').value/100)*(dim===2?.44:.207);
 const toScreen=p=>{
  if(!p)return null;
  const [x,y,z]=rotate(p);
  return [w/2+R*x,h/2-R*y,z];
 };
 const screen=p=>toScreen(project(p,pole));
 const segments=[];
 if(dim===2){
  shade(c,w/2,h/2,R,['#488e98','#245568','#102936']);
  for(let i=-5;i<=5;i++){
   const a=i*PI/12;
   for(let j=0;j<2;j++){
    let prev;
    for(let k=0;k<=96;k++){
     const b=k*turn/96;
     const point=toScreen(j?[cos(b)*cos(a),sin(b),cos(b)*sin(a)]:[cos(b)*cos(a),sin(a),sin(b)*cos(a)]);
     if(prev&&point[2]>0)line(c,prev,point,'#b0f7e642',1);
     prev=point;
    }
   }
  }
 }else{
  // A quiet reference grid lies in the w = 0 equatorial plane z = 0.
  for(let i=-4;i<=4;i++){
   line(c,toScreen([i/2,-2,0]),toScreen([i/2,2,0]),'#86d4d51c',1);
   line(c,toScreen([-2,i/2,0]),toScreen([2,i/2,0]),'#86d4d51c',1);
  }
 }
 let outside=false;
 for(const o of objects){
  const main=o===active;
  if($('paths').checked){
   let prev;
   for(const p of o.track){
    const q=screen(p);
    if(prev&&q&&hypot(q[0]-prev[0],q[1]-prev[1])<Math.max(w,h)*.75)
     segments.push({a:prev,b:q,z:(q[2]+prev[2])/2,o});
    prev=q;
   }
  }
  const a=screen(position(o));
  if(a&&a[0]>=0&&a[0]<=w&&a[1]>=0&&a[1]<=h){
   segments.push({a,z:a[2]+.04,o});
   marks.push({o,a});
  }else if(main)outside=true;
 }
 segments.sort((a,b)=>a.z-b.z);
 for(const {a,b,o,z} of segments){
  if(!b){c.globalAlpha=1;marker(c,o,a,o===active?7:5);continue}
  const width=o===active?4:2.8;
  c.globalAlpha=dim===2&&z<0 ? .32 : .90+.09*Math.tanh(z);
  c.lineCap='butt';line(c,a,b,'#0a1f2d',width+2);c.lineCap='round';line(c,a,b,o.color,width);
  c.globalAlpha=1;
 }
 $('hint').textContent=outside?(dim===2?'Zoom out to find the dot':'Off screen · swap pole or zoom out'):'Drag to rotate · click a dot';
}
function paired(kind,s){
 const disks=kind==='disk',{c,w,h}=surface(kind),r=Math.min(w*.214,(h-27)*.48),y=(h-20)/2+2;
 const X=[w*.25,w*.75];
 const point=(p,j)=>{
  const [a,b]=disks?p:rotate(p);
  return [X[j]+a*r,y-b*r];
 };
 const signIndex=disks?2:3;
 if(disks)diskMap={X,y,r,s};
 for(let j=0;j<2;j++){
  const x=X[j],radius=disks?s.disk:s.ball;
  circle(c,x,y,r,'#0a2130');circle(c,x,y,r,'#73919c',1);
  if(disks){
   const u=r*radius;
   if(u>.1){
    // |z| = sqrt(radius² − x² − y²). Bright centers are farther from z=0.
    const grad=c.createRadialGradient(x,y,0,x,y,u);
    for(let k=0;k<=30;k++){
     const depth=sqrt(1-(k/30)**2)*radius;
     grad.addColorStop(k/30,`rgba(${j?'55,178,205':'230,112,62'},${.12+.65*depth})`);
    }
    circle(c,x,y,u,grad);
   }
  }else{
   shade(c,x,y,r*radius,j?['#36728b','#24516a','#0b2435']:['#97614a','#5f4543','#271f30']);
   for(let k=0;k<5;k++){
    c.beginPath();c.ellipse(x,y,r*radius,r*radius*.31,PI*k/5,0,turn);
    c.strokeStyle='#fbffff30';c.lineWidth=1;c.stroke();
   }
   if(dim===4)circle(c,x,y,r*radius,'#ffca69',1.5);
  }
  c.setLineDash([3,4]);circle(c,x,y,s.disk*r,'#dcf9f9bd',1.3);c.setLineDash([]);
  c.font='12px system-ui';c.textAlign='center';c.fillStyle=j?'#90e7fd':'#ffb486';
  c.fillText((disks?'z':'w')+(j?' ≤ 0':' ≥ 0'),x,h-6);
 }
 if($('paths').checked)for(const o of objects){
  c.globalAlpha=o===active?.78:.3;
  for(let j=0;j<2;j++){
   c.beginPath();let pen=false;
   for(const p of o.track){
    if(p[signIndex]*(j?-1:1)<-1e-9){pen=false;continue}
    const q=point(p,j);if(pen)c.lineTo(...q);else c.moveTo(...q);pen=true;
   }
   c.strokeStyle=o.color;c.lineWidth=o===active?1.8:1;c.stroke();
  }
  c.globalAlpha=1;
 }
 for(const o of [...objects.filter(a=>a!==active),active]){
  const p=position(o);
  for(let j=0;j<2;j++)if(p[signIndex]*(j?-1:1)>=-1e-9)marker(c,o,point(p,j),o===active?4.4:3.3);
 }
}
function draw(){
 marks=[];const s=selectedSlice(),p=position(active);
 drawSpace();if(dim>2)paired('ball',s);paired('disk',s);
 $('clock').value=t*360/turn;
 $('elapsed').textContent=Math.round(t*360/turn)+'°';
 $('position').textContent=p.map((v,j)=>axes[j]+' '+fixed(v)).join('  ');
 if(dim===3){
  const start=address(active.p),now=address(p);
  const delta=Math.acos(Math.max(-1,Math.min(1,now.reduce((sum,x,j)=>sum+x*start[j],0))));
  $('address').textContent='Hopf address · '+(delta*180/PI).toFixed(1)+'° from start';
 }
 $('slice').textContent=dim===2?'Heading from east':(held?'Pinned':'Following')+' · '+(dim===4?'v '+fixed(s.v)+' · ':'')+'w '+fixed(s.w);
}
$('space').onpointerdown=e=>{
 const el=$('space');el.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,rx:spinX,ry:spinY};
 const target=marks.find(m=>hypot(m.a[0]-e.offsetX,m.a[1]-e.offsetY)<13);
 if(target)select(target.o);
};
$('space').onpointermove=e=>{
 if(!$('space').hasPointerCapture(e.pointerId))return;
 spinX=drag.rx+.009*(e.clientY-drag.y);spinY=drag.ry+.009*(e.clientX-drag.x);draw();
};
$('disk').onclick=e=>{
 const {X,y,r,s}=diskMap,j=Number(e.offsetX>$('disk').clientWidth/2);
 const a=(e.offsetX-X[j])/r,b=(y-e.offsetY)/r,d=s.disk**2-a*a-b*b;
 if(d<0){$('error').textContent='Click inside a colored disk, or use the coordinates below.';return}
 launch([a,b,(j?-1:1)*sqrt(d),s.w,s.v].slice(0,dim+1));
};
init();new ResizeObserver(draw).observe($('display'));
play(!fromTour()&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
