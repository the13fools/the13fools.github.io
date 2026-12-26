(function(){
'use strict';
const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s));
const {position,makeSide}=Paired;
const {presets,names}=Closed;
const tau=2*Math.PI;
const screens=all('#screens article').map((a,i)=>{
  a.append($('screen').content.cloneNode(true));
  const get=s=>a.querySelector('.'+s),canvas=get('shape');
  const cams=['model','mesh'].map(kind=>Draw.camera(canvas,kind));
  return {get,cams,canvas,map:get('map').querySelector('canvas')};
});
let path,plans,key,view='shape',backwards=false,progress=0,full=false,focus,playing=false;
let panning=false,zoomed=false,draft=null,dragging=false,job=0,pending=false,last,raf,custom=false;
function fail(e){
  pause();$('error').textContent=e.message;$('error').hidden=false;
}
function frame(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  }
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
  return {c,w,h};
}
function dot(c,p,r,fill,edge,weight=1.6){
  c.beginPath();c.arc(...p,r,0,tau);
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke()}
}
function line(c,pts,ink,width=1){
  if(pts.length<2)return;
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  c.strokeStyle=ink;c.lineWidth=width;c.stroke();
}
function lens(canvas){
  const {x,y,r}=full?{x:0,y:0,r:1.035}:focus;
  const w=canvas.clientWidth,h=canvas.clientHeight,s=Math.min(w,h)/(2*r);
  return {r,s,at:([a,b])=>[w/2+(a-x)*s,h/2-(b-y)*s],
    point:(a,b)=>[x+(a-w/2)/s,y-(b-h/2)/s]};
}
// Cache the projected singular edges while moving the dot.
function atlas(i,pos){
  const screen=screens[i],{map}=screen,{c,w,h}=frame(map);
  const {r,s,at}=lens(map),e=plans[i].side;
  const sig=[w,h,full,focus.x,focus.y,focus.r,e.name].join();
  if(sig!==screen.sig){
    const back=document.createElement('canvas');back.width=map.width;back.height=map.height;
    const ctx=back.getContext('2d');
    ctx.scale(map.width/w,map.height/h);ctx.fillStyle='#e1ebe6';ctx.fillRect(0,0,w,h);
    const [l,t]=at([-1,1]);
    ctx.beginPath();ctx.rect(l,t,2*s,2*s);ctx.clip();ctx.fillStyle='#fcfbf3';ctx.fillRect(0,0,w,h);
    const g=10**Math.floor(Math.log10(r*.7)),grid=g*s<20?5*g*s:g*s;
    for(let x=l%grid;x<w;x+=grid)line(ctx,[[x,0],[x,h]],'#dae5df');
    for(let y=t%grid;y<h;y+=grid)line(ctx,[[0,y],[w,y]],'#dae5df');
    ctx.strokeStyle='#c74e39';ctx.lineWidth=r>.5 ? .45 : 1.65;
    ctx.globalAlpha=r>.5 ? .27 : .9;
    ctx.beginPath();
    for(const [a,b] of e.d.critical){
      const A=at(e.xy[a]),B=at(e.xy[b]);
      if(Math.min(A[0],B[0])>w||Math.max(A[0],B[0])<0||Math.min(A[1],B[1])>h||Math.max(A[1],B[1])<0)continue;
      ctx.moveTo(...A);ctx.lineTo(...B);
    }
    ctx.stroke();screen.background=back;screen.sig=sig;
  }
  c.drawImage(screen.background,0,0,w,h);
  const pts=(draft||path.points).map(at);
  if(!pts.length)return;
  if(draft){
    if(pts.length>2){c.setLineDash([4,4]);line(c,[pts.at(-1),pts[0]],'#006a69',2);c.setLineDash([])}
    line(c,pts,'#006a69',2.6);
    for(const p of pts)dot(c,p,3,'#006a69','#fff',1);
  }else{
    const closed=[...pts,pts[0]];
    line(c,closed,'#ffffffed',5.3);line(c,closed,'#007471',2.65);
    const [a,b]=pts;
    if(path.length*s>120){
      const t=Math.atan2(b[1]-a[1],b[0]-a[0]);
      c.save();c.translate(...a);c.rotate(t);line(c,[[4,-4],[11,0],[4,4]],'#00615f',2.4);c.restore();
    }
    if(plans[i].events.length<30)for(const e of plans[i].events)
      dot(c,at(position(path,e.x).p),4,'#c54532','white');
  }
  dot(c,pts[0],4,'white','#005654',2);
  if(!draft)dot(c,at(pos.p),7,'#ffbc47','#102c39',2.2);
}
function disk(i,x){
  const {c,w,h}=frame(screens[i].disk),n=i?3:1,r=Math.min(w*.47,(h-51)*.48);
  const at=([a,b])=>[w/2+r*a,h/2-r*b];
  dot(c,at([0,0]),r,'#133a48','#8bbbbd',1.5);
  line(c,[at([-1,0]),at([1,0])],'#42717b');
  line(c,[at([0,-1]),at([0,1])],'#42717b');
  dot(c,at([0,0]),2,i?'#fb836a':'#92b6bb');
  const start=marks(path,0,n),current=marks(path,x,n);
  const steps=Math.ceil(x*110);
  const trail=Array.from({length:steps+1},(_,j)=>marks(path,x*j/Math.max(1,steps),n));
  for(let k=0;k<n;k++){
    const p=at(start[k]),q=at(current[k]),color=colors[k];
    c.globalAlpha=.57;line(c,trail.map(t=>at(t[k])),color,2.7);c.globalAlpha=1;
    dot(c,p,13,null,color,2);
    dot(c,q,9.5,color,'#102c39');
    c.fillStyle='#122f36';c.font='bold 12px system-ui';c.fillText(k+1,...q);
  }
}
function surfaceName(comps){
  const g=comps.map(c=>c.g).sort((a,b)=>b-a);
  const name=n=>n===0?'Sphere':n===1?'Torus':n+' handles';
  if(!g.length)return 'Empty cut';
  if(g.length===1)return name(g[0]);
  if(g.length===2&&g[0]===1&&!g[1])return 'Torus + sphere';
  return g.length+' pieces · genus '+g.reduce((a,b)=>a+b,0);
}
// A triangular change of the three drawing axes evens out extremely thin
// spectral projections. One transform for both panels in the shared chart.
function bounds(cuts){
  const axes=['vx','vy','vz'],n=cuts.reduce((k,s)=>k+s.cut.totalV,0);
  if(!n)return null;
  const coords=axes.map(k=>cuts.flatMap(s=>s.cut[k]));
  const dot=(x,y)=>x.reduce((v,w,i)=>v+w*y[i],0);
  const origin=[];
  let width=.001;
  for(const [i,u] of coords.entries()){
    const mean=u.reduce((a,b)=>a+b,0)/n;
    for(let j=0;j<n;j++)u[j]-=mean;
    for(let k=0;k<i;k++){
      const v=coords[k],c=dot(u,v)/(dot(v,v)||1);
      for(let j=0;j<n;j++)u[j]-=c*v[j];
    }
    const sigma=Math.sqrt(dot(u,u)/n+1e-16);
    let a=Infinity,b=-Infinity;
    for(let j=0;j<n;j++){u[j]/=sigma;a=Math.min(a,u[j]);b=Math.max(b,u[j])}
    width=Math.max(width,b-a);origin.push((b+a)/2);
  }
  let index=0;
  for(const s of cuts){
    s.coords=coords.map(q=>q.slice(index,index+s.cut.totalV));
    index+=s.cut.totalV;
  }
  return {width,origin};
}
function mesh(cam,s,moving,volume,gap){
  const {cut,seam,outer}=s,{polyVerts}=cut,[vx,vy,vz]=s.coords;
  const {width,origin}=volume;
  const r=cam.begin(moving,[width*(1.32+gap),width*1.52],origin);
  const verts=[-1,1].map(sign=>vx.map((x,i)=>{
    const p=r.vertex(x,vy[i],vz[i]);p[0]+=sign*width*gap*r.scale*.5;return p;
  }));
  for(const [i,f] of polyVerts.entries()){
    const points=verts[+!outer[i]],a=points[f[0]],b=points[f[1]],c=points[f[2]];
    const rgb=key==='common'&&outer[i]?[61,202,187]:[244,174,73];
    const bx=(b[0]-a[0])/r.scale,by=(a[1]-b[1])/r.scale,bz=b[2]-a[2];
    const cx=(c[0]-a[0])/r.scale,cy=(a[1]-c[1])/r.scale,cz=c[2]-a[2];
    const l=r.lit(by*cz-bz*cy,bz*cx-bx*cz,bx*cy-by*cx,rgb,1);
    for(let j=2;j<f.length;j++)r.triangle(a,points[f[j-1]],points[f[j]],l,l,l,2|(j===2?1:0)|(j===f.length-1?4:0));
  }
  r.finish();
  if(key==='common')for(const points of verts.slice(0,gap?2:1))r.ink(seam.map(([a,b])=>[points[a],points[b]]),3,true);
}
function shape(cam,s,plan,gap,moving){
  let time=0;
  const g=s.cut.comps[0].g;
  const config={events:[],branches:[],end:1,startGenus:g};
  if(key==='common')config.cap={gap};
  const e=plan.events.find(e=>Math.abs(e.x-progress)<e.radius);
  if(e&&e.before.length===1&&e.after.length===1){
    time=1+(progress-e.x)*.5/e.radius;
    config.end=2;config.startGenus=e.before[0].g;
    config.events=[{before:e.before,after:e.after,index:1}];
  }
  cam.zoom=1.31-gap*.21;
  Draw.model(cam,time,moving,config);
}
function status(plan){
  if(!plan.matrix)return 'Undefined · '+plan.events.length+(plan.events.length===1?' crossing':' crossings');
  if(plan.matrix.length===0)return plan.empty?'Empty fiber':'Rank zero';
  const n=Math.sqrt(plan.matrix.length);
  return (plan.matrix.every((v,j)=>v===+(j%(n+1)===0))?'Identity':'Changed')+' · rank '+n;
}
function ledger(samples){
  if(!$('ledger').open)return;
  $('math').replaceChildren();
  for(const [i,s] of samples.entries()){
    const p=plans[i],M=p.matrix,n=Math.sqrt(M?.length||0),cut=s.cut;
    const cell=document.createElement('div');
    const title=i&&key!=='control'?'X<sub>L</sub>':'Standard S⁴';
    cell.innerHTML='<h3>'+title+'</h3><p>χ = V − E + F = '+cut.totalV+' − '+cut.totalE+' + '+cut.totalF+' = <b>'+cut.totalChi+'</b></p>';
    if(key==='common'){
      const [e,f]=s.chart;
      cell.innerHTML+='<p>χ(exterior) = '+e.chi+' &nbsp; · &nbsp; χ(filling) = '+f.chi+'<br>'+s.rims+' seam '+(s.rims===1?'circle':'circles')+' · '+s.seam.length+' seam edges</p>';
    }
    cell.innerHTML+='<p>'+status(p)+'. '+(M?'Transport across '+p.crossings+' regular edge crossings.':'The topology can change here. A single return matrix would require a regular family throughout.')+'</p>';
    if(n){
      const pre=document.createElement('pre');
      pre.textContent=Array.from({length:n},(_,j)=>M.slice(n*j,n*(j+1)).map(v=>String(v).padStart(4)).join('')).join('\n');
      cell.append(pre);
    }
    if(p.events.length<25)for(const e of p.events){
      const b=document.createElement('button');b.textContent=(100*e.x).toFixed(1)+'%';
      b.onclick=()=>seek(Math.min(1,e.x+.00001));cell.append(b);
    }
    $('math').append(cell);
  }
}
let samples;
function paint(){
  if(!path||pending)return;
  try{
    const pos=position(path,progress),moving=playing||dragging;
    $('time').value=Math.round(progress*10000);$('percent').textContent=Math.round(progress*100)+'%';
    $('coords').textContent='('+pos.p.map(v=>v.toFixed(5)).join(', ')+')';
    $('play').textContent=playing?'Pause':progress===1?'Replay':'Play';
    samples=plans.map(plan=>Closed.model(plan.sample(pos)));
    const shared=key==='common';
    const fig=view==='shape'&&samples.every(s=>s.cut.comps.length===1&&s.cut.comps[0].g<=5&&(!shared||s.disk&&s.cut.comps[0].g<=1));
    const gap=shared?+$('lift').value/100:0;
    $('liftLabel').textContent=samples.every(s=>s.disk)?'Lift the disk':'Separate pieces';
    const volume=!fig&&shared?bounds(samples):null;
    for(const [i,s] of samples.entries()){
      const {get,cams,canvas}=screens[i],{cut}=s;
      atlas(i,pos);
      if(!cut.totalF)canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
      else if(fig)shape(cams[0],s,plans[i],gap,moving);
      else mesh(cams[1],s,moving,volume||bounds([s]),gap);
      get('caption').textContent=surfaceName(cut.comps);
      get('number').textContent=(fig?'Shape':'Mesh')+' · χ = '+cut.totalChi;
      get('pieces').innerHTML=shared?'<span class="sea">'+s.chart[0].f+' exterior</span> + <span class="sun">'+s.chart[1].f+' filling</span>':cut.totalF+' polygons';
    }
    ledger(samples);
  }catch(e){fail(e)}
}
function resetCamera(){
  for(const {cams} of screens){
    cams.forEach(cam=>cam.reset());cams[0].tilt=.53;cams[0].yaw=-.17;
  }
}
function pause(){playing=false;cancelAnimationFrame(raf);$('play').textContent=progress===1?'Replay':'Play'}
function seek(x){pause();progress=x;paint()}
function tick(now){
  if(!playing)return;
  progress=Math.min(1,progress+Math.min(150,now-last)/11500);
  last=now;if(progress>=1)pause();
  paint();if(playing)raf=requestAnimationFrame(tick);
}
function play(){
  if(playing){pause();paint();return}
  if(progress>=1)progress=0;
  playing=true;last=performance.now();raf=requestAnimationFrame(tick);
}
function describe(){
  const shared=key==='common',control=key==='control';
  $('guideLink').href=shared?'../../#slices':'../../#test';
  $('guideLink').textContent=shared?'← Guide · The slices':'← Guide · The test';
  $('side1').innerHTML=control?'Standard S⁴':'X<sub>L</sub>';
  $('tag0').textContent=shared?'139,454 cells':'Modes 1 + 2';
  $('tag1').textContent=shared?'154,260 cells':control?'Modes 4 + 5':'Modes 1 + 2';
  $('liftBox').hidden=!shared;$('steps').hidden=!shared||custom;
  $('legend').innerHTML=shared?'<b class="sea">● Exterior</b> &nbsp; <b class="sun">● Filling</b> &nbsp; · &nbsp; Drag either surface to rotate':'Unmarked · drag either surface to rotate';
  const ticks=$('ticks');ticks.replaceChildren();
  for(const [i,plan] of plans.entries()){
    screens[i].get('return').textContent=status(plan);
    const bins=new Set();
    for(const e of plan.events){
      const bin=Math.round(e.x*1000);if(bins.has(bin))continue;
      bins.add(bin);
      const marker=document.createElement('i');
      if(i)marker.className='right';marker.style.left=e.x*100+'%';ticks.append(marker);
    }
  }
  $('topic').textContent=shared?'01 / The common exterior':control?'03 / Control experiment':'02 / No torus labels';
  const changes=plans.some(p=>p.events.length);
  let copy=shared?['Which side has the handle?',
    'Pull the slider to lift the green disk. On the left, the gold piece is another disk. On the right, it’s a torus with a disk missing. Close the surfaces and press Play. By halfway, their roles have switched.',
    'The green disk comes from the same exterior cells in both movies. Red crossings change a handle, so neither loop has an ordinary return matrix.']:
    control?['The same contrast on one sphere',
      'Both panels now use the very same standard four-sphere. We kept the left map and switched the right to two different vibration patterns. Again we see two handles versus none.',
      'Even the two return calculations match the previous example. A difference between these movies alone cannot certify exotic smoothness.']:
    ['Let the closed mesh choose the map',
     'The algorithm sees the entire graph with the surgery labels removed. The standard cut has two handles, the other is a sphere. Both stay regular around this loop.',
     'The four independent curve classes on the left come back unchanged. There are no such classes on the right. Try Same sphere twice to test this apparent difference.'];
  if(custom)copy=['Your loop on both maps',changes?'A red crossing makes ordinary monodromy undefined for that side. Open the calculation below to see where the changes occur.':'The loop misses the red segments. Open the calculation below to check the return of each curve class.',
    'For a complicated cut we switch to the polygon mesh. A handle count for several pieces is the sum of their genera.'];
  for(const [i,id] of ['headline','read','more'].entries())$(id).textContent=copy[i];
}
function sync(){
  const editing=!!draft;
  $('editing').hidden=!editing;$('edit').disabled=editing||pending;$('playback').hidden=editing;
  $('undo').disabled=!draft?.length;$('close').disabled=pending||!(draft?.length>=3);
  $('hint').textContent=draft?.length===48?'48 corners reached. Close the loop or undo.':
    'Click corners or drag on either map. '+(draft?.length||0)+' corners. The dashed edge closes the loop.';
  $('fit').textContent=full||zoomed?'Fit loop':'Full atlas';
  $('keepBox').hidden=!custom||editing;
  for(const b of all('[data-case]'))b.setAttribute('aria-pressed',b.dataset.case===key);
  for(const b of all('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view);
  for(const b of all('#playback button,#time,[data-view],#fit,#in,#out,#pan,#home,#lift,#steps button'))b.disabled=pending||editing;
  $('play').textContent=pending?'Slicing…':progress===1?'Replay':'Play';
}
function fit(points){
  const spans=[0,1].map(k=>points.map(p=>p[k])).map(a=>[Math.min(...a),Math.max(...a)]);
  const [x,y]=spans.map(([a,b])=>(a+b)/2);
  const r=Math.max(.0001,...spans.map(([a,b])=>(b-a)*.73));
  return {x,y,r};
}
function updateUrl(){
  const q=new URLSearchParams({case:key,view});
  if(custom)q.set('path',path.points.map(p=>p.join(',')).join('_'));
  else if(backwards)q.set('reverse','1');
  history.replaceState(null,'','?'+q+location.hash);
}
const waitFrame=()=>new Promise(requestAnimationFrame);
async function load(id,points,edited=false,reverse=false,auto=false){
  const token=++job;
  pause();$('error').hidden=true;pending=true;sync();
  try{
    const route=Closed.path(points),pair=[];
    await waitFrame();if(token!==job)return;
    for(const name of names[id]){
      const plan=makeSide(route,Closed.chart(name));
      pair.push(plan);
      if(!plan.events.length){
        for(let i=0;i<route.legs.length;i++){
          plan.prepare(i);
          if(i%3===2){await waitFrame();if(token!==job)return}
        }
      }else if(plan.events.length<=8){
        for(const [j,e] of plan.events.entries()){
          const gap=Math.min(e.x-(plan.events[j-1]?.x||0),(plan.events[j+1]?.x||1)-e.x);
          e.radius=Math.min(.084,gap*.48);
          const at=d=>plan.sample(position(route,e.x+d*e.radius*.05)).cut.comps.map(({g})=>({g}));
          e.before=at(-1);e.after=at(1);
        }
      }
      plan.empty=!plan.sample(position(route,0)).cut.totalF;
      await waitFrame();if(token!==job)return;
    }
    path=route;plans=pair;key=id;backwards=reverse;custom=edited;progress=0;draft=null;
    focus=fit(points);full=false;zoomed=false;setPan(false);pending=false;sync();describe();paint();updateUrl();
    if(auto)play();
  }catch(e){
    if(token!==job)return;
    pending=false;sync();fail(e);
    if(!path&&edited)return load(id,presets[id]);
  }
}
function edit(next){
  job++;pending=false;pause();$('error').hidden=true;draft=next;sync();paint();
}
$('edit').onclick=()=>{setPan(false);edit([])};
$('undo').onclick=()=>edit(draft.slice(0,-1));
$('cancel').onclick=()=>edit(null);
$('close').onclick=()=>load(key,draft,true,false,true);
$('start').onclick=()=>seek(0);$('finish').onclick=()=>seek(1);
$('play').onclick=play;$('time').oninput=()=>seek(+$('time').value/10000);
$('reverse').onclick=()=>load(key,[path.points[0],...path.points.slice(1).reverse()],custom,!backwards,true);
$('home').onclick=()=>{resetCamera();$('lift').value=0;paint()};
function setPan(on){
  panning=on;
  $('pan').setAttribute('aria-pressed',on);
  screens.forEach(s=>s.map.style.cursor=on?'grab':'crosshair');
}
function refreshMaps(){
  $('fit').textContent=full||zoomed?'Fit loop':'Full atlas';
  for(let i=0;i<2;i++)atlas(i,position(path,progress));
}
function zoom(factor,anchor){
  if(!path||pending||draft)return;
  const from=full?{x:0,y:0,r:1.035}:focus;
  const [a,b]=anchor||[from.x,from.y];
  const r=Math.max(.000005,Math.min(1.035,from.r*factor));
  full=r===1.035;zoomed=!full;
  focus={x:a+(from.x-a)*r/from.r,y:b+(from.y-b)*r/from.r,r};
  refreshMaps();
}
$('pan').onclick=()=>setPan(!panning);
$('in').onclick=()=>zoom(.5);
$('out').onclick=()=>zoom(2);
$('fit').onclick=()=>{
  full=!full&&!zoomed;focus=fit(path.points);zoomed=false;setPan(false);refreshMaps();
};
$('lift').oninput=paint;
$('ledger').ontoggle=()=>{if(samples)ledger(samples)};
for(const b of all('[data-x]'))b.onclick=()=>seek(backwards?1-Number(b.dataset.x):Number(b.dataset.x));
for(const b of all('[data-view]'))b.onclick=()=>{
  view=b.dataset.view;sync();paint();updateUrl();
};
for(const b of all('[data-case],[data-go]'))b.onclick=()=>{
  const id=b.dataset.case||b.dataset.go;
  const hold=custom&&$('keep').checked&&!b.dataset.go&&!draft;
  resetCamera();$('lift').value=0;view='shape';load(id,hold?path.points:presets[id],hold);
  if(b.dataset.go)$('lab').scrollIntoView();
};
for(const {map,canvas} of screens){
  function add(e,continuing){
    if(!draft||draft.length>=48)return;
    const box=map.getBoundingClientRect(),{point,r}=lens(map);
    const p=point(e.clientX-box.left,e.clientY-box.top);
    if(p.some(x=>Math.abs(x)>1)){$('hint').textContent='Draw inside the pale square.';return}
    const q=draft.at(-1);
    if(q&&Math.hypot(p[0]-q[0],p[1]-q[1])<r*(continuing ? .14 : .01))return;
    draft.push(p);sync();$('error').hidden=true;
    for(let i=0;i<2;i++)atlas(i);
  }
  let grip=null;
  map.onwheel=e=>{
    if(!path||pending||draft)return;
    e.preventDefault();
    const box=map.getBoundingClientRect();
    zoom(Math.exp(Math.sign(e.deltaY)*.23),lens(map).point(e.clientX-box.left,e.clientY-box.top));
  };
  map.onpointerdown=e=>{
    if(pending||!path||e.button!==0)return;
    map.setPointerCapture(e.pointerId);
    if((panning||e.shiftKey)&&!draft){
      if(full)focus={x:0,y:0,r:1.035};
      grip={mx:e.clientX,my:e.clientY,...focus,s:lens(map).s};return;
    }
    if(!draft)edit([]);add(e,false);
  };
  map.onpointermove=e=>{
    if(!map.hasPointerCapture(e.pointerId))return;
    if(!grip){add(e,true);return}
    const limit=x=>Math.max(-1,Math.min(1,x));
    full=false;zoomed=true;
    focus={x:limit(grip.x-(e.clientX-grip.mx)/grip.s),y:limit(grip.y+(e.clientY-grip.my)/grip.s),r:grip.r};
    refreshMaps();
  };
  map.onlostpointercapture=()=>{grip=null};
  let cursor;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);dragging=true;cursor=[e.clientX,e.clientY];
  };
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return;
    for(const {cams} of screens)for(const cam of cams){
      cam.yaw+=(e.clientX-cursor[0])*.012;cam.tilt+=(e.clientY-cursor[1])*.012;
    }
    cursor=[e.clientX,e.clientY];paint();
  };
  canvas.onlostpointercapture=()=>{dragging=false;paint()};
}
// These are parameters from Lemma 23.6, not sampled solutions.
let running=false,startTime,proofRaf;
function proof(){
  const t=+$('tau').value/1000;
  const {c,w,h}=frame($('holonomy'));
  const scale=Math.min(w-72,h-70)/.8;
  const xy=([x,y])=>[w/2+(x+.115)*scale,h/2-(y+.12)*scale];
  const from=Closed.types(0),to=Closed.types(1),now=Closed.types(t);
  c.font='13px ui-monospace,monospace';c.fillStyle='#c9dbde';
  for(const [v,label] of [[-.5,'−½'],[0,'0'],[.25,'¼']]){
    line(c,[xy([v,-.54]),xy([v,.28])],v?'#41616e':'#91b5be',v?1:1.6);
    line(c,[xy([-.54,v]),xy([.28,v])],v?'#41616e':'#91b5be',v?1:1.6);
    c.fillText(label,...xy([v,-.60]));c.fillText(label,...xy([-.60,v]));
  }
  c.fillStyle='#e9f7f2';c.fillText('y₁',...xy([.34,0]));c.fillText('y₂',...xy([0,.35]));
  for(let j=0;j<4;j++){
    const color=j?'#76dfd1':'#ffc766';
    c.setLineDash([3,4]);line(c,[xy(from[j]),xy(to[j])],color,2);c.setLineDash([]);
    line(c,[xy(from[j]),xy(now[j])],color,3);
    dot(c,xy(from[j]),4,null,color);
    dot(c,xy(to[j]),9,null,color,1);
    dot(c,xy(now[j]),6.7,color,'#0f2831',1.4);
    const [x,y]=xy(now[j]);c.fillStyle=color;
    c.fillText(['00','01','10','11'][j],x+(j===0||j===1?-23:22),y-13);
  }
  $('angle').textContent=Math.floor(120+60*t)+'°';
  $('phase').textContent=t===0?'Four types remain':t===1?'One odd contribution':'Watch the gold path';
  $('argumentText').textContent=t===0?'Reflection pairs most types. These four are fixed by reflection, so we have to check them individually. The dashed lines show their paths.':t===1?'Only type 00 reaches the origin. The endpoint analysis gives odd parity there and even parity for the other three. Carry these answers back to 120°.':'Type 00 has both coordinates equal to (1 − τ)/6. As τ increases, they move together toward zero. Type 11 stays put. The count modulo two stays fixed along each path.';
  all('#counts b').forEach((b,j)=>b.textContent=t===1?(j?'even':'odd'):'?');
  $('run').textContent=running?'Pause':t===1?'Replay':'Play paths';
}
function playProof(time){
  if(!running)return;
  $('tau').value=Math.min(1000,(time-startTime)/6);
  if(+$('tau').value===1000)running=false;
  proof();if(running)proofRaf=requestAnimationFrame(playProof);
}
$('run').onclick=()=>{
  running=!running;cancelAnimationFrame(proofRaf);
  if(running){
    pause();
    if(+$('tau').value===1000)$('tau').value=0;
    startTime=performance.now()-+$('tau').value*6;
    proofRaf=requestAnimationFrame(playProof);
  }
  proof();
};
$('tau').oninput=()=>{running=false;cancelAnimationFrame(proofRaf);proof()};
window.addEventListener('resize',()=>{paint();proof()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&draft)edit(null);
  if(e.code==='Space'&&e.target===document.body&&!draft&&!pending&&$('lab').getBoundingClientRect().bottom>0){
    e.preventDefault();play();
  }
});
const q=new URLSearchParams(location.search),id=Object.hasOwn(presets,q.get('case'))?q.get('case'):'common';
view=q.get('view')==='mesh'?'mesh':'shape';
resetCamera();proof();
if(q.has('path'))load(id,q.get('path').split('_').map(p=>p.split(',').map(Number)),true);
else{
  const pts=presets[id],rev=q.get('reverse')==='1';
  load(id,rev?[pts[0],...pts.slice(1).reverse()]:pts,false,rev);
}
})();
