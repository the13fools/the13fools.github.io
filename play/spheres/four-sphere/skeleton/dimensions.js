(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const { painter, tube, ball, slice, film, SHADOW, FRAME, MID, REACH, inDoughnut, paint } = window.sliceGeometry;
  const {sin, cos, PI, asin, sqrt} = Math, tau = PI*2;
  const green=[.02,.53,.48], red=[.82,.26,.09], gold=[1,.71,.04], ink=[.08,.19,.23], sand=[.96,.82,.56];
  const views=['history','world','film','seam'].map(id=>painter($(id)));
  if(views.some(v=>!v)){
    $('warning').textContent='This viewer requires WebGL. The worked example below describes each step.';
    return;
  }
  const [A,B,C,D]=views;
  const yaw=[-.45,-.38,-.38,-.27], R=.63, r=.285;
  const polar=(radius,b,z=0)=>[radius*cos(b),radius*sin(b),z];
  const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n));
  const ring=(radius,z=0)=>row(90,u=>polar(radius,tau*u,z));
  const line=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
  const path=(points,color,radius=.016,closed=false)=>new Float32Array(tube(points,radius,color,closed,10));
  const circle=(radius,z,color,width=.021)=>path(ring(radius,z),color,width,true);
  const mark=(g,p,size=.06)=>g.draw(ball(p,size,gold));
  function surface(n,m,fn){
    const out=[];
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      for(const [x,y] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const [p,normal,color,h=-9]=fn((i+x)/n,(j+y)/m);
        out.push(...p,...normal,...color,h);
      }
    }
    return new Float32Array(out);
  }
  const torus=surface(96,48,(u,v)=>{
    const a=tau*v,b=tau*u,h=r*sin(a);
    return [polar(R+r*cos(a),b,h),polar(cos(a),b,sin(a)),sand,h];
  });
  const disk=surface(72,1,(u,v)=>[polar(.69*v,tau*u),[0,0,1],sand]);
  const cylinder=surface(64,1,(u,v)=>[[v*1.32-.66,.49*cos(tau*u),.49*sin(tau*u)],[0,cos(tau*u),sin(tau*u)],green]);
  const hoop=(x,t)=>[x,.49*cos(t),.49*sin(t)];
  const fiber=(x,col,w)=>path(row(64,u=>hoop(x,tau*u)),col,w,true);
  let mesh=false, slide=true, index=60, step=0, mode='', last=0, model, route, dir=1;
  function prepare(){
    const record=mesh?samples[index]:null;
    const h=mesh?record.height:r*.96*(index/50-1);
    const s=mesh?slice(h):null;
    const a=mesh?s.seg[0][0][0]*tau:asin(h/r);
    const delta=mesh?0:PI-2*a;
    const radii=mesh?[]:[R+r*cos(a),R-r*cos(a)];
    const loops=mesh?s.loops:radii.map(radius=>ring(radius));
    const colors=mesh?paint(loops):[red,green];
    const k=mesh?s.seg[0][2]:0;
    const pieces=loops.map((l,i)=>path(l,colors[i],mesh?.017:.038,true));
    const anchor=mesh?inDoughnut(cos(a),sin(a),s.seg[0][0][1]):null;
    const rims=mesh?s.seg.map(([p,q,i])=>path([p,q].map(([x,y])=>inDoughnut(cos(tau*x),sin(tau*x),y)),colors[i],.012)):
      radii.map((radius,i)=>circle(radius,0,colors[i]));
    const sheet=mesh?new Float32Array(film(h).out):surface(90,1,(u,v)=>[polar(radii[v],tau*u),[0,0,1],sand]);
    model={anchor,h,record,a,delta,loops,colors,k,pieces,rims,sheet,radii};
    $('level').textContent=(mesh?`Sample ${index+1}/63 · `:'')+`w = ${h.toFixed(4)}`;
    $('ca').textContent=mesh?'The orange contour picks out one height in a 3D shadow. Blue triangles lie below it.':'Time runs upward. The orange waterline cuts the surface twice, once on each side of the tube.';
    $('cb').textContent=`${loops.length} loop${loops.length===1?'':'s'} in space. `+(mesh?'The bead marks one point on a loop before thickening.':'Cut out a narrow solid tube around each ring. The bead approaches the outer wall.');
    $('inside').textContent=slide?(mesh?'The film':'An annulus'):'Separate tubes';
    $('cc').textContent=slide?(mesh?'The bead marks the same boundary point in film coordinates. Its circle is the near rim in D.':'Sweep the dark segment around the center. Each point of this band carries a circle.'):'Each loop gets its own solid tube. The disk in D is a cross section of one tube.';
    $('cd').textContent=slide?(mesh?'Zoom into one edge of the film. Moving a short way inward carries a whole circle along.':'The segment in C times a circle is a cylinder. Each end meets a different wall.'):'A disk fills the waist of one tube. The straight path exits on the same wall.';
    const grid=record?.loops;
    $('warning').textContent=mesh&&grid!==loops.length?`The computation grid has ${grid} loops at this height. B shows ${loops.length} on the original mesh.`:'';
    $('take').textContent=mesh?(record.direct==null?'The numerical comparison is unresolved at this sample.':
      `At this sampled height the computed slice has ${slide?record.direct:record.ordinary} independent cycles of infinite order. ${record.misses.some(Boolean)?'The comparison used a winding correction.':''}`):
      slide?'One filling joins both walls. Switch to ordinary filling and launch again from the same angle.':'Two separate fillings return the particle to its starting wall. Try the slide to join the openings.';
    buildRoute();
  }
  function buildRoute(){
    const {a,delta,colors,k}=model;
    const t=Number($('direction').value)*PI/180, alpha=a-t;
    // On the slide, t = a − α. A short excursion in a collar remains
    // available even when the global connectivity of the film is unknown.
    const position=u=>!slide?polar(.69*(1-2*u),t):
      mesh?hoop(-.66+1.04*sin(PI*u),alpha-PI*u):hoop(-.66+1.32*u,alpha);
    const geometry=[];
    if(slide){
      geometry.push(fiber(-.66,colors[k],.025));
      for(let i=1;i<=6;i++)geometry.push(fiber(-.66+1.32*i/6,mesh||i<6?green:colors[1],i===6&&!mesh?.025:.009));
      for(let i=0;i<8;i++)geometry.push(path([hoop(-.66,tau*i/8),hoop(.66,tau*i/8)],green,.006));
    }else{
      geometry.push(circle(.69,0,colors[k],.035));
    }
    geometry.push(path(row(81,u=>position(u*81/80)),ink,.017));
    const exit=t+(slide&&!mesh?delta:PI);
    // A short exterior collar at either end. Its drawn width is illustrative.
    function lead(end,u){
      const p=position(end);
      if(slide)return [p[0]+(end?1:-1)*u*.235,p[1],p[2]];
      return p.map(x=>x*(1+.32*u));
    }
    function outside(end,u){
      const theta=end?exit:t;
      const radius=model.radii[end&&slide?1:0], normal=.038+.09*u;
      return polar(radius+normal*cos(theta),-PI/2,normal*sin(theta));
    }
    const leads=[];
    if(!mesh)for(const end of [0,1]){
      geometry.push(path([lead(end,0),lead(end,1)],ink,.012));
      leads.push(path([outside(end,0),outside(end,1)],ink,.01));
    }
    route={t,alpha,position,geometry,exit,lead,outside,leads};
    draw();
  }
  const degrees=v=>Math.round(v*180/PI+3600)%360+'°';
  function draw(){
    const {h,radii,loops,k,pieces,rims,sheet}=model;
    const {t,alpha,position,geometry,exit,lead,outside,leads}=route;
    const u=mesh?step:Math.max(0,Math.min(1,(step-.15)/.70));
    const end=step>.5?1:0;
    const distance=mesh?0:Math.max(0,(Math.abs(step-.5)-.35)/.15);
    A.begin(yaw[0],mesh?.32:.43,mesh?REACH*.77:1.03,h,mesh?MID:[0,0,0]);
    A.draw(mesh?SHADOW:torus);
    B.begin(yaw[1],mesh?.38:.89,mesh?REACH*.87:1.06,-9,mesh?MID:[0,0,0]);
    if(mesh)B.draw(FRAME);
    pieces.forEach(p=>B.draw(p));
    if(mesh)mark(B,loops[k][0],.05);
    else{
      leads.forEach(p=>B.draw(p));
      if(distance>0)mark(B,outside(end,distance),.057);
    }
    C.begin(yaw[2],slide&&mesh?.8:1.04,mesh?(slide?1.06:REACH*.87):1.04,-9,mesh&&!slide?MID:[0,0,0]);
    if(slide){
      C.draw(sheet);
      rims.forEach(p=>C.draw(p));
      if(mesh)mark(C,model.anchor,.055);
      else{
        const p=polar(radii[0],-PI/2), q=polar(radii[1],-PI/2);
        C.draw(path([p,q],ink,.019));
        if(!distance)mark(C,line(p,q,u),.048);
      }
    }else{
      pieces.forEach(p=>C.draw(p));
      if(mesh)mark(C,loops[k][0],.05);
      else if(!distance)mark(C,line(outside(0,0),outside(1,0),u),.055);
    }
    D.begin(yaw[3],slide?.56:1.06,1.04,-9);
    geometry.forEach(p=>D.draw(p));
    mark(D,distance?lead(end,distance):position(u),.068);
    D.draw(slide?cylinder:disk,slide?.13:.56,0);
    const trail=step===0?'At entry':step===1?'At exit':distance?(end?'Back outside':'Approaching the wall'):'Inside the filling';
    $('readout').textContent=`${trail} · Enter at ${degrees(t)}. ${slide?(mesh?'Follow the circle halfway around in a narrow collar.':'Hold α = '+degrees(alpha)+' fixed across the film. '):'Cross a disk diameter. '} Exit at ${degrees(exit)} on ${slide&&!mesh?'the inner wall':'the same wall'}.`;
    $('progress').value=Math.round(step*1000);
  }
  let raf=0, elapsed=0;
  function play(next){
    cancelAnimationFrame(raf);
    mode=next;
    $('movie').textContent=mode==='movie'?'Pause heights':'Play heights';
    $('send').textContent=mode==='path'?'Pause particle':step>0&&step<1?'Resume particle':'Launch particle';
    last=performance.now();
    if(mode)raf=requestAnimationFrame(tick);
  }
  function tick(now){
    const dt=Math.min(100,now-last);
    last=now;
    if(mode==='path'){
      step=Math.min(1,step+dt/4400);
      draw();
      if(step===1)return play('');
    }else{
      elapsed+=dt;
      if(elapsed>=(mesh?520:125)){
        elapsed=0;
        if(index===Number($('height').max))dir=-1;
        if(!index)dir=1;
        index+=dir;
        $('height').value=index;
        prepare();
      }
    }
    raf=requestAnimationFrame(tick);
  }
  function select(useMesh,useSlide){
    const changed=useMesh!==mesh;
    mesh=useMesh;slide=useSlide;
    if(changed)index=mesh?18:60;
    step=0;
    play('');
    $('height').max=mesh?62:100;
    $('height').value=index;
    for(const [id,on] of Object.entries({mesh,simple:!mesh,slide,ordinary:!slide}))$(id).setAttribute('aria-pressed',String(on));
    prepare();
  }
  $('simple').onclick=()=>{history.replaceState(null,'','#rings');select(false,slide)};
  $('mesh').onclick=()=>{history.replaceState(null,'','#mesh');select(true,slide)};
  $('slide').onclick=()=>select(mesh,true);
  $('ordinary').onclick=()=>select(mesh,false);
  $('height').oninput=e=>{step=0;play('');index=Number(e.target.value);prepare()};
  $('direction').oninput=()=>{step=0;play('');buildRoute()};
  $('progress').oninput=e=>{step=Number(e.target.value)/1000;play('');draw()};
  $('movie').onclick=()=>{step=0;draw();play(mode==='movie'?'':'movie')};
  $('send').onclick=()=>{if(step===1)step=0;play(mode==='path'?'':'path')};
  ['history','world','film','seam'].forEach((id,i)=>{
    const cv=$(id);
    let x;
    cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);x=e.clientX};
    cv.onpointermove=e=>{
      if(!cv.hasPointerCapture(e.pointerId))return;
      yaw[i]+=(e.clientX-x)/90;x=e.clientX;draw();
    };
  });
  select(location.hash==='#mesh',true);
  addEventListener('resize',draw);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)play('')});
})();
