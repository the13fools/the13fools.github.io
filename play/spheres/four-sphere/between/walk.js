(function(){
'use strict';
const $=id=>document.getElementById(id);
const {dots,neighbors,find}=Atlas;
const center=find(0,0),pathCounts=ATLAS_DATA.counts;
const cams=[$('model'),$('mesh')].map(el=>Draw.camera(el,el.id));
const clamp=(a,b,x)=>Math.min(b,Math.max(a,x));
const scrub=$('scrub'),play=$('play'),spacing=$('spacing'),origin=$('origin');
const dirs=['Right','Up','Left','Down'],colors=['coral','turquoise','violet','pink'];
const demos=[...document.querySelectorAll('[data-demo]')];
const arrows=[...document.querySelectorAll('[data-dir]')];
const label=i=>'('+dots[i].slice(0,2).join(', ')+')';
const handles=parts=>parts.reduce((s,p)=>s+p.g,0);
const plural=(n,noun)=>n+' '+noun+(n===1?'':'s');
const pad=n=>String(n).padStart(2,'0');
const fraction=t=>-route.toX(t)/route.step;
const position=t=>spacing.value==='equal'?t/route.end:fraction(t);
const fromFraction=u=>spacing.value==='equal'?u*route.end:route.toTime(-route.step*u);
const original=()=>route.from===center&&route.to===neighbors[center][2];
const axis=()=>route.axis?'v':'u';
let route,events,time=0,timer=0,lastFrame=0,replaying=0,local=false,cut,ev,cachedTime=-1;
let pending=false,anchor=-1,hover=-1;
const focus={
  1:['One sphere shrinks away','Watch the turquoise sphere. It contracts to a point without touching the doughnut. The coral sphere is still separate.'],
  2:['The other sphere joins','The coral sphere meets the doughnut. The two pieces become one, with just one handle.'],
  3:['Now a second hole opens','A neck connects two patches of the same surface. This is the first time the doughnut gains a handle.'],
  4:['A third passage opens','Count the holes. A single surface now has three. In the next change it will lose one again.'],
  27:['The last handle opens','One passage becomes two. At the left dot there is a single surface with two handles, and no separate spheres.']
};
function caption(e){
  if(original()&&focus[e.index])return focus[e.index];
  const dp=e.after.length-e.before.length,dg=handles(e.after)-handles(e.before);
  const obj=route.branches.find(s=>(dp>0?s.start:s.end)===e.index);
  const name=obj?colors[obj.slot]:'small';
  const more=dp>0;
  if(Math.abs(dp)===2)return more?
    ['Two spheres pinch off','Two separate spheres split from the main surface at this crossing. Its handle count stays the same.']:
    ['Two spheres join','Both spheres join the main piece at this crossing. No new passage opens.'];
  if(dp&&dg)return more?
    ['A split and a closing','A sphere separates and one handle closes at this same crossing. The Euler characteristic goes up by four.']:
    ['A join and an opening','One sphere joins the main piece and one handle opens at the same crossing. The Euler characteristic drops by four.'];
  if(dp&&e.secondary)return more?
    ['One sphere becomes two','A neck in a smaller piece closes. Watch the '+name+' sphere separate. The gold surface stays connected.']:
    ['Two spheres become one','The '+name+' sphere joins another small sphere. Neither connects to the gold surface here.'];
  if(dp&&e.before[0].g!==e.after[0].g)return more?
    ['A torus separates','A piece with one handle breaks away. Count the handles on both pieces together.']:
    ['Two surfaces join','The smaller torus brings its handle with it. The total number of handles stays the same.'];
  if(dp){
    const text={
      sphere_pinch:['A sphere pinches off','A neck closes. The '+name+' sphere separates from the main surface, which keeps its handles.'],
      sphere_merge:['A sphere joins the surface','Watch the '+name+' sphere join the gold surface. Two pieces become one without adding a handle.'],
      sphere_death:['A sphere shrinks away','The '+name+' sphere contracts to a point. It disappears without joining another piece.'],
      sphere_birth:['A sphere appears','A '+name+' sphere grows from a point, separate from the gold surface.']
    };
    return text[e.kind];
  }
  const phrase=dg>0?'opens':'closes';
  if(e.secondary)return ['A small piece changes','A passage '+phrase+' through a smaller piece while the main surface keeps its handles.'];
  if(Math.abs(dg)===2)return [dg>0?'Two handles open':'Two handles close','The main surface goes from '+e.before[0].g+' to '+e.after[0].g+' handles at one crossing.'];
  return ['A handle '+phrase,'The main surface goes from '+plural(e.before[0].g,'handle')+' to '+e.after[0].g+'. The number of separate pieces stays the same.'];
}

function plane(el){
  const W=el.clientWidth,H=el.clientHeight,scale=Math.min(2.5,Math.max(2,devicePixelRatio));
  if(!W||!H)return null;
  if(el.width!==Math.round(W*scale)||el.height!==Math.round(H*scale)){
    el.width=Math.round(W*scale);el.height=Math.round(H*scale);
  }
  const ctx=el.getContext('2d');
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,W,H);
  return {ctx,W,H};
}
function drawMap(el){
  const p=plane(el);if(!p)return;
  const {ctx:c,W}=p,q=W/13.6,m=W/2;
  const coord=i=>[m+dots[i][0]*q,m-dots[i][1]*q];
  const path=(a,b,color,width)=>{
    c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  const circle=(v,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(...v,r,0,2*Math.PI);c.fill();
  };
  const marker=Math.min(7,q*.28),o=coord(anchor),a=coord(route.from),b=coord(route.to);
  c.lineCap='round';
  for(let i=0;i<dots.length;i++)for(const [d,j] of neighbors[i].entries())if(j>i){
    const n=pathCounts[i][d];
    path(coord(i),coord(j),n?'#447d77':'#cbded7',n?Math.max(1.8,marker*.52):1);
  }
  for(let i=0;i<dots.length;i++){
    const v=coord(i);
    if(i===hover)circle(v,marker*1.57,'#f9cd86');
    circle(v,marker*.68,i===center?'#425e63':'#85a69e');
  }
  for(const j of neighbors[anchor])if(j>=0){
    const v=coord(j);
    circle(v,marker*1.27,'#fffef7');circle(v,marker,'#087c72');
  }
  if(!pending){
    path(a,b,'#fffdf1',marker*1.7);path(a,b,'#c3542d',marker*.9);
    circle(a,marker*1.08,'#be4526');
    circle(b,marker*1.45,'#9b481d');circle(b,marker*1.19,'#ffda8b');circle(b,marker*.68,'#68321e');
    const u=fraction(time);
    const x=a[0]*(1-u)+b[0]*u,y=a[1]*(1-u)+b[1]*u;
    circle([x,y],marker*1.03,'#fffdf8');circle([x,y],marker*.67,'#d54424');
  }else{
    circle(o,marker*1.53,'#fffef7');circle(o,marker*1.18,'#c44c27');
  }
  c.fillStyle='#38635e';c.font='italic '+Math.max(13,marker*2.6)+'px Georgia';
  c.fillText('v ↑',q*.6,q*1.4);c.fillText('u →',W-2.3*q,W-q*.63);
}
function updateMap(){
  const base=time>=route.end&&!pending?route.to:route.from;
  if(anchor!==base){
    anchor=base;origin.value=base;
    for(const el of arrows){
      const d=+el.dataset.dir,j=neighbors[base][d];
      el.disabled=j===-1;
      el.title=j<0?'Edge of the atlas':dirs[d]+' to '+label(j)+' · '+plural(pathCounts[base][d],'change');
      el.setAttribute('aria-label',j<0?'No step '+dirs[d].toLowerCase():el.title);
    }
    $('guide').textContent=pending?'Pick a green neighbor.':time>=route.end?'At the end. Step again from here.':'Arrows play a step from Start.';
    $('mapHint').textContent=pending?'From '+label(anchor)+' · choose a green neighbor':'Choose a starting dot';
  }
  drawMap($('atlas'));if($('largeMap').open)drawMap($('bigAtlas'));
}
function startAt(i){
  pick(i,neighbors[i].find(j=>j>=0),0,true);
}
function step(d){
  const j=neighbors[anchor][d];
  if(j>=0)go(anchor,j);
}
function go(i,j){
  $('largeMap').close();
  pick(i,j);
  if(innerWidth<=900&&$('movie').getBoundingClientRect().top>20)$('movie').scrollIntoView({block:'start'});
  run();
}
function wireMap(el){
  function hit(e){
    const r=el.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5)*13.6,y=(.5-(e.clientY-r.top)/r.height)*13.6;
    return find(Math.round(x),Math.round(y));
  }
  el.onclick=e=>{
    const i=hit(e);if(i<0)return;
    if(pending&&neighbors[anchor].includes(i))go(anchor,i);
    else startAt(i);
  };
  el.onpointermove=e=>{
    if(e.pointerType==='touch')return;
    const i=hit(e);
    if(i!==hover){
      hover=i;
      const step=pending?neighbors[anchor].indexOf(i):-1;
      el.title=i>=0?label(i)+' · '+(step>=0?plural(pathCounts[anchor][step],'change'):summary(dots[i][2].map(p=>({g:p[0]})))):'';
      drawMap(el);
    }
  };
  el.onpointerleave=()=>{hover=-1;drawMap(el)};
  el.onkeydown=e=>{
    const d=['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].indexOf(e.key);
    if(d>=0){e.preventDefault();step(d)}
    if(e.key==='Home'){e.preventDefault();startAt(center)}
  };
}
function timeline(){
  const planeInfo=plane($('track'));if(!planeInfo||pending)return;
  const {ctx:c,W,H}=planeInfo;
  const X=v=>8+(W-16)*position(v),y=H-26;
  c.lineCap='round';c.lineJoin='round';
  const gap=clamp(3,7,30/Math.max(...events.map(e=>e.after[0].g),route.A[2][0][0]));
  for(let i=0;i<route.end;i++){
    const g=i?events[i-1].after[0].g:route.A[2][0][0];
    const a=X(i),b=X(i+1);
    for(let j=0;j<g;j++){
      const v=y+(j-(g-1)/2)*gap;
      c.fillStyle='#d89b40';c.beginPath();
      const inset=Math.min(.8,(b-a)*.12);
      c.roundRect(a+inset,v-gap*.38,Math.max(.4,b-a-2*inset),gap*.76,2);c.fill();
    }
    if(b-a>23&&i>0&&spacing.value==='equal'){
      c.textAlign='center';c.font='11px monospace';c.fillStyle='#60736d';c.fillText(i,a,H-2);
    }
  }
  for(const s of route.branches){
    c.strokeStyle='rgb('+Draw.palette[s.slot].join(',')+')';c.lineWidth=3;
    const a=X(Math.max(0,s.start)),b=X(Math.min(route.end,s.end)),level=9+7*s.slot;
    const r=Math.min(18,(b-a)/3);
    const origin=o=>o==='main'?y:9+7*o.slot;
    c.beginPath();c.moveTo(a,s.source?origin(s.source):level);
    if(s.source)c.quadraticCurveTo(a,level,a+r,level);
    c.lineTo(b-(s.target?r:0),level);
    if(s.target)c.quadraticCurveTo(b,level,b,origin(s.target));
    c.stroke();
  }
  if(!events.length){
    const px=route.toX(time);
    let passed=0;
    for(const v of route.edges){
      const x=X(route.toTime(v));
      if(v>=px)passed++;
      c.fillStyle=v>=px?'#087c7280':'#aec6c09e';
      c.fillRect(x,26,1.25,Math.max(7,y-35));
    }
    c.fillStyle='#426e68';c.font='12px system-ui';
    c.fillText('Mesh crossings  '+passed+' / '+route.edges.length,18,18);
  }
  const x=X(time);
  c.strokeStyle='#133438';c.lineWidth=2.2;c.beginPath();c.moveTo(x,5);c.lineTo(x,H-8);c.stroke();
  c.fillStyle='#133438';c.beginPath();c.arc(x,7,5.6,0,Math.PI*2);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(x,7,2,0,Math.PI*2);c.fill();
}
function summary(comps){return plural(comps.length,'piece')+' · '+plural(handles(comps),'handle')}
function table(){
  const left=route.A[2],right=route.B[2],chi=q=>q.reduce((total,p)=>total+2-2*p[0],0);
  $('census').textContent=pending?'One surface at a time':plural(route.edges.length,'crossing')+', '+plural(events.length,'change');
  $('account').textContent=pending?'Choose an adjacent dot to inspect the crossings between them.':
    'From '+label(route.from)+' to '+label(route.to)+', the strip meets '+route.cellIds.length.toLocaleString('en-US')+
    ' of the filling’s 33,934 four-dimensional blocks. The Euler characteristic starts at '+chi(left)+' and ends at '+chi(right)+'.';
  $('events').hidden=pending||!events.length;
  $('eventSummary').textContent='Inspect '+plural(events.length,'change')+' and jump to a cut';
  $('axis').textContent='Position '+axis();
  $('rows').innerHTML=events.map(e=>'<tr><td><button data-n="'+e.index+'">'+pad(e.index)+' · '+caption(e)[0]+
    '</button></td><td>'+route.uv(e.xc)[route.axis].toFixed(7)+'</td><td>'+e.edge.join('–')+'</td><td>'+(e.delta>0?'+':'')+e.delta+'</td></tr>').join('');
}
function jumps(){
  const m=events.length;
  const keys={0:'Start',[route.end]:'End'};
  if(original())Object.assign(keys,{1:'Shrink',2:'Join',3:'First new hole',4:'Three holes',17:'Three pieces',27:'Last handle'});
  else if(m){
    const high=events.reduce((a,b)=>handles(b.after)>handles(a.after)?b:a);
    const most=events.reduce((a,b)=>b.after.length>a.after.length?b:a);
    const special=events.find(e=>Math.abs(e.delta)>2||e.secondary);
    for(const n of new Set([1,2,3,4,high.index,most.index,special?.index,m])){
      if(n&&n<=m){
        const e=events[n-1];
        const name={sphere_birth:'Birth',sphere_merge:'Join',sphere_pinch:'Split',sphere_death:'Shrink',handle_up:'Open',handle_down:'Close'}[e.kind];
        keys[n]=Math.abs(e.delta)>2?'Double change':e.secondary?'Small piece':name;
      }
    }
  }else{
    keys[.25]='¼';keys[.5]='Halfway';keys[.75]='¾';
  }
  $('jumps').innerHTML=Object.keys(keys).map(Number).sort((a,b)=>a-b).map(n=>
    '<button data-go="'+n+'">'+(n>0&&n<route.end&&m?n+' · ':'')+keys[n]+'</button>').join('');
}
function info(){
  const end=route.end,finished=time>=end;
  const k=ev?.index,before=ev&&time<k;
  const counts=summary(cut.comps);
  $('count').textContent=counts;
  $('compact').textContent=counts;
  $('which').textContent=pending?'Start':ev?pad(k)+' / '+pad(events.length):'0 changes';
  $('when').textContent=pending?label(route.from):ev?(before?'Before':'After'):'';
  const [title,story]=pending?['Choose a neighbor','The green dots are one step from '+label(route.from)+'. Pick one or use an arrow to play.']:
    ev?caption(ev):['The handles stay put','Watch the polygon count in the mesh. The cut changes shape, but no pieces join or separate and no handles open or close.'];
  $('title').textContent=title;$('description').textContent=story;
  $('before').setAttribute('aria-pressed',ev?before:time===0);
  $('after').setAttribute('aria-pressed',ev?!before:finished);
  const pct=(fraction(time)*100).toFixed(2);
  const [u,v]=route.uv(route.toX(time)).map(x=>(Math.abs(x)<.0000005?0:x).toFixed(6));
  $('coordinate').textContent='u '+u+' · v '+v+(pending?'':' · '+pct+'%');
  for(const b of $('jumps').children)b.setAttribute('aria-pressed',+b.dataset.go===(time===0||finished||!ev?time:k));
  const name=g=>g===0?'Sphere':g===1?'Torus':g+'-handled surface';
  $('pieces').textContent=cut.comps.map(c=>name(c.g)).join(' + ')+' · '+plural(cut.totalF,'polygon');
  $('euler').textContent='V − E + F = '+cut.totalV+' − '+cut.totalE+' + '+cut.totalF+' = '+cut.totalChi;
  $('prev').disabled=time===0;$('next').disabled=finished;
  scrub.value=Math.round(position(time)*Number(scrub.max));
  scrub.setAttribute('aria-valuetext',pct+' percent. '+counts);
  if(!timer){
    $('spoken').textContent=(ev?(before?'Before':'After')+' change '+k+'. ':'')+counts+'. '+title;
    for(const tr of $('rows').children)tr.classList.toggle('current',tr.rowIndex===k);
  }
}
function render(moving=false,only=-1){
  if(!cut||cachedTime!==time){
    cut=route.sliceAt(route.toX(time));
    ev=pending||!events.length?null:events[clamp(1,events.length,Math.floor(time+.5))-1];
    cachedTime=time;
  }
  if(only!==1)Draw.model(cams[0],time,moving,route);
  if(only!==0){
    const shown=Draw.mesh(cams[1],cut,ev,local,moving,true,route.identify(cut));
    $('faces').textContent=plural(local?shown:cut.totalF,'polygon');
    $('point').textContent=!ev?'Live cut':local&&!shown?'No polygons here':'◎ Change '+ev.index;
  }
  if(only===-1){info();timeline();updateMap()}
}
function stop(){
  cancelAnimationFrame(timer);timer=0;lastFrame=0;replaying=0;
  play.textContent=time>=route?.end?'↻ Replay':'▶ Play';
}
function seek(t,fast=false){
  time=clamp(0,route.end,t);
  if(!timer)play.textContent=time===route.end?'↻ Replay':'▶ Play';
  render(fast);
}
function save(){
  const url=new URL(location.href);
  url.search='';url.hash='';
  if(!original()||pending){
    url.searchParams.set('from',route.A.slice(0,2).join(','));
    if(!pending)url.searchParams.set('to',route.B.slice(0,2).join(','));
  }
  history.replaceState(null,'',url);
}
function pick(i,j,t=0,choosing=false,write=true){
  stop();hover=-1;
  route=Atlas.route(i,j);events=route.events;
  pending=choosing;anchor=-1;cut=null;local=false;
  $('isolate').setAttribute('aria-pressed',false);$('isolate').textContent='Isolate cells';
  $('routeName').textContent=label(i)+' → '+(pending?'?':label(j));
  $('direction').textContent=pending?'Choose a neighbor':(route.axis?'Vertical · v':'Horizontal · u')+' · '+plural(events.length,'change');
  $('reverse').hidden=pending;
  document.querySelector('.compare').hidden=pending;
  document.querySelector('.timeline').hidden=pending;
  $('jumps').hidden=pending;
  $('isolate').hidden=$('slow').hidden=!events.length||pending;
  $('before').textContent=events.length?'Before':'Start';
  $('after').textContent=events.length?'After':'End';
  spacing.disabled=!events.length;
  if(!events.length)spacing.value='true';
  else spacing.value=spacing.dataset.preferred||'equal';
  scrub.max=route.end*1000;
  for(const el of demos)el.setAttribute('aria-pressed',!pending&&i===center&&neighbors[i][+el.dataset.demo]===j);
  table();jumps();seek(t);
  if(write)save();
}
function jump(n,scroll=false){
  stop();seek(n===0||n===route.end||!events.length?n:n-.36);
  if(scroll){
    $('movie').scrollIntoView({block:'start'});
    $('after').focus({preventScroll:true});
  }
}
function tick(ts){
  const dt=lastFrame?Math.min(.12,(ts-lastFrame)/1000):0;
  lastFrame=ts;
  if(replaying){
    const t=time+dt*.21;
    if(t>=replaying+.43){stop();seek(Math.floor(t)+.43);return}
    seek(t,true);timer=requestAnimationFrame(tick);return;
  }
  const duration=clamp(6,50,route.end*1.55);
  const equal=spacing.value==='equal'&&events.length;
  const seconds=route.from===center&&time<4.45?2.3:clamp(.64,2.25,45/route.end);
  const t=equal?time+dt/seconds:route.toTime(Math.max(-route.step,route.toX(time)-route.step*dt/duration));
  if(t>=route.end-1e-9){stop();seek(route.end);return}
  seek(t,true);timer=requestAnimationFrame(tick);
}
function run(){
  if(time>=route.end)seek(0);
  play.textContent='Ⅱ Pause';timer=requestAnimationFrame(tick);
}
$('slow').onclick=()=>{
  stop();replaying=ev.index;seek(replaying-.43);
  play.textContent='Ⅱ Pause';timer=requestAnimationFrame(tick);
};
play.onclick=()=>{if(timer){stop();render()}else run()};
$('jumps').onclick=e=>{if(e.target.hasAttribute('data-go'))jump(+e.target.dataset.go)};
$('rows').onclick=e=>{if(e.target.hasAttribute('data-n'))jump(+e.target.dataset.n,true)};
$('before').onclick=()=>{stop();seek(ev?ev.index-.36:0)};
$('after').onclick=()=>{stop();seek(ev?ev.index+(['sphere_merge','sphere_pinch'].includes(ev.kind) ? .15 : .36):route.end)};
$('prev').onclick=()=>{stop();seek(!ev?time-.10:time<1?0:Math.floor(Math.min(time,route.end-.01))-.36)};
$('next').onclick=()=>{stop();seek(!ev?time+.10:time>=events.length?route.end:Math.floor(time)+1.36)};
$('reset').onclick=()=>{cams.forEach(c=>c.reset());render()};
$('isolate').onclick=()=>{
  local=!local;$('isolate').textContent=local?'Whole mesh':'Isolate cells';
  $('isolate').setAttribute('aria-pressed',local);cams[1].zoom=1;render(false,1);
};
spacing.onchange=()=>{spacing.dataset.preferred=spacing.value;stop();render()};
scrub.oninput=()=>{stop();seek(fromFraction(scrub.value/scrub.max),true)};
scrub.onchange=()=>render();
scrub.onkeydown=e=>{
  if(!['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key))return;
  e.preventDefault();stop();
  const sign=['ArrowRight','ArrowUp'].includes(e.key)?1:-1;
  const frac=clamp(0,1,position(time)+sign*(e.shiftKey ? .5 : .05)/route.end);
  seek(fromFraction(frac));
};
function orbit(el,i){
  const points=new Map(),cam=cams[i];
  const zoom=m=>{cam.zoom=clamp(.45,7,cam.zoom*m)};
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);points.set(e.pointerId,e)};
  el.onpointermove=e=>{
    const old=points.get(e.pointerId);
    if(!old)return;
    if(points.size===2){
      const p=[...points.values()].find(a=>a!==old);
      const dist=q=>Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY);
      zoom(dist(e)/Math.max(1,dist(old)));
    }else{
      cam.yaw+=(e.clientX-old.clientX)*.012;cam.tilt+=(e.clientY-old.clientY)*.012;
    }
    points.set(e.pointerId,e);render(true,i);
  };
  el.onlostpointercapture=e=>{points.delete(e.pointerId);render(false,i)};
  el.onwheel=e=>{e.preventDefault();zoom(Math.exp(-.0015*e.deltaY));render(false,i)};
  el.ondblclick=()=>{cam.reset();render(false,i)};
  el.onkeydown=e=>{
    if(e.key==='ArrowLeft')cam.yaw-=.16;
    else if(e.key==='ArrowRight')cam.yaw+=.16;
    else if(e.key==='ArrowDown')cam.tilt+=.16;
    else if(e.key==='ArrowUp')cam.tilt-=.16;
    else if(e.key==='+'||e.key==='=')zoom(1.15);
    else if(e.key==='-')zoom(1/1.15);
    else if(e.key==='Home')cam.reset();else return;
    e.preventDefault();render(false,i);
  };
}
origin.innerHTML=dots.map((d,i)=>'<option value="'+i+'">'+label(i)+'</option>').join('');
origin.onchange=()=>startAt(+origin.value);
for(const el of arrows)el.onclick=()=>step(+el.dataset.dir);
for(const el of demos)el.onclick=()=>go(center,neighbors[center][+el.dataset.demo]);
$('reverse').onclick=()=>{
  const t=time===0?0:route.end-time;
  pick(route.to,route.from,t);run();
};
$('larger').onclick=()=>{stop();render();$('largeMap').showModal();drawMap($('bigAtlas'))};
$('closeMap').onclick=()=>$('largeMap').close();
document.querySelectorAll('[data-path]').forEach(el=>el.onclick=()=>{
  go(center,neighbors[center][+el.dataset.path]);$('movie').scrollIntoView({block:'start'});
});
document.querySelectorAll('[data-lesson]').forEach(el=>el.onclick=()=>{
  pick(center,neighbors[center][2]);jump(+el.dataset.lesson,true);
});
wireMap($('atlas'));wireMap($('bigAtlas'));
orbit($('model'),0);orbit($('mesh'),1);
function open(){
  const params=new URLSearchParams(location.search);
  const parse=key=>{
    const value=params.get(key)||'';
    return /^-?\d,-?\d$/.test(value)?find(...value.split(',').map(Number)):-1;
  };
  const a=parse('from'),b=parse('to'),pair=a>=0&&b>=0&&neighbors[a].includes(b);
  const i=a<0?center:a,j=pair?b:a===-1?neighbors[center][2]:neighbors[i].find(n=>n>=0);
  pick(i,j,0,a>=0&&!pair,false);
  const m=location.hash.match(/^#(before|after)-(\d+)$/);
  if(!pending&&m&&+m[2]>=1&&+m[2]<=events.length){
    seek(+m[2]+(m[1]==='after' ? .36 : -.36));$('movie').scrollIntoView();
  }
}
addEventListener('hashchange',open);open();
new ResizeObserver(()=>render()).observe($('movie'));
new ResizeObserver(()=>drawMap($('bigAtlas'))).observe($('bigAtlas'));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){stop();render()}});
})();
