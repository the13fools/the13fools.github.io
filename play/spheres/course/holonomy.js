(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {PI,abs,sin,cos,min,max,hypot}=Math;
  const tau=2*PI, clamp=(x,a,b)=>max(a,min(b,x));
  const ease=x=>x*x*(3-2*x);
  const deg=(x,signed=true)=>{
    const n=x*180/PI;
    return abs(n)<.005?'0°':(signed?(n<0?'−':'+'):'')+(abs(n)<.05?abs(n).toFixed(2):String(+abs(n).toFixed(1)))+'°';
  };
  const views=['#triangle','#spin','#mobius'];
  const canvas=$('overlay'),view=HolonomyView.create($('gl'),canvas);
  let vertices=Globe.octant(),family=Globe.family(vertices),reverse=false;
  let part,model,band,travel=0,expansion=0,selected=-1,drag,task,animation,warning,ghost=true;
  const dialInk='#163a42',amber='#b75e07',teal='#08715b';
  const maxLap=()=>part===2?2:1;

  function dial(angle,x,y,r,color,name) {
    const pt=(a,s)=>[x+s*cos(a),y-s*sin(a)];
    const line=(a,b,stroke,w,extra='')=>'<path d="M'+a+' L'+b+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" '+extra+'/>';
    const label=(x,y,s,c,size,bold)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="middle" font-size="'+size+'" font-weight="'+(bold?650:500)+'" fill="'+c+'">'+s+'</text>';
    let html='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#fffef8" stroke="#c2d4ce" stroke-width="1.4"/>';
    for(let k=0;k<12;k++) html+=line(pt(k*PI/6,r-1),pt(k*PI/6,r-(k%3?4:7)),'#adc3be',1.5);
    const trail=[];
    for(let i=0;i<=100;i++)trail.push(pt(angle*i/100,.75*r));
    html+='<polyline fill="none" stroke="'+color+'" opacity=".52" stroke-width="4" stroke-linecap="round" points="'+trail.join(' ')+'"/>';
    html+=line([x,y],pt(0,r*.86),dialInk,2.8,'stroke-dasharray="3 4"');
    const tip=pt(angle,r*.91);
    html+=line([x,y],tip,color,3.6);
    for(const sign of [-1,1])html+=line(pt(angle+.20*sign,r*.68),tip,color,3.6);
    html+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+dialInk+'"/>';
    if(name)html+=label(x,117,name,dialInk,13,true);
    else {
      html+=label(209,29,'Start',dialInk,13,true)+line([152,29],[179,29],dialInk,2.7,'stroke-dasharray="3 4"');
      html+=label(215,57,'Return',color,13,true)+line([152,57],[179,57],color,3.5);
      html+=label(217,93,deg(angle),color,27,true);
    }
    return html;
  }
  function describe() {
    const area=model.area, fraction=area*100/(4*PI);
    const spin=model.spin;
    let title,name1,name2,value1,value2,svg,note;
    if(!part) {
      title='After one lap · looking straight at A';
      const principal=abs(model.principal)<1e-8?0:model.principal;
      $('return').textContent='Return '+deg(principal);
      svg=dial(principal,72,63,54,amber);
      name1='Surface covered';value1=(fraction<.1?fraction.toFixed(3):fraction.toFixed(2))+'%';
      name2='Area on unit sphere';value2=area.toFixed(3)+' sr';
      note=abs(area-PI/2)<1e-6?'One eighth of the globe gives a quarter turn. Drag a corner to change the enclosed area.':
        area<1e-5?'This path doubles back on itself. It encloses no area.':
        area>PI?'The dial shows the shorter turn between arrows. Lift to spin to see the full turn.':
        'The return angle in radians matches the signed area. The camera can change how this looks on the globe.';
      $('reverse').textContent=reverse?'Walk A → B → C':'Reverse walk';
    } else if(part===1) {
      $('return').textContent='Spin '+deg(spin);
      title='After one lap · full turns included';
      svg=dial(2*spin,80,54,44,amber,'Arrow')+dial(spin,240,54,44,teal,'Spin');
      name1='Arrow turn';value1=deg(2*spin);
      name2='Spin turn';value2=deg(spin);
      note=area>tau-1e-6?'Half the sphere. A full turn brings the arrow back. The spin hand is halfway around, at −1.':
        'The loop encloses '+fraction.toFixed(1)+'% of the sphere. Compare the two angles after the same walk.';
      $('grow').textContent=task==='grow'?'Ⅱ Pause':expansion===1?'Return to my triangle':'Expand to a great circle';
      $('expand').value=Math.round(expansion*1000);
    } else {
      $('return').textContent=travel===1?'Spin −1':travel===0||travel===2?'Spin +1':deg(travel*PI,false);
      title='At the seam · follow the gold tip';
      const state=band.at(travel);
      const sign=state.lift.w;
      const tip=[160+105*sign,62-42*sin(travel*PI)];
      const other=[320-tip[0],124-tip[1]];
      svg='<ellipse cx="160" cy="62" rx="105" ry="42" fill="none" stroke="#afc9c0" stroke-dasharray="4 4" stroke-width="1.6"/>'+
        '<path d="M'+other+'L'+tip+'" stroke="'+dialInk+'" stroke-width="3"/>'+
        '<circle cx="160" cy="62" r="4" fill="'+dialInk+'"/>'+
        '<circle cx="'+other[0]+'" cy="'+other[1]+'" r="6" fill="#fffdf6" stroke="'+dialInk+'" stroke-width="2"/>'+
        '<circle cx="'+tip[0]+'" cy="'+tip[1]+'" r="9" fill="#ffc158" stroke="'+dialInk+'" stroke-width="2"/>'+
        '<g text-anchor="middle" dominant-baseline="middle" font-weight="600" font-size="18" fill="'+dialInk+'"><text x="21" y="62">−</text><text x="299" y="62">+</text></g>';
      name1='Trips around the loop';value1=travel.toFixed(2);
      name2='Spin along the circle';value2=deg(travel*PI,false);
      note=travel===0?'The gold tip starts at +. Walk once around the centerline.':
        travel===1?'One lap. The tip has reached − on the same bar. Walk again without jumping across the strip.':
        travel===2?'Two laps. The tip is back at +. You followed the whole boundary without crossing the band.':
        travel<1?'The center follows the great circle. The tip traces one side of the ribbon.':
        'The same tip now traces the other side. The two sides join into a single boundary.';
    }
    $('caption').textContent=title;
    $('dial').innerHTML=svg;
    $('dial').setAttribute('aria-label',title+'. '+name1+' '+value1+'. '+name2+' '+value2);
    $('measure1').textContent=name1;$('reading1').textContent=value1;
    $('measure2').textContent=name2;$('reading2').textContent=value2;
    $('observation').textContent=note;
  }
  function draw() {
    view.render(travel,part===0,selected,ghost);
  }
  function sync() {
    $('walk').textContent=task==='walk'?'Ⅱ Pause':travel===maxLap()?'↺ Replay':
      travel===0?'▶ Walk':part===2&&travel===1?'▶ Lap 2':'▶ Resume';
    $('progress').value=Math.round(travel*1000);
    $('lap').textContent=part===2?(+travel.toFixed(2))+' / 2':Math.round(travel*100)+'%';
    const route=reverse?'ACBA':'ABCA';
    const j=model.at(min(1,travel)).j;
    $('where').textContent=part===2?(travel===0?'Start at +':travel===1?'At −':travel===2?'Back at +':travel<1?'Lap 1':'Lap 2'):
      travel>=1?'Back at A':route[j]+' → '+route[j+1];
    $('step').textContent=part===2?(travel===2?'Start':'Next lap'):travel>=1?'Start':'Next corner';
    if(part===2)describe();
    draw();
  }
  function rebuild(center=false) {
    const visible=part===0?vertices:family.sample(part===2?1:expansion);
    model=Globe.triangle(visible,reverse,family.sign);
    band=part===2?Globe.ribbon(model):null;
    view.change(model,band);
    if(center)view.center();
    describe();sync();
  }
  function stop() {
    cancelAnimationFrame(animation);
    task=null;
  }
  function animate(name,duration,apply) {
    if(task===name) {stop();describe();sync();return;}
    stop();
    const start=performance.now();
    task=name;
    function tick(now) {
      const t=clamp((now-start)/duration,0,1);
      if(t===1)task=null;
      apply(t);
      if(task) animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
    describe();sync();
  }
  function walkTo(end) {
    const start=travel;
    animate('walk',max(300,Math.abs(end-start)*8400),t=>{
      travel=t===1?end:start+(end-start)*t;
      sync();
    });
  }
  $('walk').onclick=()=>{
    if(travel===maxLap()&&!task)travel=0;
    walkTo(part===2&&travel>=1?2:1);
  };
  function jump(t) { stop();travel=t;describe();sync(); }
  $('step').onclick=()=>{
    if(travel>=maxLap())return jump(0);
    if(part===2)return jump(travel<1?1:2);
    const next=model.legs.find(e=>e.offset/model.length>travel+.00001);
    jump(next?next.offset/model.length:1);
  };
  $('progress').oninput=()=>jump(+$('progress').value/1000);
  $('first').onclick=()=>jump(1);
  $('twice').onclick=()=>jump(2);
  function setGhost(on) {
    ghost=on;
    $('ghost').setAttribute('aria-pressed',String(on));
    $('ghost').textContent=on?'Hide globe':'Show globe';
    draw();
  }
  $('ghost').onclick=()=>setGhost(!ghost);
  $('reverse').onclick=()=>{stop();reverse=!reverse;rebuild();};
  $('faceOn').onclick=()=>{view.center();draw();};
  $('grow').onclick=()=>{
    const start=expansion,finish=start===1?0:1;
    animate('grow',max(700,4000*abs(start-finish)),t=>{
      expansion=t===1?finish:start+(finish-start)*ease(t);
      rebuild();
    });
  };
  $('expand').oninput=()=>{stop();expansion=+$('expand').value/1000;rebuild();};
  function reset() {
    stop();selected=-1;vertices=Globe.octant();family=Globe.family(vertices);
    expansion=travel=0;reverse=false;
    rebuild(true);
    setGhost(true);
  }
  $('reset').onclick=$('octant').onclick=reset;
  function choose(n) {
    stop();part=n;travel=0;selected=-1;
    for(let i=0;i<3;i++) {
      $('part'+i).hidden=i!==n;
      const link=document.querySelector('.chapters a[href="'+views[i]+'"]');
      if(i===n)link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
    }
    $('prev').hidden=n===0;
    $('next').textContent=['Lift to spin →','Follow the half-twist →','Why does it turn? ↓'][n];
    $('progress').max=maxLap()*1000;
    $('reference').textContent=n===2?'Seam':'Start';
    $('traveller').textContent=n===2?'Tip':'Carried';
    $('help').textContent=['Drag A, B or C. Drag elsewhere to orbit.','Drag the globe to orbit.','Drag the strip to orbit.'][n];
    $('notice').hidden=true;
    canvas.setAttribute('aria-label',n===0?
      'Drag a corner or press A, B or C then arrows to move it. Shift and arrows orbit.':'Drag or use the arrow keys to orbit.');
    rebuild(true);
  }
  function route(){choose(max(0,views.indexOf(location.hash)));}
  window.addEventListener('hashchange',route);
  function move(n) {
    if(n===3) {stop();sync();$('lesson').scrollIntoView();return;}
    if(location.hash!==views[n])location.hash=views[n];
    else choose(n);
    const nav=document.querySelector('.chapters');
    if(nav.getBoundingClientRect().top<0)nav.scrollIntoView();
  }
  $('prev').onclick=()=>move(part-1);
  $('next').onclick=()=>move(part+1);
  $('example').onclick=()=>{reset();move(0);};
  function edit(i,p) {
    const proposed=vertices.slice();proposed[i]=p;
    if(!Globe.usable(proposed)) {
      clearTimeout(warning);
      $('notice').textContent='Keep corners at least 2° apart and away from opposite points.';
      $('notice').hidden=false;
      warning=setTimeout(()=>$('notice').hidden=true,1700);
      return;
    }
    $('notice').hidden=true;
    vertices=proposed; family=Globe.family(vertices);
    expansion=0;
    rebuild();
  }
  function pointer(e) {
    const r=canvas.getBoundingClientRect();
    return {x:e.clientX-r.left,y:e.clientY-r.top};
  }
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    const p=pointer(e),i=part===0?view.pick(p.x,p.y):-1;
    const v=i<0?p:view.project(vertices[i]);
    selected=i;
    drag={...p,i,id:e.pointerId,side:v.z<0?-1:1,dx:v.x-p.x,dy:v.y-p.y};
    canvas.setPointerCapture(e.pointerId);
    draw();
  };
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const p=pointer(e);
    if(drag.i<0) {
      view.orbit(p.x-drag.x,p.y-drag.y);draw();
    } else {
      if(task)stop();
      edit(drag.i,view.drag(p.x+drag.dx,p.y+drag.dy,drag.side));
    }
    Object.assign(drag,p);
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onkeydown=e=>{
    if(part===0&&'abc'.includes(e.key.toLowerCase())&&e.key.length===1){
      selected='abc'.indexOf(e.key.toLowerCase());draw();return;
    }
    const shift={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
    if(!shift)return;
    e.preventDefault();
    const [x,y]=shift;
    if(part===0&&selected>=0&&!e.shiftKey) {
      stop();edit(selected,view.nudge(selected,x*PI/80,y*PI/80));
    } else {view.orbit(x*16,y*16);draw();}
  };
  view.resize();route();
  new ResizeObserver(()=>{view.resize();draw();}).observe($('view'));
})();
