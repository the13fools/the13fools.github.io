(function(){
'use strict';
const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s));
const {presets,norm,loop,position,marks,makeSide,sides}=Paired;
const tau=2*Math.PI,clamp=(a,b,x)=>Math.min(b,Math.max(a,x));
const colors=['#ffc75b','#4ee2cb','#ef9ce7'];
const screens=all('#screens article').map((a,i)=>{
  a.append($('screen').content.cloneNode(true));
  const get=s=>a.querySelector('.'+s),canvas=get('shape');
  const cams=['model','mesh'].map(kind=>Draw.camera(canvas,kind));
  cams[1].transport=sides[i].transport;
  return {get,cams,canvas,map:get('map').querySelector('canvas'),disk:get('disk')};
});
let path,plans,key,view='shape',backwards=false,progress=0,full=false,focus,playing=false;
let preview=false,striped=false,draft=null,dragging=false,job=0,pending=false,lapCount=1,last,raf;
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
  const {x,y,r}=full?{x:0,y:0,r:.57}:focus;
  const w=canvas.clientWidth,h=canvas.clientHeight,s=Math.min(w,h)/(2*r);
  return {r,s,at:([a,b])=>[w/2+(a-x)*s,h/2-(b-y)*s],
    point:(a,b)=>[x+(a-w/2)/s,y-(b-h/2)/s]};
}
function atlas(i,pos){
  const canvas=screens[i].map,{c,w,h}=frame(canvas),{r,s,at}=lens(canvas);
  const origin=at([0,0]),e=sides[i];
  c.save();dot(c,origin,.53*s,'#fcfbf3','#b9cac5',1.5);c.clip();
  const grid=10**Math.floor(Math.log10(r*.67));
  const spacing=grid*s<19?grid*5:grid;
  for(let axis=0;axis<2;axis++){
    for(let l=origin[axis]% (s*spacing);l<(axis?h:w);l+=s*spacing){
      line(c,axis?[[0,l],[w,l]]:[[l,0],[l,h]],'#dde6df');
    }
    const l=origin[axis];line(c,axis?[[0,l],[w,l]]:[[l,0],[l,h]],'#9fb7b5',1.25);
  }
  if(view==='disk'){
    if(i)dot(c,origin,5,'#d44c30','#fff');
  }else{
    c.beginPath();
    for(const [a,b] of e.d.critical){
      c.moveTo(...at(e.xy[a]));c.lineTo(...at(e.xy[b]));
    }
    c.strokeStyle='#c44e38';c.lineWidth=full?1.15:1.85;c.stroke();
  }
  c.restore();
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
    if(view!=='disk'&&plans[i].events.length<30)for(const e of plans[i].events)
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
  if(g.length===1)return name(g[0]);
  if(g.length===2&&g[0]===1&&!g[1])return 'Torus + sphere';
  return g.length+' pieces · genus '+g.reduce((a,b)=>a+b,0);
}
function drawShape(cam,s,plan,x,moving){
  const satellite=plan.events.some(e=>e.before?.length>1||e.after?.length>1);
  cam.zoom=(satellite||s.cut.comps.length>1) ? .96 : striped ? 1.07 : 1.17;
  if(striped){
    Draw.torus(cam,moving,[false,false],0,{degree:s.degree,phase:+$('stripe').value*tau/360});
    return true;
  }
  const comps=s.cut.comps;
  const route={events:[],branches:[],end:1,startGenus:comps[0].g};
  let time=0;
  if(comps.length>5||!comps[0].g||comps.slice(1).some(c=>c.g>1))return false;
  let grow=null;
  if(plan.events.length<=12){
    const j=plan.events.findIndex(e=>Math.abs(e.x-x)<e.radius);
    if(j>=0){
      const e=plan.events[j],{before,after}=e;
      time=1+(x-e.x)/e.radius*.5;
      route.end=2;route.startGenus=before[0].g;
      route.events.push({before,after,index:1});
      if(before[0].g===1&&after[0].g===1&&before.length+after.length===3&&(before[1]||after[1]).g===0){
        grow=before.length===1;
      }
    }
  }
  if(grow!==null)route.branches=[{slot:0,start:grow?1:-1,end:grow?3:1,genus:[{at:grow?1:-1,g:0}]}];
  else route.branches=comps.slice(1).map((c,i)=>({slot:i,start:-1,end:3,genus:[{at:-1,g:c.g}]}));
  Draw.model(cam,time,moving,route);
  return true;
}
function paint(){
  if(!path||pending)return;
  try{
    const laps=lapCount*progress,u=progress===1?1:laps%1,pos=position(path,u);
    $('time').value=Math.round(progress*10000);$('percent').textContent=Math.round(progress*100)+'%';
    $('coords').textContent=(lapCount>1?'Lap '+Math.min(lapCount,1+Math.floor(laps))+' · ':'')+'('+pos.p.map(v=>v.toFixed(4)).join(', ')+')';
    $('play').textContent=playing?'Pause':progress===1?'Replay':preview?'Play all':'Play';
    for(const [i,screen] of screens.entries()){
      const {canvas,get,cams}=screen;
      const analytic=view==='disk';
      canvas.hidden=analytic;screen.disk.hidden=!analytic;
      atlas(i,pos);
      if(analytic){
        disk(i,laps);
        get('caption').textContent=i?'Three marks':'One mark';
        get('number').textContent=i?'w³ = u':'w = u';
        continue;
      }
      const plan=plans[i],s=plan.sample(pos),{cut,degree}=s;
      const moving=playing||dragging;
      const shape=view==='shape'&&drawShape(cams[0],s,plan,u,moving);
      if(!shape)Draw.mesh(cams[1],cut,null,false,moving,true,cut.comps.map((_,j)=>({slot:(j+3)%4})),s.cycles?.slice(0,2),[true,true]);
      get('caption').textContent=surfaceName(cut.comps);
      get('number').textContent='Degree '+degree+(shape?'':' · '+cut.totalF+' faces');
    }
  }catch(e){fail(e)}
}
function resetCamera(){
  for(const {cams} of screens){
    cams.forEach(cam=>cam.reset());cams[0].zoom=1.17;cams[1].zoom=.76;
  }
}
function pause(){
  playing=false;cancelAnimationFrame(raf);
  $('play').textContent=progress===1?'Replay':preview?'Play all':'Play';
}
function seek(u){pause();preview=false;progress=u;paint()}
function tick(now){
  if(!playing)return;
  progress=Math.min(1,progress+Math.min(120,now-last)/(lapCount*(view==='disk'?6500:10000)));
  last=now;if(progress>=1)pause();
  paint();if(playing)raf=requestAnimationFrame(tick);
}
function play(){
  if(playing){pause();paint();return}
  if(progress>=1||preview)progress=0;
  preview=false;
  playing=true;last=performance.now();raf=requestAnimationFrame(tick);
}
function matrix(M){
  return '<span class="matrix">'+M.map(n=>'<span>'+n+'</span>').join('')+'</span>';
}
function monodromy(M){
  if(!M)return 'Undefined';
  if(!M.length)return 'Rank zero';
  const n=Math.sqrt(M.length),identity=M.every((a,j)=>a===+(j%(n+1)===0));
  return (identity?'Identity':'Changed')+(n===2?matrix(M):' · rank '+n);
}
function describe(){
  const disk=view==='disk',count=path.winding*lapCount,k=(count%3+3)%3;
  const regular=!disk&&plans.every(p=>p.matrix);
  const tori=regular&&plans.every(p=>p.matrix.length===4&&p.torus);
  striped=tori&&view==='shape';
  $('stripeBox').hidden=!striped;
  const total=disk?0:plans.reduce((n,p)=>n+p.events.length,0);
  const ticks=$('ticks'),algebra=$('algebra');
  ticks.replaceChildren();algebra.replaceChildren();
  for(const [i,{get}] of screens.entries()){
    const plan=plans?.[i],cross=get('crossings');
    get('what').textContent=disk?'Mark return':'Critical crossings';
    get('return').innerHTML=monodromy(disk?[1,0,0,1]:plan.matrix);
    if(disk){
      cross.textContent=!i?'1 → 1':k===1?'1 → 2 → 3 → 1':k===2?'1 → 3 → 2 → 1':'All three fixed';
      continue;
    }
    const n=plan.events.length;
    cross.textContent=n?n>3?n+' crossings':'':'None';
    if(n<=3)for(const event of plan.events){
      const button=document.createElement('button');
      button.textContent=(event.x*100).toFixed(1)+'%';
      button.title='Jump just past this change';
      button.onclick=()=>seek(event.x+event.radius*.05);
      cross.append(button);
    }
    for(const e of plan.events){
      const mark=document.createElement('i');
      if(i)mark.className='right';
      mark.style.left=e.x*100+'%';ticks.append(mark);
    }
    const M=plan.matrix;
    if(M&&M.length>4){
      const details=document.createElement('details'),n=Math.sqrt(M.length);
      details.innerHTML='<summary>'+(i?'X<sub>L</sub>':'Standard')+' · H₁ matrix</summary><pre>'+
        Array.from({length:n},(_,j)=>M.slice(n*j,n*(j+1)).map(a=>String(a).padStart(4)).join('')).join('\n')+'</pre>';
      algebra.append(details);
    }
    if(tori){
      const div=document.createElement('div');
      div.innerHTML=(i?'X<sub>L</sub>':'Standard')+' &nbsp; <i>P</i> = '+matrix(Paired.matrixColumns(plan.periods.flat()).flat());
      algebra.append(div);
    }
  }
  $('topic').textContent=disk?'Meridian disks · exact model':'Mesh calculation · '+(view==='mesh'?'cut polygons':'shape diagram');
  $('tip').textContent=disk?'Hollow rings mark starting positions. Match each color.':
    view==='mesh'?'Drag to rotate. Colored lines trace up to two cycles on regular loops.':'Drag a surface to rotate both. Switch to Mesh for the cut polygons.';
  let heading,read,more;
  if(disk){
    heading=k?'The marks trade places':'The marks come home';
    read='This path winds '+count+' '+(Math.abs(count)===1?'time':'times')+' around zero. '+(k?
      'Watch mark 1 on the right. It finishes in the hollow ring where mark '+(k+1)+' started. Reverse the loop to send it the other way.':
      'Each right-hand mark ends in its own starting ring. A full circuit around zero moves it by one third of a turn.');
    more='Here we use a formula for the gluing. The dots are where one disk meets the surface. All three marks on the right belong to a single torus, and both winding directions on that torus return unchanged.';
  }else if(key==='handle'||key==='sphere'){
    const [a,b]=plans[1].events;
    heading=key==='handle'?'A second handle opens':'A separate sphere appears';
    read='Start at the white circle. Both surfaces are tori. At '+(a.x*100).toFixed(1)+'% the right dot crosses red and '+(key==='handle'?'a second handle opens':'a separate sphere appears')+'. At '+(b.x*100).toFixed(1)+'% it disappears. The standard cut stays a torus throughout.';
    more='The right surface ends as it began, but it changed topology on the way. Ordinary monodromy is undefined on that side. Try Two tori to compare two regular returns.';
  }else if(tori){
    heading='Same return, different winding';
    read='Both tori come back with their two curve classes unchanged. The left torus wraps once around its core, the right three times. '+(striped?'Move the Core stripe slider. A single band on the core lifts to one band on the left and three on the right in this covering diagram.':'The colored curves on the mesh are carried all the way around the path. Switch to Shape to see how the tori wrap.');
    more='Each column of P gives the turns of one curve in the two core directions. Take the absolute determinant to see 1 and 3. Switch to Mesh to see the curves.';
  }else if(total){
    heading='A crossing changes the question';
    read='This path hits '+total+' critical values across the two maps. At a crossing the surface can change topology. We only compute a return matrix for a side that stays regular all the way around.';
    more='Try a smaller loop between the red lines. The degree above each film’s lower edge counts the total signed winding across every piece, up to orientation.';
  }else{
    heading='A regular trip on both maps';
    read='We transport a basis of closed curves along the loop and count how each comes back in the starting basis. The rank counts the independent curve classes across all components.';
    more='The degree measures how the slice wraps around its core torus, a different question from what happens to a curve on the trip.';
  }
  $('headline').textContent=heading;$('read').textContent=read;$('more').textContent=more;
}
function sync(){
  const editing=!!draft;
  $('editing').hidden=!editing;$('edit').disabled=editing;$('playback').hidden=editing;
  $('undo').disabled=!draft?.length;$('close').disabled=pending||!(draft?.length>=3);
  $('hint').textContent=draft?.length===64?'64 corners reached. Close the loop or undo.':
    'Click corners or drag on either map. '+(draft?.length||0)+' corners. The dashed edge closes the loop.';
  $('fit').textContent=full?'Fit loop':'Full atlas';
  $('lapsBox').hidden=view!=='disk';$('home').hidden=view==='disk';
  for(const b of all('[data-key]'))b.setAttribute('aria-pressed',b.dataset.key===key&&!editing);
  for(const b of all('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view);
  for(const b of all('#playback button,#time,#laps,[data-view]'))b.disabled=pending||editing;
  $('play').textContent=pending?'Slicing…':progress===1?'Replay':preview?'Play all':'Play';
}
function fit(points){
  const spans=[0,1].map(k=>points.map(p=>p[k])).map(a=>[Math.min(...a),Math.max(...a)]);
  const [x,y]=spans.map(([a,b])=>(a+b)/2);
  const r=Math.max(.0001,...spans.map(([a,b])=>(b-a)*.73));
  return {x,y,r};
}
function updateUrl(){
  const q=new URLSearchParams();
  if(key)q.set('case',key);
  else q.set('path',path.points.map(p=>p.map(x=>x.toFixed(9)).join(',')).join('_'));
  q.set('view',view);
  if(key&&backwards)q.set('reverse','1');
  if(lapCount===3)q.set('laps',3);
  history.replaceState(null,'','?'+q);
}
async function load(points,mode,id,initial=0,auto=false,reverse=false){
  const token=++job;
  pause();$('error').hidden=true;pending=true;sync();
  try{
    if(points.length<3||points.length>64||points.some(p=>p.length!==2||!p.every(Number.isFinite)))throw Error('Choose 3 to 64 corners inside the disk.');
    const route=loop(points),pair=[];
    if(mode==='disk')marks(route,0,3);
    else{
      await new Promise(requestAnimationFrame);
      if(token!==job)return;
      for(const side of sides){
        const plan=makeSide(route,side);
        pair.push(plan);
        if(!plan.events.length){
          for(let i=0;i<route.legs.length;i++){
            plan.prepare(i);
            if(i%6===5){await new Promise(requestAnimationFrame);if(token!==job)return}
          }
          const start=plan.sample(position(route,0)).cut.comps;
          plan.torus=start.length===1&&start[0].g===1;
        }else if(plan.events.length<=12){
          for(const [j,e] of plan.events.entries()){
            const gap=Math.min(e.x-(plan.events[j-1]?.x||0),(plan.events[j+1]?.x||1)-e.x);
            e.radius=Math.min(.092,gap*.48);
            const sideOf=d=>plan.sample(position(route,e.x+d*e.radius*.05)).cut.comps.map(({g})=>({g}));
            e.before=sideOf(-1);e.after=sideOf(1);
          }
        }
        plan.sample(position(route,initial));
      }
    }
    if(token!==job)return;
    path=route;plans=pair;key=id;backwards=reverse;view=mode;progress=initial;draft=null;
    preview=initial===.5&&(id==='handle'||id==='sphere');
    focus=fit(points);full=false;lapCount=view==='disk'&&$('laps').checked?3:1;
    pending=false;sync();describe();paint();updateUrl();
    if(auto)play();
  }catch(e){
    if(token!==job)return;
    pending=false;sync();fail(e);
    if(!path&&id!=='handle')return load(presets.handle,'shape','handle',.5);
  }
}
function example(id,mode,reverse=false){
  let pts=presets[id];
  if(reverse)pts=[pts[0],...pts.slice(1).reverse()];
  return load(pts,mode||(id==='marks'?'disk':'shape'),id,(id==='handle'||id==='sphere') ? .5 : 0,false,reverse);
}
function edit(next){
  job++;pending=false;pause();$('error').hidden=true;draft=next;sync();paint();
}
$('stripe').oninput=paint;
$('edit').onclick=()=>edit([]);
$('undo').onclick=()=>edit(draft.slice(0,-1));
$('cancel').onclick=()=>edit(null);
$('close').onclick=()=>load(draft,view,null,0,true);
$('start').onclick=()=>seek(0);$('finish').onclick=()=>seek(1);
$('play').onclick=play;$('time').oninput=()=>seek(+$('time').value/10000);
$('reverse').onclick=()=>load([path.points[0],...path.points.slice(1).reverse()],view,key,0,true,!backwards);
$('home').onclick=()=>{resetCamera();paint()};
$('fit').onclick=()=>{full=!full;$('fit').textContent=full?'Fit loop':'Full atlas';paint()};
$('laps').onchange=()=>{lapCount=$('laps').checked?3:1;seek(0);describe();updateUrl()};
for(const b of all('[data-view]'))b.onclick=()=>{
  if(b.dataset.view===view)return;
  load(path.points,b.dataset.view,key,progress,false,backwards);
};
for(const b of all('[data-key],[data-go]'))b.onclick=()=>{
  $('laps').checked=false;$('stripe').value=62;resetCamera();example(b.dataset.key||b.dataset.go);
  if(b.dataset.go)$('lab').scrollIntoView();
};
for(const {map,canvas} of screens){
  function add(e,continuing){
    if(!draft||draft.length>=64)return;
    const box=map.getBoundingClientRect(),{point,r}=lens(map);
    const p=point(e.clientX-box.left,e.clientY-box.top);
    if(norm(p)>.53){$('hint').textContent='Draw inside the pale disk.';return}
    const q=draft.at(-1);
    if(q&&Math.hypot(p[0]-q[0],p[1]-q[1])<r*(continuing ? .14 : .01))return;
    draft.push(p);sync();$('error').hidden=true;
    for(let i=0;i<2;i++)atlas(i);
  }
  map.onpointerdown=e=>{
    if(pending||!path||e.button!==0)return;
    map.setPointerCapture(e.pointerId);if(!draft)edit([]);add(e,false);
  };
  map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))add(e,true)};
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
window.addEventListener('resize',paint);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&draft)edit(null);
  if(e.code==='Space'&&e.target===document.body&&!draft&&!pending){e.preventDefault();play()}
});
const q=new URLSearchParams(location.search),id=q.get('case');
const mode=['disk','mesh','shape'].includes(q.get('view'))?q.get('view'):null;
$('laps').checked=q.get('laps')==='3';
resetCamera();
if(q.has('path'))load(q.get('path').split('_').map(p=>p.split(',').map(Number)),mode||'shape',null);
else example(Object.hasOwn(presets,id)?id:'handle',mode,q.get('reverse')==='1');
})();
