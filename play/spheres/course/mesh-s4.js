(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const F=FourMesh,{atext:angle,sign}=FourView;
  const canvas=$('overlay'),v=FourView.create(canvas),model=F.create();
  const pages=['#cells','#triangle','#spin','#loops','#gauge'];
  const shared=AdjacentView.mount({lab:document.querySelector('.lab'),first:'cells',after:'#triangle'});
  const {PI,min,max,round}=Math;
  const st={page:0,base:0,ring:F.loop(),model,second:'ADE',rev:false};
  const num=i=>String(i+1).padStart(2,'0');
  const signs=id=>[0,1,2,3,4].map(k=>sign(id,k)[1]).join('');
  const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
  const select=(id,opts)=>$(id).innerHTML=opts.map(([i,t])=>'<option value="'+i+'">'+t+'</option>').join('');
  select('base',model.frames.map((_,i)=>[i,num(i)+' · '+signs(i)]));
  select('second',F.triangles.map(({label})=>[label,label]));
  const percent=t=>round(t*100)+'%';
  let anim,token=0,drag,seed=82,initial,history,step;
  function stop(){cancelAnimationFrame(token);anim='';}
  function play(name,run){
    if(anim===name){stop();sync();return;}
    stop();anim=name;
    let start=performance.now();
    function frame(time){
      const done=run(max(0,time-start));
      if(done)stop();else token=requestAnimationFrame(frame);
      sync();
    }
    token=requestAnimationFrame(frame);
  }
  function slide(name,duration){
    const from=st.t>=.999?0:st.t;
    play(name,ms=>{st.t=min(1,from+ms/duration);return st.t>=1;});
  }
  function prepare(){
    st.ring=F.loop(st.base);
    $('base').value=st.base;
    select('edit',st.ring.path.map((s,i)=>[i,(i+1)+' · '+signs(s.id)]));
  }
  function save(){
    initial=model.cost();history=[model.frames.slice()];step=0;
  }
  function relaxTo(n){
    while(history.length<=n){
      model.frames.splice(0,32,...history[history.length-1]);model.step();
      history.push(model.frames.slice());
    }
    model.frames.splice(0,32,...history[n]);step=n;
    st.t=n/120;
  }
  function seq(active){
    return '<div class="seq">'+st.ring.path.map(({id},i)=>'<span class="'+(i===active?'on':'')+'"><small>Cell '+(i+1)+'</small>'+signs(id)+'</span>').join('')+'</div>';
  }
  function smallArt(body){
    return '<svg viewBox="0 0 310 90" aria-hidden="true" style="font:600 12px ui-monospace,monospace;text-anchor:middle;fill:#19434c">'+body+'</svg>';
  }
  function heightArt(t){
    const x=22+266*t,a=31*(1-Math.abs(2*t-1));
    return smallArt('<path d="M22 36L155 5V67Z" fill="#efb498"/><path d="M288 36L155 5V67Z" fill="#98d9c3"/>'+
      '<path d="M155 5V67" stroke="#37645b" stroke-dasharray="3 2"/>'+
      '<path d="M'+x+' '+(36-a)+'v'+(2*a)+'" stroke="#163a47" stroke-width="4"/><circle cx="'+x+'" cy="36" r="4" fill="#143f49"/>'+
      '<text x="22" y="84">'+sign(st.base,4)+'</text><text x="155" y="84">ABCD</text><text x="288" y="84">'+sign(st.base^16,4)+'</text>');
  }
  function triangleArt(){
    const common=[...'ABC'].filter(k=>st.second.includes(k));
    const left=[...'ABC'].filter(k=>!st.second.includes(k));
    const right=[...st.second].filter(k=>!'ABC'.includes(k));
    const pts={};
    if(common.length===3)Object.assign(pts,{A:[100,74],B:[210,74],C:[155,13]});
    if(common.length===2){
      pts[common[0]]=[155,14];pts[common[1]]=[155,75];
      pts[left[0]]=[65,45];pts[right[0]]=[245,45];
    }
    if(common.length===1){
      pts[common[0]]=[155,45];
      [0,1].forEach(i=>{pts[left[i]]=[67,15+i*60];pts[right[i]]=[243,15+i*60];});
    }
    const path=label=>label.split('').map(k=>pts[k]).join(' ');
    let body='<polygon points="'+path('ABC')+'" stroke="#ac6214" fill="#f4c985" fill-opacity=".72" stroke-width="2"/>'+
      '<polygon points="'+path(st.second)+'" stroke="#007966" fill="#74d6b8" fill-opacity=".6" stroke-width="2"/>';
    for(const [name,[x,y]] of Object.entries(pts)){
      body+='<circle cx="'+x+'" cy="'+y+'" r="10" fill="#163c48"/><text x="'+x+'" y="'+(y+4)+'" fill="white">'+name+'</text>';
    }
    return smallArt(body);
  }
  function eq(a,b){return '<div class="math"><b>'+a+'</b><span>'+b+'</span></div>';}
  function measure(){
    let title,figure,a,b,x,y,why,tag,mode,hint,place,label,amount;
    const {t,ring:r,page,base,slot,lap}=st;
    $('mode').hidden=false;
    if(page===0){
      const h=2*t-1;
      tag=st.movie?'Parallel slice':'Two 4-simplices';mode=st.movie?'Show both':'Slice view';
      title='Across the fourth direction';figure=heightArt(t);
      a='Shared tetrahedron';x='ABCD';b='Opposite tips';y=sign(base,4)+' and '+sign(base^16,4);
      why=!st.movie?'Each sign selects a vertex. Only E changes. Scrub below the picture to see the solid shared by the two cells.':
        Math.abs(h)<.001?'Right at the join the slice is the entire tetrahedron. The gold triangle ABC is one of its faces.':
        'The slice is a scaled tetrahedron. Its edge length is '+(1-Math.abs(h)).toFixed(2)+' of the full length. At a tip it shrinks to a point.';
      hint='Drag to orbit';place=signs(base)+' → '+signs(base^16);
      label='Slice height';amount=h.toFixed(2);
      $('sweep').textContent=anim==='sweep'?'Ⅱ Pause':'▶ Slice tip to tip';
    }else if(page===1){
      const i=lap%4,p=r.path[i];
      title='Signs of A B C D E';figure=seq(i);
      a='Each wedge';x=angle(r.sector);b='Turn on return';y=angle(r.gap);
      why=lap===4?'Back in cell 1. The dashed arrow marks the start. Gluing the last cut turns the arrow by '+y+'.':
        'Next, cross '+['ABCD','ABCE'][i%2]+'. The '+(i%2?'D':'E')+' sign changes. '+(st.top?'ABC projects to the center point.':'M is the midpoint of AB.');
      tag=st.top?'Normal plane':'Cut through M';mode='Find the cut';
      hint=st.top?'Select a wedge':'Pick a cell · drag to orbit';
      place=lap===4?'Back in 1':'Cell '+(i+1)+' · '+signs(p.id);
      label='Pull apart';amount=percent(t);
      $('walk').textContent=anim==='walk'?'Ⅱ Pause':lap===4?'↺ Replay':lap?'▶ Continue':'▶ Walk around';
      $('end').textContent=st.top?'Show the 3D cut':'Look along the segment';
      if(st.locate){
        tag='Section MCDE';mode='Back to loop';hint='Drag to orbit';place='Cells 1 and 2';
        why='M bisects AB. Keep M, C, D and the tip E. They span the tetrahedral slice of each cell. The two slices meet along MCD.';
      }
    }else if(page===2){
      const q=r.pair.map((p,i)=>F.power(p,st.hand===(i?'left':'right')?0:t));
      st.pair=st.flip?q.map(F.neg):q;st.angles=q.map(F.angle);
      const [l,u]=st.angles;
      title='Action on a tangent vector';figure=eq('x ↦ L x R⁻¹','(L, R) and (−L, −R)');
      a='Along ABC';x=angle(l-u);b='Across ABC';y=angle(l+u);
      why=st.flip?'Both signs changed. Each hand moved half a circle. The two minus signs cancel in L x R⁻¹, so all four arrows stay put.':
        st.hand==='both'?'Both hands turn equally. Along ABC their effects cancel. Across ABC the two half-angles make the full turn.':
        st.hand==='left'?'With L alone, both planes turn the same way. Bring R back to recover the actual loop.':
        'With R alone, one plane turns backward. Bring L back to recover the actual loop.';
      tag='Spin(4) → SO(4)';mode='One loop';
      hint=st.flip?'Opposite lift · same arrows':st.hand==='both'?'Hands on the same axis i':'One hand muted';
      place='ABC';label='Return turn';amount=percent(t);
      $('split').textContent=anim==='split'?'Ⅱ Pause':'▶ Build the turn';
      $('lift').textContent=st.flip?'Original signs':'Flip both signs';
      for(const e of document.querySelectorAll('[data-hand]'))press(e,e.dataset.hand===st.hand);
    }else if(page===3){
      const other=F.loop(base,st.second,st.rev);
      const first=r.pair.map(p=>F.power(p,min(1,t*2)));
      st.pair=F.compose(other.pair.map(p=>F.power(p,max(0,2*t-1))),first);
      const [l,u]=st.pair.map(F.angle),fixed=Math.abs(l-u)<1e-9;
      title='ABC followed by '+st.second;figure=triangleArt();
      a='First plane';x=angle(l-u);b='Second plane';y=angle(l+u);
      why=t<.0001?'Both hands start at the identity. Each lower dial shows a pair of arrows in one invariant plane.':
        t<=.5?'Only the first loop has contributed. Its two equal hand angles keep the triangle plane fixed.':
        fixed?'The two hand angles still agree. One plane stays fixed. Try sharing just one vertex.':
        'Both planes turn. No nonzero vector stays fixed. The two planes follow the combined rotation and can differ from the original planes.';
      tag='ABC → '+st.second;mode='First loop only';
      hint='Bars show 1, i, j, k components';place=t<.5?'First loop':'Second loop';
      label='Compose';amount=percent(t);
      $('compose').textContent=anim==='compose'?'Ⅱ Pause':'▶ Combine turns';
      press($('backward'),st.rev);press($('edge'),st.second==='ABD');press($('vertex'),st.second==='ADE');
      $('second').value=st.second;
    }else {
      const links=r.path.map(model.crossing),p=F.product(links);
      st.links=links;
      a='Cost · 80 tetrahedra';x=model.cost().toFixed(3);
      b='Loop · L and R';y=p.map(q=>angle(F.angle(q))).join(' · ');
      title='Signs of A B C D E';figure=seq(slot);
      const matched=links.slice(0,3).every(u=>u.every(q=>F.angle(q)<1e-6));
      why=matched?'The first three comparisons are identities. The final column now carries both half-angles.':
        step?'Cost started at '+initial.toFixed(3)+'. The individual comparisons change. The two loop angles stay fixed.':
        'Gold labels touch your cell. Each row shows quaternion angles. Multiply the four quaternions in each row to get its return angle.';
      tag=st.mode?'32 local frames':'4 crossings';mode=st.mode?'Loop':'All frames';
      hint=st.mode?'Pick a new starting cell':'Select a column to edit its source';
      place=st.mode?'Frame '+num(r.path[slot].id):'Cell '+(slot+1);
      label='Relaxation';amount=step+' / 120';
      $('edit').value=slot;
      $('relax').textContent=anim==='relax'?'Ⅱ Pause':step&&step<120?'▶ Continue':'▶ Relax all 32';
    }
    for(const [id,value] of Object.entries({caption:title,label1:a,result1:x,label2:b,result2:y,observation:why,legendText:tag,mode,hint,place,progressLabel:label,amount}))
      if($(id).textContent!==value)$(id).textContent=value;
    if($('figure').innerHTML!==figure)$('figure').innerHTML=figure;
    $('progress').value=round(st.t*1000);
    $('progress').disabled=st.locate;
    canvas.style.cursor=page<2?'grab':page===4?'pointer':'default';
  }
  function sync(){measure();v.draw(st);}
  function choose(page){
    stop();Object.assign(st,{page,t:[.5,.12,1,1,0][page],movie:false,lap:0,top:false,hand:'both',flip:false,slot:0,mode:false,locate:false});
    prepare();v.home(page);save();
    pages.forEach((hash,i)=>{
      $('part'+i).hidden=i!==page;
      const link=document.querySelector('.chapters a[href="'+hash+'"]');
      if(i===page)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current');
    });
    $('prev').hidden=page===0;
    $('next').textContent=['Glue the two cells →','Split the turn →','Try a second loop →','Change the frames →','How does it work? ↓'][page];
    sync();
  }
  function move(n){
    stop();
    if(n===pages.length){sync();$('lesson').scrollIntoView();return;}
    location.hash=pages[n];
    const nav=document.querySelector('.chapters');
    if(nav.getBoundingClientRect().top<0)nav.scrollIntoView();
  }
  function route(){
    const i=max(0,pages.indexOf(location.hash));
    shared.display(i===0&&location.hash!=='#slices');
    v.resize();choose(i);
  }
  window.addEventListener('hashchange',route);
  $('next').onclick=()=>{if(st.page===0)location.href='tetra.html#join';else move(st.page+1);};
  $('prev').onclick=()=>move(st.page-1);
  $('reset').onclick=()=>{
    if(st.page===0)st.base=0;
    if(st.page===3){st.rev=false;st.second='ADE';}
    if(st.page===4){seed=82;model.mix(seed);}
    choose(st.page);
  };
  function scrub(t){
    stop();st.t=min(1,max(0,t));
    if(!st.page)st.movie=true;
    if(st.page===4)relaxTo(round(st.t*120));
    sync();
  }
  $('progress').oninput=()=>scrub(+$('progress').value/1000);
  $('mode').onclick=()=>{
    stop();
    if(!st.page)st.movie=!st.movie;
    if(st.page===1){st.locate=!st.locate;st.top=false;v.home(st.locate?0:1);}
    if(st.page===2){st.t=1;st.hand='both';st.flip=false;}
    if(st.page===3)st.t=.5;
    if(st.page===4)st.mode=!st.mode;
    sync();
  };
  $('base').onchange=()=>{st.base=+$('base').value;choose(0);};
  $('sweep').onclick=()=>{
    if(!st.movie||st.t>=1)st.t=0;
    st.movie=true;slide('sweep',5500);
  };
  $('middle').onclick=()=>scrub(.5);
  function resumeFan(){if(st.locate){st.locate=false;v.home(1);}}
  $('end').onclick=()=>{resumeFan();st.top=!st.top;st.t=0;sync();};
  $('one').onclick=()=>{stop();resumeFan();st.lap=st.lap===4?1:st.lap+1;sync();};
  $('walk').onclick=()=>{
    resumeFan();
    const start=st.lap===4?0:st.lap;
    play('walk',ms=>{st.lap=min(4,start+Math.floor(ms/1060));return st.lap===4;});
  };
  for(const e of document.querySelectorAll('[data-hand]'))e.onclick=()=>{
    stop();st.hand=e.dataset.hand;st.flip=false;st.t=1;sync();
  };
  $('split').onclick=()=>slide('split',3600);
  $('lift').onclick=()=>{stop();st.flip=!st.flip;sync();};
  function second(label){stop();st.second=label;st.t=1;sync();}
  $('second').onchange=()=>second($('second').value);
  $('edge').onclick=()=>second('ABD');$('vertex').onclick=()=>second('ADE');
  $('backward').onclick=()=>{st.rev=!st.rev;second(st.second);};
  $('compose').onclick=()=>slide('compose',6000);
  function edit(fn){
    stop();fn();save();st.t=0;sync();
  }
  $('edit').onchange=()=>{stop();st.slot=+$('edit').value;sync();};
  for(const [i,id] of ['left','right'].entries())$(id).onclick=()=>edit(()=>{
    const cell=st.ring.path[st.slot].id;
    model.turn(cell,i,[1,0,0],PI/6);
  });
  $('mix').onclick=()=>edit(()=>model.mix(++seed));
  $('match').onclick=()=>{
    stop();st.mode=false;st.slot=0;st.t=0;
    play('match',ms=>{
      const n=min(3,1+Math.floor(ms/850));
      while(st.slot<n)model.match(st.ring.path[st.slot++]);
      save();return n===3;
    });
  };
  $('relax').onclick=()=>{
    if(step===120)save();
    const from=step;
    play('relax',ms=>{relaxTo(min(120,from+Math.floor(ms/42)));return step===120;});
  };
  function point(e){
    const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];
  }
  canvas.onpointerdown=e=>{
    if(e.button||drag)return;
    const [x,y]=point(e);
    drag={id:e.pointerId,x,y,a:x,b:y,moved:false};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const [x,y]=point(e);
    if(Math.hypot(x-drag.a,y-drag.b)>4)drag.moved=true;
    if(drag.moved&&st.page<2){
      if(st.top){v.home(1);st.top=false;measure();}
      v.orbit(x-drag.x,y-drag.y);drag.x=x;drag.y=y;v.draw(st);
    }
  };
  canvas.onpointerup=e=>{
    if(!drag||drag.moved||e.pointerId!==drag.id)return;
    const i=v.pick(drag.x,drag.y);
    if(st.page===1&&i>=0){stop();st.lap=i;sync();}
    if(st.page===4){
      stop();
      if(st.mode){
        const cell=v.gridCell(drag.x,drag.y);
        if(cell>=0&&cell<32){st.base=cell;st.slot=0;prepare();}
      }else st.slot=min(3,Math.floor(4*drag.x/canvas.clientWidth));
      sync();
    }
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
    e.preventDefault();scrub(st.t+(e.key==='ArrowRight'?.025:-.025));
  };
  v.resize();route();
  new ResizeObserver(()=>{v.resize();v.draw(st);}).observe($('view'));
})();
