(()=>{
'use strict';
const $=id=>document.getElementById(id), nav=[...document.querySelectorAll('nav a')];
const fmt=(x,d=2)=>x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const sup=['','','²','³','⁴'];
const files={shell:['shell-data.js','SHELL3'],discrete:['vertex-data.js','VERTEX'],core:['core-data.js','CORE_MESH']};
const cache={};
function data(key){
  const [file,name]=files[key];
  return cache[key]??=new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src=file;
    s.onload=()=>window[name]?resolve(window[name]):reject();
    s.onerror=reject;
    document.head.append(s);
  });
}
let view,timer,active,revision=0;
try{view=createView(document.querySelector('canvas'));$('home').onclick=view.home}
catch(e){console.error(e);$('home').hidden=true}
function stop(){
  clearInterval(timer);timer=null;
  if($('run'))$('run').textContent=$('run').dataset.label;
}
function player(label,advance,ms=100){
  const btn=$('run');
  btn.dataset.label=label;
  btn.textContent=label;
  btn.onclick=()=>{
    if(timer){stop();return}
    btn.textContent='Ⅱ Pause';
    timer=setInterval(()=>{if(!advance())stop()},ms);
  };
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if($('sweep'))$('sweep').textContent='Sweep angle'}});
function slider(id,name,min,max,step,value){
  return `<label><span>${name}</span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output id="${id}Val" for="${id}"></output></label>`;
}
function read(id,value,text){$(id).value=value;$(id+'Val').textContent=text}
function buttons(id,items,selected,onChange){
  const list=items.map((item,i)=>{
    const b=document.createElement('button');b.textContent=item;
    b.onclick=()=>{select(i);onChange(i)};
    $(id).append(b);return b;
  });
  function select(i){list.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}
  select(selected);
}
function stats(...values){
  $('metrics').innerHTML=values.map(([label,value])=>`<div class="stat">${label}<b>${value}</b></div>`).join('');
}
function chart(series,index,reference=0,other=null){
  const high=Math.max(...series,...(other||[]),reference)*1.04||1;
  const x=i=>4+392*i/Math.max(1,series.length-1),y=v=>61-56*v/high;
  const trace=(arr,color,end)=>`<polyline fill="none" stroke="${color}" stroke-width="2.4" points="${arr.slice(0,end).map((v,i)=>x(i)+','+y(v)).join(' ')}"/>`;
  const dot=(arr,color)=>`<circle cx="${x(index)}" cy="${y(arr[index])}" r="3.7" fill="${color}"/>`;
  $('chart').innerHTML=`<svg viewBox="0 0 400 65" preserveAspectRatio="none" aria-hidden="true">
    <path stroke="#aaafa6" stroke-dasharray="4 4" d="M4 ${y(reference)}H396"/>
    ${trace(series,'#b2cdc2')}${trace(series,'#00675f',index+1)}
    ${other?trace(other,'#af4d24')+dot(other,'#af4d24'):''}${dot(series,'#00675f')}</svg>`;
}
function chapter(type,title,story,tag,summary,formula){
  $('tag').textContent=tag;
  $('kicker').textContent=`Step 0${nav.findIndex(a=>a.id===active)+1} / 06  ·  ${type}`;
  $('title').textContent=title;
  $('story').innerHTML=`<p>${story}</p>`;
  document.querySelector('#math summary').textContent=summary;
  $('formula').innerHTML=formula;
}
function smooth(n){
  const four=n===4;
  chapter('Live calculation',four?'Now bend an ordinary S⁴':'Where does it bend?',
    four?'This cut looks familiar. But at each point there are now <b>four</b> directions to bend. Press Minimize to change the whole S⁴. The score includes the two dimensions hidden from view.':
    'Imagine tracing a line along the shape, then around its waist. Add those two signed bends to get <b>mean curvature</b> H. Square it and add it over the surface. Can you lower the total?',
    four?'S⁴ in ℝ⁵  ·  central S² slice':'S² in ℝ³  ·  full surface',
    four?'How can a single slice give the full S⁴ energy?':'How is a step calculated?',
    `<p>Start with the outline x = a cos t, r = sin t (1 − b sin⁶ t), from t = 0 to π. Stretch changes a. Pinch changes b. At each x, sweep the radius r through ${four?'a whole S³ in four transverse coordinates. We show only two of those coordinates, setting the other two to zero':'a circle in the two transverse coordinates'}.</p>
     <p>Let s be speed along the outline. The bend along it is κ = (x′r″ − r′x″)/s³. ${four?'Each of the three transverse directions contributes':'The transverse direction contributes'} k = −x′/(rs). Thus H = κ + ${four?'3':''}k.</p>
     <p class="eq">W${four?'₄':'₂'} = ${four?'2π²':'2π'} ∫₀<sup>π</sup> |H|${sup[n]} r${four?'³':''} s dt</p>
     <p>The factor ${four?'2π²r³':'2πr'} counts all the points swept out at this radius. Every one has the same H by symmetry. An arbitrary slice of an asymmetric sphere would tell us much less.</p>
     <p>We use Simpson’s rule with 384 intervals, estimate the slope of log W by small changes to each slider, then step downhill. If the score fails to decrease, we halve the step and try again. Only these two parameters can move. This demonstrates restricted minimization on the standard sphere.</p>
     <p>The round value here is ${four?'2,048π² / 3':'16π. Many texts average the two bends before squaring, giving 4π instead'}. Color shows |H|/${n} from blue at zero through green near one to orange above 2.5. Lighting adds shading.</p>`);
  $('controls').innerHTML=slider('a','Stretch',.65,1.6,.001,1.27)+slider('b','Pinch',0,.68,.001,.63)+
    '<div class="row"><button id="run" class="primary"></button><button id="one">One step</button><button id="reset">Reset</button></div>';
  let a,b,history,done;
  const ref=Bending.round(n);
  function update(){
    const W=Bending.integral(n,a,b),ratio=W/ref;
    history.push(ratio);
    read('a',a,a.toFixed(3));read('b',b,b.toFixed(3));
    view?.smooth(n,a,b);
    stats(['Energy',fmt(W)],['÷ round',fmt(ratio,3)+'×'],['Steps',history.length-1]);
    chart(history,history.length-1,1);
    $('takeaway').innerHTML=done?
      (ratio<1.00001?'At the round value to numerical precision. '+(four?'This family started with the ordinary smooth structure. Smoothing cannot turn it into E or X.':'Try changing the size next. Would a tiny sphere cost less?'):'No smaller step was accepted. Try a different start.'):
      'Green tracks energy divided by the round value of '+fmt(ref)+'. The dashed line marks 1×. '+(four?'This family always has ordinary topology and smooth structure.':'At a tight waist the two bends can cancel, leaving a blue band.');
    $('run').disabled=$('one').disabled=done;
  }
  function start(x,y){stop();a=x;b=y;history=[];done=false;update()}
  function advance(){
    const next=Bending.step(n,a,b);
    if(next){a=next.a;b=next.b}
    else {done=true;history.pop()}
    update();return !done;
  }
  player('▶ Minimize',advance,85);
  $('one').onclick=()=>{stop();advance()};
  $('reset').onclick=()=>start(1.27,.63);
  $('a').oninput=$('b').oninput=()=>start(+$('a').value,+$('b').value);
  $('reset').click();
}
function scale(){
  chapter('Live calculation','Can we cheat by shrinking?',
    'Take a perfectly round sphere and halve its radius. Each bend doubles, but there is less surface to cover. Which effect wins? Try the same move in each dimension.',
    'Round sphere','Why raise curvature to the dimension?',
    `<p>A round Sⁿ of radius R has n bends, each 1/R. Its n-dimensional area is |Sⁿ|Rⁿ, where |Sⁿ| is the unit sphere’s area. For a power p the total is</p>
     <p class="eq">∫ |H|<sup>p</sup> dA = |Sⁿ| n<sup>p</sup> R<sup>n−p</sup>.</p>
     <p>For p = 2 on S⁴, half the radius means a quarter of the energy. Choosing p = n cancels the scale factor on any shape. This is the scale-invariant generalization of Willmore energy we use here. Higher dimensions admit other bending energies too.</p>`);
  $('controls').innerHTML='<div class="row" id="dims"></div>'+slider('radius','Radius',.35,1.5,.01,1)+'<div class="row"><button id="half">Half size</button><button id="unit">Unit size</button></div>';
  let n=4;
  function update(){
    const R=+$('radius').value;
    read('radius',R,R.toFixed(2));
    $('tag').textContent='Round S'+sup[n]+(n>2?' · central S² slice':' · full surface');
    view?.smooth(n,1,0,R,true);
    const square=r=>Bending.round(n,2,r)/Bending.round(n,2);
    stats(['Power 2',fmt(square(R))+'×'],['Power n','1.00×'],['|H|',fmt(n/R)]);
    chart(Array(116).fill(1),Math.round(R*100)-35,1,Array.from({length:116},(_,i)=>square((35+i)/100)));
    $('takeaway').innerHTML=`From small to large radius, each curve compares with its own unit sphere. <b style="color:#a64221">Squared</b> bending ${n===2?'coincides with the flat green line.':'changes with size. The <b style="color:#00675f">power n</b> stays flat.'}`;
  }
  buttons('dims',['S²','S³','S⁴'],2,i=>{n=i+2;update()});
  $('half').onclick=()=>{$('radius').value=.5;update()};
  $('unit').onclick=()=>{$('radius').value=1;update()};
  $('radius').oninput=update;update();
}
function replay(D,vertex){
  chapter('Recorded experiment',vertex?'Remove the round target':'Give the mesh a memory',
    vertex?'This time each tetrahedron prefers to be regular. No one tells the whole mesh to be round. Play the run and watch how far the cubic bending score gets toward <b>533</b>.':
    'Imagine a rubber sheet that remembers its shape. Here the sheet is three-dimensional, made of tetrahedra in four-space. Stretch it into a box or a dumbbell, then let it return to its round rest shape.',
    'S³ in ℝ⁴ · sliding 2D cut',
    vertex?'What does the vertex solver minimize?':'What makes the rubber spring back?',
    vertex?`<p>At vertex v give it a quarter of each neighboring tetrahedron’s volume. Call that share mᵥ. To estimate the mean curvature vector, apply the finite-element stiffness matrix K to the coordinate vector x and divide by the volume share.</p>
     <p class="eq">W₃,ₕ = c ∑ mᵥ |(Kx)ᵥ / mᵥ|³</p>
     <p>We set c = ${D.runs[0].c.toFixed(4)} so that the round reference mesh scores 54π². The mesh has 544 vertices and 3,072 tetrahedra. This calibration fixes one number, without imposing a preferred position for each vertex.</p>
     <p>Each implicit time step seeks a nearby shape with lower energy. The solver minimizes stretch + 0.05 W₃,ₕ plus a penalty for moving too far in one step. It uses projected Newton steps and a line search. The plot shows the bending term before weighting. The total omits the temporary movement penalty.</p>
     <p><b>A warning from an earlier test.</b> A different formula based on the angle between neighboring tetrahedra reached 95–111, far below the smooth lower bound. The mesh could change the volumes beside a hinge and fool the formula. Even the new estimate needs tests on finer meshes.</p>`:
    `<p>The boundary of a four-dimensional cube gives us an S³ mesh with 2,800 vertices and 16,464 tetrahedra. The solver remembers the edge lengths and the angles at the shared triangular faces of a round reference mesh.</p>
     <p class="eq">Total = stretch + 0.05 × hinge penalty</p>
     <p>The Saint Venant–Kirchhoff stretch term measures changes in each tetrahedron’s metric. The hinge penalty charges for changing the bend at each shared face. An implicit step penalizes large movements and uses projected Newton iterations. The round target can make both terms vanish. The next experiment removes that advantage.</p>`);
  $('formula').innerHTML+='<p>The cut intersects tetrahedra at fixed fourth coordinate w. Move it as a percentage of the maximum |w| in this frame. The camera fits the mesh as it changes. Colors estimate |H| / 3 at vertices and interpolate along edges. All reported numbers use the full mesh. Radius spread means standard deviation divided by mean distance from the center.</p>';
  $('controls').innerHTML=(vertex?'':'<div class="row" id="runs"></div>')+slider('frame','Frame',0,1,1,0)+slider('w','Cut position',-85,85,1,0)+
    '<div class="row"><button id="run" class="primary"></button><button id="one">One step</button><button id="reset">Restart</button></div>';
  let frames,i;
  function draw(){
    const f=frames[i],w=+$('w').value;
    read('frame',i,i+' / '+(frames.length-1));read('w',w,w+'%');
    view?.shell(D,f,w/100);
    const score=vertex?'W3':'E',end=i===frames.length-1;
    stats(vertex?['Cubic bending',fmt(f.W3,1)]:['Stretch',fmt(f.mem)],['Total energy',f.E<.001?' < 0.001':fmt(f.E)],['Radius spread',f.round<.0001?'< 0.01%':fmt(f.round*100,2)+'%']);
    chart(frames.map(f=>f[score]),i,vertex?Bending.round(3):0);
    $('one').disabled=end;
    $('run').dataset.label=end?'↺ Replay':'▶ Play';
    if(!timer)$('run').textContent=$('run').dataset.label;
    $('takeaway').innerHTML=vertex?'Cubic bending falls from 1,803 to 613. The dashed line is the smooth round value. The solver also pays for stretching, so this run cannot give a pure Willmore minimum.':
      'The curve tracks total elastic energy. Move the cut through the shape. A smaller cross-section leaves the full mesh score unchanged.';
  }
  function start(j){
    stop();frames=D.runs[j].frames;i=0;$('frame').max=frames.length-1;draw();
  }
  if(!vertex)buttons('runs',['Box','Dumbbell'],0,start);
  player('▶ Play',()=>{i=(i+1)%frames.length;draw();return i<frames.length-1},135);
  $('one').onclick=()=>{stop();i++;draw()};
  $('frame').oninput=()=>{stop();i=+$('frame').value;draw()};
  $('w').oninput=draw;
  $('reset').onclick=()=>{stop();i=0;draw()};
  start(0);
}
function core(D){
  chapter('Research in progress','Which faces get joined?',
    'Start with a four-dimensional piece with eight boundary faces. Sweep a cut through its boundary. Switch the coloring to see which faces each construction uses together. Select a color below to isolate its faces.',
    '4D core · boundary slice','What would it take to minimize on E or X?',
    `<p><b>1. Build the core.</b> Larch took the complex coordinate x in a ring and y on a sphere, then removed neighborhoods of the four graphs y = ±x ± 1. The compact model has ${fmt(D.stats.pentachora,0)} four-dimensional simplices. Its boundary contains ${fmt(D.stats.boundary_tets,0)} tetrahedra. Only this boundary is loaded here.</p>
    <p>The slider fixes the angle of x. Each intersected boundary tetrahedron yields a triangle or quadrilateral. Direction in the picture encodes y. Distance from the center encodes the size of x. The view fits the outer shell at each angle. Cutaway removes the front half so you can see inside. These display coordinates distort distances and do not supply a metric for the energy.</p>
    <p><b>2. Close the manifold.</b> This mesh models the core in Alpöge and Claude’s X construction. The overlay for OpenAI’s E uses the matching face labels. A label such as 13 marks where points 1 and 3 collide. A separate E candidate now has the four connecting pieces and caps. Its markings still need verification. <a href="../../#willmore">See the E candidate relax →</a> For X, implement the pairings, folds, second copy and <a href="../skeleton/flow.html#surgery">torus surgery</a>. Verify the local neighborhoods and the actual smooth gluing maps. Matching a diagram cannot establish smooth equivalence.</p>
    <p><b>3. Choose the geometry.</b> To use the same bound as in step 5, we would need a smooth embedding in ℝ⁵. Whether that model is available for either construction is an additional question. An immersion with crossings or a higher-dimensional ambient space would require a fresh look at the assumptions.</p>
    <p><b>4. Test the energy.</b> First reproduce the known ordinary S⁴ value on finer and finer meshes. Check for collapsed cells, self-intersections and sensitivity to the starting shape. Only then compare runs on closed models. A numerical search alone cannot prove an infimum.</p>`);
  $('controls').innerHTML='<div class="row" id="wiring"></div>'+slider('angle','Cut angle',0,360,1,30)+'<div class="row"><button id="cut" aria-pressed="true">Cutaway</button><button id="sweep">Sweep angle</button></div>';
  $('legend').textContent='Color groups boundary faces';
  const colors=[[.32,.86,.77],[1,.55,.29],[.60,.66,1],[1,.84,.41]];
  let mode=0,cut=true,focus=-1;
  $('math').open=true;
  let groups;
  function wiring(j){
    mode=j;focus=-1;
    groups=(mode?[[14,24],[45,15],[25,35,13,23]]:[[13,14],[15,35],[23,25],[24,45]])
      .map((ids,i)=>({ids,color:colors[i]}));
    $('metrics').replaceChildren();
    groups.forEach(({ids,color},i)=>{
      const button=document.createElement('button');
      button.className='pair';
      const css='rgb('+color.map(c=>Math.round(215*c)).join(',')+')';
      button.innerHTML=`<i style="background:${css}"></i>${mode&&i===2?'Fold separately · '+ids.join(', '):ids.join(' ↔ ') }`;
      button.onclick=()=>{focus=focus===i?-1:i;draw()};
      $('metrics').append(button);
    });
    draw();
  }
  function draw(){
    const angle=+$('angle').value;
    read('angle',angle,angle+'°');
    const hit=view?.core(D,angle,cut,groups,focus);
    [...$('metrics').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===focus));
    $('takeaway').innerHTML=(hit?`The full cut crosses ${fmt(hit.count,0)} boundary tetrahedra. `:'')+
      (focus<0?'This view shows the core before gluing. ': 'Select the same group again to restore all faces. ')+
      '<a href="../skeleton/#wiring">Compare the wirings →</a>';
  }
  buttons('wiring',['E · bars','X · pairs & folds'],0,wiring);
  $('cut').onclick=()=>{cut=!cut;$('cut').setAttribute('aria-pressed',cut);draw()};
  function halt(){stop();$('sweep').textContent='Sweep angle'}
  $('angle').oninput=()=>{halt();draw()};
  $('sweep').onclick=()=>{
    if(timer){halt();return}
    $('sweep').textContent='Ⅱ Pause';
    timer=setInterval(()=>{$('angle').value=(+$('angle').value+2)%360;draw()},90);
  };
  wiring(0);
}
function route(){
  const id=location.hash.slice(1)||'bend';
  const i=nav.findIndex(a=>a.id===id);
  if(active===id||i<0&&active)return;
  stop();
  const token=++revision,idx=Math.max(0,i);
  active=nav[idx].id;
  nav.forEach((a,k)=>k===idx?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
  for(const [key,target,alt,label] of [['prev',idx-1,'../../#construction','Spheres & knots'],['next',idx+1,'#notes','Read the result']]){
    $(key).href=nav[target]?.hash||alt;
    const text=nav[target]?.textContent||label;
    $(key).textContent=key==='prev'?'← '+text:text+' →';
  }
  $('math').open=false;
  if(active==='four'){
    $('next').href='shell4.html';
    $('next').textContent='5B · Try the full mesh →';
  }
  if(active==='core'){
    $('prev').href='compare.html';
    $('prev').textContent='← Compare meshes';
  }
  $('legend').innerHTML='Low <i></i> High |H|';
  for(const key of ['tag','title','kicker','story','controls','metrics','chart','takeaway','formula','notice'])$(key).replaceChildren();
  $('metrics').className=active==='core'?'pairs':'';
  view?.clear();view?.home();
  function ready(){
    $('notice').textContent=view?'':'3D requires WebGL 2. The controls and calculations still work.';
    if(!view)$('notice').style.pointerEvents='none';
  }
  if(files[active]){
    $('notice').textContent='Loading mesh…';$('math').hidden=true;
    data(active).then(D=>{
      if(token!==revision)return;
      if(active==='core')core(D);else replay(D,active==='discrete');
      $('math').hidden=false;ready();
    }).catch(err=>{
      if(token!==revision)return;
      console.error(err);delete cache[active];
      $('notice').textContent='The mesh could not load.';
      $('controls').innerHTML='<button id="retry">Retry</button>';
      $('retry').onclick=()=>{active=null;route()};
    });
  }else{
    $('math').hidden=false;
    if(active==='scale')scale();else smooth(active==='four'?4:2);
    ready();
  }
}
window.addEventListener('hashchange',route);
route();
})();
