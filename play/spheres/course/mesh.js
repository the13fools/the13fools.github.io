(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const MC=MeshConnection,M=MC.create(),band=MC.mobius(24),N=band.faces.length;
  const paper=Metric.create({points:band.vertices,cells:band.faces.map(f=>f.ids)});
  const reference=paper.faces.map(f=>f.q.clone());
  paper.beta=0;
  function updatePaper(reset=false) {
    if(reset)paper.faces.forEach((f,i)=>{f.q.copy(reference[i]);f.pinned=true;});
    paper.evaluate();
    for(const f of paper.faces){
      const t=band.faces[f.id];
      t.normal.copy(f.normal);
      t.pts=f.local.map(p=>p.clone().applyQuaternion(f.q).add(t.center));
    }
  }
  updatePaper(true);
  const overlay=$('overlay'),view=MeshView.create($('gl'),overlay,band,M);
  const {PI,cos,sin,min,max}=Math;
  const hashes=['#band','#cells','#edge','#gauge'];
  const angle=(x,d=2)=>(x*180/PI).toFixed(d)+'°';
  const vertex=(id,k)=>'XYZW'[k]+(MC.sign(id,k)>0?'+':'−');
  const cellName=i=>'T'+String(i+1).padStart(2,'0');
  const edgeName=(id,a,b)=>vertex(id,a)+' '+vertex(id,b);
  const amber='#ac5b0b',green='#0e715b',ink='#17353e';
  const state={page:0,id:0,k:3,gap:.38,triangle:47,normal:1,slot:0,lap:0,isolated:false,map:false};
  let edge=[0,1],endOn=false,drag,task,timer,elapsed=0,returned=false,seed=104,initialCost=M.evaluate(),steps=0;
  const ring=()=>state.ring;
  function prepareRing() {
    state.ring=M.ring(state.id,...edge);
    // Keep the selected face crossing as the first step when possible.
    if(!edge.includes(state.k)&&state.ring.slots[0].k!==state.k)
      state.ring=M.ring(state.id,edge[1],edge[0]);
    state.slot=state.lap=0;
    $('edgeSelect').innerHTML=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]].map(([a,b])=>
      '<option value="'+a+b+'">'+edgeName(state.id,a,b)+'</option>').join('');
    $('edgeSelect').value=edge.join('');
  }
  function crossingLabels() {
    for(let i=0;i<4;i++){
      const b=$('choice'+i);
      b.textContent=i===3?'Wall':vertex(state.id,i);
      b.setAttribute('aria-pressed',String(i===state.k));
      b.setAttribute('aria-label','Face opposite '+vertex(state.id,i)+(i===3?' · outer wall':''));
    }
  }
  function paint(){view.draw(state);}
  function line(a,b,c,w=2,dash='') {
    return '<path d="M'+a+' L'+b+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-dasharray="'+dash+'"/>';
  }
  function text(x,y,s,c=ink,size=13){
    return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" dominant-baseline="middle" fill="'+c+'" font-weight="600">'+s+'</text>';
  }
  function signDrawing(current,next){
    let html='';
    for(const [x,sgn,index,col] of [[74,current,state.triangle,amber],[246,next,(state.triangle+1)%N,green]]) {
      html+='<path d="M'+(x-58)+',58 l82,-23 30,32 Z" stroke="'+col+'" stroke-width="1.5" fill="'+col+'" fill-opacity=".17"/>';
      const y=53-sgn*35;
      html+=line([x,53],[x,y],col,3.5);
      for(const d of [-1,1])html+=line([x,y],[x+d*6,y+sgn*8],col,3.5);
      html+=text(x,101,'Face '+(index+1)+'  '+(sgn===1?'+':'−'),col,12);
    }
    return html+text(160,51,'→',ink,21);
  }
  function pairDrawing() {
    // The three unchanged signs are exactly the shared face.
    let s='';
    for(const [i,t] of [[0,state.id],[1,MC.other(state.id,state.k)]]) {
      const x=i?234:86;
      s+=text(x,14,cellName(t),i?green:amber);
      for(let k=0;k<4;k++){
        const a=x-49.5+k*33;const c=i?green:amber;
        s+='<rect x="'+(a-15)+'" y="31" width="30" height="35" rx="5" fill="'+(k===state.k?c:'#dce7e2')+'"/>';
        s+=text(a,49,vertex(t,k),k===state.k?'#ffffff':ink,13);
      }
    }
    return s+text(160,94,'Shared face   '+MC.without(state.k).map(k=>vertex(state.id,k)).join('  '),ink,13);
  }
  function wedgeDrawing(){
    const r=ring();
    const at=(a,radius)=>[66+radius*cos(a),54-radius*sin(a)];
    let out='';
    for(let i=0;i<4;i++){
      const a=r.base+i*r.sector,b=a+r.sector;
      const c=i===state.slot?amber:green;
      out+='<path d="M66 54L'+at(a,50)+' A50 50 0 0 0 '+at(b,50)+'Z" fill="'+c+'" fill-opacity=".25" stroke="'+c+'"/>';
      out+=text(...at((a+b)/2,32),i+1,c,12);
    }
    const original=PI*.49;
    out+=line([206,66],[206,20],'#708688',2,'3 4');
    const turn=state.lap===4?MC.angle(M.loop(r).product):0;
    const a=original+turn,q=[206+44*cos(a),66-44*sin(a)];
    out+=line([206,66],q,amber,3.4);
    for(const d of [-.6,.6])out+=line([q[0]-9*cos(a+d),q[1]+9*sin(a+d)],q,amber,3.4);
    return out+text(219,92,state.lap===4?'Back at cell 1':'Cell '+(state.slot+1)+' of 4',ink,13);
  }
  function linkDrawing(loop) {
    let s='';
    loop.transitions.forEach((q,i)=>{
      const x=12+78*i,value=MC.angle(q),h=value*62/PI;
      const color=(i===state.slot||((i+1)%4)===state.slot)?amber:green;
      s+='<rect x="'+x+'" y="9" width="61" height="63" rx="5" fill="#dce7e2"/>'+
        '<rect x="'+x+'" y="'+(72-h)+'" width="61" height="'+h+'" rx="4" fill="'+color+'" opacity=".24"/>'+
        text(x+30,42,angle(value,1),color,13)+text(x+30,92,(i+1)+' → '+((i+1)%4+1),ink,12);
    });
    return s;
  }
  function measure(){
    const {page,id,k,triangle,slot,lap,map,normal}=state;
    let title,svg,a,b,val1,val2,note,legend,hint,place;
    if(page===0) {
      const f=band.faces[triangle],j=(triangle+1)%N;
      const now=f.sign*normal,next=now*(f.flip?-1:1);
      title='Normal relative to each local chart';
      svg=signDrawing(now,next);
      a='Two neighbors';val1=(triangle+1)+' → '+(j+1);
      b='One lap multiplies by';val2=band.sign===-1?'−1':'+1';
      $('energy').textContent=paper.energy.toFixed(4);
      $('align').textContent=task==='align'?'Ⅱ Pause':'Relax edges';
      $('align').disabled=paper.energy<1e-8;
      note=returned?'Back at face '+(triangle+1)+'. The white normal now points the opposite way. One more lap reverses it again.':
        paper.energy>1e-5?'The cost measures disagreement between edge arrows. Relaxing the edges leaves the half-twist in place.':
        f.flip?'Here the last triangle joins the first. Their local choices of up disagree. Step across to see the sign change.':
        normal===-1?'You’re on the other side of the paper. Go around again to recover the starting normal.':
        'The white arrow is the carried normal. The gold and green arrows mark the shared edge.';
      legend='48 triangles';place='Face '+(triangle+1)+' / '+N;
      hint='Click a face · drag to orbit';
      $('faceValue').textContent=triangle+1;$('triangle').value=triangle+1;
      $('follow').textContent=task==='band'?'Ⅱ Pause':elapsed?'▶ Continue':'▶ One lap';
    } else if(page===1) {
      title='Only one sign changes';svg=pairDrawing();
      a='Gold → green';val1=cellName(id)+' → '+cellName(MC.other(id,k));
      b='Crossing';val2=k===3?'Between halves':'Same half';
      note=k===3?'The wall has no W vertex. Its two copies have the same three corners. The dotted lines join matching corners.':
        'The colored sign marks the vertex we leave behind. The other three corners belong to both cells.';
      legend='16 tetrahedra';hint='Select a cell · drag to orbit';
      place='Opposite '+vertex(id,k);
      crossingLabels();
    } else if(page===2) {
      title='Along the shared edge';svg=wedgeDrawing();
      a='One wedge';val1=angle(ring().sector);
      b='Turn on return';val2=angle(MC.angle(ring().holonomy));
      note=lap===4?'The final crossing joins the two sides of the cut. The arrow has turned through the gap.':
        map?'Only the four cells meeting this edge are filled in. The small diagram measures their true angles.':
        endOn?'Four wedges total '+angle(4*ring().sector)+'. The dashed arc marks the angle you need to close the gap.':
        'The white dashed line is the edge. Four wedges fall short of a full turn. Try the end view.';
      legend=map?'Four neighbors':edgeName(id,...edge);
      place=(lap===4?'Back at 1':'Cell '+(slot+1)+' of 4')+' · '+cellName(ring().slots[slot].id);
      hint=map?'Gold is current · green is on the loop':'Drag to orbit';
      $('carry').textContent=task==='carry'?'Ⅱ Pause':lap===4?'↺ Replay':lap>0?'▶ Continue':'▶ Walk around';
    } else {
      const loop=M.loop(ring());
      title='Frame mismatch across each face';svg=linkDrawing(loop);
      a='Cost · all 32 faces';val1=M.evaluate().toFixed(3);
      b='Loop turn';val2=angle(MC.angle(loop.product));
      note=task==='match'?'Copying the axes into cell '+(slot+1)+'. Look for the bars that drop to zero.':
        loop.transitions.slice(0,3).every(q=>MC.angle(q)<1e-7)?'Three exact matches. In the unfolded view all four compasses agree. Gluing 4 to 1 rotates the last compass by '+val2+'.':
        task==='relax'||steps>0?'Cost started at '+initialCost.toFixed(2)+'. The product of the four crossings keeps the same angle.':
        'Gold bars touch the selected cell. Their values can change. The loop turn comes from multiplying rotations.';
      $('edit').value=ring().slots[slot].id;
      $('relax').textContent=task==='relax'?'Ⅱ Pause':steps>0&&steps<120?'▶ Continue':'▶ Relax all frames';
      hint=map?'Local charts · select a frame':'Click a cell · drag to orbit';
      place=steps?'Step '+steps:'Frame '+(slot+1);
      legend=map?'All frames':edgeName(id,...edge);
    }
    $('legendText').textContent=legend;$('hint').textContent=hint;$('place').textContent=place;
    $('caption').textContent=title;$('diagram').innerHTML=svg;
    $('diagram').setAttribute('aria-label',title+'. '+a+' '+val1+'. '+b+' '+val2);
    $('label1').textContent=a;$('label2').textContent=b;
    $('result1').textContent=val1;$('result2').textContent=val2;
    $('observation').textContent=note;
    $('gapValue').textContent=Math.round(state.gap*100)+'%';
    $('mode').hidden=map&&page>1;
    $('mode').textContent=page===0?'Find seam':page===1?(state.isolated?'All cells':'Isolate pair'):endOn?'Oblique view':'End view';
    $('map').hidden=page<2;
    $('map').textContent=map?'Unfold':page===3?'All frames':'Both halves';
  }
  function sync(){measure();paint();}
  function stop(){clearTimeout(timer);task=null;}
  function go(name,fn,ms){
    if(name===task){stop();sync();return;}
    stop();task=name;
    function tick(){
      if(fn())stop();else timer=setTimeout(tick,ms);
      sync();
    }
    tick();
  }
  function setGap(g){
    state.gap=g;$('gap').value=Math.round(g*100);
  }
  function home() {view.center(state.page,state.map,endOn);}
  function selectCell(id) {
    const i=ring().slots.findIndex(s=>s.id===id);
    if(i===-1||state.page===1){state.id=id;prepareRing();}
    else {state.slot=i;state.lap=i;}
  }
  function choose(page){
    if(page===2&&state.page===1&&edge.includes(state.k))edge=MC.without(state.k).slice(0,2);
    stop();state.page=page;state.map=page===1;state.isolated=false;
    endOn=page===3;elapsed=0;returned=false;
    if(page===0){state.triangle=N-1;state.normal=1;}
    if(page===2)prepareRing();
    if(page===3) {state.slot=state.lap=0;initialCost=M.evaluate();steps=0;}
    setGap([.26,.68,0,.43][page]);
    hashes.forEach((hash,i)=>{
      $('part'+i).hidden=i!==page;
      const a=document.querySelector('.chapters a[href="'+hash+'"]');
      if(i===page)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');
    });
    $('prev').hidden=page===0;
    $('next').textContent=['Build S³ →','Unfold one edge →','Turn the local frames →','What did we measure? ↓'][page];
    home();sync();
  }
  function move(n){
    if(n===4){stop();sync();$('lesson').scrollIntoView();return;}
    location.hash=hashes[n];
    const nav=document.querySelector('.chapters');
    if(nav.getBoundingClientRect().top<0)nav.scrollIntoView();
  }
  function route(){choose(max(0,hashes.indexOf(location.hash)));}
  window.addEventListener('hashchange',route);
  $('next').onclick=()=>move(state.page+1);
  $('prev').onclick=()=>move(state.page-1);
  $('gap').oninput=()=>{state.gap=+$('gap').value/100;sync();};
  $('map').onclick=()=>{
    state.map=!state.map;endOn=state.page===3&&!state.map;home();sync();
  };
  $('mode').onclick=()=>{
    if(state.page===0){stop();elapsed=0;returned=false;state.triangle=N-1;state.normal=1;home();}
    else if(state.page===1)state.isolated=!state.isolated;
    else {
      endOn=state.map?false:!endOn;state.map=false;
      if(endOn&&state.page===2)setGap(0);
      home();
    }
    sync();
  };
  $('reset').onclick=()=>{
    if(!state.page)updatePaper(true);
    if(state.page!==3){state.id=0;state.k=3;edge=[0,1];prepareRing();}
    else {seed=104;M.mix(seed);}
    choose(state.page);
  };
  function advance(n) {
    returned=false;
    const index=state.triangle+n;
    if(index>=N||index<0)state.normal*=-1;
    state.triangle=(index+N)%N;
  }
  $('twist').onclick=()=>{
    stop();returned=false;
    const f=paper.faces[state.triangle];
    f.pinned=false;
    paper.turn(f,f.normal,PI/4);
    updatePaper();sync();
  };
  $('align').onclick=()=>{
    let n=0;
    go('align',()=>{
      paper.step(.17);updatePaper();
      return paper.energy<1e-8||++n>=160;
    },42);
  };
  function crossOne(){
    state.lap=state.lap===4?1:state.lap+1;
    state.slot=state.lap%4;
  }
  $('follow').onclick=()=>go('band',()=>{
    advance(1);elapsed=(elapsed+1)%N;
    returned=!elapsed;
    return returned;
  },165);
  $('across').onclick=()=>{stop();elapsed=0;advance(1);sync();};
  $('triangle').oninput=()=>{stop();elapsed=0;returned=false;state.triangle=+$('triangle').value-1;sync();};
  for(let k=0;k<4;k++){
    const b=document.createElement('button');b.id='choice'+k;
    b.onclick=()=>{state.k=k;sync();};$('faceChoices').append(b);
  }
  $('cross').onclick=()=>{selectCell(MC.other(state.id,state.k));sync();};
  $('cycle').onclick=()=>{selectCell((state.id+1)%16);sync();};
  $('edgeSelect').onchange=()=>{stop();edge=$('edgeSelect').value.split('').map(Number);prepareRing();sync();};
  $('one').onclick=()=>{stop();crossOne();sync();};
  $('carry').onclick=()=>go('carry',()=>{crossOne();return state.lap===4;},1000);
  $('edit').innerHTML=meshOptions();
  function meshOptions(){
    return M.cells.map(({id})=>'<option value="'+id+'">'+cellName(id)+' · '+[0,1,2,3].map(i=>MC.sign(id,i)>0?'+':'−').join('')+'</option>').join('');
  }
  $('edit').onchange=()=>{stop();selectCell(+$('edit').value);sync();};
  function edited(){stop();steps=0;initialCost=M.evaluate();sync();}
  function rotate(axis) {
    const c=ring().slots[state.slot].cell;
    c.frame.multiply(MC.around(axis,PI/6)).normalize();edited();
  }
  $('turn').onclick=()=>rotate(MC.axes[2]);
  $('tilt').onclick=()=>rotate(MC.axes[0]);
  $('shuffle').onclick=()=>{M.mix(++seed);edited();};
  $('match').onclick=()=>{
    stop();steps=0;state.slot=0;
    if(state.map){state.map=false;endOn=true;home();}
    go('match',()=>{
      M.match(ring().slots[state.slot++]);
      initialCost=M.evaluate();
      return state.slot===3;
    },920);
  };
  $('relax').onclick=()=>{
    if(steps>=120){steps=0;initialCost=M.evaluate();}
    go('relax',()=>{M.step();steps++;return steps>=120;},42);
  };
  $('step').onclick=()=>{stop();M.step();steps++;sync();};

  function hit(id) {
    if(id<0)return;
    stop();
    if(!state.page){elapsed=0;returned=false;state.triangle=id;}
    else selectCell(id);
    sync();
  }
  function pos(e){
    const rect=overlay.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  }
  overlay.onpointerdown=e=>{
    if(e.button||drag)return;
    const p=pos(e);
    drag={...p,start:p,id:e.pointerId,orbit:false};
    overlay.setPointerCapture(e.pointerId);
  };
  overlay.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const p=pos(e);
    if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>4)drag.orbit=true;
    if(drag.orbit){
      view.orbit(p.x-drag.x,p.y-drag.y);
      if(endOn){endOn=false;measure();}
      Object.assign(drag,p);paint();
    }
  };
  overlay.onpointerup=e=>{if(drag&&drag.id===e.pointerId&&!drag.orbit)hit(view.pick(drag.x,drag.y));};
  overlay.onlostpointercapture=()=>drag=null;
  overlay.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();stop();
    const d=e.key==='ArrowLeft'?-1:1;
    if(state.page===0){advance(d);elapsed=0;}
    else if(state.page===1)selectCell((state.id+d+16)%16);
    else {state.slot=(state.slot+d+4)%4;state.lap=state.slot;}
    sync();
  };
  view.resize();prepareRing();route();
  new ResizeObserver(()=>{view.resize();paint();}).observe($('view'));
})();
