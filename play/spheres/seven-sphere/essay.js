const $=id=>document.getElementById(id),canvas=$('diagram'),c=canvas.getContext('2d');
const {rad,tau,norm,mul,add,dot,rotate,sample,axis,evaluate,distance,approaches}=TwistGeometry;
const {PI,sin,cos,atan2,abs,sqrt}=Math;
const mint='#57e2ce',gold='#ffca60',coral='#ff866d',white='#f3fcf8',dim='#9cbac5';
const steps=[...document.querySelectorAll('#chapters a')];
const defaults={angle:119,r:.62,theta:78,beta:115,progress:0,epsilon:.22,fraction:.5,n:1,join:.22};
const initialViews=[[.3,-.69],[1,-1.26],[1,-1.26],[0,0],[1,-1.26],[0,0]];
let state={...defaults},chapter=0,W,H,pitch,yaw,drag,frame,playing,lastFinding;
const fmt=(n,k=2)=>Math.abs(n)<.5*10**(-k)?(0).toFixed(k):n.toFixed(k);
const deg=a=>fmt(a/rad,1)+'°';
function line(p,q,color,width=1,dash=[]){
 c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.strokeStyle=color;c.lineWidth=width;
 c.setLineDash(dash);c.stroke();c.setLineDash([]);
}
function dot2([x,y],r,fill,stroke,lw=1){
 c.beginPath();c.arc(x,y,r,0,tau);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
}
function label(s,[x,y],color=white,size=14,align='center'){
 c.fillStyle=color;c.font='550 '+size+'px system-ui';c.textAlign=align;c.textBaseline='middle';
 c.lineWidth=3.5;c.strokeStyle='#0e2734';c.strokeText(s,x,y);c.fillText(s,x,y);
}
function pearl(p,r,color){
 dot2(p,r+1.8,'#091c27');dot2(p,r,color);dot2([p[0]-.28*r,p[1]-.31*r],r*.31,'#ffffffba');
}
function project([x,y,z],ox,oy,R){
 const a=y*cos(pitch)-z*sin(pitch),b=y*sin(pitch)+z*cos(pitch);
 return [ox+R*(x*cos(yaw)+b*sin(yaw)),oy-R*a,b*cos(yaw)-x*sin(yaw)];
}
function shade(x,y,r,opacity=1){
 const g=c.createRadialGradient(x-.32*r,y-.44*r,0,x,y,r);
 g.addColorStop(0,'#34778a');g.addColorStop(.74,'#164356');g.addColorStop(1,'#091f30');
 c.globalAlpha=opacity;dot2([x,y],r,g,'#88cdd6',1.3);c.globalAlpha=1;
}
function curve(fn,N,color,width=1,dash=[]){
 c.beginPath();
 for(let i=0;i<=N;i++){
  const [x,y]=fn(i/N);
  if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
 }
 c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([]);
}
function globe(){
 const R=Math.min(H*.375,W*.396),X=W/2,Y=H/2+5;
 const point=(lat,lon,amp=0)=>{
  const z=sin(lat),a=lon+amp*rad*sin(PI*z);
  return project([cos(lat)*sin(a),z,cos(lat)*cos(a)],X,Y,R);
 };
 shade(X,Y,R);
 const layers=[];
 function wire(fn,n,color,width,back){
  let prev=fn(0);
  for(let i=1;i<=n;i++){
   const q=fn(i/n),z=(prev[2]+q[2])/2;
   if(z>0||back)layers.push({a:prev,b:q,z,color:z<0?back:color,width});
   prev=q;
  }
 }
 for(let j=-7;j<=7;j++)wire(t=>point(j*PI/16,t*tau),144,'#9bddd958',1);
 for(let j=0;j<24;j++){
  const a=j*PI/12,feature=j===0;
  wire(t=>point((t-.5)*PI,a,state.angle),160,feature?gold:'#5fe4cdad',feature?3.6:1.25,feature?'#ffca6048':null);
 }
 layers.sort((a,b)=>a.z-b.z);
 for(const v of layers)line(v.a,v.b,v.color,v.width);
 for(const h of [-.5,0,.5]){
  const p=point(Math.asin(h),0,state.angle);
  c.globalAlpha=p[2]<0?.55:1;pearl(p,5,gold);c.globalAlpha=1;
 }
 for(const k of [-1,1])pearl(point(k*PI/2,0),4,white);
}
function arrow(a,b,color,text,ghost=false){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),u=atan2(dy,dx);
 if(len<1)return;
 c.save();c.translate(...a.slice(0,2));c.rotate(u);
 if(ghost)line([0,0],[len,0],color,1.6,[4,5]);
 else{
  const tip=Math.min(len*.36,15);
  line([0,0],[len-tip*.65,0],color,4.2);
  c.beginPath();c.moveTo(len,0);c.lineTo(len-tip,-tip*.5);c.lineTo(len-tip,tip*.5);
  c.closePath();c.fillStyle=color;c.fill();
 }
 c.restore();
 if(text)label(text,[b[0]+15*cos(u),b[1]+15*sin(u)],color,16);
}
function arrows(p,ox,oy,R,which){
 const center=[ox,oy],P=a=>project(a,ox,oy,R),a=2*atan2(norm(p.u),p.t);
 const z=state.progress;
 const turn1=which===2?Math.min(1,z*2):1,turn2=which===2?Math.max(0,z*2-1):which===4?state.n:0;
 const w=axis(p);
 shade(ox,oy,R,.19);
 for(let i=0;i<3;i++){
  curve(t=>P([0,1,2].map(k=>k===i?0:k===(i+1)%3?cos(t*tau):sin(t*tau))),120,'#93cada37',1,[4,4]);
 }
 if(which===1){
  arrow(center,P(p.u),mint,'u');arrow(center,P(p.v),gold,'v');
 }else{
  const A=rotate(p.v,p.u,a*turn1);
  if(which===2&&turn1>0){
   curve(t=>P(rotate(p.v,p.u,a*t*turn1)),80,'#ff866dab',1.8,[3,4]);
  }
  if(w&&norm(w)>1e-9&&turn1===1){
   const end=mul(w,1/norm(w));
   line(P(mul(end,-1)),P(end),coral,1.8,[5,6]);arrow(center,P(w),coral,'W');
  }else if(w&&turn1>0){arrow(center,P(A),coral,'W')}
  if(turn2){
   for(const [v,color] of [[p.u,mint],[p.v,gold]]){
    arrow(center,P(v),color+'95','',true);
    if(w)curve(t=>P(rotate(v,w,t*tau*Math.min(1,turn2*norm(p.v)))),100,color+'70',1.3);
   }
  }
  const ans=evaluate(p,turn2);
  arrow(center,P(ans.u),mint,turn2?'u′':'u');
  arrow(center,P(ans.v),gold,turn2?'v′':'v');
 }
 pearl(center,4,white);
}
function collision(){
 const {a,b,A,B}=approaches(state.epsilon,state.fraction);
 const y=H*.5+5,r=Math.min(W*.185,H*.284);
 for(let i=0;i<2;i++){
  const x=W*(i?.746:.254),p=i?A:a,q=i?B:b;
  const P=([,v,z])=>[x+r*v,y-r*z];
  shade(x,y,r,.46);
  line([x-r,y],[x+r,y],'#afdcdd54');line([x,y-r],[x,y+r],'#afdcdd54');
  const px=P(p.v),qx=P(q.v);
  line([x,y],px,gold,4);line([x,y],qx,mint,2);
  dot2(px,9,gold,'#0c2831',2);dot2(qx,5,mint,'#0c2831',1);
  label(i?'Output arrows':'Input arrows',[x,y-r-26],white,W<440?12:15);
  label(i?'A′ and B′':'A and B',[x,y+r+21],dim,12);
 }
 label('→',[W/2,y],white,24);
}
function dial(p){
 const x=W/2,y=H/2+6,r=Math.min(H*.315,W*.388);
 arrows(p,x,y,r*.76,4);
 for(let i=0;i<28;i++){
  const a=i*tau/28-PI/2,at=d=>[x+cos(a)*d,y+sin(a)*d];
  const on=i===state.n%28;
  dot2(at(r),on?7:3.5,on?gold:i===0?white:'#5c8d96');
  if(on||i%7===0)label(String(i),at(r+18),on?gold:dim,12);
 }
}
function glue(){
 const f=state.join,x=W/2,y=H/2+6,R=Math.min(W*.34,H*.218);
 const gap=R*.93*(1-f),twist=(state.n?PI*.58:0)*(1-Math.min(1,f*1.8));
 const point=(side,a,lat=0)=>[x+R*cos(lat)*cos(a),y+side*(gap+R*sin(lat)*.92)+R*.29*sin(a)*cos(lat)];
 for(let i=0;i<14;i++){
  const a=i*tau/14;
  line(point(-1,a),point(1,a+twist),i===1?gold:'#a5ced882',i===1?2.8:1,[4,4]);
 }
 for(const s of [1,-1]){
  const color=s>0?mint:'#779fff';
  for(let j=0;j<10;j++){
   const a=j*PI/20;
   curve(t=>point(s,t*tau,a),100,color+'84',1.2);
  }
  for(let j=0;j<14;j++){
   const a=j*tau/14+(s===1?twist:0);
   curve(t=>point(s,a,t*PI/2),40,j===1?gold:color+'aa',j===1?2.8:1.3);
   pearl(point(s,a),j===1?6:3.5,j===1?gold:color);
  }
 }
 if(f<.5)label('Match the dots',[x,y],white,13);
}
function draw(){
 const d=Math.min(devicePixelRatio,2);W=canvas.clientWidth;H=canvas.clientHeight;
 if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){
  canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
 }
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);c.lineCap='round';c.lineJoin='round';
 const p=sample(state.r,state.theta,state.beta);
 if(chapter===0)globe();
 if(chapter===1||chapter===2)arrows(p,W/2,H/2+6,Math.min(H*.39,W*.404),chapter);
 if(chapter===3)collision();
 if(chapter===4)dial(p);
 if(chapter===5)glue();
 readout(p);
}

const copy=[
 ['S² · Latitude twist','Can you straighten the grid?',
  '<p>Start with an ordinary globe. Turn the northern latitudes one way and the southern ones the other. The gold line used to run straight from pole to pole.</p><p>Press <b>Unwind</b>. Every frame still pairs each original point with exactly one new point. You could run the film backward just as smoothly.</p>','Encode a point'],
 ['S⁶ · Input','Seven numbers, one point',
  '<p>On a globe, three coordinates obey one rule, x² + y² + z² = 1. That leaves two directions to move. On S⁶, seven coordinates obey one rule, leaving six.</p><p>Group them into a number <b>t</b> and two arrows, <b>u</b> in turquoise and <b>v</b> in gold. Each arrow uses three numbers.</p><div class="eq">t² + |u|² + |v|² = 1</div><p>Lengthen v. The other two share what’s left. The next step uses your choices.</p>','Try the twist'],
 ['S⁶ · Durán’s map','Two turns make one map',
  '<p><b>1.</b> Turn a copy of the gold arrow v around u. The coral result, W, gives us a new axis. Keep the original v.</p><p><b>2.</b> Turn both original arrows around W. The length of v gives the fraction of a full turn. Keep t unchanged. This is the map σ (sigma).</p><p>Press <b>Undo</b> after the turn. The transformed arrows give the same axis W, so the opposite turn recovers the input.</p>','Try halfway'],
 ['S⁶ · A failed shortcut','Why not just turn less?',
  '<p>Try doing only half of the second turn for <em>every</em> point. We’ll test two inputs, A and B. Their gold and turquoise dots show just their v arrows, which start exactly on top of each other.</p><p>Slide <b>Closer</b> to the right. The other coordinates converge too. For A, W points up. For B, W points out of the screen. Compare their outputs at half and full strength.</p>','Count classes'],
 ['S⁶ · Repeated twists','What returns after 28?',
  '<p>Apply σ repeatedly. The outer dots track <b>classes of maps</b>. Two maps belong to the same class if you can move smoothly from one to the other while every frame stays smoothly reversible.</p><p>Compare <b>0</b> and <b>28</b>. The dial returns to zero. Watch the arrows inside it. Have they returned too?</p>','Build S⁷'],
 ['S⁷ · Gluing','Where does seven enter?',
  '<p>Each half is a curved disk. Pair the dots on their rims and press <b>Join</b>. Two disks with a shared circle make an ordinary sphere.</p><p>Now replace each disk with a seven-dimensional ball. Its boundary is S⁶. Match each point p on the first boundary with σⁿ(p) on the second.</p><p>The disks always make the same ordinary sphere. Use the buttons to compare what the matching rule does in seven dimensions.</p>','Start again']
];
const slider=(key,name,min,max,step=1)=>`<label class="slider">${name}<input type="range" id="${key}" min="${min}" max="${max}" step="${step}" value="${state[key]}" aria-label="${name||'Animation progress'}"><output id="${key}Out" for="${key}"></output></label>`;
const action=(key,button,max)=>`<div class="bar"><button class="main" id="animate">${button}</button>${slider(key,'',0,max,max/1000)}</div>`;
function controls(){
 const html=[
  ()=>action('angle','Unwind',150),
  ()=>slider('r','Length of v',.1,.95,.01)+slider('theta','Angle θ',5,175)+slider('beta','u to v',10,170),
  ()=>action('progress','Play turns',1)+'<div class="choice"><button id="first">1 · Find W</button><button id="second">2 · Turn pair</button><button id="undo">Undo</button></div>',
  ()=>'<div class="choice"><button data-part="0">No turn</button><button data-part=".5">Half turn</button><button data-part="1">Full turn</button></div>'+slider('near','Closer',0,4,.01),
  ()=>slider('n','Repeats',0,56,1)+'<div class="choice"><button data-n="0">0</button><button data-n="1">1</button><button data-n="27">27</button><button data-n="28">28</button><button data-n="29">29</button></div>',
  ()=>action('join','Join',1)+'<div class="choice"><button data-n="0">Identity</button><button data-n="1">One twist</button><button data-n="28">28 twists</button></div>'
 ];
 $('controls').innerHTML=html[chapter]();
 if($('near'))$('near').value=Math.log10(.5/state.epsilon);
 for(const el of $('controls').querySelectorAll('input')){
  el.oninput=()=>{
   stop();
   if(el.id==='near')state.epsilon=.5*10**(-el.value);
   else state[el.id]=Number(el.value);
   draw();
  };
 }
 for(const el of document.querySelectorAll('[data-part]'))el.onclick=()=>{state.fraction=+el.dataset.part;draw()};
 for(const el of document.querySelectorAll('[data-n]'))el.onclick=()=>{state.n=+el.dataset.n;draw()};
 if($('animate'))$('animate').onclick=()=>{
  if(playing){stop();draw();return}
  if(chapter===0)animate('angle',state.angle<1?defaults.angle:0,3300);
  if(chapter===2){
   if(state.progress>=1)state.progress=0;
   animate('progress',1,Math.max(1800,6400*(1-state.progress)));
  }
  if(chapter===5)animate('join',state.join>.999?0:1,2800);
 };
 if(chapter===2){
  $('first').onclick=()=>{state.progress=0;animate('progress',.5,2800)};
  $('second').onclick=()=>{state.progress=.5;animate('progress',1,3200)};
  $('undo').onclick=()=>{state.progress=1;animate('progress',.5,3200)};
 }
}
function stop(){playing=false;cancelAnimationFrame(frame)}
function animate(key,to,duration){
 stop();playing=true;
 const from=state[key],start=performance.now();
 function tick(now){
  const t=Math.max(0,Math.min(1,(now-start)/duration));
  state[key]=from+(to-from)*(.5-.5*cos(PI*t));
  if(t===1){state[key]=to;playing=false}
  draw();
  if(playing)frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}
function show(key,value){
 $(key).value=state[key];$(key+'Out').textContent=value;
}
function readout(p){
 let heading,body,hint='Drag the drawing to rotate it';
 const num=k=>fmt(k,3);
 switch(chapter){
  case 0:
   show('angle',Math.round(state.angle)+'°');
   $('animate').textContent=playing?'Pause':state.angle<1?'Twist':'Unwind';
   heading=state.angle<.001?'Identity · every point is home':'A smooth route back';
   body='A smooth, reversible map is a <b style="display:inline">diffeomorphism</b>. A gradual change through such maps is an <b style="display:inline">isotopy</b>. On S⁶ we can undo a map even when there is no such smooth route.';
   break;
  case 1:
   show('r',fmt(state.r));show('theta',state.theta+'°');show('beta',state.beta+'°');
   heading=`t = ${num(p.t)}　 |u| = ${num(norm(p.u))}　 |v| = ${num(state.r)}`;
   body='The sum of their squares is 1. Angle θ divides the remaining length between t and u. The faint sphere is a ruler of radius 1. Both arrows together with t describe just one point.';
   hint='Turquoise u   ·   Gold v   ·   Drag to rotate';break;
  case 2:{
   const f=state.progress;
   show('progress',Math.round(f*100)+'%');
   $('animate').textContent=playing?'Pause':f===1?'Replay':f===0?'Play turns':'Continue';
   $('undo').disabled=f<1;
   heading=f<.5?`1 · Find W by turning ${deg(state.theta*2*rad)}`:f===.5?'W is ready. The original pair is intact.':`2 · Rotate the pair by ${deg(tau*state.r)}`;
   body=f===1?'This frame is σ applied to your point. Dashed arrows mark where it began. Try Undo, or go back to change the input.':'The first angle is twice θ. The second is 360° × |v|. This movie computes one point. It does not give an isotopy of the whole sphere.';
   hint='Turquoise u   ·   Gold v   ·   Coral W';break;
  }
  case 3:{
   const {input,output}=approaches(state.epsilon,state.fraction);
   $('nearOut').textContent=fmt(state.epsilon,5);
   $('near').setAttribute('aria-valuetext','epsilon '+fmt(state.epsilon,5));
   for(const el of document.querySelectorAll('[data-part]'))el.setAttribute('aria-pressed',Number(el.dataset.part)===state.fraction);
   heading=`Input gap ${fmt(input,5)} · Output gap ${fmt(output,5)}`;
   body=state.fraction===.5?'The outputs approach opposite points. A continuous rule cannot do this at their shared limit. We’ve ruled out this particular shortcut. The proof that every smooth route fails is a deeper theorem.':'Now both gaps shrink toward zero. At full strength a complete turn around any axis leaves a vector unchanged in the limit.';
   hint='Gold A   ·   Turquoise B   ·   Gaps use all 7 coordinates';break;
  }
  case 4:{
   show('n',state.n);
   for(const el of document.querySelectorAll('[data-n]'))el.setAttribute('aria-pressed',Number(el.dataset.n)===state.n);
   const gap=distance(p,evaluate(p,state.n)),k=state.n%28;
   heading=`Class ${k} · Distance from start ${num(gap)}`;
   body=k?'This map is exotic. It has an inverse, but no smooth path to the identity through diffeomorphisms. The class comes from the classification theorem.':state.n?'An isotopy to the identity exists. That does not require every point to have returned. The arrows show the actual map, not the isotopy.':'Zero applications give the identity. Every point stays put. Try 28 applications of the same map.';
   hint='Ring · map class     /     Arrows · one point';break;
  }
  case 5:{
   show('join',Math.round(state.join*100)+'%');
   for(const el of document.querySelectorAll('[data-n]'))el.setAttribute('aria-pressed',Number(el.dataset.n)===state.n);
   $('animate').textContent=playing?'Pause':state.join>.999?'Separate':'Join';
   const k=state.n%28;
   heading=`${state.n} twist${state.n===1?'':'s'} · ${k?'Exotic':'Standard'} seven-sphere`;
   body='Any boundary matching extends continuously along radii, so the result has the topology of a sphere. '+(k?'For this class no smooth extension exists. The glued sphere has a different smooth structure.':'This boundary map is isotopic to the identity and the gluing gives the ordinary smooth sphere.');
   hint='Two disks · 2D analogy';break;
  }
 }
 $('hint').textContent=hint;
 const text=`<b>${heading}</b><p>${body}</p>`;
 if(lastFinding!==text){$('finding').innerHTML=text;lastFinding=text}
}
function resetView(){[pitch,yaw]=initialViews[chapter]}
function load(){
 const index=steps.findIndex(a=>a.hash===location.hash);

 if(location.hash==='#notes'&&$('title').textContent)return;
 stop();chapter=Math.max(0,index);resetView();
 steps.forEach((a,i)=>{if(i===chapter)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
 const [mode,title,body,next]=copy[chapter];
 if(chapter===2&&state.progress===1)state.progress=0;
 $('mode').textContent=mode;$('title').textContent=title;$('explain').innerHTML=body;
 $('counter').textContent=`Chapter ${chapter+1} / ${steps.length}`;
 $('prev').hidden=chapter===0;$('prev').href=steps[Math.max(0,chapter-1)].hash;
 $('prev').textContent='← Back';
 $('next').href=steps[(chapter+1)%steps.length].hash;
 $('next').textContent=next+' →';
 $('resetView').hidden=chapter===3||chapter===5;
 canvas.classList.toggle('flat',$('resetView').hidden);
 canvas.setAttribute('aria-label',mode+'. '+title);
 controls();draw();
}
$('resetView').onclick=()=>{resetView();draw()};
$('restart').onclick=()=>{
 stop();
 const keys=[['angle'],['theta','r','beta'],['progress'],['epsilon','fraction'],['n'],['join']][chapter];
 keys.forEach(key=>state[key]=defaults[key]);load();
};
canvas.onpointerdown=e=>{
 if($('resetView').hidden)return;
 canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,pitch,yaw};
};
canvas.onpointermove=e=>{
 if(!canvas.hasPointerCapture(e.pointerId))return;
 pitch=drag.pitch+(e.clientY-drag.y)*.01;
 yaw=drag.yaw+(e.clientX-drag.x)*.01;draw();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();draw()}});
document.addEventListener('keydown',e=>{
 if(e.target.closest('input,select,textarea,details')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 if(d&&steps[chapter+d]){e.preventDefault();location.hash=steps[chapter+d].hash}
});
window.addEventListener('hashchange',()=>{
 load();
 if(location.hash!=='#notes'){
  $('chapters').scrollIntoView({block:'start'});$('title').focus({preventScroll:true});
 }
});
load();new ResizeObserver(draw).observe(canvas);
