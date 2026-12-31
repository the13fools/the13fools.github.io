(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const art=$('art'),ctx=art.getContext('2d'),score=$('score');
  const render=DotArt.studio(ctx,(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}));
  const stops=[
    [11.55,'What if Dot had a second road?'],
    [18.95,'Join only the diamonds. How many dead ends will be left?'],
    [21.72,'Which end will Dot hit now?'],
    [29.26,'What happens if you join the pink ends too?'],
    [39.45,'Does the circle include its inside?'],
    [47.43,'Which points of the roads are on the rims?'],
    [57.77,'What changes if you cut higher up?'],
    [64.88,'Where would the smallest circles go?'],
    [77.86,'Where did the two rims end up?'],
    [87.54,'Which part of each disk touches the skin of the ball?'],
    [94.35,'Is this the whole 3-sphere or one slice?'],
    [97.65,'What happens to the sphere at the very top?'],
    [112.55,'Can Dot stop between the printed globes?'],
    [122.5,'What shape do the white hoops make together?'],
    [135.5,'How can Dot leave that shape without changing height?'],
    [149.8,'What stays fixed while Dot runs along the gold row?'],
    [156,'How many points are left in the top row?'],
    [168,'If Dot stands still on the map, can Dot still move?']
  ];
  const hints=[
    'Trace the new road with a finger. Until we say which ends meet, Dot has no way of getting onto it.',
    'Each join uses two ends. Count the pink marks that nobody has joined yet.',
    'At the diamond there is only one way forward. Keep tracing the track until you reach the pink mark on the red road.',
    'Try the roads, move the slider to Both and send Dot off. Dot can get home without ever backing up.',
    'Dot lives on the track. The circle is only the track, and a filled disk includes the patch inside it.',
    'The pink spots and diamonds are on the rims. Everywhere else the white lines run through the interiors, where the roads stay separate.',
    'Look at the white lines. A cut near the top has less room to run across each disk.',
    'The two disks each have a highest point and a lowest point. Top meets top, bottom meets bottom.',
    'Trace the gold curve. Every point along it came from a pair of rim points, one turquoise and one red.',
    'Imagine a knife slicing a melon. The gold ring is where the knife meets the peel. The rest of the cut passes through flesh.',
    'Look at what the cut missed. The parts above and below the disks in both balls have yet to be accounted for.',
    'Each disk shrinks to a point on the skin. Those two points are matched, leaving one point at the top.',
    'Yes. The printer ran out of ink. The two balls have a cut at every height, even in the gaps.',
    'Look on the left. Those hoops are the latitudes of an ordinary sphere. We have used only a single circle on each globe so far.',
    'Step sideways off the white hoop. The globe has a second direction to explore, even with the height held fixed.',
    'The fourth coordinate stays fixed. The whole row is a single S³, and Dot changes height inside it.',
    'One. The row itself has zero length, and even its biggest globe has radius zero.',
    'At any interior spot, yes. Watch the big globe. Dot can walk all over it without changing either map coordinate. On the rim the globe is just a point.'
  ];
  const info=[
    ['Two roads','Can Dot escape?','Dot can only travel along a road. Drag Join the ends one notch and send Dot off. Where does the trip stop? Try the last notch and run it again.','The track is the whole space. The empty patch in the middle of the loop is outside it.'],
    ['Two disks','Where did the roads come from?','The white lines are two cuts at the same height. Only their ends touch the rims. Slide “Lift & join” slowly. The two lines bend into one circle and tip back into position.','Choose “All heights”, then drag a white line up and down. Each circle is one latitude. Choose “Show seam” to see where the rims meet.'],
    ['Two balls','How many globes fit in S³?','The gold rings mark where the cut hits the skins. Pull the two disks out and join the gold rings. That makes one ordinary sphere.','Choose All heights. Move the cut. The arrow picks out your place in a continuous family of spheres. The whole family, including the tips, is S³.'],
    ['Two 4-balls','Can you slice a slice?','Freeze the fourth coordinate. The two solid balls on the left are cuts through the two 4-balls. Matching their skins gives an entire S³, represented by the row underneath the globe.','Drag along that row to explore one S³. Then move only the fourth coordinate. Every globe in the row shrinks or grows together. All such rows, with a single point at either extreme, form S⁴.']
  ];
  const questions=$('stops'),ui=$('projector');
  const clamp=x=>Math.max(0,Math.min(x,DotArt.duration));
  const stamp=x=>Math.floor(x/60)+':'+String(Math.floor(x)%60).padStart(2,'0');
  const sub=['¹','²','³','⁴'];
  const acts=[...document.querySelectorAll('[data-time],[data-lab]')];
  const part=()=>time<40.42?1:time<78.04?2:time<DotArt.fourStart?3:4;
  let time=0,playing=false,preview=true,held=null,silent=false,offset=0,token=0,raf=0;
  let lab=0,runner=0,lap=0,all=false,skin=false,bending=0,visualJoin=0;
  let following=false,route='across',progress=0,rideFrame=0,slow=false,locked=false,extra=0;
  let orbit=null;
  let park=null;
  const trips=[...$('trips').querySelectorAll('a')];
  const routes=[...document.querySelectorAll('[data-route]')];
  const travelNotes={
    2:['Which circle is Dot on?', 'Follow the gold pin up and down the disks. At each new height the two white roads make a different circle on the globe. Dot can also run around that circle.', 'Pause anywhere and choose Cut here. Lower “Lift & join” to see that circle open back into two roads.'],
    3:['What lives between two globes?', 'A whole globe at every height. Pretend we only let Dot walk on one white hoop on each globe. Stack those hoops in order and you get the ordinary sphere on the left. The gold pin and Dot mark the same point.', 'Choose Two balls. Now Dot can step sideways off the hoop. The two solid balls give you a map of the full space. Crossing the gold seam takes Dot from one ball to the other.'],
    4:['What lives between two rows?', 'An entire S³. First watch the pin move along one gold row. Every position along it selects a globe. Then choose Change rows. The whole row shrinks to a point at the top and grows again on the way down.', 'Choose Both. A stop anywhere inside the map still leaves a whole globe to explore. Dot has two directions on the map and two more on the globe. The trail on the globe shows recent directions scaled to its current size.']
  };
  function showNotes(){
    const n=info[lab-1];
    $('series').textContent=lab?'S'+sub[lab-1]+'  /  '+(following?'Follow Dot':n[0]):'A musical argument in four acts';
    $('heading').textContent=lab?n[1]:'How many ends can we get rid of?';
    $('explain').textContent=lab?n[2]:'Give Dot two roads. Join just one pair of ends. Before you join the other pair, guess where Dot will get stuck.';
    $('hint').textContent=lab?n[3]:'Watch it through, or turn on Pause for questions and take over the drawing at each stop.';
    if(following)[$('heading').textContent,$('explain').textContent,$('hint').textContent]=travelNotes[lab];
    $('greatLink').hash=lab===4?'#geodesic4':'#geodesic3';
    if(following&&route==='great'){
      $('series').textContent='S'+sub[lab-1]+'  /  Round metric';
      $('heading').textContent=lab===3?'Where is the jump?':'Why does the track stick out?';
      $('explain').textContent=lab===3?
        'Trace the teal arc from 1 to 2, then the red arc back to 1. Choose Next seam. The two copies of the highlighted number are the same point. Watch the gold pin on the row as Dot changes balls. It never jumps.':
        'Each ball is a slice through a 4-ball at Dot’s current w. The track shows the whole lap, including parts from larger slices. The dashed circles show the largest balls. The gold pin always sits on the current cut.';
      $('hint').textContent=lab===3?
        'The disks with gold rims fit together to make the globe in the middle. Drag Dot along the loop on the row. Choose Cut here to take that globe apart.':
        'The small disk shows height across and w up. Pause, set the tilt to zero and switch to S³. The pictures match. Come back to S⁴ and increase the tilt. At 1 and 2 every launch passes through w = 0.';
    }
    for(const a of trips)a.setAttribute('aria-current',following&&a.hash===location.hash?'page':'false');
    const scene=lab===4?4:lab===3&&following?3:lab-1;
    for(const [i,button] of acts.entries())button.setAttribute('aria-current',scene===i?'true':'false');
  }
  function guide(){
    const asking=questions.checked&&held;
    $('pauseBar').classList.toggle('asking',!!asking);
    $('continue').hidden=$('why').hidden=!asking;
    $('why').setAttribute('aria-expanded','false');$('answer').hidden=true;
    $('question').textContent=asking?held[1]:questions.checked?'Stops at each question':score.muted||silent?'Three minutes · Silent':'Three minutes · Music on';
  }
  $('why').onclick=()=>{
    $('answer').textContent=hints[stops.indexOf(held)];
    $('answer').hidden=!$('answer').hidden;
    $('why').setAttribute('aria-expanded',!$('answer').hidden);
  };
  function draw(){
    if(lab)return;
    render(preview?3:time);
    $('seek').value=Math.round(time*24);
    $('seek').setAttribute('aria-valuetext',stamp(time)+' of '+stamp(DotArt.duration));
    $('clock').textContent=stamp(time);
    $('play').textContent=playing?'Ⅱ Pause':time>=DotArt.duration?'↻ Replay':held?'▶ Next':'▶ Play';
    $('try').textContent=['Try the roads ↗','Try the disks ↗','Try the balls ↗','Try S⁴ ↗'][part()-1];
    $('cover').hidden=!preview;
    art.setAttribute('aria-label',held?held[1]:time<5?'Dot, a furious little yellow ball, takes on a striped roadblock.':time<40.42?'Two roads join first at the diamonds, then at the pink ends to form a circle.':time<78.04?'Matching chords of two disks become circles of latitude.':time<DotArt.travelStart?'A slice through two solid balls gives two disks that glue to make an ordinary sphere.':time<DotArt.fourStart?'Dot follows the white hoops between globes, then steps off the hoop.':time<DotArt.credits?'Dot travels along a row of globes, then between rows in a disk.':'The End has been removed by Dot.');
  }
  function pause(){
    playing=false;token++;score.pause();cancelAnimationFrame(raf);draw();
  }
  function go(t){
    pause();time=clamp(t);preview=false;held=null;
    if(!silent)score.currentTime=time;
    draw();guide();
  }
  function tick(){
    if(!playing||lab)return;
    const next=silent?clamp((performance.now()-offset)/1000):score.ended?DotArt.duration:clamp(score.currentTime);
    const stop=questions.checked&&stops.find(([when])=>when>time+.0001&&when<=next);
    if(stop){
      time=stop[0];held=stop;pause();guide();return;
    }
    const changed=Math.floor(time*24)!==Math.floor(next*24);
    time=next;
    if(time>=DotArt.duration){pause();return}
    if(changed)draw();
    raf=requestAnimationFrame(tick);
  }
  function loseAudio(){
    if(silent)return;
    silent=true;offset=performance.now()-time*1000;score.pause();
    $('silent').hidden=false;$('mute').disabled=true;$('mute').textContent='Silent';guide();
  }
  async function play(){
    if(playing||lab)return;
    if(time>=DotArt.duration)time=0;
    preview=false;held=null;playing=true;const current=++token;
    guide();draw();
    if(!silent){
      try{score.currentTime=time;await score.play()}
      catch{if(current===token)loseAudio()}
    }
    if(current!==token)return;
    offset=performance.now()-time*1000;tick();
  }
  function toggle(){if(following)toggleRide();else if(!lab)playing?pause():play()}
  $('play').onclick=$('cover').onclick=$('continue').onclick=toggle;
  art.onclick=()=>{if(!tracing)toggle()};
  $('seek').oninput=e=>go(+e.target.value/24);
  questions.onchange=()=>{held=null;guide();draw()};
  $('mute').onclick=()=>{
    score.muted=!score.muted;$('mute').textContent=score.muted?'Unmute':'Mute';guide();
  };
  score.addEventListener('error',loseAudio);
  if(score.error)loseAudio();
  function full(){
    if(document.fullscreenElement){document.exitFullscreen();return}
    if(ui.classList.contains('expanded')){ui.classList.remove('expanded');return}
    if(ui.requestFullscreen)ui.requestFullscreen().catch(()=>ui.classList.add('expanded'));
    else ui.classList.add('expanded');
  }
  $('big').onclick=full;
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')ui.classList.remove('expanded');
    if((lab&&!following)||e.target.closest('input,button,a,summary')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key===' '){e.preventDefault();if(!e.repeat)toggle()}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      const step=e.key==='ArrowLeft'?-1:1;
      if(following){stopRide();progress=(progress+1+step/432)%1;rideDraw()}
      else go(time+step/24);
    }
  });
  const fixed=x=>Math.abs(x)<.005?'0.00':(x>0?'+':'')+x.toFixed(2).replace('-','−');
  function redraw(){
    if(following){rideDraw();return}
    if(!lab)return;
    const join=+$('join').value/2,h=+$('height').value/100,w=+$('fourth').value/100;
    const bend=+$('bend').value/100;
    const edge=Math.abs(h)===1,tip=Math.abs(w)===1;
    let copy='';
    if(lab===1){
      copy=bending?'Follow the matching ends.':join===0?'Try one join. Can Dot get home?':join===.5?'The diamonds meet. Where will Dot stop?':'Send Dot around the circle.';
      if(lap===1)copy=join===1?'Back home. No U-turn required.':'Ouch. Try one more join.';
    }else if(lab===2){
      copy=skin?'Both rims trace the same gold circle.':edge?'Two copies of one pole.':
        all?'The thick ring comes from the two white cuts.':
        bend===0?'Drag a white line to choose a cut.':bend<.4?'Pull the two lines out of the disks.':
        bend<.8?'Pink to pink. Diamond to diamond.':bend<1?'Tip the ring back.':'One circle. Try All heights.';
    }else if(lab===3){
      copy=edge?'At this height each disk has shrunk to a point.':all?'The big globe shows one height.|The whole row stands for S³.':
        bend<.5?'Pull out the two disks. Gold marks their rims.':bend<1?'Bring the gold rims together.':'One sphere. Now try All heights.';
    }else{
      const r=DotArt.section(h,w);
      copy=tip?'The entire row has collapsed to a point.':edge?'This is one tip of the current row.':
        'One row is one slice of S⁴.|Ball radius '+r.outer.toFixed(2)+'     Globe radius '+r.r.toFixed(2);
    }
    $('ends').textContent=['Neither','One','Both'][join*2];$('wVal').textContent=fixed(w);
    $('hVal').textContent=fixed(h);$('bVal').textContent=Math.round(100*bend)+'%';
    $('height').disabled=tip||skin;
    $('stack').setAttribute('aria-pressed',all);
    $('skin').setAttribute('aria-pressed',skin);
    $('run').textContent=runner?'Stop Dot':lap===1?'Run again':'Send Dot';
    if(park&&!tip&&!edge&&!skin){
      copy=bend<.3?'Here is the piece Dot came from.':
        lab===2?'Find Dot’s pin on the white road.|Drag Lift & join to open the circle.':
        lab===3?'Find Dot’s pin in the solid balls.|Drag Lift & join to open the globe.':
        'Both balls come from the same row.|Dot’s pin marks the cut through one of them.';
    }
    render(1,{n:lab,join:visualJoin,lap,h,w,bend,all,skin,copy,park});
    ui.classList.toggle('cutting',lab>=2&&!skin&&!tip);
    art.setAttribute('aria-label',copy.replace('|',' '));
  }
  function stopRun(){cancelAnimationFrame(runner);cancelAnimationFrame(bending);runner=bending=0}
  function defaults(fromFilm=false){
    stopRun();lap=0;skin=false;all=lab===4;park=null;
    $('join').value=fromFilm&&time>=31.12?2:fromFilm&&time>=21?1:0;
    visualJoin=+$('join').value/2;
    $('height').value=0;$('fourth').value=0;$('bend').value=lab===4?100:0;
    if(fromFilm&&lab>=2&&time<DotArt.credits){
      const pose=DotArt.cue(lab,time);
      if(time>=DotArt.travelStart)park=pose;
      all=pose.all;skin=pose.skin;
      $('height').value=Math.round(pose.h*10000)/100;
      $('fourth').value=Math.round((pose.w||0)*10000)/100;
      $('bend').value=Math.round(pose.bend*10000)/100;
    }
    redraw();
  }
  function mode(n,fromFilm=false){
    stopRide();following=false;stopRun();pause();lab=n;
    $('ride').hidden=true;ui.classList.remove('following','flying');
    $('startRide').hidden=n<2;
    $('startRide').textContent='Follow Dot';
    $('startRide').onclick=()=>follow(lab);
    ui.classList.toggle('manual',!!n);ui.classList.remove('cutting');
    $('answer').hidden=true;
    $('transport').hidden=$('pauseBar').hidden=!!n;
    $('bench').hidden=!n;
    if(n){
      $('cover').hidden=true;
      $('previous').disabled=n===1;
      $('next').textContent=n===4?'See S⁴ ↗':'Next →';
      $('stepName').textContent='S'+sub[n-1]+' · '+info[n-1][0];
      $('roadRow').hidden=$('run').hidden=n!==1;
      $('heightRow').hidden=n===1;
      $('bendRow').hidden=$('stack').hidden=n===1||n===4;
      $('skin').hidden=n!==2;
      $('wRow').hidden=n!==4;
      defaults(fromFilm);
    }else{guide();draw()}
    showNotes();
  }
  function navigate(n,fromFilm=false){
    history.replaceState(null,'',n?'#s'+n:location.pathname+location.search);
    mode(n,fromFilm);
    if(!document.fullscreenElement&&!ui.classList.contains('expanded'))ui.scrollIntoView({block:'nearest'});
  }
  // The pin, the close-up, the sample strip and the readout share
  // a single point. Evaluate backwards for the tail, even on seek.
  function currentPoint(ago=0){
    if(route==='great')return orbit(progress-ago);
    return locked?DotArt.lapPoint(lab,progress,route,extra-ago):DotArt.lapPoint(lab,progress-ago,route,extra);
  }
  function launch(){
    const heading=+$('headingAngle').value,tilt=+$('tiltAngle').value;
    $('headingVal').textContent=heading+'°';$('tiltVal').textContent=tilt+'°';
    orbit=DotArt.greatCircle(lab,heading,tilt);
    rideDraw();
  }
  function flightLabel(q){
    if(!q.z){
      const number=q.y>0?1:2;
      return 'Both copies of '+number+' are one point.|Dot crosses the gold seam here.';
    }
    if(lab===4&&+$('tiltAngle').value!==0){
      if(q.outer<.55)return 'The colored balls shrink with the row.|The track remembers the whole lap.';
      return 'The small map shows which row.|The gold pin picks out Dot’s globe.';
    }
    return q.z>0?'From 1 to 2 through the teal ball.|Watch the same trip along the row.':
        'From 2 back to 1 through the red ball.|Drag the loop to trace the trip yourself.';
  }
  function showPosition(q,copy){
    $('tripTime').value=Math.round(progress*10000);
    const read=lab===4?'y '+fixed(q.y)+'   w '+fixed(q.w):'Height '+fixed(q.y);
    $('tripRead').textContent=read;
    $('tripTime').setAttribute('aria-valuetext',Math.round(progress*100)+'% · '+read);
    art.setAttribute('aria-label',copy.replace('|',' ')+' '+read);
  }
  function rideDraw(){
    const q=currentPoint();
    if(route==='great'){
      const copy=flightLabel(q);
      render(18*progress,{n:lab,q,orbit,progress,copy});
      $('hand').setAttribute('transform','rotate('+(-360*progress)+')');
      $('angle').textContent=Math.round(360*progress)+'°';
      showPosition(q,copy);return;
    }
    const trail=Array.from({length:39},(_,i)=>currentPoint((38-i)/400));
    const copy=locked&&q.r<1e-6?'This slice is a point. Nowhere to run!':
      locked&&lab===2?'Height held. Dot still has a circle to run around.':
      locked&&lab===3&&route==='across'?'Same globe. Dot can still run around the hoop.|Try Two balls to step off it.':
      locked?'The slice stays put.|Dot still has a whole globe to explore.':
      lab===2?'The gold pin picks a road.|Find Dot on the matching circle.':
      q.outer<.05?'The entire row shrinks to one point.':
      q.r<.05?'One point at the end of the row.':
      lab===3?(route==='across'?'One white hoop from every globe.|Together they make the sphere on the left.':
        'Dot can step off the white hoop.|Watch the gold pin switch balls at the seam.'):
      route==='across'?'The row stays put. Dot changes globes.':
      route==='rows'?'Dot stays in the middle of each row.|Watch the whole row change size.':
      'The pin picks a row and a globe.|Dot can still move around that globe.';
    render(18*(progress+extra),{n:lab,q,route,trail,copy});
    showPosition(q,copy);
  }
  function stopRide(){
    cancelAnimationFrame(rideFrame);rideFrame=0;
    $('move').textContent='▶ Run Dot';
  }
  function toggleRide(){
    if(rideFrame){stopRide();return}
    $('move').textContent='Ⅱ Pause Dot';
    let last=performance.now();
    function step(now){
      if(now-last>=1000/30-1){
        const dt=Math.min(now-last,100)/(slow?36000:18000);
        if(locked)extra=(extra+dt)%1;
        else progress=(progress+dt)%1;
        last=now;rideDraw();
      }
      rideFrame=requestAnimationFrame(step);
    }
    rideFrame=requestAnimationFrame(step);
  }
  function pickRoute(name){
    route=name;
    const great=route==='great';
    ui.classList.toggle('flying',great);
    const hash=(great?'#geodesic':'#follow')+lab;
    if(location.hash!==hash)history.replaceState(null,'',hash);
    if(great){locked=false;extra=0;$('hold').setAttribute('aria-pressed','false')}
    $('hold').hidden=great;
    $('crossing').hidden=$('launch').hidden=!great;
    $('tiltRow').hidden=lab!==4;
    $('tripName').textContent=(great?'Geodesic':'Follow Dot')+' · S'+sub[lab-1];
    $('dimension').textContent=great?(lab===3?'To S⁴ →':'← To S³'):lab===4?'Back to S²':'Next · S'+sub[lab]+' →';
    for(const b of routes)b.setAttribute('aria-pressed',b.dataset.route===name);
    showNotes();
    if(great)launch();else rideDraw();
  }
  function follow(n,restore=false,initial='across'){
    mode(n);following=true;
    $('ride').hidden=false;$('bench').hidden=true;
    ui.classList.remove('cutting');ui.classList.add('following');
    routes[0].parentElement.hidden=n===2;
    routes[0].textContent=n===3?'One hoop':'Along one row';
    routes[1].hidden=n!==4;
    routes[2].textContent=n===3?'Two balls':'Both';
    if(!restore){progress=extra=0;locked=false}
    $('hold').setAttribute('aria-pressed',locked);
    pickRoute(restore?route:initial);
    if(!restore&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggleRide();
    if(!document.fullscreenElement&&!ui.classList.contains('expanded'))ui.scrollIntoView({block:'nearest'});
  }
  for(const b of routes)b.onclick=()=>pickRoute(b.dataset.route);
  $('move').onclick=toggleRide;
  $('tripTime').oninput=e=>{stopRide();progress=+e.target.value/10000;rideDraw()};
  $('slower').onclick=()=>{slow=!slow;$('slower').setAttribute('aria-pressed',slow)};
  $('hold').onclick=()=>{
    locked=!locked;$('hold').setAttribute('aria-pressed',locked);rideDraw();
  };
  $('headingAngle').oninput=$('tiltAngle').oninput=launch;
  $('resetOrbit').onclick=()=>{
    $('headingAngle').value=36;$('tiltAngle').value=45;progress=0;launch();
  };
  $('crossing').onclick=()=>{
    stopRide();progress=progress<.5?.5:0;rideDraw();
  };
  $('dimension').onclick=()=>{
    if(route!=='great'){follow(lab===4?2:lab+1);return}
    const running=!!rideFrame;
    follow(lab===3?4:3,true);
    if(running)toggleRide();
  };
  $('toMovie').onclick=()=>navigate(0);
  $('sliceHere').onclick=()=>{
    const q=currentPoint();
    navigate(lab);
    park=q;
    $('height').value=100*q.h;$('fourth').value=100*q.w;
    $('bend').value=100;all=true;redraw();
    $('startRide').textContent='Back to Dot';
    $('startRide').onclick=()=>follow(lab,true);
  };
  $('run').onclick=()=>{
    if(bending){stopRun();visualJoin=+$('join').value/2}
    if(runner){stopRun();redraw();return}
    lap=0;
    const start=performance.now(),length=[800,2000,3000][+$('join').value];
    function step(){
      lap=Math.min(1,(performance.now()-start)/length);
      runner=lap<1?requestAnimationFrame(step):0;redraw();
    }
    step();
  };
  $('join').oninput=()=>{
    stopRun();lap=0;
    const to=+$('join').value/2,from=visualJoin,start=performance.now();
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.abs(to-from)*1400;
    function frame(){
      const k=duration?Math.min(1,(performance.now()-start)/duration):1;
      visualJoin=k===1?to:from+(to-from)*k*k*(3-2*k);
      bending=k<1?requestAnimationFrame(frame):0;redraw();
    }
    frame();
  };
  // Register a drag on one of the source pieces, or on the row of
  // balls. Keep the same target during the drag across the other piece.
  let drag=null,tracing=false;
  // In fullscreen the canvas may be letterboxed. Both the backing
  // resolution and hit testing must use the fitted 16:9 drawing.
  const fit=rect=>Math.min(rect.width/1600,rect.height/900);
  const coords=e=>{
    const r=art.getBoundingClientRect(),s=fit(r);
    return [(e.clientX-r.left-r.width/2)/s+800,(e.clientY-r.top-r.height/2)/s+450];
  };
  function scrub(e){
    if(!drag||drag.pointer!==e.pointerId)return;
    const [x,y]=coords(e);
    if(drag.orbit){
      if(!following||route!=='great')return;
      progress=y<565&&Math.abs(x-800)>478?(x<800?.5:0):DotArt.rowPhase(orbit,x,y);
      rideDraw();return;
    }
    const h=drag.row?(x-1073)/459:(drag.y-y)/drag.radius;
    $('height').value=Math.round(100*h);redraw();
  }
  art.onpointerdown=e=>{
    tracing=false;
    if(following&&route==='great'){
      const [x,y]=coords(e);
      if(y>=506&&y<=680&&Math.abs(x-800)<580){
        stopRide();tracing=true;
        drag={pointer:e.pointerId,orbit:true};
        art.setPointerCapture(e.pointerId);scrub(e);
      }
      return;
    }
    if(following||lab<2||$('height').disabled)return;
    const [x,y]=coords(e),r=151*DotArt.section(0,+$('fourth').value/100).outer;
    const center=y<403?224:582;
    if(all&&lab>=3&&x>545&&y>510&&y<748)drag={pointer:e.pointerId,row:true};
    else if(Math.hypot(x-283,y-center)<r+45)drag={pointer:e.pointerId,y:center,radius:r*(lab===2?1:Math.sqrt(1-.35**2))};
    else return;
    art.setPointerCapture(e.pointerId);scrub(e);
  };
  art.onpointermove=scrub;
  art.onlostpointercapture=()=>{drag=null};
  // Fine steps preserve the movie pose. Arrow keys still move a whole
  // percent, so one key press always has a visible effect.
  for(const slider of [$('height'),$('bend'),$('fourth')])slider.onkeydown=e=>{
    const delta={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
    if(!delta||e.altKey||e.metaKey||e.ctrlKey)return;
    e.preventDefault();
    slider.value=+slider.value+delta*(e.shiftKey?10:1);
    slider.dispatchEvent(new Event('input',{bubbles:true}));
  };
  $('height').oninput=$('fourth').oninput=redraw;
  $('bend').oninput=()=>{all=skin=false;redraw()};
  $('stack').onclick=()=>{all=!all;skin=false;$('bend').value=100;redraw()};
  $('skin').onclick=()=>{skin=!skin;all=true;$('bend').value=100;redraw()};
  $('reset').onclick=()=>defaults();
  $('try').onclick=()=>navigate(part(),true);
  $('previous').onclick=()=>navigate(lab-1);
  $('next').onclick=()=>{if(lab===4)location.href='across.html#fold4';else navigate(lab+1)};
  $('return').onclick=()=>navigate(0);
  for(const button of acts)button.onclick=()=>{
    if(button.dataset.lab){navigate(4);return}
    navigate(0);go(+button.dataset.time);play();
  };
  function openHash(){
    const h=location.hash;
    if(/^#geodesic[34]$/.test(h))follow(+h.slice(-1),false,'great');
    else if(/^#follow[234]$/.test(h))follow(+h.slice(-1));
    else if(/^#s[1-4]$/.test(h))mode(+h.slice(-1));
    else{mode(0);if(h==='#steps')questions.checked=true;guide()}
  }
  window.addEventListener('hashchange',openHash);openHash();
  const resize=new ResizeObserver(()=>{
    const scale=fit(art.getBoundingClientRect());
    if(!scale)return;
    const units=Math.max(30,Math.min(160,Math.round(100*scale*devicePixelRatio)));
    if(art.width===units*16)return;
    art.width=units*16;art.height=units*9;
    ctx.setTransform(units/100,0,0,units/100,0,0);
    if(lab)redraw();else draw();
  });
  resize.observe(art);
})();
