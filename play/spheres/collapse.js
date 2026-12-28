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
let buttons,stops,coreCache,probe,currentPart=0,seekPart,playPart;
const angleInSector=(angle,n)=>angle-Math.round(angle*n/T)*T/n;
function inspect(event,render){
 if(canvas.tabIndex!==0)return;
 const x=(event.offsetX-w*.249)/R,y=(event.offsetY-h*.493)/R;
 if(hypot(x,y)>1.05)return;
 probe={a:Math.atan2(-x,-y),r:hypot(x,y)<.046?0:clamp(hypot(x,y))};
 render();
}
function init(drawTorus,render,seek,playClip){
 canvas=$('tubeBoard');c=canvas.getContext('2d');
 cam=Draw.camera($('tubeTorus'),'model');
 foldCam=Draw.camera($('wrappedSector'),'model');
 torus=drawTorus;
 playPart=i=>playClip(...clips[i]);
 seekPart=i=>seek(+stops[i].dataset.time/1000);
 $('playPart').onclick=()=>playPart(currentPart);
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
// Inside the lesson, the guide arrows follow its five parts in order.
function movePart(direction){
 const index=currentPart+direction;
 if(index<0||index>=clips.length)return false;
 if(direction>0)playPart(index);else seekPart(index);
 return true;
}
function reset(){mode=3;coreCache=null;probe={a:.81,r:.54}}
const clips=[[0,.16],[.18,.38],[.40,.57],[.59,.75],[.77,1]];
function state(t,n){
 const phase=clips.filter(([start])=>t>=start).length-1;
 const rim=sweep(t,0,.145),lift=sweep(t,.18,.227),turn=sweep(t,.227,.365);
 const shrink=sweep(t,.407,.563),reveal=sweep(t,.59,.636),match=sweep(t,.645,.743);
 const wrap=sweep(t,.78,.88),lap=sweep(t,.889,.993);
 return {phase,n,rim,turn,lift,reveal,match,wrap,lap,angle:T/n,rotation:n===3?turn*T/n:0,
  period:1-shrink,gap:lift*(1-shrink),hits:n};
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
function badge(p,i){
 dot(p,11.35*s,i===0?gold:white,ink,1.7);
 label('ABC'[i],...p,13.5,ink,true);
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
function wedge(P,n,offset,fill,alpha,pattern=1){
 const a=PI/n,o=P(0,0);
 const arc=sample(100,f=>P(offset+a*(2*f-1)));
 opacity(alpha,()=>{
  path([o,...arc,o],null,0,fill);
  opacity(pattern,()=>{
   for(let i=1;i<=8;i++){
    const height=(i/9)**1.45;
    path(sample(58,f=>{
     const [b,r]=leaf(n,0,height,f);
     return P(offset+b,r);
    }),'#e2ffff55',1);
   }
  });
  path(arc,'#c7ede8',1.3);
  path([P(offset-a),o,P(offset+a)],red,2.3*s);
 });
}
function disk(x,y,r,n,{flat=1,sector=0,rim=null,badges=true,pattern=.72}={}){
 const P=polar(x,y,r,flat),o=[x,y],a=PI/n;
 for(let j=n-1;j>=0;j--){
  const fill=j===0&&sector?'#987235':j===1?'#135664':'#237579';
  wedge(P,n,j*T/n,fill,1,pattern);
 }
 if(rim!==null){
  const arc=sample(90,f=>P(a*(2*f*rim-1)));
  path([o,...arc,o],null,0,'#ffc96036');
  path(arc,gold,4*s);
  if(rim>0&&rim<1)path([o,arc.at(-1)],'#fff9e1aa',1.55*s);
  if(n===3){
   path(sample(56,f=>P(a*(2*f*rim-1),.31)),gold,2*s);
   if(rim>.84)opacity(sweep(rim,.84,1),()=>label('120°',x,y-.57*r,17,white,true));
  }
  dot(arc.at(-1),5.6*s,white);
 }
 dot(o,3.4*s,white);
 if(badges)for(let i=0;i<n;i++)badge(P(prong(n,i)),i);
 return P;
}
function torusPicture(x,y,data,core){
 const {n,rim,turn,period}=data;
 // Once the loop closes, only its scale changes. Reuse the depth-tested view.
 let marks;
 const size=w+','+h;
 if(!core||turn!==1||coreCache!==size){
  marks=torus(cam,core?turn:rim,n,core,!core);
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
  marks.forEach(([u,v],i)=>badge([x+W*(u-.5),y+H*(v-.5)],i));
 }
}
function stack(x,y,d){
 const {n,gap,turn,rotation,angle,phase,period}=d;
 const flat=1-.61*Math.min(1,gap*1.8),sep=h*.32*gap;
 const bottom=y+sep/2,top=bottom-turn*sep;
 const P=disk(x,bottom,R,n,{flat,sector:1,badges:false,pattern:.33});
 const Q=polar(x,top,R,flat),start=-angle/2;
 const A=P(start),B=P(n===3?-start:start),copy=Q(start+rotation);
 const both=sweep(turn,.06,.43)*sweep(sep/s,16,27);
 opacity(Math.min(1,gap*6)*sweep(turn,0,.12),()=>{
  // Height in this picture measures displacement along the unrolled gold loop.
  for(const a of [PI/2,-PI/2]){
   c.setLineDash([3,4]);path([P(a),Q(a)],'#a7d9d8a1');c.setLineDash([]);
  }
  path(sample(100,t=>Q(T*t)),'#a4dddd',1.45,'#225364bc');
  for(let i=0;i<n;i++)path([[x,top],Q(prong(n,i)+rotation)],red,2*s);
  dot([x,top],3*s,white);
  // The screw identifies the two gold A's. Its trajectory is not the shortcut.
  const helix=sample(100,u=>polar(x,bottom-u*turn*sep,R,flat)(start+u*rotation));
  opacity(phase===1?1:.26,()=>path(helix,gold,2.2*s));
  if(turn===1){
   path([copy,B],ink,8*s);
   path([copy,B],mint,4.4*s);
   const Y=(copy[1]+B[1])/2;
   if(sep>57*s)path([[B[0]-6*s,Y-4*s],[B[0],Y+2*s],[B[0]+6*s,Y-4*s]],mint,3*s);
  }
  if(sep>17*s)dot(copy,5.5*s,gold);
 });
 for(let i=n-1;i>=0;i--)badge(P(prong(n,i)),i);
 opacity(both,()=>badge(copy,0));
 if(phase===2&&period<.16){
  opacity(1-sweep(period,0,.16),()=>orbit(P,n));
 }
}
function orbit(P,n){
 for(let i=0;i<n;i++)spot(P(probe.a+i*T/n,probe.r));
}
// Matching is a diagram of the quotient after the periods vanish.
// Turn the two neighboring thirds through opposite angles of 120 degrees.
function matchAngle(i,n,fraction){
 return (i===2?-1:i)*T/n*(1-fraction);
}
function overlay(x,y,d){
 const {n,match}=d,P=polar(x,y,R),a=angleInSector(probe.a,n);
 c.save();c.setLineDash([3,5]);path(sample(128,f=>P(T*f)),'#aadee36b',1.3);c.restore();
 wedge(P,n,0,'#ac7c33',1,1);
 for(let j=1;j<n;j++){
  const r=matchAngle(j,n,match);
  wedge(P,n,r,j===1?'#135664':'#237579',.97*(1-sweep(match,.76,1)),.7);
 }
 dot([x,y],3.3*s,white);
 for(let j=0;j<n;j++)spot(P(a+matchAngle(j,n,match),probe.r));
 badge(P(-PI/n),0);
 if(n===3)badge(P(PI/n),1);
}
// An isometric bending of the sector, from a plane to a cone. The horizontal
// radius contracts by k while the azimuth grows by 1/k, preserving arc lengths.
function bend(n,wrap){
 const tilt=acos(1/n)*wrap,k=cos(tilt),rise=sin(tilt),pitch=1.13*wrap;
 return {k,rise,pitch,xyz:(a,r=1)=>[-r*k*sin(a/k),r*k*cos(a/k),r*rise]};
}
function folded(x,y,wrap,lap){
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
 if(wrap<1){
  spot(display(point(angleInSector(probe.a,3),probe.r)));
 }else{
  const a=angleInSector(probe.a,3),p=point(a,probe.r);
  // The visible wall faces the camera. A marker beyond the silhouette
  // falls on the interior if above the front lip, otherwise it's hidden.
  const near=rise*cos(a/k)*sin(pitch)+k*cos(pitch);
  const lip=display(point(acos(-Math.sqrt(Math.max(0,1-(probe.r*sin(a/k))**2)))*k,1));
  const hidden=near>0&&display(p)[1]>lip[1];
  spot(display(p),hidden);
  walk(angle=>display(point(angle,1)),3,lap);
 }
}
// The image of the flat arc is the whole rim. Use the same time parameter on both.
function walk(P,n,lap){
 if(!lap)return;
 const arc=sample(128,u=>P((2*u*lap-1)*PI/n));
 path(arc,white,3*s);
 dot(arc.at(-1),5.5*s,white);
}
function geometry(d){
 const x=w*.249,X=w*.752,y=h*.493;
 const {phase,n,rim,lift,turn,reveal,wrap,match,lap,period}=d;
 const titles=[
  ['Wall in Step 2','Disk rim'],
  ['Torus of centers','Unrolled loop'],
  ['Core torus',n===3?'Shortcut':'Return to A'],
  ['Original disk',n===3?'Matching thirds':'Same disk'],
  [n===3?'Flat sector':'Original disk',n===3?(wrap<.96?'Join edges':'Cone'):'Full disk']
 ][phase];
 label(titles[0],x,.071*h,17,white);
 label(titles[1],X,.071*h,17,white);
 path([[w/2,h*.123],[w/2,h*.846]],'#bad9df35',1);
 opacity(1-lift,()=>torusPicture(x,y,d,false));
 opacity(lift*(1-reveal),()=>torusPicture(x,y,d,true));
 opacity(reveal,()=>{
  const P=disk(x,y,R,n,{sector:1,pattern:.63});
  orbit(P,n);
  if(phase===4&&lap>0){
   walk(P,n,lap);
   badge(P(prong(n,0)),0);
   if(n===3)badge(P(prong(n,1)),1);
  }
 });
 if(phase===0)disk(X,y,R,n,{rim,sector:1,pattern:.33});
 else if(reveal===0)stack(X,y,d);
 else if(phase===3||n===1){
  overlay(X,y,d);
  if(phase===4&&lap>0){
   const P=polar(X,y,R);
   walk(P,n,lap);
   badge(P(-PI),0);
  }
 }else folded(X,y,wrap,lap);

 const length=period.toFixed(2);
 let left,right;
 if(phase===0){
  left=Math.round(360*rim)+'° on wall';
  right=Math.round(360*rim/n)+'° on disk';
 }else if(phase===1){
  left=turn===1?'One loop':Math.round(turn*100)+'% of loop';
  right=Math.round(d.rotation*180/PI)+'° turn';
 }else if(phase===2){
  left='Loop '+length;
  right='Path '+length;
 }else if(phase===3){
  left=n===3&&probe.r>0?'3 marks':'1 mark';
  right=match<1&&n===3?'Turn by '+Math.round(120*match)+'°':'1 point';
 }else{
  left=n===3?'360° ÷ 3':'360° ÷ 1';
  right=n===3?'120° cone':'360° disk';
 }
 label(left,x,h*.925,17,phase===2?gold:mist,true);
 label(right,X,h*.925,17,phase===2?mint:gold,true);
}
function caption(d){
 if(d.reveal===1&&probe.r===0)return 'The center stays fixed under every rotation. It becomes the tip for three crossings. Move away from the center to see the other points.';
 if(d.n===1)return [
  'Follow A back to itself. It takes the whole disk rim to go once around the short direction on the wall.',
  'A on the upper disk stays directly above A on the lower disk. There’s no twist.',
  'The vertical path runs from A back to A. No other point gets closer to A this way.',
  'Pick any point on the left. Now switch to Three crossings and watch how many marks have the same destination.',
  'The white dot traces a full circle on both sides. Switch to Three crossings to compare the length of the trip.'
 ][d.phase];
 if(d.phase===0&&d.rim<1)return 'Follow the white dot. The faint stretches of gold pass behind the wall. Stop at B and compare the two angles.';
 if(d.phase===2&&d.period<.04)return 'The green path has shrunk away. The three marks on the disk now have zero distance between them in the limit.';
 if(d.phase===4&&d.lap>0&&d.lap<1)return 'Watch the white dot. The short arc from A to B on the left is a complete trip around the cone on the right.';
 return [
  'Press “Play this part” to follow the white dot from A to B on both views. Compare how far it turns.',
  'Imagine unrolling the gold loop upward. The top and bottom are two views of the same disk. The upper A ends up above B.',
  'The green path is a shortcut from A to B. The numbers use the original loop as one unit. Shrink it and watch the gap close.',
  'Tap the disk, then replay this part. Two green marks rotate by a third of a turn in opposite directions to meet the third.',
  d.wrap===1?'Tap the left disk or use arrow keys. Three green marks give one point on the cone. A dashed ring means it’s on the far side.':'Watch the two red edges meet. The sector bends without stretching. The gold arc becomes the whole rim.'
 ][d.phase];
}
function explain(d){
 currentPart=d.phase;
 const panels=[$('threeTurns'),$('oneTurn')];
 for(const panel of panels){
  const hidden=panel.id==='threeTurns'?d.n!==3:d.n!==1;
  if(panel.hidden!==hidden)panel.hidden=hidden;
  for(let i=0;i<panel.children.length;i++){
   if(panel.children[i].hidden!==(i!==d.phase))panel.children[i].hidden=i!==d.phase;
  }
 }
 const actions=['Unroll the loop','Shrink the torus',d.n===3?'Match the thirds':'Compare the disks',d.n===3?'Join the edges':'Trace the full rim'];
 const next=actions[currentPart]||'See the field on the cone';
 if($('next').textContent!==next+' →')$('next').textContent=next+' →';
 const title=(d.n===3?'Why 120°?':'One crossing')+' · '+(d.phase+1)+' of 5';
 if($('partNumber').textContent!==title)$('partNumber').textContent=title;
}
function draw(t){
 const d=state(t,mode);
 explain(d);
 w=canvas.clientWidth;h=canvas.clientHeight;
 s=Math.min(1.16,Math.max(.76,Math.min(w/510,h/308)));
 R=Math.min(w*.187,h*.292);
 const ratio=Math.min(devicePixelRatio||1,2);
 const W=Math.round(w*ratio),H=Math.round(h*ratio);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
 c.lineJoin='round';c.lineCap='round';
 geometry(d);
 canvas.tabIndex=d.reveal===1?0:-1;
 canvas.classList.toggle('inspect',d.reveal===1);
 for(const b of buttons)b.setAttribute('aria-pressed',+b.dataset.turns===mode);
 stops.forEach((b,i)=>{
  if(i===d.phase)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
 });
 const message=caption(d);
 const radius=d.reveal===1?' Radius '+probe.r.toFixed(2)+', angle '+Math.round(angleInSector(probe.a,mode)*180/PI)+' degrees.':'';
 const description=[d.hits+' seam crossings. '+Math.round(360*d.rim)+' degrees along the old short direction, '+Math.round(d.rim*360/mode)+' degrees on the disk',
  Math.round(d.rotation*180/PI)+' degree twist','Loop and shortcut length '+d.period.toFixed(2),
  'Sectors aligned '+Math.round(100*d.match)+' percent',(360/mode)+' degrees around the tip'][d.phase]+'. '+message+radius;
 canvas.setAttribute('aria-label',description);
 return {caption:message,counter:Math.round(t*100)+'%',description};
}
return {init,reset,draw,movePart,state,leaf,bend,prong,matchAngle,angleInSector,clips};
})();
