'use strict';
const $=id=>document.getElementById(id);
const pressed=(el,on)=>el.setAttribute('aria-pressed',on);
const plural=(n,word)=>n+' '+word+(n===1?'':'s');
const minus=x=>String(x).replace('-','−');
const dot=i=>'<span class="dot" style="--dot:'+palette[i]+'"></span>';
const diagram=new View('diagram',true), space=new View('space',false);
let link,C,state,gen,chosen,order;
let mirror=false,mod2=true,balls=false,chains=false,playing=null,spinning=false;
for(const [key,value] of Object.entries(links))$('link').add(new Option(value.name,key));
function logo(){
  const points=sampleLoop(links.trefoil,resolve(links.trefoil,null).loops[0]);
  const parts=segments(points,p=>p.z+.323,p=>p);
  $('logo').innerHTML=parts.map(({pts})=>'<polyline points="'+pts.map(p=>[p.x*51,-p.y*51].join(',')).join(' ')+'" fill="none" stroke="#086d6f" stroke-linecap="round" stroke-width="8"/>').join('');
}
logo();
function loadLink(keep=false){
  stop();
  const old=state?.bits, mask=gen?.m, i=chosen?.i,j=chosen?.j;
  const source=links[$('link').value];
  link={...source,word:source.word.map(k=>mirror?-k:k)};
  C=complex(link,mod2);
  order=[C.original,...C.states.slice().sort((a,b)=>a.h-b.h)];
  chosen=(keep&&C.get(i,j))||(C.get(2,5)?.dim&&C.get(2,5))||[...C.groups.values()].find(g=>g.dim);
  $('flip').disabled=!C.n;
  pressed($('flip'),mirror);pressed($('f2'),mod2);pressed($('q'),!mod2);
  if(!keep){spin(false);diagram.reset();space.reset()}
  selectState(keep&&old!=null?C.byBits.get(old):C.original,keep?mask:0);
}
function selectState(s,mask=0){
  state=s;gen=s.gens?.[mask];
  const original=s===C.original;
  $('radiusMovie').href='radius.html?link='+$('link').value+(mirror?'&mirror=1':'')+(original?'':'&bits='+s.bits);
  if(gen)chosen=gen.g;
  $('diagramTitle').textContent=original?'Link diagram':'Smoothing';
  $('linkTitle').textContent=original?'Spatial link':'Resolved circles';
  $('stats').innerHTML=original?'<b>'+link.name+(mirror&&C.n?' · mirror':'')+'</b> · '+plural(s.c,'component')+' · '+plural(C.n,'crossing')+(C.n?' ('+(C.n-C.neg)+'+, '+C.neg+'−)':''):
    '<b>State '+(s.bits||'∅')+'</b> · '+plural(s.c,'circle')+' · '+plural(s.gens.length,'generator')+' · i = '+minus(s.i)+' <span id="liveLetters"></span>';
  diagram.draw(link,s);space.draw(link,s,balls);
  renderCube();table();detail();algebra();
}
function nodeClick(s){stop();selectState(s)}
function renderCube(){
  const {n}=C, graph=$('graph');
  graph.style.minHeight=n===5?'366px':'';
  const W=graph.clientWidth,H=graph.clientHeight,pts=new Map();
  const columns=Array.from({length:n+1},(_,h)=>C.states.filter(s=>s.h===h));
  const compact=n>=4;
  const size=compact?Math.min(51,W/(n+1)-3):Math.min(n<2?102:76,W/(n+1)-5,(H/Math.max(...columns.map(c=>c.length)))-25);
  const mx=size/2+3;
  columns.forEach((col,h)=>col.forEach((s,j)=>{
    const x=n?mx+(W-2*mx)*h/n:W/2;
    const y=(j+.5)*H/col.length;
    pts.set(s,{x,y});
  }));
  let paths='';
  for(const {s,t} of C.edges){
    const a=pts.get(s),b=pts.get(t),lit=state===s||state===t;
    const shorten=compact?size*.42:size*.25;
    const path='M'+(a.x+shorten)+','+a.y+'L'+(b.x-shorten)+','+b.y;
    const edge='<path d="'+path+'" stroke="'+(lit?'#168984':n===5?'#d7ded8':'#b7c7c1')+'" stroke-width="'+(lit?2:1.25)+'" fill="none"/>';
    paths=lit?paths+edge:edge+paths;
  }
  graph.innerHTML='<svg aria-hidden="true">'+paths+'</svg>';
  for(const s of C.states){
    const b=document.createElement('button'),{x,y}=pts.get(s);
    b.className='vertex';
    const caption=(s.bits||'∅')+' · '+plural(s.c,'circle')+' · '+plural(s.gens.length,'generator');
    b.title=caption;b.setAttribute('aria-label','Resolution '+caption);
    b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+size+'px';
    if(compact){
      b.style.fontSize=n===5?'10px':'12px';
      b.style.backgroundColor=state===s?'#cceee4':'#fdfdf9';
      b.style.borderColor=state===s?'#047276':'#cfd9d1';
      b.innerHTML=s.bits+'<span style="line-height:5px">'+s.loops.map((_,i)=>'<i style="display:inline-block;width:5px;height:5px;margin:0 1px;border:1.3px solid '+palette[i]+';border-radius:50%"></i>').join('')+'</span>';
    }else b.innerHTML=miniature(link,s)+(s.bits||'∅');
    pressed(b,state===s);b.onclick=()=>nodeClick(s);
    graph.append(b);
  }
  const original=state===C.original;
  pressed($('orig'),original);
  $('bits').replaceChildren();
  for(let k=0;k<n;k++){
    const b=document.createElement('button'),bits=original?'0'.repeat(n):state.bits;
    b.textContent=original?'·':bits[k];b.title='Crossing '+(k+1);
    b.setAttribute('aria-label',b.title+' · '+(original?'resolve here first':'toggle smoothing'));
    pressed(b,bits[k]==='1');
    b.onclick=()=>nodeClick(C.byBits.get(bits.slice(0,k)+(1-Number(bits[k]))+bits.slice(k+1)));
    $('bits').append(b);
  }
  $('numStates').textContent=plural(C.states.length,'state');
  const info=$('cubeInfo');
  if(original){
    info.textContent=n?'Choose a state to smooth all crossings. Each edge changes one 0 to 1, from left to right.':'With no crossings there is one state. Its circles already give all the homology.';
  }else{
    info.textContent=state.edges.length?'Next moves  ':n?'All crossings are 1. This state has no outgoing differential.':'No crossing to change. The differential is zero.';
    for(const e of state.edges){
      const b=document.createElement('button');
      b.textContent=(e.merge?'Merge':'Split')+' → '+e.t.bits;
      b.onclick=()=>nodeClick(e.t);info.append(b);
    }
  }
}
new ResizeObserver(()=>{if(C)renderCube()}).observe($('graph'));
function table(){
  pressed($('kh'),!chains);pressed($('chains'),chains);
  $('ranksTitle').textContent=chains?'Chain groups':'Bigraded homology';
  const all=[...C.groups.values()],rows=[...new Set(all.map(g=>g.j))].sort((a,b)=>b-a);
  const cols=Array.from({length:C.n+1},(_,h)=>h-C.neg);
  const el=$('table');
  el.style.gridTemplateColumns='43px repeat('+cols.length+',1fr)';
  el.innerHTML='<span class="corner">j / i</span>'+cols.map(i=>'<span class="axis">'+minus(i)+'</span>').join('');
  for(const j of rows){
    el.insertAdjacentHTML('beforeend','<span class="axis">'+minus(j)+'</span>');
    for(const i of cols){
      const g=C.get(i,j);
      if(!g){el.insertAdjacentHTML('beforeend','<span class="zero">·</span>');continue}
      const b=document.createElement('button');
      b.textContent=chains?g.gens.length:g.dim;
      if(!Number(b.textContent))b.className='empty';
      b.title='i = '+i+', j = '+j+' · '+plural(g.gens.length,'generator')+' · rank '+g.dim;
      b.setAttribute('aria-label',b.title);pressed(b,g===chosen);
      b.onclick=()=>{stop();chosen=g;table();detail()};
      el.append(b);
    }
  }
  const count=all.reduce((s,g)=>s+g.gens.length,0);
  $('total').innerHTML='<span><b>'+count+'</b> generators &nbsp; · &nbsp; Total rank <b>'+C.rank+'</b></span><span>i horizontal &nbsp; · &nbsp; j vertical</span>';
  const terms=[];
  for(const j of rows.slice().reverse()){
    const v=all.filter(g=>g.j===j).reduce((s,g)=>s+(-1)**g.i*g.dim,0);
    if(!v)continue;
    terms.push((v<0?' − ':terms.length?' + ':'')+(Math.abs(v)===1&&j?'':Math.abs(v))+(j?'<i>q</i>'+(j===1?'':'<sup>'+minus(j)+'</sup>'):''));
  }
  $('euler').innerHTML='χ<sub>q</sub> = '+(terms.join('')||'0');
}
function letters(b){
  return '<span class="letters">'+b.s.loops.map((_,i)=>'<i style="color:'+palette[i]+'">'+((b.m>>i&1)?'X':'1')+'</i>').join('')+'</span>';
}
function sum(parent,entries){
  const row=document.createElement('div');row.className='sum';
  entries.forEach(({dest:b,coeff},i)=>{
    row.append((coeff<0?' − ':i?' + ':'')+(Math.abs(coeff)===1?'':Math.abs(coeff)));
    const t=document.createElement('button');t.className='term';
    t.innerHTML=(b.s.bits||'∅')+' '+letters(b);pressed(t,b===gen);
    t.title='Show this labeled resolution';
    t.onclick=()=>{stop();selectState(b.s,b.m)};
    row.append(t);
  });
  if(!entries.length)row.textContent='0';
  parent.append(row);
}
function detail(){
  const g=chosen;
  $('groupTitle').textContent='Bidegree ('+minus(g.i)+', '+minus(g.j)+')';
  $('fieldName').textContent=mod2?'𝔽₂':'ℚ';
  $('calculation').innerHTML='<div class="fraction"><div><b>'+g.cycles.length+'</b>Cycles</div><span>−</span><div><b>'+g.image.length+'</b>Boundaries</div><span>=</span><div><b>'+g.dim+'</b>Rank</div></div>'+
    '<p class="desc">Chain dimension '+g.gens.length+'. The outgoing map has rank '+(g.gens.length-g.cycles.length)+'. The incoming map has rank '+g.image.length+'.</p>';
  const el=$('terms');
  if(chains||!g.dim){
    el.innerHTML='<h3>Chain generators</h3><p class="desc">Choose a labeled state to inspect its differential.</p>';
    const row=document.createElement('div');row.className='legend';
    for(const dest of g.gens)sum(row,[{dest,coeff:1}]);
    el.append(row);
  }else{
    el.innerHTML='<h3>Cycle representative'+(g.dim===1?'':'s')+'</h3><p class="desc">Choose a term to see its circles and labels.</p>';
    for(const v of g.reps)sum(el,v.map((coeff,i)=>({dest:g.gens[i],coeff})).filter(t=>t.coeff));
  }
}
diagram.onLabel=k=>{
  if(!gen)return;
  stop();gen=state.gens[gen.m^(1<<k)];chosen=gen.g;detail();algebra();table();
};
function algebra(){
  const el=$('algebra');el.hidden=!gen;
  if(!gen)return;
  for(const {el,circle} of diagram.labels){
    el.textContent=gen.m>>circle&1?'X':'1';
    el.title='Toggle label on circle '+(circle+1);
    el.setAttribute('aria-label',el.title+' · '+el.textContent);
  }
  $("liveLetters").innerHTML=letters(gen)+" &nbsp; j = "+minus(gen.g.j);
  el.innerHTML='<div><h2>Circle labels · '+(state.bits||'∅')+'</h2><div class="legend" id="labels"></div><p class="desc">Click a label to switch between 1 and X.</p></div><div><h2>Differential at ('+minus(gen.g.i)+', '+minus(gen.g.j)+')</h2><div id="maps"></div></div>';
  state.loops.forEach((_,k)=>{
    const b=document.createElement('button');b.title='Circle '+(k+1);
    b.innerHTML=dot(k)+((gen.m>>k&1)?'X':'1');
    b.onclick=()=>diagram.onLabel(k);
    $('labels').append(b);
  });
  for(const e of state.edges){
    const row=document.createElement('div');row.className='edge';
    row.innerHTML='<span>'+(e.merge?'Merge':'Split')+' at '+(e.k+1)+' &nbsp; →</span>';
    sum(row,gen.out.filter(({dest})=>dest.s===e.t));
    $('maps').append(row);
  }
  if(!gen.out.length)$('maps').insertAdjacentHTML('beforeend','<p class="desc">d = 0. This generator is a cycle.</p>');
}
function step(delta){selectState(order[(order.indexOf(state)+delta+order.length)%order.length])}
function stop(){
  clearInterval(playing);playing=null;
  $('movie').innerHTML='<svg><use href="#play"/></svg>';
  $('movie').title='Play resolutions';$('movie').setAttribute('aria-label',$('movie').title);
}
$('movie').onclick=()=>{
  if(playing){stop();return}
  $('movie').innerHTML='<svg><use href="#pause"/></svg>';
  $('movie').title='Pause resolutions';$('movie').setAttribute('aria-label',$('movie').title);
  step(1);playing=setInterval(()=>{if(!document.hidden)step(1)},2000);
};
$('back').onclick=()=>{stop();step(-1)};
$('forward').onclick=()=>{stop();step(1)};
$('orig').onclick=()=>nodeClick(C.original);
$('link').onchange=()=>{mirror=false;loadLink()};
$('flip').onclick=()=>{mirror=!mirror;loadLink()};
$('f2').onclick=()=>{mod2=true;loadLink(true)};
$('q').onclick=()=>{mod2=false;loadLink(true)};
$('kh').onclick=()=>{chains=false;table();detail()};
$('chains').onclick=()=>{chains=true;table();detail()};
$('guide').onclick=()=>{stop();spin(false);$('manual').showModal()};
$('net').onclick=()=>{diagram.grid=!diagram.grid;pressed($('net'),diagram.grid);diagram.paint()};
for(const key of ['stereo','balls'])$(key).onclick=()=>{
  balls=key==='balls';pressed($('stereo'),!balls);pressed($('balls'),balls);
  space.draw(link,state,balls);
};
function spin(enabled){
  if(enabled===spinning)return;
  spinning=enabled;pressed($('rotate'),enabled);
  if(!enabled)return;
  let prev=performance.now();
  function frame(now){
    if(!spinning)return;
    const a=Math.min(.08,(now-prev)/1000)*.47;prev=now;
    diagram.turn(a,0);space.turn(a,0);requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
$('rotate').onclick=()=>spin(!spinning);
diagram.onDrag=space.onDrag=()=>spin(false);
$('home').onclick=()=>{spin(false);diagram.reset();space.reset()};
const initial=new URLSearchParams(location.search);
if(Object.hasOwn(links,initial.get('link')))$('link').value=initial.get('link');
mirror=initial.get('mirror')==='1';
loadLink();
if(C.byBits.has(initial.get('bits')))selectState(C.byBits.get(initial.get('bits')));
