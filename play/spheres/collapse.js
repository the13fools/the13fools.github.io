// Figure 4 and §§14, 16, 22 of An Exotic 4-Sphere.
// The disk coordinate u has a fixed radius as the two core periods contract.
const Collapse=(()=>{
'use strict';
const {PI,sin,cos,acos,hypot}=Math,T=2*PI;
const $=id=>document.getElementById(id);
const ink='#092632',mist='#bcd9db',white='#fff7e9',red='#ff9074',gold='#ffcc69',mint='#67efcf';
const clamp=x=>Math.max(0,Math.min(1,x));
function sweep(t,a,b){
 const u=clamp((t-a)/(b-a));
 return u*u*(3-2*u);
}
let canvas,c,torus,cam,foldCam,w,h,s,R,mode=3;
let buttons,stops,coreCache,probe;
const angleInSector=(angle,n)=>angle-Math.round(angle*n/T)*T/n;
function inspect(event,render){
 if(canvas.tabIndex!==0)return;
 const x=(event.offsetX-w*.249)/R,y=(event.offsetY-h*.493)/R;
 if(hypot(x,y)>1.05)return;
 probe={a:Math.atan2(-x,-y),r:hypot(x,y)<.046?0:clamp(hypot(x,y))};
 render();
}
function init(drawTorus,render,seek){
 canvas=$('tubeBoard');c=canvas.getContext('2d');
 cam=Draw.camera($('tubeTorus'),'model');
 foldCam=Draw.camera($('wrappedSector'),'model');
 torus=drawTorus;
 buttons=Array.from(document.querySelectorAll('#tube [data-turns]'));
 stops=Array.from(document.querySelectorAll('#tube [data-time]'));
 canvas.onpointerdown=e=>inspect(e,render);
 canvas.onpointermove=e=>{if(e.buttons===1)inspect(e,render)};
 canvas.onkeydown=e=>{
  if(canvas.tabIndex!==0)return;
  const keys={ArrowLeft:[PI/36,0],ArrowRight:[-PI/36,0],ArrowUp:[0,.05],ArrowDown:[0,-.05]};
  const delta=keys[e.key];if(!delta)return;
  e.preventDefault();
  probe.a+=delta[0];probe.r=clamp(probe.r+delta[1]);render();
 };
 for(const button of buttons)button.onclick=()=>{mode=+button.dataset.turns;render()};
 for(const button of stops)button.onclick=()=>seek(+button.dataset.time/1000);
}
function reset(){mode=3;coreCache=null;probe={a:.81,r:.54}}
function state(t,n){
 const rim=clamp(t/.24),turn=sweep(t,.344,.525),shrink=sweep(t,.56,.775);
 const lift=sweep(t,.281,.354),reveal=sweep(t,.779,.846);
 return {n,rim,turn,shrink,lift,reveal,wrap:sweep(t,.845,.995),
  phase:t<.281?0:t<.56?1:t<.779?2:3,
  angle:T/n,rotation:n===3?turn*T/n:0,period:1-shrink,
  hits:Math.floor(n*rim+.5),gap:lift*(1-shrink)};
}
function label(str,x,y,size=16,color=white,mono=false){
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
 c.font=(mono?'600 ':'550 ')+Math.max(10.5,size*s)+'px '+(mono?'ui-monospace, Menlo, monospace':'system-ui');
 c.fillText(str,x,y);
}
function path(pts,stroke,width=1,fill=null){
 c.beginPath();c.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)c.lineTo(...pts[j]);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function dot([x,y],r,fill,stroke=ink,thick=1.6){
 c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=fill;c.fill();
 c.strokeStyle=stroke;c.lineWidth=thick;c.stroke();
}
function opacity(a,paint){
 if(a<=0)return;
 c.save();c.globalAlpha*=a;paint();c.restore();
}
function spot(p,hidden=false){
 c.save();
 dot(p,8*s,ink,ink,2);
 if(hidden)c.setLineDash([3,3]);
 dot(p,7*s,hidden?'#0a344a':mint,hidden?mint:white,1.6);
 c.restore();
}
function badge(p,i,highlight=true){
 dot(p,10.6*s,highlight?white:ink,highlight?ink:mist,1.5);
 label('ABC'[i],...p,13,highlight?ink:mist,true);
}
const sample=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
const prong=(n,j)=>(2*j-1)*PI/n;
const polar=(x,y,r,flat=1)=>(a,rho=1)=>[x-r*rho*sin(a),y-r*rho*cos(a)*flat];
// In this orientation the rays Im(zeta)=0 hit the rim where the seam does.
// Pull back horizontal lines of the upper half-plane by zeta²=u^n.
function leaf(n,j,height,f){
 const re=(1-2*f)*Math.sqrt(1-height*height);
 return [prong(n,j)+2*Math.atan2(height,re)/n,hypot(height,re)**(2/n)];
}
function disk(x,y,r,n,{flat=1,hits=n,show=1,sector=0,rim=null,badges=true}={}){
 const P=polar(x,y,r,flat),o=[x,y],circle=sample(120,f=>P(T*f));
 const a=PI/n;
 const g=c.createLinearGradient(x-r,y-r,x+r,y+r);
 g.addColorStop(0,'#398789');g.addColorStop(1,'#143844');
 path(circle,'#99ddd9',1.3,g);
 for(let j=0;j<n;j++){
  const focus=sector*(j===0?1:0);
  if(focus)opacity(focus,()=>path([o,...sample(96,f=>P(prong(n,j)+T*f/n)),o],null,0,'#cd9945b8'));
  for(let i=1;i<=9;i++){
   const height=(i/10)**1.45;
   path(sample(62,f=>P(...leaf(n,j,height,f))),'#e2ffff48',.95);
  }
 }
 if(rim!==null)path(sample(144,f=>P(-2*a+T*rim*f)),gold,3.6*s);
 for(let i=0;i<n;i++){
  const p=P(prong(n,i));
  path([o,p],i<hits?red:'#ff987e77',2.65*s);
 }
 dot(o,3.4*s,white);
 if(rim!==null)dot(P(-2*a+T*rim),5*s,gold);
 if(badges)opacity(show,()=>{
  for(let i=0;i<n;i++)badge(P(prong(n,i)),i,i<hits);
 });
 return P;
}
function torusPicture(x,y,data,core){
 const {n,rim,turn,period,hits}=data;
 // Once the loop closes, only its scale changes. Reuse the depth-tested view.
 let marks;
 const size=w+','+h;
 if(!core||turn!==1||coreCache!==size){
  marks=torus(cam,core?turn:rim,n,core);
  coreCache=core&&turn===1?size:null;
 }
 c.imageSmoothingQuality='high';
 const W=w*.505,H=W*cam.canvas.height/cam.canvas.width;
 const paint=zoom=>c.drawImage(cam.canvas,x-W*zoom/2,y-H*zoom/2,W*zoom,H*zoom);
 if(core){
  opacity((1-period)*.16,()=>paint(1));
  if(period>.015)paint(period);
  if(period<.12)opacity(1-period/.12,()=>dot([x,y],4.7*s,gold));
 }else{
  paint(1);
  marks.forEach(([u,v],i)=>badge([x+W*(u-.5),y+H*(v-.5)],i,i<hits));
 }
}
function stack(x,y,d){
 const {n,gap,turn,rotation,angle}=d;
 const flat=1-.61*Math.min(1,gap*1.8),sep=h*.32*gap;
 const bottom=y+sep/2,top=bottom-turn*sep;
 const P=disk(x,bottom,R,n,{flat,sector:.72,badges:false});
 const Q=polar(x,top,R,flat);
 const start=-angle/2;
 const A=P(start),B=P(n===3?-start:start);
 const Aup=Q(start+rotation);
 opacity(Math.min(1,gap*5)*sweep(turn,0,.12),()=>{
  // Copies in the unrolled cover, separated by a period along p.
  for(const a of [PI/2,-PI/2]){
   c.setLineDash([3,4]);path([P(a),Q(a)],'#a7d9d8a1');c.setLineDash([]);
  }
  path(sample(100,t=>Q(T*t)),'#a4dddd',1.5,'#225364bc');
  for(let i=0;i<n;i++){
   path([[x,top],Q(prong(n,i)+rotation)],red,2*s);
  }
  dot([x,top],3*s,white);
  // The screw takes A on the lower disk to the highlighted copy above B.
  const helix=sample(100,u=>{
   return polar(x,bottom-u*turn*sep,R,flat)(start+u*rotation);
  });
  path(helix,gold,2.9*s);
  opacity(sweep(turn,.76,1),()=>{
   c.setLineDash([5,4]);path([Q(n===3?-start:start),B],ink,5*s);
   path([Q(n===3?-start:start),B],white,2.5*s);c.setLineDash([]);
  });
  dot(Aup,6.2*s,gold);
 });
 for(let i=n-1;i>=0;i--)badge(P(prong(n,i)),i);
 if(gap>.2&&n===3)opacity(sweep(turn,.28,.6),()=>label('A′',Aup[0],Aup[1]-15*s,15,gold,true));
 if(n===3)dot(A,12*s,'transparent',gold,1.5);
}
// An isometric bending of the sector, from a plane to a cone. The horizontal
// radius contracts by k while the azimuth grows by 1/k, preserving arc lengths.
function bend(n,wrap){
 const tilt=acos(1/n)*wrap,k=cos(tilt),rise=sin(tilt),pitch=1.13*wrap;
 return {k,rise,pitch,xyz:(a,r=1)=>[-r*k*sin(a/k),r*k*cos(a/k),r*rise]};
}
function folded(x,y,wrap){
 const {k,rise,pitch,xyz}=bend(3,wrap),a=PI/3;
 const length=R*(1+wrap*.5);
 foldCam.tilt=-pitch;foldCam.yaw=0;
 const cv=foldCam.canvas;
 // The temporary rasterizer is scaled back to the same physical disk size.
 const render=foldCam.begin(false,[2.22,2.22],[0,0,rise/2]);
 const factor=length/render.scale;
 const point=(angle,r)=>render.vertex(...xyz(angle,r));
 const center=point(0,0);
 const shade=angle=>render.shade(sin(angle/k)*rise,-cos(angle/k)*rise,k,[236,175,80],.94);
 const m=160;
 for(let i=0;i<m;i++){
  const u=a*(2*i/m-1),v=a*(2*(i+1)/m-1);
  const color=shade((u+v)/2);
  render.triangle(center,point(u,1),point(v,1),color,shade(u),shade(v));
 }
 render.finish();
 const display=p=>[x+(p[0]-cv.width/2)*factor,y+(p[1]-cv.height/2)*factor];
 c.drawImage(cv,x-cv.width*factor/2,y-cv.height*factor/2,cv.width*factor,cv.height*factor);
 const stroke=(curve,color,width)=>{
  let prev=null;
  for(const p of curve){
   if(render.visible(p)){
    if(prev)path([prev,display(p)],color,width);
    prev=display(p);
   }else prev=null;
  }
 };
 for(let j=1;j<=9;j++)stroke(sample(126,u=>point(...leaf(3,0,(j/10)**1.45,u))),'#fffcda7a',1.1);
 for(let j=1;j<=6;j++)stroke(sample(150,u=>point(a*(2*u-1),j/6)),'#43281766',1);
 // The two matched edges are on the camera-facing side at the end.
 path(sample(140,u=>display(point(a*(2*u-1),1))),gold,2*s);
 for(const side of [-a,a])path([display(center),display(point(side,1))],red,3*s);
 dot(display(center),4*s,white);
 if(wrap<.936){
  badge(display(point(-a,1)),0);badge(display(point(a,1)),1);
 }else if(wrap>.99){
  const p=display(point(PI/3,1));
  dot(p,6*s,white);
  const markY=y-length*.60-14*s;
  path([[p[0],p[1]-8*s],[p[0],markY+10*s]],'#fff8dbbb',1.3);
  label('A = B',p[0],markY,16,white,true);
 }
 if(wrap===1){
  const a=angleInSector(probe.a,3),p=point(a,probe.r);
  // The visible wall faces the camera. A marker beyond the silhouette
  // falls on the interior if above the front lip, otherwise it's hidden.
  const near=rise*cos(a/k)*sin(pitch)+k*cos(pitch);
  const lip=display(point(acos(-Math.sqrt(Math.max(0,1-(probe.r*sin(a/k))**2)))*k,1));
  const hidden=near>0&&display(p)[1]>lip[1];
  spot(display(p),hidden);
 }
}
function geometry(d){
 const x=w*.249,X=w*.752,y=h*.493;
 const {phase,n,rim,hits,lift,turn,reveal,wrap}=d;
 const titles=[
  ['Step 2 · Wall','New disk'],
  ['Core torus','Disk copies'],
  ['Core torus','Disk copies'],
  [n===3?'One sector':'Original disk',n===3?(wrap<.96?'Join edges':'Edges joined'):'Full disk']
 ][phase];
 label(titles[0],x,.071*h,17,white);
 label(titles[1],X,.071*h,17,white);
 path([[w/2,h*.123],[w/2,h*.846]],'#bad9df35',1);
 opacity(1-lift,()=>torusPicture(x,y,d,false));
 opacity(lift*(1-reveal),()=>torusPicture(x,y,d,true));
 opacity(reveal,()=>{
  const P=disk(x,y,R,n,{sector:1});
  if(n===3&&wrap!==1)label('120°',x,y-.45*R,16,white,true);
  if(wrap===1)for(let i=0;i<n;i++)spot(P(probe.a+i*T/n,probe.r));
 });
 if(!lift)disk(X,y,R,n,{hits,rim,sector:sweep(rim,.84,1)*.72});
 else if(!reveal)stack(X,y,d);
 else if(n===1){
  const P=disk(X,y,R,1,{sector:1});
  if(wrap===1)spot(P(probe.a,probe.r));
 }
 else{
  opacity(1-reveal,()=>disk(X,y,R,3,{sector:.72}));
  opacity(reveal,()=>folded(X,y,wrap));
 }
 let left,right;
 if(phase===0){
  left='Wall '+Math.round(n*360*rim)+'°';
  right='Disk '+Math.round(360*rim)+'°';
 }else if(phase===1){
  left=Math.round(turn*100)+'% of loop';
  right=Math.round(d.rotation*180/PI)+'° turn';
 }else if(phase===2){
  left='Size '+Math.round(100*d.period)+'%';
  right=n===3?'Still 120°':'Still 0°';
 }else{
  left='360° ÷ '+n;
  right=n===3?'120° cone':'360° disk';
 }
 label(left,x,h*.925,17,mint,true);label(right,X,h*.925,17,gold,true);
}
function caption(d){
 if(d.wrap===1&&probe.r<.001)return 'The center stays fixed under every rotation. It becomes the tip for three crossings. Move away from the center to see the other points.';
 if(d.wrap===1)return d.n===1?
  'Tap the left disk or use arrow keys. Each point keeps its own place on the flat disk. Switch to three crossings to compare.':
  'Tap the left disk or use arrow keys. Three green marks become one point on the cone. A dashed ring marks a point hidden on the far side.';
 if(d.n===1)return [
  'A single crossing marks one ray. The rim runs once around the short direction of the old wall.',
  'For comparison, take a disk that returns unchanged after one gold loop. The second disk lies directly above the first.',
  'The gold and green loops both shrink. Each point lines up with its own copy, with no extra turn.',
  'The disk keeps all 360°. Shrinking the core leaves a flat disk when there is no twist.'
 ][d.phase];
 return [
  'Match A, B and C on the wall to the same crossings on the disk. From one mark to the next, the wall angle turns three times as far.',
  'As the gold dot goes around the core, a copy of A rises and turns. After one loop it sits directly above B. The green loop has no twist.',
  'A and A′ represent the same point. The dashed path from A′ down to B gets shorter as both loops shrink. Its length tends to zero.',
  'A, B and C now represent one point. Keep the gold third. Bring its two red edges together without stretching the rim.'
 ][d.phase];
}
function draw(t){
 if($('threeTurns').hidden!==(mode!==3)){
  $('threeTurns').hidden=mode!==3;
  $('oneTurn').hidden=mode!==1;
 }
 w=canvas.clientWidth;h=canvas.clientHeight;
 s=Math.min(1.16,Math.max(.76,Math.min(w/510,h/308)));
 R=Math.min(w*.187,h*.292);
 const ratio=Math.min(devicePixelRatio||1,2);
 const W=Math.round(w*ratio),H=Math.round(h*ratio);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
 c.lineJoin='round';c.lineCap='round';
 const d=state(t,mode);
 geometry(d);
 canvas.tabIndex=d.wrap===1?0:-1;
 canvas.classList.toggle('inspect',d.wrap===1);
 for(const b of buttons)b.setAttribute('aria-pressed',+b.dataset.turns===mode);
 stops.forEach((b,i)=>{
  if(i===d.phase)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
 });
 const message=caption(d);
 const radius=d.wrap===1?' Radius '+probe.r.toFixed(2)+', angle '+Math.round(angleInSector(probe.a,mode)*180/PI)+' degrees.':'';
 const description=[d.hits+' seam crossings',Math.round(d.rotation*180/PI)+' degree twist',
  'Core periods at '+Math.round(100*d.period)+' percent',(360/mode)+' degrees around the tip'][d.phase]+'. '+message+radius;
 canvas.setAttribute('aria-label',description);
 return {caption:message,counter:Math.round(t*100)+'%',description};
}
return {init,reset,draw,state,leaf,bend,prong};
})();
