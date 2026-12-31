(()=>{
  'use strict';
  const $=id=>document.getElementById(id),each=(sel,f)=>document.querySelectorAll(sel).forEach(f);
  const {hypot,abs,max,min}=Math;
  const {unit,minus}=FieldMesh;
  const pages={
    s2:{
      lead:'A flow can climb a hill and circle it at the same time. Can you see both motions?',
      fields:[['mix','Spiral toward a pole'],['pull','Uphill only'],['spin','Swirl only']],
      prompt:'01 · Follow one arrow',
      task:'Choose Compare arrows. At the white dot the uphill arrow and the swirl add together. Try Gradient, then Circulation to see each part across the sphere.',
      title:'Why is one part missing?',
      read:'Take any closed walk on a sphere. You can fill it with triangles. Add the little circulations in the filling and every interior edge cancels with its reverse. Only the walk around the outside is left.',
      more:'If every triangle sum vanishes, every loop sum must vanish too. Then the edge values come from height differences. There is no independent harmonic flow. Try Harmonic and see what remains.',
      url:'#torus',next:'Give the sphere a hole →'
    },
    torus:{
      lead:'Two flows can circle the same hole. Only one can do it without any circulation around small triangles.',
      fields:[['long','Around the big hole'],['short','Around the tube'],['spin','Local circulation'],['mix','A mixture of all three'],['pull','Uphill only']],
      prompt:'02 · Try both loops',
      task:'Choose Whole field. The triangle sums vanish, yet a trip around the big hole gives a push. Switch the gold loop, then try “Around the tube” as your starting field.',
      title:'A walk you cannot fill',
      read:'Go once around the big hole. No patch of triangles on the torus has that single loop as its boundary. A second independent loop goes around the tube. A harmonic field can give you a push along either loop while summing to zero around every little triangle.',
      more:'The two pure examples assign a constant increment per angular step, even across the seam. The readings balance at each vertex. Selecting Circulation removes both pure examples. The local circulation example has no harmonic part.',
      url:'#s3',next:'Move inside a 3-sphere →'
    },
    s3:{
      lead:'The arrows can now point into the ball. Peel back its outer shells to see what runs underneath.',
      fields:[['mix','Turning through the ball'],['spin','Two simultaneous turns'],['pull','Uphill only']],
      prompt:'03 · Peel away a shell',
      task:'Choose Turn and drag the ball. Move Outer shell inward, choose Paint and draw on the exposed sphere. Move the shell out again. The same stroke now lies inside.',
      title:'How can a ball show S³?',
      read:'Start at the south pole of S³. Every direction you can set off in is a point of S². A fixed distance along all those directions gives a spherical shell. The center of this drawing is the south pole. Radius measures distance from that pole.',
      more:'At 180° every direction meets the same north pole. We stop at most at 162°, leaving a small cap out of view. The mesh and its field still include both poles. Streamlines can cross shells. The brush touches the nearest point on the outer shell.',
      url:'#s4',next:'Move the whole ball through S⁴ →'
    },
    s4:{
      lead:'Each ball shows part of one S³ in S⁴. Sweep across the fourth direction while keeping the field fixed.',
      fields:[['mix','Turning across slices'],['through','Turn into dimension four'],['spin','Two simultaneous turns'],['pull','Uphill only']],
      prompt:'04 · Find the missing motion',
      task:'Choose “Turn into dimension four” and Whole field. Sweep through the equator. At 0° all motion goes across the slice. The 4D energy stays fixed even as the trails change.',
      title:'Where did the fourth arrow go?',
      read:'The S³ layers shrink toward either pole of S⁴. We magnify each layer to fit the same ball. At each point, split the arrow into motion within S³ and motion toward the next or previous S³. Only the first part can trace a path in this picture.',
      more:'Amber means toward higher latitude, violet toward lower. Mint indicates little motion across slices relative to this view. When all motion is across the slice, + and − marks replace the trails. The sweep shows one stationary field at successive latitudes. Painting acts on the front shell of the current layer.',
      url:'tetra.html#hodge',next:'Cross a shared tetrahedron →'
    }
  };
  const name={all:'Whole field',ex:'Gradient',co:'Circulation',ha:'Harmonic'};
  const labels={all:'Select a part to see it on its own. Each percentage measures its share of the energy on the entire mesh.',
    ex:'A height difference on each edge. Follow any closed path and all the rises and falls add to zero.',
    co:'The part that carries the little triangle sums. At each vertex, the signed inflow and outflow balance.',
    ha:'No local circulation and no net source. A steady current can still wind around the torus.'};
  let m,chart,part='all',style='lines',tool='paint',vec,data,solution,raf=0,drag=null;
  let running=!matchMedia('(prefers-reduced-motion: reduce)').matches,movie=0,sign=1,live=true;
  const store=new Map(),canvas=$('field');
  const startCut=new URLSearchParams(location.search).get('cut');
  let activeCut=Object.hasOwn(FieldCut.axes,startCut),axis=activeCut?startCut:'z';
  let basis=FieldCut.axes[axis],flip=false,plane=null,current=null,missing=false,scan=0;
  const section=$('section');
  const flight=ParticleView.mount();
  const startTracking=new URLSearchParams(location.search).has('particles');
  let tracking=false;
  function showFlight(on){
    on=on&&m.dim===4;
    stop();tracking=on;
    document.body.classList.toggle('tracking',on);
    $('s4Modes').hidden=m.dim!==4;
    $('toPaint').setAttribute('aria-pressed',String(!on));
    $('toTrack').setAttribute('aria-pressed',String(on));
    $('journey').hidden=!on;
    document.querySelector('.intro h1').textContent=on?'Where did the particle go?':'Paint a vector field';
    $('lead').textContent=on?'The gold dot moves on S⁴. The mint line marks the entire 3-sphere shown on the right.':pages[m.kind].lead;
    $('modeNote').textContent=on?'Hold a latitude still or move it with a particle.':'Send a particle through the field you painted.';
    if(on){
      view.animate(false);
      flight.open({m,chart,vectors:vec,part,data,slice:slice(),revision:data.revision,
        label:$('preset').selectedOptions[0].text+(part==='all'?'':' · '+name[part])});
    }else{
      flight.close();view.animate(running&&live);
      if(tool==='inspect')compare();
    }
  }
  $('toTrack').onclick=()=>showFlight(true);
  $('toPaint').onclick=()=>showFlight(false);
  function plot(){
    if(!plane)return;
    const extra=m.dim===4&&$('fourth').checked;
    $('outName').textContent=extra?'Higher':'Out';
    $('inName').textContent=extra?'Lower':'In';
    FieldCut.plot(section,plane,missing,extra);
  }
  function positionCut(){
    const offset=+$('offset').value;
    $('cutValue').textContent=(offset>0?'+':'')+offset+'%';
    plane=activeCut?FieldCut.section(m,current,basis,offset/100,flip):null;
    view.cut(plane);plot();
    if(tool==='inspect'){dot=null;compare()}
  }
  new ResizeObserver(plot).observe(section);
  let view;
  try{view=FieldView.mount(canvas)}catch(e){
    $('empty').hidden=false;$('empty').textContent='The 3D view needs WebGL 2. Enable hardware acceleration and reload.';throw e;
  }
  const press=(attr,val)=>each('[data-'+attr+']',el=>el.setAttribute('aria-pressed',String(el.dataset[attr]===val)));
  const cellIndex=()=>+($('cell').value)-1,slice=()=>+$('slice').value;
  function probe(){
    if(m.dim!==4)return;
    const id=26*cellIndex()+(slice()===7?25:4*slice()),q=m.curvature(solution.fields[part],id);
    $('cellId').textContent='#'+(id+1);$('probePart').textContent=name[part];
    const f=x=>abs(x)<.005?'0':(x>0?'+':'−')+abs(x).toFixed(2);
    $('form').innerHTML=['12 / 34','13 / 42','14 / 23'].map((s,j)=>'<tr><td>'+s+'</td>'+[q.f[j],q.f[j+3],q.plus[j],q.minus[j]].map(z=>'<td>'+f(z)+'</td>').join('')+'</tr>').join('');
  }
  let dot=null,samples=null;
  function compare(point){
    if(tool!=='inspect')return;
    if(point)dot=point;
    if(!dot){
      const r=canvas.getBoundingClientRect();
      for(const dx of [0,.27,-.27,.17,-.17,.34]){
        dot=view.pick({clientX:r.left+r.width/2+dx*min(r.width,r.height),clientY:r.top+r.height/2});
        if(dot)break;
      }
    }
    $('mark').hidden=!dot;
    if(!dot)return;
    const keys=['ex','co','ha','all'],inks=['#ffb973','#7eeacd','#d8b6ff','#fffef1'];
    if(!samples)samples=keys.map(k=>chart.chart(m.arrows(solution.fields[k]),8,4));
    const {position,arrows}=view.compare(dot,samples.map(h=>h.sample(dot)));
    $('mark').style.left=(canvas.offsetLeft+canvas.clientWidth*position[0])+'px';
    $('mark').style.top=(canvas.offsetTop+canvas.clientHeight*position[1])+'px';
    let pts=[[0,0]];
    for(let i=0;i<3;i++)pts.push(pts[i].map((t,j)=>t+arrows[i][j]));
    const bounds=[0,1].map(j=>[min(...pts.map(p=>p[j])),max(...pts.map(p=>p[j]))]);
    const z=min(110/(bounds[0][1]-bounds[0][0]+1e-6),82/(bounds[1][1]-bounds[1][0]+1e-6),1800);
    pts=pts.map(p=>p.map((u,i)=>(i?55:69)+z*(u-(bounds[i][0]+bounds[i][1])/2)));
    function line([x,y],[s,t],c,b){
      const d=hypot(s-x,t-y);if(d<2)return '';
      const a=min(.36,7/d),u=a*(s-x),v=a*(t-y);
      return '<path d="M'+x+' '+y+' L'+s+' '+t+' m'+(-u-v*.56)+' '+(-v+u*.56)+' L'+s+' '+t+' l'+(-u+v*.56)+' '+(-v-u*.56)+'" stroke="'+c+'" stroke-width="'+b+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    let html=line(pts[0],pts[3],inks[3],4.5);
    for(let j=0;j<3;j++)html+=line(pts[j],pts[j+1],inks[j],2.35);
    $('addition').innerHTML=html+'<circle cx="'+pts[0][0]+'" cy="'+pts[0][1]+'" r="3" fill="#fff"/>';
    $('key').innerHTML=keys.map((k,i)=>'<div style="color:'+inks[i]+'">'+name[k]+'<b>'+hypot(...arrows[i]).toFixed(2)+'</b></div>').join('');
  }
  new ResizeObserver(()=>compare()).observe(canvas);
  function mode(){
    press('tool',tool);canvas.className=tool;
    $('panes').classList.toggle('cutting',activeCut);
    $('cut').setAttribute('aria-pressed',String(activeCut));
    $('cutTools').hidden=$('flat').hidden=!activeCut;
    $('fourRow').hidden=m.dim!==4;
    section.classList.toggle('edit',m.dim>2&&tool!=='turn');
    press('axis',axis);
    $('hint').innerHTML=(tool==='turn'?'Drag to turn the mesh.':tool==='erase'?'Drag over the field to erase a patch.':m.dim>2?'Drag to paint along the front shell.':'Drag on the mesh to paint. Shift-drag to turn.')+(m.dim===4?' &nbsp; <b class="higher">↑ Higher</b> · <b class="lower">↓ Lower</b> latitude.':'');
    press('style',style);$('run').hidden=style!=='lines';
    if(activeCut)$('hint').textContent=tool==='turn'?'Turn the model, then press Use view to align the cut. Turn again to see it from the side.':m.dim>2?'Drag on the disk to '+(tool==='erase'?'erase':'paint')+' inside the ball. Turn the model and press Use view for a tilted cut.':'The blue rim is drawn face-on in the second view. Turn the model and press Use view for a tilted cut.';
    $('inspect').hidden=m.dim!==2;$('inspect').setAttribute('aria-pressed',String(tool==='inspect'));
    $('compare').hidden=tool!=='inspect';
    if(tool==='inspect'){
      $('hint').textContent='Drag the dot. Put the colored arrows tip to tail to get the white arrow. The numbers are lengths.';
      compare();
    }else{$('mark').hidden=true;dot=null}
    $('run').textContent=running?'Pause':'Play';
    view.animate(running&&live);
  }
  function draw(){
    if(!solution)return;
    const depth=+$('shell').value,lat=slice(),co=(lat-4)*22.5;
    $('shellVal').textContent=18*depth+'° from pole';
    $('lat').textContent=(co>0?'+':'')+co+'°';
    const hp=solution.power,empty=!hp.all||hp[part]<hp.all*1e-14;
    const h=chart.chart(vec,depth,lat);
    const test=m.dim===2&&data.test?m.testLoop(solution.fields[part],data.tube):null;
    $('test').hidden=!test;$('loop').hidden=m.dim!==2;$('loop').setAttribute('aria-pressed',String(!!test));
    if(test){
      const val=x=>abs(x)<1e-8?'0':abs(x)<.001?x.toExponential(1):x.toFixed(3);
      $('which').textContent=!m.ring?'Equator':data.tube?'Around the tube':'Around the big hole';
      $('little').textContent=val(test.largest);$('big').textContent=val(test.total);
      $('other').hidden=!m.ring;
    }
    const absent=h.still&&!h.crossing;
    view.show(h,style,empty||absent,test);
    current=h;missing=empty||absent;positionCut();
    $('empty').hidden=!empty&&!absent;
    $('empty').textContent=!hp.all?'Drag on the mesh to draw your first stroke.':!empty?'No visible field here. Try another shell or slice.':part==='ha'&&!m.ring?'No harmonic flow on this sphere.':'No '+name[part].toLowerCase()+' in this field.';
    $('layer').textContent=activeCut?'Cutaway':h.crossing&&!empty?'Only across · + higher / − lower':name[part]+(m.dim===4?' · S³ '+$('lat').textContent:'');
    probe();
  }
  function update(){
    if(raf)cancelAnimationFrame(raf);raf=0;
    solution=m.split(data.v);
    const e=solution.power;vec=m.arrows(solution.fields[part]);
    each('[data-part]',el=>{
      const pct=e.all?100*e[el.dataset.part]/e.all:0;
      el.querySelector('output').textContent=pct>0&&pct<.1&&pct>1e-9?'<0.1%':+pct.toFixed(1)+'%';
      el.style.setProperty('--value',pct+'%');
    });
    $('undo').disabled=!data.undo.length;$('clear').disabled=!e.all;
    press('part',part);
    $('description').textContent=!e.all?'Paint a stroke. The bars will show how much of its energy is in each part.':part==='ha'&&!m.ring?'All loops on this sphere bound a surface. With no local circulation and no sources, the only harmonic field here is zero.':labels[part];
    samples=null;draw();compare();
    if(data.start==='custom'){
      $('prompt').textContent='Your stroke';
      $('try').textContent=m.dim===2?'Choose Compare arrows. Move the white dot beyond your stroke. Can two parts cancel there?':'Move the outer shell, then switch between Gradient and Circulation. Look for the effect away from your stroke.';
    }else if(data.start==='blank'){
      $('prompt').textContent='Start with one stroke';
      $('try').textContent='Drag across the middle of a visible patch. Then choose Gradient and look for arrows outside that patch.';
    }else if(m.kind==='s2'&&data.start!=='mix'){
      $('prompt').textContent='01 · A single motion';
      $('try').textContent='Test a loop. Compare the equator sum for “Uphill only” and “Swirl only”. Which one can give a push on a round trip?';
    }else if(m.ring&&data.start!=='long'){
      $('prompt').textContent='02 · Test both paths';
      $('try').textContent='Select Whole field and test each gold loop. Which pushes survive when you isolate Harmonic?';
    }else{
      $('prompt').textContent=pages[m.kind].prompt;$('try').textContent=pages[m.kind].task;
    }
  }
  function select(k){part=k;data.part=k;update()}
  function keep(){
    data.revision=(data.revision||0)+1;
    data.undo.push({v:data.v.slice(),start:data.start,base:data.base,strokes:data.strokes,part});
    if(data.undo.length>18)data.undo.shift();
  }
  function stopScan(){
    clearInterval(scan);scan=0;
    $('scan').textContent='Scan';$('scan').setAttribute('aria-pressed','false');
  }
  function stop(){clearInterval(movie);movie=0;$('movie').textContent='Sweep';stopScan()}
  function load(key){
    stop();keep();
    data.v=m.preset(key);data.start=data.base=key;data.strokes=[];$('preset').value=key;
    if(key==='blank'){tool='paint';mode()}
    select(key==='blank'?'all':part);
  }
  function replay(entry){
    const v=m.preset(entry.base);
    for(const stroke of entry.strokes)for(const args of stroke)m.paint(v,...args);
    return v;
  }
  function route(resize=false){
    stop();drag=null;
    const key=location.hash.slice(1),kind=Object.hasOwn(pages,key)?key:'s2',page=pages[kind];
    each('.steps a',a=>{if(a.hash==='#'+kind)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
    for(const [id,v] of Object.entries({lead:page.lead,prompt:page.prompt,try:page.task,readTitle:page.title,read:page.read,read2:page.more,next:page.next}))$(id).textContent=v;
    $('next').href=page.url;
    if(!store.has(kind)){
      const start=kind==='s4'&&startTracking?'through':page.fields[0][0];
      store.set(kind,{undo:[],start,base:start,strokes:[],part:'all',test:kind==='torus',tube:false});
    }
    data=store.get(kind);
    const fine=$('density').value==='fine';
    if(!data.mesh||data.mesh.fine!==fine){
      m=data.mesh=FieldMesh.create(kind,fine);
      data.v=replay(data);
    }
    m=data.mesh;chart=FieldChart.create(m);
    $('preset').replaceChildren(...[...page.fields,['blank','Empty mesh'],['custom','My brushstrokes']].map(([k,v])=>{
      const o=new Option(v,k);if(k==='custom')o.disabled=true;return o;
    }));
    $('preset').value=data.start;$('restore').disabled=data.start==='custom';
    $('slices').hidden=m.dim===2;$('latRow').hidden=$('probe').hidden=m.dim!==4;
    $('counts').textContent=[m.N+' vertices',m.E.toLocaleString('en-US')+' edges',m.c.length.toLocaleString('en-US')+' '+['','','triangles','tetrahedra','4-simplices'][m.dim]].join(' · ');
    $('meshSize').textContent=m.c.length.toLocaleString('en-US')+' '+['','','triangles','tetrahedra','4-simplices'][m.dim];
    if(m.dim===4)$('cell').max=m.space.c.length;
    view.setup(m,chart,resize);
    if(!resize)tool='paint';
    mode();select(data.part);
    showFlight(startTracking&&kind==='s4'&&!resize);
    if(!resize&&window.scrollY>document.querySelector('.steps').offsetTop)document.querySelector('.steps').scrollIntoView();
  }
  $('density').onchange=()=>route(true);
  $('cut').onclick=()=>{stopScan();activeCut=!activeCut;mode();draw()};
  each('[data-axis]',el=>el.onclick=()=>{
    axis=el.dataset.axis;basis=axis==='view'?view.axes():FieldCut.axes[axis];
    press('axis',axis);positionCut();
  });
  $('fourth').onchange=plot;
  $('offset').oninput=()=>{stopScan();positionCut()};
  $('resetCut').onclick=()=>{stopScan();$('offset').value=0;positionCut()};
  $('scan').onclick=()=>{
    if(scan)return stopScan();
    stop();$('scan').textContent='Stop';$('scan').setAttribute('aria-pressed','true');
    let step=1;
    scan=setInterval(()=>{
      if(document.hidden||!live)return;
      const t=+$('offset').value;
      if(t>=98)step=-1;if(t<=-98)step=1;
      $('offset').value=t+step;positionCut();
    },44);
  };
  $('flip').onclick=()=>{flip=!flip;$('flip').setAttribute('aria-pressed',String(flip));positionCut()};
  each('[data-part]',el=>el.onclick=()=>select(el.dataset.part));
  each('[data-style]',el=>el.onclick=()=>{style=el.dataset.style;mode();draw()});
  each('[data-tool]',el=>el.onclick=()=>{tool=el.dataset.tool;mode()});
  $('run').onclick=()=>{running=!running;mode()};
  $('center').onclick=()=>{view.center();draw();dot=null;compare()};
  $('inspect').onclick=()=>{tool=tool==='inspect'?'paint':'inspect';mode()};
  $('loop').onclick=()=>{data.test=!data.test;draw()};
  $('other').onclick=()=>{data.tube=!data.tube;draw()};
  $('wire').onchange=()=>view.mesh($('wire').checked);
  $('preset').onchange=()=>{load($('preset').value);$('restore').disabled=false};
  $('restore').onclick=()=>load(data.start);
  $('clear').onclick=()=>{load('blank');$('restore').disabled=false};
  $('undo').onclick=()=>{
    if(!data.undo.length)return;
    data.revision=(data.revision||0)+1;
    stop();const last=data.undo.pop();Object.assign(data,last);
    if(data.v.length!==m.E)data.v=replay(data);
    $('preset').value=data.start;$('restore').disabled=data.start==='custom';select(last.part);
  };
  $('cell').oninput=probe;$('checkGradient').onclick=()=>select('ex');$('backToAll').onclick=()=>select('all');
  $('slice').oninput=()=>{stop();draw()};$('shell').oninput=draw;
  $('movie').onclick=()=>{
    if(movie)return stop();
    stopScan();
    $('movie').textContent='Stop';
    movie=setInterval(()=>{
      if(document.hidden||!live)return;
      if(slice()===7)sign=-1;if(slice()===1)sign=1;
      $('slice').value=slice()+sign;draw();
    },810);
  };
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onkeydown=e=>{
    const dirs={ArrowDown:[0,10],ArrowUp:[0,-10],ArrowLeft:[-10,0],ArrowRight:[10,0]};
    if(Object.hasOwn(dirs,e.key)){e.preventDefault();view.turn(...dirs[e.key]);dot=null;compare()}
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$('undo').click()}
  };
  function pick(e){
    if(e.currentTarget===canvas)return view.pick(e);
    if(!plane||m.dim===2||tool==='turn')return null;
    const b=section.getBoundingClientRect(),k=2*plane.span/min(b.width,b.height);
    const x=(e.clientX-b.left-b.width/2)*k,y=(b.top+b.height/2-e.clientY)*k;
    return hypot(x,y)>plane.radius?null:current.lift(plane.at(x,y),true);
  }
  section.onpointerdown=canvas.onpointerdown=e=>{
    if(drag)return;
    const x=pick(e),action=e.shiftKey||e.button===2||!x?'turn':tool;
    if(e.currentTarget===section&&action==='turn')return;
    e.preventDefault();
    if(action==='inspect')compare(x);
    if(action!=='turn')stop();
    drag={action,id:e.pointerId,px:e.clientX,py:e.clientY,x,moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  section.onpointermove=canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const {action,x,px,py}=drag,dx=e.clientX-px,dy=e.clientY-py;
    if(action==='inspect')compare(view.pick(e));
    else if(action==='turn'){view.turn(dx,dy);dot=null;compare()}
    else{
      if(hypot(dx,dy)<2)return;
      const y=pick(e);
      if(y&&x){
        const length=hypot(...minus(y,x));
        if(length<.85&&length>1e-6){
          if(!drag.moved){
            keep();drag.moved=true;part=data.part='all';
            drag.stroke=[];data.strokes=data.strokes.concat([drag.stroke]);
            $('preset').value=data.start='custom';$('restore').disabled=true;
          }
          const dir=unit(minus(y,x)),brush=m.dim>2?.49:m.ring?.22:.34;
          const n=Math.ceil(length/.066);
          for(let i=1;i<=n;i++){
            const args=[x.map((a,j)=>a+(y[j]-a)*i/n),dir,brush,action==='erase'];
            drag.stroke.push(args);m.paint(data.v,...args);
          }
          if(!raf)raf=requestAnimationFrame(update);
        }
      }
      drag.x=y;
    }
    drag.px=e.clientX;drag.py=e.clientY;
  };
  section.onlostpointercapture=section.onpointercancel=section.onpointerup=
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    drag=null;if(raf)update();
  };
  new IntersectionObserver(([entry])=>{live=entry.isIntersecting;view.animate(running&&live&&!tracking)}).observe(canvas);
  window.addEventListener('hashchange',()=>route());route();
})();
