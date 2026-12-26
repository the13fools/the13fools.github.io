(function(){
'use strict';
const $=s=>document.getElementById(s),chart=$('chart'),surface=$('surface');
const cam=Draw.camera(surface,'model'),tau=2*Math.PI;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const xy=ATLAS_DATA.xy.map(v=>v.map(x=>x/1e8));
const triangle=[1224,450,1195].map(i=>xy[i]),center=[.351329243,.157240187];
const fine=[[.2651,.1011],[.2921,.0741],[.4232,.2001],[.3962,.2271]];
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const diff=(a,b)=>a.map((v,i)=>v-b[i]);
const distance=(a,b)=>Math.hypot(...diff(a,b));
const angle=(a,b)=>Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);
const label=p=>p.map(x=>x.toFixed(view.r<.01?5:3)).join(', ');
const circle=(x,y,r,n=48)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(tau*i/n),y+r*Math.sin(tau*i/n)]);
const I=[1,0,0,1],neg=[-1,0,0,-1],home=[0,0];
let mode,route,progress=0,frame=0,last=0,view,draw=null,pen=null,hover=null;
let current=-1,section=null,chain=null,shape=false;
const modelCam=Draw.camera(surface,'model');
const activeCam=()=>shape?modelCam:cam;
function stop(){
  cancelAnimationFrame(frame);frame=0;last=0;
  $('play').textContent=progress===1?'↻ Replay':'▶ Play';
}
function cameraReset(){
  cam.reset();modelCam.reset();
  cam.yaw=mode==='half'?-.38:2.09;cam.tilt=mode==='half'?.72:.45;
}
function movie(points){
  const pivot=mode==='half'?home:center;
  let length=0,theta=Math.atan2(points[0][1],points[0][0]),turn=0;
  const legs=[];
  for(const [i,a] of points.entries()){
    const b=points[(i+1)%points.length],d=distance(a,b);
    if(d<1e-10)continue;
    legs.push({a,b,d,start:length,theta});
    length+=d;
    theta+=angle(a,b);turn+=angle(diff(a,pivot),diff(b,pivot));
    if(mode==='half'){
      const [x,y]=diff(b,a),t=clamp(-(a[0]*x+a[1]*y)/(d*d),0,1);
      if(Math.hypot(...lerp(a,b,t))<.007||Math.hypot(...a)>.992)throw Error('Stay clear of the central point and just inside the circle.');
    }else if(Math.hypot(...a)>.80)throw Error('Keep the loop inside the atlas disk.');
  }
  if(legs.length<3)throw Error('Choose at least three different corners.');
  const w=Math.round(turn/tau);
  if(mode==='half')return {legs,points,length,w,M:w%2?neg:I};
  let cuts=0,changes=0,t,regular=true,single=true;
  for(const leg of legs){
    const {a,b}=leg;
    // A path running through a vertex image needs a different local test.
    if(xy.some(p=>Math.abs(distance(a,p)+distance(p,b)-leg.d)<1e-14))
      throw Error('The loop grazes a mesh vertex. Move the last corner a little.');
    const r=Atlas.line(a,b),s=r.sliceAt(0);
    if(s.comps.length!==1||r.events.some(e=>e.after.length!==1))single=false;
    leg.g=s.comps[0].g;
    cuts+=r.edges.length;changes+=r.events.length;
    if(r.events.length||s.comps.length!==1||s.comps[0].g!==1)regular=false;
    leg.events=r.events.map(e=>leg.start-leg.d*e.xc/r.step);
    if(regular){
      leg.input=t?.dest;
      t=Transport.carry(r,leg.input);

    }
  }
  return {points,length,legs,w,cuts,changes,M:regular?t.M:null,single};
}
function status(){
  const {w,M,cuts,changes}=route,half=mode==='half',minus=M&&M.every((x,i)=>x===neg[i]);
  const identity=M&&M.every((x,i)=>x===I[i]);
  $('shape').hidden=half||!changes||!route.single;
  const ticks=$('ticks');
  ticks.replaceChildren();
  for(const step of route.legs)for(const s of step.events||[]){
    const tick=document.createElement('i');
    tick.style.left=(100*s/route.length)+'%';ticks.append(tick);
  }
  $('badge').textContent=half?'Winding '+(w>0?'+':'')+w:M?'Regular torus loop':changes?'Crosses critical values':'Different surface';
  $('headline').textContent=!M?(changes?'The surface changes':'No torus basis'):minus?'Both arrows reverse':identity?'Both windings return':'The windings change';
  $('explain').textContent=!M?(changes?
    'At a red crossing the cut changes type. Play the slices, but there is no single torus to carry around the loop.':
    'This tool tracks two winding directions on a single torus. Try a loop just outside the island.'):
    half?(minus?'The torus turns through an odd number of half-turns. The same two circles come back with opposite orientations.':
      w?'An even number of half-turns brings the arrows back to their starting directions.':
        'The loop has zero net winding around the center. The torus unwinds on the way back.'):
    identity?'The curves may use different mesh edges at the end. Their winding numbers in the starting basis are unchanged.':'Read the two columns in the original basis to see how each transported curve winds.';
  $('matrixBlock').hidden=!M;
  if(M){
    Array.from($('matrix').children).forEach((b,i)=>b.textContent=String(M[i]||0).replace('-','−'));
    function sum(a,b){
      const term=(m,s)=>m?(m<0?'−':'+')+(Math.abs(m)===1?'':Math.abs(m))+s:'';
      return (term(a,'A')+term(b,'B')).replace(/^\+/,'');
    }
    $('columns').children[0].textContent='A → '+sum(M[0],M[2]);
    $('columns').children[1].textContent='B → '+sum(M[1],M[3]);
  }
  $('read').textContent=half?'Return after '+(180*w)+'° of turning':cuts.toLocaleString('en-US')+' mesh crossings · '+changes+' topology changes';
  $('hint').textContent=half?'Follow the two arrowheads and the white bead. The circle and its center are critical.':
    'Red traces critical mesh edges. Zoom at the cursor with the wheel. Curves are shown through the mesh.';
  $('note').textContent=half?'Draw inside the red circle. Try going twice around the center.':'Trace a loop without snapping to dots. The narrow red island encloses a two-handled surface.';
}
function load(points,autoplay){
  let next;
  try{next=movie(points)}catch(e){
    $('note').textContent=e.message.startsWith('Could not')||e.message.startsWith('Missing')?
      'This stroke is too close to a singular cut. Move a corner and retry.':e.message;
    return false;
  }
  shape=false;route=next;current=-1;section=null;chain=null;
  progress=0;stop();editor(null);status();render();
  if(autoplay)play();
  return true;
}
function share(option=''){
  const url=new URL(location.href);url.search='?map='+mode+option;url.hash='';
  history.replaceState(null,'',url);
}
function preset(n,autoplay=true){
  let path;
  if(mode==='half')path=n?circle(0,0,.60):circle(.45,0,.31);
  else path=n?fine:circle(.350,.185,.009,10);
  return load(n===2?[...path,...path]:path,autoplay);
}
function choose(type,autoplay=false,all=false){
  stop();mode=type;
  const half=type==='half';
  view=half?{x:0,y:0,r:1.09}:all?{x:0,y:0,r:.855}:{x:.343,y:.15,r:.116};
  cameraReset();
  for(const el of document.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',el.dataset.mode===type);
  $('where').textContent=half?'A new map inside a coordinate ball':'The original mesh · Xₗ filling';
  $('mainTitle').textContent=half?'One lap, two reversals':'Around the critical values';
  $('cross').hidden=half;
  $('zoom').hidden=half;$('zero').textContent=half?'Off center':'Miss island';
  $('surfaceTitle').textContent=half?'Carried torus':'Mesh cut';
  $('one').textContent=half?'One lap':'Island loop';
  preset(1,autoplay);
}
function canvas(el){
  const dpr=Math.min(2.5,Math.max(1.5,devicePixelRatio)),W=el.clientWidth,H=el.clientHeight;
  if(el.width!==Math.round(W*dpr)||el.height!==Math.round(H*dpr)){
    el.width=Math.round(W*dpr);el.height=Math.round(H*dpr);
  }
  const c=el.getContext('2d');
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);c.lineJoin=c.lineCap='round';
  return {c,W,H};
}
function stroke(c,points,color,w,closed=false,fill=null){
  if(!points.length)return;
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  if(closed)c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}
  c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function drawChart(){
  const {c,W,H}=canvas(chart),scale=Math.min(W,H)/2/view.r;
  const at=p=>[W/2+(p[0]-view.x)*scale,H/2-(p[1]-view.y)*scale];
  const half=mode==='half',radius=half?1:.8;
  c.save();c.beginPath();c.arc(...at(home),scale*radius,0,tau);c.fillStyle='#fffef7';c.fill();
  c.lineWidth=half?2.5:1;c.strokeStyle=half?'#ba4928':'#9fb6ac';c.stroke();c.clip();
  const ruler=half ? .25 : view.r<.08 ? .013 : .13;
  for(let i=-Math.ceil(1/ruler);i<=1/ruler;i++){
    const q=i*ruler;
    stroke(c,[at([-1,q]),at([1,q])],i?'#e1e9e3':'#bbd0c6',1);
    stroke(c,[at([q,-1]),at([q,1])],i?'#e1e9e3':'#bbd0c6',1);
  }
  if(half){
    dot(c,...at(home),9,'#eeb39d75');dot(c,...at(home),4.4,'#ba4523');
  }else{
    for(const [x,y] of Atlas.dots)dot(c,...at([x*.13,y*.13]),view.r<.3?3:1.7,'#9cb4ad');
    for(const [a,b] of CRITICAL)stroke(c,[at(xy[a]),at(xy[b])],'#bc442acc',view.r>.5?1.15:1.72);
    for(const p of triangle)dot(c,...at(p),view.r<.4?3.2:1.9,'#b53517');
    if(view.r>.4){
      c.beginPath();c.arc(...at(center),.12*scale,0,tau);c.strokeStyle='#183638';c.setLineDash([3,3]);c.stroke();c.setLineDash([]);
    }
  }
  const path=(draw||route.points).map(at);
  if(draw&&path.length>2){c.setLineDash([4,5]);stroke(c,[path.at(-1),path[0]],'#197a7088',2);c.setLineDash([])}
  if(path.length){
    stroke(c,path,'#fffdf3',5,!draw);stroke(c,path,'#006f6b',2.7,!draw);
    if(draw)for(const p of path)dot(c,...p,2.8,'#026c69');
    dot(c,...path[0],4.6,'#123337');dot(c,...path[0],2.5,'#fff');
  }
  if(!draw&&section){
    const pin=at(section.pos);
    const arc=route.points.slice(0,current+1).map(at);
    stroke(c,[...arc,pin],'#163c50',3.2);
    dot(c,...pin,7.6,'#112d36');dot(c,...pin,5.2,'#ffca53');
  }
  c.restore();
  $('loc').textContent=hover?label(hover):draw?draw.length+' points':section?label(section.pos):'';
}
function detail(){
  const {c,W,H}=canvas($('detail'));
  const [p,q,t]=triangle,[x,y]=diff(t,p),d=Math.hypot(x,y),k=W*.82/d;
  const ps=triangle.map(v=>{
    const [a,b]=diff(v,p);
    return [.09*W+k*(x*a+y*b)/d,.64*H-100*k*(x*b-y*a)/d];
  });
  stroke(c,ps,'#bb4023',2,true,'#e7a07255');for(const v of ps)dot(c,...v,3.5,'#b63b1e');
  c.textAlign='center';c.fillStyle='#91412b';c.font='bold '+clamp(W*.023,11,16)+'px system-ui';
  c.fillText('2 handles',.62*W,H*.53);c.fillStyle='#376662';c.fillText('1 handle',.47*W,H*.84);
}
// Angle in the base is lifted continuously along the polygon. Physical
// coordinates in this frame are (s,y,z), with no change of frame at the seam.
function markedTorus(a,radius,moving){
  const co=Math.cos(a),si=Math.sin(a),r=cam.begin(moving,[3.96,3.99],[0,0,0]);
  const point=(u,v)=>{
    const t=1+radius*Math.cos(v),y=t*Math.sin(u),z=radius*Math.sin(v);
    return r.vertex(t*Math.cos(u),co*y-si*z,si*y+co*z);
  };
  const N=moving?76:132,H=N/2;
  let row;
  for(let i=0;i<=N;i++){
    const u=i*tau/N,next=[];
    for(let j=0;j<=H;j++){
      const v=j*tau/H,x=Math.cos(u)*Math.cos(v),y=Math.sin(u)*Math.cos(v),z=Math.sin(v);
      const q=[point(u,v),r.shade(x,co*y-si*z,si*y+co*z,[231,172,79],1)];
      next.push(q);
      if(i*j){
        const b=row[j-1],c=row[j],d=next[j-1];
        r.triangle(b[0],c[0],d[0],b[1],c[1],d[1]);
        r.triangle(c[0],q[0],d[0],c[1],q[1],d[1]);
      }
    }
    row=next;
  }
  r.finish();
  const ctx=surface.getContext('2d'),scale=surface.width/surface.clientWidth;
  ctx.save();ctx.scale(scale,scale);
  function screen(v){return [v[0]/scale,v[1]/scale]}
  const bead=screen(point(Math.PI/2,0));
  for(let k=0;k<2;k++){
    const f=t=>k?point(0,t):point(t,0);
    const lines=[];
    for(let i=0;i<300;i++)lines.push([f(i*tau/300),f((i+1)*tau/300)]);
    ctx.restore();r.ink(lines,k,true);ctx.save();ctx.scale(scale,scale);
    // Fixed, oriented arrows attached to the two circles. Draw them even
    // when the strand passes behind the torus.
    for(const t of k?[Math.PI/2,3*Math.PI/2]:[Math.PI,Math.PI*.29,Math.PI*1.71]){
      const p=screen(f(t)),[dx,dy]=diff(screen(f(t+.08)),screen(f(t-.08)));
      ctx.save();ctx.translate(...p);ctx.rotate(Math.atan2(dy,dx));
      const w=surface.clientWidth<270?5:8;
      stroke(ctx,[[w,0],[-w*.83,-.76*w],[-w*.55,0],[-w*.83,.76*w]],'#142c34',1.6,true,k?'#39f3df':'#ff765e');
      ctx.restore();
    }
  }
  dot(ctx,...bead,6,'#19323c');dot(ctx,...bead,4,'#fff');
  ctx.restore();
}
function render(moving=false){
  const s=progress*route.length;
  let i=route.legs.findIndex(l=>l.start+l.d>=s-1e-12);
  if(i<0)i=route.legs.length-1;
  const leg=route.legs[i],u=clamp((s-leg.start)/leg.d,0,1);
  if(i!==current){
    current=i;section={};
    if(mode==='atlas'){
      section.r=Atlas.line(leg.a,leg.b);
      if(route.M)chain=Transport.carry(section.r,leg.input);
    }
  }
  const p=section.pos=lerp(leg.a,leg.b,u);
  if(mode==='half'){
    const theta=leg.theta+angle(leg.a,p),d=-Math.log(Math.hypot(...p));
    markedTorus(theta/2,.8*Math.sqrt(d/(1+d)),moving);
    const delta=theta-route.legs[0].theta;
    $('frame').textContent='Turn '+Math.round(delta*90/Math.PI)+'°';
  }else{
    const r=section.r,cut=r.sliceAt(-u*r.step);
    const groups=cut.comps.map((_,i)=>({slot:(i+3)%4}));
    $('surfaceTitle').textContent=shape?'Smooth model':'Mesh cut';
    $('shape').textContent=shape?'Mesh':'Shape';
    if(shape)Draw.model(modelCam,r.toTime(-u*r.step),moving,{startGenus:leg.g,events:r.events,end:r.end,branches:[]});
    else Draw.mesh(cam,cut,null,false,moving,true,groups,route.M?chain.at(cut):null,[true,true]);
    const n=cut.comps.length,g=cut.comps.reduce((v,c)=>v+c.g,0);
    $('frame').textContent=(n>1?n+' pieces · ':'')+g+' handle'+(g===1?'':'s');
    if(route.changes){
      $('headline').textContent=g===1?'One handle':g+' handles';
      $('read').textContent=route.legs.reduce((q,e)=>q+e.events.filter(x=>x<=s).length,0)+' of '+route.changes+' changes crossed';
    }
  }
  $('pct').textContent=Math.round(progress*100)+'%';
  $('time').value=Math.round(progress*10000);
  $('play').textContent=frame?'Ⅱ Pause':progress===1?'↻ Replay':'▶ Play';
  drawChart();
}
function tick(now){
  if(!last)last=now;
  const duration=mode==='half'?Math.max(10,9*Math.abs(route.w)):clamp(route.length*22,10,30);
  progress=Math.min(1,progress+Math.min(.12,(now-last)/1000)/duration);
  last=now;
  if(progress===1)stop();
  render(!!frame);
  if(frame)frame=requestAnimationFrame(tick);
}
function play(){
  if(frame){stop();render();return}
  if(progress===1)progress=0;
  frame=requestAnimationFrame(tick);render(true);
}
function seek(t){stop();progress=t;render()}
function cross(){
  view={x:center[0]-.00011,y:center[1]-.00011,r:.00092};
  const pts=[[2,-2],[0,0],[-2,2],[-3,1],[-1,-1],[1,-3]].map(p=>p.map((x,i)=>center[i]+x*.00022));
  load(pts,true);shape=true;render();
  $('note').textContent='A close-up through the narrow triangle. Each red tick marks a change in the number of handles.';
}
$('cross').onclick=()=>{cross();share('&view=cross')};
function editor(path){
  draw=path;
  $('edit').hidden=$('choices').hidden=!!draw;
  $('pen').hidden=!draw;
  for(const id of ['time','play','start','end'])$(id).disabled=!!draw;
  if(draw){
    stop();
    $('undo').disabled=$('clear').disabled=!draw.length;
    $('finish').disabled=draw.length<3;
    $('note').textContent='Tap corners or drag. The dashed line closes your loop.';
    $('badge').textContent='Previous loop · editing';
  }else if(route)status();
  drawChart();
}
function pointer(e){
  const box=chart.getBoundingClientRect(),q=2*view.r/Math.min(box.width,box.height);
  return [view.x+(e.clientX-box.left-box.width*.5)*q,view.y-(e.clientY-box.top-box.height*.5)*q];
}
function append(p,drag){
  if(Math.hypot(...p)>(mode==='half' ? .991 : .80))return;
  if(draw.length&&distance(draw.at(-1),p)<view.r*(drag ? .135 : .005))return;
  if(draw.length>=80){$('note').textContent='Close this loop or undo a few points to keep drawing.';return}
  draw.push(p);editor(draw);
}
function zoom(factor,anchor=[view.x,view.y]){
  if(mode!=='atlas')return;
  const r=clamp(view.r*factor,.0009,.855),p=lerp(anchor,[view.x,view.y],r/view.r);
  view={x:r===.855?0:p[0],y:r===.855?0:p[1],r};drawChart();
}
chart.onwheel=e=>{
  if(mode==='atlas'){e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.002,-.45,.45)),pointer(e))}
};
chart.onpointerdown=e=>{
  if(e.button||pen!==null)return;
  chart.setPointerCapture(e.pointerId);pen=e.pointerId;
  if(!draw)editor([]);
  append(pointer(e),false);
};
chart.onpointermove=e=>{
  hover=pointer(e);
  if(e.pointerId===pen&&draw)append(hover,true);
  else $('loc').textContent=label(hover);
};
chart.onpointerup=chart.onlostpointercapture=()=>{pen=null;hover=null;drawChart()};
chart.onpointerleave=()=>{hover=null;drawChart()};
$('in').onclick=()=>zoom(.58);$('out').onclick=()=>zoom(1/.58);
$('all').onclick=()=>{view={x:0,y:0,r:.855};drawChart()};
$('island').onclick=()=>{view={x:.343,y:.15,r:.116};drawChart()};
$('edit').onclick=()=>editor([]);
$('undo').onclick=()=>{draw.pop();editor(draw)};
$('clear').onclick=()=>editor([]);
$('cancel').onclick=()=>editor(null);
$('finish').onclick=()=>{
  if(draw.length<3)return;
  const points=draw.slice();
  if(points.length>3&&distance(points[0],points.at(-1))<view.r*.045)points.pop();
  if(load(points,true))share('&path='+points.map(p=>p.map(x=>Number(x.toFixed(10))).join(',')).join('_'));
};
$('play').onclick=play;
$('start').onclick=()=>seek(0);$('end').onclick=()=>seek(1);
$('time').oninput=e=>seek(+e.target.value/10000);
for(const [i,id] of ['zero','one','two'].entries())$(id).onclick=()=>{
  if(mode==='atlas'&&view.r<.85)$('island').click();
  preset(i);share('&laps='+i);
};
let drag=null;
surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);drag=e};
surface.onpointermove=e=>{
  if(!drag)return;
  activeCam().yaw+=(e.clientX-drag.clientX)*.012;activeCam().tilt+=(e.clientY-drag.clientY)*.012;
  drag=e;render(true);
};
surface.onlostpointercapture=()=>{drag=null;render()};
surface.onwheel=e=>{e.preventDefault();activeCam().zoom=clamp(activeCam().zoom*Math.exp(-e.deltaY*.001),.45,5);render()};
surface.onkeydown=e=>{
  const k=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home'].indexOf(e.key);
  if(k<0)return;
  e.preventDefault();if(k===4)cameraReset();else activeCam()[k%2?'tilt':'yaw']+=k<2 ? .18 : -.18;render();
};
$('shape').onclick=()=>{shape=!shape;render()};
$('camera').onclick=()=>{cameraReset();render()};
for(const b of document.querySelectorAll('[data-mode],[data-run]'))b.onclick=()=>{
  const raw=b.dataset.mode||b.dataset.run,type=raw==='cross'?'atlas':raw;
  choose(type,!!b.dataset.run);
  if(raw==='cross')cross();
  share(raw==='cross'?'&view=cross':'');
  if(b.dataset.run)$('lab').scrollIntoView();
};
const params=new URLSearchParams(location.search);
choose(params.get('map')==='atlas'?'atlas':'half',false,params.get('view')==='all');
if(mode==='atlas'&&params.get('view')==='cross'){cross();seek(0)}
else if(params.has('path')){
  const pts=params.get('path').split('_').map(s=>s.split(',').map(Number));
  if(pts.length>=3&&pts.length<=80&&pts.every(p=>p.length===2&&p.every(Number.isFinite))&&load(pts,false)&&mode==='atlas'){
    const ranges=[0,1].map(i=>[Math.min(...pts.map(p=>p[i])),Math.max(...pts.map(p=>p[i]))]);
    const [x,y]=ranges.map(([a,b])=>(a+b)/2);
    view={x,y,r:clamp(Math.max(...ranges.map(([a,b])=>b-a))*.68,.0009,.855)};
    drawChart();
  }
}else if(['0','2'].includes(params.get('laps')))preset(Number(params.get('laps')),false);
new ResizeObserver(()=>{render();detail()}).observe($('lab'));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&frame)stop()});
})();
