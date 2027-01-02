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
  // Each sphere keeps its own particles while the other view is open.
  const newGroup=()=>({dots:[],selected:null,demo:true,serial:0});
  const groups={3:newGroup(),4:newGroup()};
  const pigments=['#ff95be','#90eff9','#bd9aff','#bcf56e','#ff9768','#81acff','#f0a6fc','#80efa9'];
  let drag=null,tracing=false,paths=false,velocity=false;
  const wrap=t=>t-Math.floor(t);
  const flying=()=>following&&route==='great';
  const active=()=>flying()?groups[lab].selected:null;
  const empty=()=>flying()&&!groups[lab].demo&&!active();
  const bursting=()=>following&&route==='burst';
  const landmarks=[...document.querySelectorAll('[data-turn]')];
  let origin={x:202,y:227,dx:101,dy:-46,speed:1/12},wave=null;
  const views=[...document.querySelectorAll('[data-view]')];
  const view={mode:'maps',yaw:-.57,pitch:.32,gap:.2,edges:true,
    ballCamera:{yaw:Math.PI,pitch:0},tetCamera:{yaw:.23,pitch:-.19},wAngle:0,
    fold:0,showCut:true,foldStory:false,orbitCamera:{yaw:0,pitch:0},
    spinZ:0,spinW:0,autoSpin:true,dialW:false,peel:0,xray:false,
    dotIndex:5,followCut:true,cutHeight:0,openCut:22,sliceTet:null};
  let crossingRun=null,bendFrame=0,foldTime=null;
  const waveHash=()=>({whole:'#whole',slice:'#slice',mesh:'#mesh',maps:'#burst',side:'#side',seam:view.foldStory?'#fold':'#seam'})[view.mode]+lab;
  const glued=()=>view.mode==='whole'||view.mode==='slice';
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
    $('burstLink').hash=lab===4?'#burst4':'#burst3';
    if(bursting()){
      $('series').textContent='S'+sub[lab-1]+'  /  Great circles';
      if(view.mode==='slice'){
        $('heading').textContent='Where did those triangles come from?';
        $('explain').textContent='Left, the glued wave of tetrahedra on S⁴. The gold knife passes through the circled Dot. Right, that same cut tipped up so you can see its triangles. Press Match views to watch them line up.';
        $('hint').textContent='Pick a Dot on the left to follow it. Pick a triangle on the right to outline its tetrahedron. Drag either picture to rotate both. Turn Y–W to change the cut, or move W height to hold the knife still.';
        return;
      }
      if(view.mode==='whole'){
        $('heading').textContent=lab===3?'A whole wave, stitched together.':'Look inside the wave.';
        $('explain').textContent=lab===3?
          'Every triangle belongs to the same expanding S² in S³. The colors tell you which half it came from. As the mesh folds, matching edges on the two skins meet. Watch the gold Dot keep moving across the join.':
          'Every tetrahedron belongs to a single S³ moving through S⁴. The pink faces are cut ends. They become internal when the two 4-balls meet. Try Peel to remove the front of the projection, or X-ray to see the interior edges.';
        $('hint').textContent='Drag the big picture to orbit the 3D projection. '+(lab===3?'Turn X–Z to bring the hidden height into view.':'Turn X–Z and Y–W to bring the two hidden coordinates into view.')+' The Dots keep flying. Tap the small mesh for a quarter turn, or pause to turn a single instant.';
        return;
      }
      if(view.mode==='seam'){
        $('heading').textContent=lab===3?'One triangle, two maps.':'A tetrahedron in two halves.';
        $('explain').textContent=lab===3?
          'Follow the three numbered Dots. As the first one crosses, part of the triangle appears in the other ball. Both pink lines trace the same cut on the shared skin. The small triangle keeps its shape so you can watch the cut move.':
          'Follow four Dots. One corner across gives a triangular patch. Two across give a quadrilateral. Pink marks the same patch in both maps. Each map projects a whole 4-ball. Turn into w to see the hidden direction.';
        $('hint').textContent='Choose Fold + fly. Watch the two arcs at upper right bend into a circle. The dashed threads shrink as the pieces meet. Turn off Show cut once the fold closes. Drag the main picture to rotate it, or tap a mesh edge to follow a neighboring '+(lab===3?'triangle.':'tetrahedron.');
        return;
      }
      const large=view.mode==='mesh',side=view.mode==='side';
      $('heading').textContent=large?(lab===3?'What shape does a crowd make?':'Two balls, one wave.'):'Everyone meets on the far side.';
      $('explain').textContent=large?(lab===3?
        'Send Dots out in every direction at the same speed on S³. At each instant they lie on a round S². Look along the line from the start P to the antipode −P and you see that sphere head-on. The gold bar measures its diameter.':
        'Between meetings the Dots lie on a growing or shrinking S³ inside S⁴. A and B are two halves of that wave. Each tetrahedron joins four Dots. Drag either half to turn both. In “Cut + maps” the outer balls instead map the entire S⁴, so you can see where the wave travels.'):
        'Click either ball to launch a crowd. Drag to aim the gold Dot and set everyone’s speed. '+(side?
        'The middle puts P on the left and −P on the right. The Dots line up because they’ve traveled the same angle.':
        lab===3?'In the middle, each colored corner is the same Dot seen in the maps. Drag to see the back.':
        'The middle slices through the S³ wave. Each patch comes from a single tetrahedron. White pins mark its cut edges. Drag to turn the cut.');
      $('hint').textContent=large&&lab===4?
        'Pause at 90°. Slide “Pull apart” to zero. The two skins match point for point. Join them there to get the whole S³. Try “Cut + maps” to pass a knife through the very same tetrahedra.':
        !side&&lab===4?'Pause at 90° and sweep “Cut” from end to end. Tap a teal triangle or orange quadrilateral, then choose “Tetrahedra” to see the piece you cut.':
        'Pause at 90° when the sphere is widest. Ease the time slider toward 180°. Even the Dots on opposite sides of the wave arrive at −P together. Continue to send them home.';
    }
    if(following&&route==='great'){
      $('series').textContent='S'+sub[lab-1]+'  /  Round metric';
      $('heading').textContent=lab===3?'Where is the jump?':'Why does the track stick out?';
      $('explain').textContent=lab===3?
        'Trace the teal arc from 1 to 2, then the red arc back to 1. Choose Next seam. The two copies of the highlighted number are the same point. Watch the gold pin on the row as Dot changes balls. It never jumps.':
        'Each ball is a slice through a 4-ball at Dot’s current w. The track shows the whole lap, including parts from larger slices. The dashed circles show the largest balls. The gold pin always sits on the current cut.';
      $('hint').textContent=lab===3?
        'The disks with gold rims fit together to make the globe in the middle. Drag Dot along the loop on the row. Choose Cut here to take that globe apart.':
        'The small disk shows height across and w up. In the example, set tilt to zero and compare with S³. When you throw your own Dots, they can cross the seam at different values of w.';
      if(!groups[lab].demo){
        $('heading').textContent='Throw another Dot';
        $('explain').textContent='Press in either ball and drag. The arrow sets direction and speed. Start depth moves the starting point along your line of sight. The tilt controls steer the next throw. Pause to line up several launches, then run them together.';
        $('hint').textContent='Tap a small Dot or use Follow to switch views. The gold pin and middle globe follow one Dot. The other Dots keep their own speeds.'+(lab===4?' Each Dot has its own w, so some may appear outside the colored balls. The small map shows all their rows.':' Drag along the bottom loop to scrub time for all of them.');
      }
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
    if(e.key==='Escape'&&(drag?.aim||drag?.wave)){drag=null;rideDraw();return}
    if(e.key==='Escape')ui.classList.remove('expanded');
    if((lab&&!following)||e.target.closest('input,button,a,summary,select')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key===' '){e.preventDefault();if(!e.repeat)toggle()}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      const step=e.key==='ArrowLeft'?-1:1;
      if(bursting()){stopRide();seekTrip(Math.max(0,Math.min(1,progress+step/432)))}
      else if(following){stopRide();seekTrip(wrap(progress+step/432),true)}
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
    cancelAnimationFrame(bendFrame);bendFrame=0;
    $('foldControls').hidden=$('wholeControls').hidden=$('sliceControls').hidden=true;
    drag=null;
    stopRide();following=false;stopRun();pause();lab=n;
    $('ride').hidden=$('meshControls').hidden=true;ui.classList.remove('following','flying','mesh','seam','whole','slicing');
    crossingRun=null;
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
    $('depthVal').textContent=$('startDepth').value+'%';
    $('aimVal').textContent=$('aimDepth').value+'°';
    orbit=active()?.orbit||DotArt.greatCircle(lab,heading,tilt);
    rideDraw();
  }
  function syncCrew(){
    const {dots,selected,demo}=groups[lab];
    const count=dots.length;
    if(selected){progress=selected.phase;orbit=selected.orbit}
    $('launchHelp').hidden=$('exampleHeading').hidden=!demo;
    $('shotPitch').hidden=demo;
    $('launchHelp').textContent='Drag in either ball. A longer arrow sends Dot faster.';
    $('trackLabel').hidden=$('removeDot').hidden=!count;
    $('showPaths').hidden=count<2;
    $('velocity').hidden=!count;
    $('clearDots').hidden=empty();
    $('burstHere').hidden=empty();
    $('clearDots').textContent=demo?'Empty balls':'Clear';
    $('resetOrbit').textContent=demo?'Reset':count?'Reset aim':'Example';
    $('trackDot').replaceChildren(...dots.map(d=>new Option('Dot '+d.id,d.id,false,d===selected)));
    $('total').textContent=count?count+' '+(count===1?'Dot':'Dots')+' · '+(selected.speed*2*Math.PI).toFixed(2)+' rad/s':demo?'':'Drag to launch a Dot';
    $('vectors').hidden=!count||!velocity;
    for(const id of ['tripTime','crossing','sliceHere'])$(id).disabled=empty();
    labelMove();showNotes();launch();
  }
  function advanceDots(seconds){
    for(const d of groups[lab].dots)d.phase=wrap(d.phase+seconds*d.speed);
    progress=active().phase;
  }
  function seekTrip(to,shortest=false){
    if(empty())return;
    crossingRun=null;
    if(active()){
      const amount=to-progress;
      advanceDots((shortest?amount-Math.round(amount):amount)/active().speed);
      active().phase=to;
    }
    progress=to;rideDraw();
  }
  function labelMove(){
    if(bursting()){
      $('move').textContent=rideFrame?'Ⅱ Pause':progress===.5||crossingRun?'▶ Continue':progress===0||progress===1?'▶ Launch':'▶ Resume';
      $('replaySplit').setAttribute('aria-pressed',!!(rideFrame&&crossingRun));
      return;
    }
    const many=active()&&groups[lab].dots.length>1;
    $('move').textContent=(rideFrame?'Ⅱ Pause ':'▶ Run ')+(many?'all':'Dot');
  }
  function flightLabel(q){
    if(!q.z){
      const number=progress===.5?2:1;
      return 'Both copies of '+number+' are one point.|Dot crosses the gold seam here.';
    }
    if(active()){
      const count=groups[lab].dots.length;
      if(velocity)return 'Dot '+active().id+' · '+(active().speed*2*Math.PI).toFixed(2)+' rad/s|The arrow shows the visible part of its velocity.';
      return 'Dot '+active().id+' is in the '+(q.z>0?'teal':'red')+' ball.|'+(count===1?
        'Drag again to add a second Dot.':lab===4?'Each Dot travels through its own rows.':'Tap a small Dot to follow it.');
    }
    if(lab===4&&+$('tiltAngle').value!==0){
      if(q.outer<.55)return 'The colored balls shrink with the row.|The track remembers the whole lap.';
      return 'The small map shows which row.|Drag in either ball to launch a Dot.';
    }
    return q.z>0?'From 1 to 2 through the teal ball.|Drag in either ball to launch a Dot.':
        'From 2 back to 1 through the red ball.|Drag the loop to trace the trip yourself.';
  }
  function showPosition(q,copy,phase=progress){
    $('tripTime').value=Math.round(phase*10000);
    const read=lab===4?'y '+fixed(q.y)+'   w '+fixed(q.w):'Height '+fixed(q.y);
    $('tripRead').textContent=read;
    $('tripTime').setAttribute('aria-valuetext',Math.round(phase*100)+'% · '+read);
    art.setAttribute('aria-label',copy.replace('|',' ')+' '+read);
  }
  function makeWave(config){
    const count=+$('count').value;
    if(config.source?.n===lab)return DotArt.wave(lab,config.source,count);
    const {x,y,dx,dy,speed}=config;
    const pick=DotArt.pickBall(x,y);
    if(lab===4)pick.w=Math.sqrt(Math.max(0,1-pick.x**2-pick.u**2))*+$('originW').value/100;
    const seed=DotArt.throwDot(pick,dx,dy,+$('originDepth').value/100,0,lab===4?37:0);
    if(speed)seed.speed=speed;
    return DotArt.wave(lab,seed,count);
  }
  function refreshWave(){
    wave=makeWave(origin);
    $('originDepthVal').textContent=$('originDepth').value+'%';
    $('originWVal').textContent=$('originW').value+'%';
    setMesh();
  }
  function setMesh(){
    const maps=view.mode==='maps',large=view.mode==='mesh',seam=view.mode==='seam';
    const whole=view.mode==='whole',slicing=view.mode==='slice';
    if(location.hash!==waveHash())history.replaceState(null,'',waveHash());
    ui.classList.toggle('mesh',large);
    ui.classList.toggle('seam',seam||glued());
    ui.classList.toggle('whole',glued());
    ui.classList.toggle('slicing',slicing);
    $('sliceView').hidden=lab!==4;
    $('sliceControls').hidden=$('matchCut').hidden=!slicing;
    $('clearTet').hidden=!slicing||!view.sliceTet;
    if(slicing){
      view.fold=1;
      const count=wave.tracks.length;
      if(view.dotIndex>=count)view.dotIndex=0;
      if(!wave.mesh.cells.includes(view.sliceTet))view.sliceTet=null;
      if($('dotIndex').length!==count){
        $('dotIndex').replaceChildren(...wave.tracks.map((_,i)=>new Option('#'+(i+1),i)));
      }
    }
    for(const b of views)b.setAttribute('aria-pressed',b.dataset.view===view.mode);
    views[0].textContent=lab===3?'Triangles':'Tetrahedra';
    views[1].textContent=lab===3?'Mesh + maps':'Cut + maps';
    if(!wave.mesh.cells.includes(view.selected))view.selected=null;
    $('foldControls').hidden=!seam&&!whole;
    $('wholeControls').hidden=!glued();
    $('xray').hidden=$('peelControl').hidden=!whole;
    $('turnFourth').hidden=lab!==4;
    $('seamControls').hidden=$('cellChoice').hidden=$('solo').hidden=!seam;
    $('seamTilt').hidden=!seam||lab!==4;
    $('edges').hidden=!maps;
    $('freeThrows').hidden=seam;
    if(seam){
      const cells=wave.mesh.cells;
      if(view.selected)view.cell=view.selected;
      if(!cells.includes(view.cell))view.cell=DotMesh.seamExample(wave);
      $('cellType').textContent=lab===3?'Triangle':'Tet';
      if($('seamCell').length!==cells.length){
        $('seamCell').replaceChildren(...cells.map((_,i)=>new Option(i+1,i)));
      }
      $('seamCell').value=cells.indexOf(view.cell);
      view.interval=DotMesh.crossing(wave,view.cell);
    }
    $('oneTet').hidden=lab!==4||!large;
    $('oneTet').textContent=view.selected?'All tets':'One tet';
    $('meshHint').hidden=!large&&(!maps||lab===4)&&!seam;
    $('meshHint').textContent=seam?'Drag to turn the mesh':'Drag the mesh to turn it';
    $('cutControl').hidden=lab!==4||!(maps||large&&view.selected);
    $('gapControl').hidden=lab!==4||!large||!!view.selected;
    $('resetMesh').hidden=view.mode==='side';
    $('waveDepth').hidden=$('wavePaths').hidden=large||seam||glued();
    $('waveFourth').hidden=lab!==4||large||seam||glued();
    view.gap=+$('tetGap').value/100;
    $('gapLabel').textContent=$('tetGap').value+'%';
    view.patch=null;
    if(lab===4&&(maps||large)){
      const h=+$('meshCut').value/100;
      const levels=wave.mesh.points.map(p=>p[3]);
      view.section=DotMesh.slice(wave.mesh,h*(h<0?-Math.min(...levels):Math.max(...levels)));
      view.patch=view.section.cells.find(p=>p.source===view.selected);
      $('cutLabel').textContent=$('meshCut').value+'%';
    }
    drawWave();
  }
  function seamCaption(model,t){
    if(t===0||t===1||t===.5)return (t===.5?'One point at the antipode.':'One point at the start.')+'|Choose Fold + fly to watch the mesh close.';
    const name=lab===3?'triangle':'tetrahedron';
    const signs=view.cell.ids.map(i=>model.tracks[i].orbit(t).z);
    const left=signs.filter(z=>z>1e-10).length,right=signs.filter(z=>z< -1e-10).length;
    if(view.fold===1){
      if(!view.showCut)return 'One continuous '+name+'.|The numbered diagram still tracks both sides.';
      if(left&&right)return (lab===3?'Two lines meet. One triangle.':'Two patches meet. One tetrahedron.')+'|Turn off Show cut to see the whole '+name+'.';
      return 'The '+name+' moves through the join.|The two skins now coincide point for point.';
    }
    if(view.fold>0)return left&&right?
      'Match the pink pins.|The dashed threads shrink as the two skins meet.':
      'The interiors bow in opposite directions.|Watch the two arcs at upper right.';
    if(left+right<lab)return 'A corner is on the seam.|For this instant both maps show the same Dot.';
    if(!left||!right)return 'The whole '+(lab===3?'triangle':'tetrahedron')+' is in the '+(left?'teal':'red')+' ball.|Tap a number on the clock to see that corner cross.';
    if(lab===3)return (left===1?'Teal triangle. Red quadrilateral.':'Teal quadrilateral. Red triangle.')+'|Both pink lines trace the same cut on the seam.';
    return (left===2?'Two corners on each side. Four edges cut.':'One corner on its own. Three edges cut.')+
      '|Both maps show the same pink '+(left===2?'quadrilateral.':'triangle.');
  }
  function wholeCaption(n,t){
    const radius=Math.abs(Math.sin(2*Math.PI*t));
    if(t===0||t===.5||t===1)return 'All the Dots meet.|'+(t===.5?'One antipode for every direction.':'Back at the launch point.');
    if(view.fold<1)return n===3?'The whole triangle mesh folds.|Teal and red meet along the same cut.':
      'Both halves of the tetrahedral mesh.|The pink cut faces meet as the 4-balls close.';
    if(view.peel)return 'Looking past the front faces.|The small view keeps the entire wave.';
    if(view.xray)return 'Look through the front faces.|Every colored pin belongs to the same wave.';
    if(radius<.29)return (t>.25&&t<.5||t>.75?'The wave shrinks.':'The wave opens again.')+'|A full lap takes every Dot back to its starting point.';
    return (view.autoSpin&&rideFrame?'The view turns as the Dots fly.':'One mesh from two angles.')+
      '|'+(n===3?'Tap the small mesh to look a quarter turn ahead.':'Try Y–W to bring the fifth coordinate into view.');
  }
  function drawWave(){
    const aiming=drag?.wave,model=aiming||wave,t=aiming?0:progress;
    if(view.mode==='seam'||view.mode==='whole'){
      $('ballFold').value=Math.round(view.fold*1000);
      $('foldLabel').textContent=(view.fold===1?100:Math.min(99,Math.round(view.fold*100)))+'%';
      $('ballFold').setAttribute('aria-valuetext',$('foldLabel').textContent+' folded');
      $('bendCaps').textContent=view.fold===1?'Unfold':bendFrame?'Stop fold':'Fold shut';
      $('showCut').disabled=view.fold!==1;
      $('showCut').setAttribute('aria-pressed',view.showCut);
    }
    if(glued()){
      for(const k of ['Z','W']){
        const deg=view['spin'+k];
        $('turn'+k).value=deg;
        $(k.toLowerCase()+'Degrees').textContent=Math.round(deg)+'°';
      }
      $('autoSpin').setAttribute('aria-pressed',view.autoSpin);
      $('xray').setAttribute('aria-pressed',view.xray);
      $('peel').value=Math.round(view.peel*100);
      $('peelRead').textContent=$('peel').value+'%';
    }
    const count=model.tracks.length,angle=Math.round(t*360),equator=lab===3?'S²':'S³';
    const seam=Math.abs(model.start.z)<1e-10;
    const large=view.mode==='mesh',cut=lab===4&&view.mode==='maps';
    const faces=model.mesh.cells.length;
    let copy=view.mode==='slice'?'':view.mode==='whole'?wholeCaption(lab,t):view.mode==='seam'?seamCaption(model,t):
      aiming?'One arrow sets everyone’s speed.|Release to launch '+count+' Dots from P.':
      !large&&seam&&t===.5?count+' Dots. One antipode.|Both balls show the same point on the seam.':
      t===.5?count+' Dots. One antipode.|At 180° every direction lands on −P.':
      t===1?'All '+count+' Dots are home.|One full turn. Nobody lost.':
      large&&t===0?'One start. '+count+' directions.|Press Launch or choose 90° to see the wave.':
      t===0?'One start. '+count+' directions.|Drag in either ball to launch the burst.':
      view.selected&&lab===3&&view.mode!=='side'?'Triangle '+(model.mesh.cells.indexOf(view.selected)+1)+' has three moving corners.|Choose Seam to follow it through the balls.':
      view.selected&&large?'Four Dots make one tetrahedron.|'+(view.patch?
        'Try Cut + maps to find the pink patch in the wave.':'Move Cut until it passes through this tetrahedron.'):
      view.selected&&cut?(view.patch?'Find the pink outline.|Its four Dots are circled in the two maps.':
        'This cut misses the selected cell’s interior.|Move Cut or tap another patch.'):
      cut&&!view.section.cells.length?'The cut touches just one Dot.|Slide Cut back toward zero to open it up.':
      cut?view.section.cells.length+' of '+faces+' tetrahedra cut.|Tap a patch, then choose Tetrahedra to see its four Dots.':
      large&&lab===4?count+' Dots. '+faces+' tetrahedra. One S³.|'+(view.gap?'Tap a tetrahedron or close the gaps to compare the skins.':'Match every point on A’s skin with its twin on B.'):
      large?(t===.25||t===.75?'As wide as it gets.':t%0.5<.25?'The wave grows.':'The wave shrinks.')+'|The gold bar is the diameter of the S² wave.':
      t<.19?'Same speed. Different directions.|The pink ring marks where they’ll meet.':
      t<=.30?'At 90° the wave is widest.|The Dots sample an equatorial '+equator+'.':
      t<.5?'All roads lead to −P.|The Dots close in on the pink ring.':
      t<.7?'The same great circles carry on.|Watch the Dots spread out again.':
      t<.8?'Another pass through the equator.|Each Dot is opposite its first 90° position.':
      'Back to the start.|The teal ring marks P.';
    render(t/model.speed,{wave:model,progress:t,paths:$('wavePaths').getAttribute('aria-pressed')==='true',
      aim:aiming?drag:null,copy,view});
    if(view.mode==='slice'){
      const {h}=view.sliceInfo;
      copy=view.sliceInfo.copy;
      $('followCut').setAttribute('aria-pressed',view.followCut);
      $('dotIndex').value=view.dotIndex;
      $('cutHeight').value=Math.round(h*1000);
      $('cutHeightVal').textContent=h.toFixed(2);
      $('cutHeight').setAttribute('aria-valuetext','W = '+h.toFixed(3));
      $('openCut').value=view.openCut;
      $('tipVal').textContent=Math.round(view.openCut)+'°';
      $('matchCut').textContent=view.openCut===90?'Edge on':'Match views';
      $('clearTet').hidden=!view.sliceTet;
    }
    $('tripTime').value=Math.round(t*10000);
    $('tripTime').setAttribute('aria-valuetext',angle+' degrees from launch, '+(t/model.speed).toFixed(1)+' seconds');
    $('tripRead').textContent=angle+'° · '+(t/model.speed).toFixed(1)+' s · '+(model.speed*2*Math.PI).toFixed(2)+' rad/s';
    const summary=view.mode==='slice'?view.sliceInfo.count+' triangles at W = '+view.sliceInfo.h.toFixed(2)+'. ':'';
    art.setAttribute('aria-label',summary+copy.replace('|',' ')+' '+angle+' degrees from launch.');
    for(const button of landmarks)button.setAttribute('aria-pressed',+button.dataset.turn===t);
    labelMove();
  }
  function rideDraw(){
    if(bursting()){drawWave();return}
    const q=currentPoint();
    if(route==='great'){
      const aim=drag?.aim?drag:null,preview=aim?.shot;
      const phase=preview?preview.phase:progress;
      const point=preview?preview.orbit(phase):empty()?{x:0,d:0,h:0,y:0,w:0,z:1,outer:1,r:1}:q;
      const copy=preview?'Launch at '+(2*Math.PI*preview.speed).toFixed(2)+' rad/s|'+
        (aim.pick.equator?'Outside the cut. Starting at w = 0.':rideFrame?'Release to send Dot along this track.':'Release to add Dot to the paused group.'):
        empty()?'Drag out an arrow to start.|A longer arrow sends Dot faster.':flightLabel(q);
      const others=groups[lab].dots.filter(d=>preview||d!==active());
      const speed=2*Math.PI*(preview?.speed||active()?.speed||0);
      const current=preview?.orbit||orbit;
      render(18*phase,{n:lab,q:point,orbit:current,progress:phase,copy,others,aim,paths,empty:empty()&&!preview,velocity:velocity?speed:0});
      if(!$('vectors').hidden){
        const v=current(phase+.25);
        const keys=lab===4?['x','d','z','y','w']:['x','d','z','y'];
        const list=(p,k=1)=>keys.map(key=>fixed(k*p[key])).join(', ');
        $('vectorPoint').textContent='P = ('+list(point)+')';
        $('vectorTangent').textContent='v = ('+list(v,speed)+')';
        const product=keys.reduce((sum,k)=>sum+point[k]*v[k]*speed,0);
        $('vectorOrder').textContent=keys.join(', ')+'   ·   P · v = '+fixed(product);
      }
      $('hand').setAttribute('transform','rotate('+(-360*phase)+')');
      $('angle').textContent=empty()&&!preview?'—':Math.round(360*phase)+'°';
      showPosition(point,copy,phase);return;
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
    labelMove();
  }
  function advanceWhole(seconds){
    // The fold, the geodesic clock and the viewing rotations are
    // independent. Never stop the whole wave at a seam or antipode.
    const folding=foldTime!==null;
    if(folding){
      foldTime+=seconds;
      const f=Math.min(1,foldTime/6);
      view.fold=f*f*(3-2*f);
      if(f===1)foldTime=null;
    }
    progress=wrap(progress+seconds*wave.speed*(folding?.125:.25));
    if(view.autoSpin&&!folding&&view.fold===1){
      view.spinZ=(view.spinZ+seconds*18)%360;
      if(lab===4)view.spinW=(view.spinW+seconds*11)%360;
    }
  }
  function toggleRide(){
    if(rideFrame){
      stopRide();
      if(bursting()&&glued())drawWave();
      return;
    }
    if(bursting()&&progress===1){progress=0;drawWave()}
    let last=performance.now();
    function step(now){
      if(now-last>=1000/30-1){
        if(drag?.aim||drag?.wave||empty()){last=now;rideFrame=requestAnimationFrame(step);return}
        const dt=Math.min(now-last,100)/(slow?36000:18000);
        if(bursting()&&glued())advanceWhole(dt*18);
        else if(bursting()){
          // Stop at the event even when this frame would step over it.
          const limit=crossingRun?.until??(progress<.5?.5:1);
          progress=Math.min(limit,progress+dt*18*(crossingRun?.rate??wave.speed));
          if(crossingRun?.fold)view.fold=DotMesh.foldProgress(progress,view.interval);
          if(progress===limit){
            if(crossingRun&&limit<view.interval.after)crossingRun.until=view.interval.after;
            else crossingRun=null;
            stopRide();drawWave();return;
          }
        }else if(active())advanceDots(dt*18);
        else if(locked)extra=(extra+dt)%1;
        else progress=(progress+dt)%1;
        last=now;rideDraw();
      }
      rideFrame=requestAnimationFrame(step);
    }
    rideFrame=requestAnimationFrame(step);labelMove();
  }
  function pickRoute(name){
    drag=null;route=name;
    const great=route==='great',spray=bursting();
    ui.classList.toggle('flying',great||spray);
    const hash=spray?waveHash():(great?'#geodesic':'#follow')+lab;
    if(location.hash!==hash)history.replaceState(null,'',hash);
    if(great||spray){locked=false;extra=0;$('hold').setAttribute('aria-pressed','false')}
    $('hold').hidden=great||spray;
    routes[0].parentElement.hidden=lab===2||spray;
    $('meshControls').hidden=$('burstControls').hidden=$('waypoints').hidden=$('again').hidden=!spray;
    $('sliceHere').hidden=spray;
    $('waveFourth').hidden=lab!==4;
    $('crossing').hidden=$('launch').hidden=$('crew').hidden=!great;
    $('tiltRow').hidden=lab!==4;
    $('tripName').textContent=(spray?'Burst':great?'Geodesic':'Follow Dot')+' · S'+sub[lab-1];
    $('dimension').textContent=great||spray?(lab===3?'To S⁴ →':'← To S³'):lab===4?'Back to S²':'Next · S'+sub[lab]+' →';
    for(const b of routes)b.setAttribute('aria-pressed',b.dataset.route===name);
    if(great)syncCrew();
    else{
      $('vectors').hidden=true;
      for(const id of ['tripTime','crossing','sliceHere'])$(id).disabled=false;
      labelMove();showNotes();
      if(spray)refreshWave();else rideDraw();
    }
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
    if(!restore&&bursting()&&view.mode==='slice'){
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      seekTrip(reduced?.25:.174);
      if(!reduced)toggleRide();
    }else if(!restore&&bursting()&&view.mode==='whole'){
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){
        view.fold=1;foldTime=null;seekTrip(.25);
      }else flyWhole();
    }else if(!restore&&bursting()&&view.mode==='seam'){
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){
        view.fold=view.foldStory?1:0;seekTrip(view.interval.mid);
      }else playSplit(true,view.foldStory);
    }else if(!restore&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggleRide();
    if(!document.fullscreenElement&&!ui.classList.contains('expanded'))ui.scrollIntoView({block:'nearest'});
  }
  for(const b of routes)b.onclick=()=>pickRoute(b.dataset.route);
  $('move').onclick=toggleRide;
  $('burstHere').onclick=()=>{
    view.mode='maps';
    const q=currentPoint(),v=orbit(progress+.25);
    const [x,y]=DotArt.ballPixel(q),[dx,dy]=DotArt.inBall(v);
    const depth=Math.sqrt(1-.35**2)*q.d+.35*q.y;
    const fraction=(h,r,limit)=>Math.round(Math.max(-limit,Math.min(limit,100*h/(r||1))));
    $('originDepth').value=fraction(depth,Math.hypot(depth,q.z),98);
    $('originW').value=fraction(q.w,Math.hypot(depth,q.z,q.w),90);
    origin={x,y,dx:dx||dy?dx:1,dy,speed:active()?.speed||1/18,
      source:{n:lab,orbit,phase:progress,speed:active()?.speed||1/18}};
    follow(lab,false,'burst');
  };
  $('freeThrows').onclick=()=>follow(lab,false,'great');
  $('again').onclick=()=>{stopRide();seekTrip(0);toggleRide()};
  for(const b of landmarks)b.onclick=()=>{stopRide();seekTrip(+b.dataset.turn)};
  $('count').onchange=()=>{crossingRun=null;refreshWave()};
  for(const b of views)b.onclick=()=>{
    if(view.mode===b.dataset.view)return;
    cancelAnimationFrame(bendFrame);bendFrame=0;
    crossingRun=null;foldTime=null;
    if(view.mode==='seam')view.selected=view.cell;
    if(view.mode==='slice'&&view.sliceTet)view.selected=view.sliceTet;
    if(b.dataset.view==='slice'){
      view.fold=1;
      view.sliceTet=null;
    }
    if(b.dataset.view==='whole'&&!view.fold){
      // Enter with the same Dots and phase, even mid-flight.
      if(rideFrame)foldTime=0;
      else if(view.mode!=='seam')view.fold=1;
    }
    view.mode=b.dataset.view;setMesh();showNotes();
  };
  $('edges').onclick=()=>{
    view.edges=!view.edges;$('edges').setAttribute('aria-pressed',view.edges);drawWave();
  };
  function playSplit(stopMidway=false,fold=false){
    const {before,mid,after}=view.interval;
    cancelAnimationFrame(bendFrame);bendFrame=0;
    if(fold){
      view.fold=0;view.showCut=true;view.foldStory=true;
      if(location.hash!==waveHash())history.replaceState(null,'',waveHash());
    }
    stopRide();seekTrip(before);
    crossingRun={until:stopMidway?mid:after,rate:(after-before)/(fold?13:8),fold};
    toggleRide();
  }
  function resetWhole(){
    view.orbitCamera={yaw:0,pitch:0};
    view.spinZ=view.spinW=view.peel=0;
    view.dialW=view.xray=false;
  }
  function flyWhole(){
    stopRide();cancelAnimationFrame(bendFrame);bendFrame=0;
    resetWhole();view.autoSpin=true;view.showCut=true;
    view.fold=0;foldTime=0;
    seekTrip(.203);toggleRide();
  }
  $('foldFly').onclick=()=>view.mode==='whole'?flyWhole():playSplit(false,true);
  function setTurn(k,deg){
    view.autoSpin=false;view.dialW=k==='W';
    view['spin'+k]=deg;drawWave();
  }
  for(const k of ['Z','W'])$('turn'+k).oninput=e=>setTurn(k,+e.target.value);
  $('quarter').onclick=()=>setTurn('Z',(view.spinZ+90)%360);
  $('autoSpin').onclick=()=>{view.autoSpin=!view.autoSpin;drawWave()};
  $('xray').onclick=()=>{view.xray=!view.xray;drawWave()};
  $('peel').oninput=e=>{view.peel=+e.target.value/100;drawWave()};
  function trackCut(i){
    view.dotIndex=i;view.followCut=true;view.sliceTet=null;drawWave();
  }
  function fixHeight(h){
    view.followCut=false;view.cutHeight=h;drawWave();
  }
  $('dotIndex').onchange=e=>trackCut(+e.target.value);
  $('followCut').onclick=()=>view.followCut?fixHeight(view.sliceInfo.h):trackCut(view.dotIndex);
  $('cutHeight').oninput=e=>fixHeight(+e.target.value/1000);
  $('cutZero').onclick=()=>fixHeight(0);
  $('clearTet').onclick=()=>{view.sliceTet=null;drawWave()};
  $('openCut').oninput=e=>{
    cancelAnimationFrame(bendFrame);bendFrame=0;
    view.openCut=+e.target.value;drawWave();
  };
  $('matchCut').onclick=()=>{
    cancelAnimationFrame(bendFrame);
    const start=performance.now(),from=view.openCut,to=from===90?0:90;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tip(now){
      const t=reduced?1:Math.max(0,Math.min(1,(now-start)/1400));
      view.openCut=t===1?to:from+(to-from)*t*t*(3-2*t);
      bendFrame=t===1?0:requestAnimationFrame(tip);
      if(!rideFrame||t===1)drawWave();
    }
    tip(start);
  };
  function manualFold(){
    foldTime=null;
    if(crossingRun)crossingRun.fold=false;
    cancelAnimationFrame(bendFrame);bendFrame=0;
    view.showCut=true;
  }
  $('ballFold').oninput=()=>{
    manualFold();view.fold=+$('ballFold').value/1000;drawWave();
  };
  $('bendCaps').onclick=()=>{
    const running=!!bendFrame;
    manualFold();
    if(running){drawWave();return}
    const from=view.fold,to=from===1?0:1,start=performance.now();
    function advance(now){
      const t=Math.min(1,(now-start)/(2800*Math.abs(to-from)));
      view.fold=t===1?to:from+(to-from)*t*t*(3-2*t);
      bendFrame=t===1?0:requestAnimationFrame(advance);
      drawWave();
    }
    bendFrame=requestAnimationFrame(advance);
  };
  $('showCut').onclick=()=>{view.showCut=!view.showCut;drawWave()};
  $('replaySplit').onclick=()=>playSplit();
  for(const b of document.querySelectorAll('[data-split]'))b.onclick=()=>{
    stopRide();seekTrip(view.interval[b.dataset.split]);
  };
  function followCell(cell){
    crossingRun=null;
    view.cell=cell;
    view.selected=cell;
    setMesh();
  }
  $('seamCell').onchange=()=>followCell(wave.mesh.cells[+$('seamCell').value]);
  $('solo').onclick=()=>{
    view.solo=!view.solo;$('solo').setAttribute('aria-pressed',!!view.solo);drawWave();
  };
  $('seamW').oninput=()=>{
    view.wAngle=+$('seamW').value*Math.PI/180;$('seamWVal').textContent=$('seamW').value+'°';drawWave();
  };
  $('meshCut').oninput=$('tetGap').oninput=setMesh;
  $('resetMesh').onclick=()=>{
    if(glued()){
      cancelAnimationFrame(bendFrame);bendFrame=0;
      resetWhole();view.autoSpin=false;view.openCut=22;view.sliceTet=null;
      drawWave();return;
    }
    view.yaw=-.57;view.pitch=.32;view.selected=null;
    view.ballCamera={yaw:Math.PI,pitch:0};view.tetCamera={yaw:.23,pitch:-.19};
    view.wAngle=0;$('seamW').value=0;$('seamWVal').textContent='0°';
    $('meshCut').value=0;$('tetGap').value=20;setMesh();
  };
  $('oneTet').onclick=()=>{
    if(view.selected)view.selected=null;
    else{
      $('meshCut').value=0;
      if(progress%0.5===0){stopRide();progress=.25}
      view.selected=DotMesh.example(wave.mesh,view,progress>.5?-1:1);
    }
    setMesh();
  };
  $('originW').oninput=$('originDepth').oninput=()=>{origin.source=null;refreshWave()};
  $('wavePaths').onclick=()=>{
    $('wavePaths').setAttribute('aria-pressed',$('wavePaths').getAttribute('aria-pressed')!=='true');drawWave();
  };
  $('tripTime').oninput=e=>{stopRide();seekTrip(+e.target.value/10000)};
  $('slower').onclick=()=>{slow=!slow;$('slower').setAttribute('aria-pressed',slow)};
  $('hold').onclick=()=>{
    locked=!locked;$('hold').setAttribute('aria-pressed',locked);rideDraw();
  };
  $('headingAngle').oninput=$('tiltAngle').oninput=$('startDepth').oninput=$('aimDepth').oninput=launch;
  $('trackDot').onchange=e=>{
    const g=groups[lab];
    g.selected=g.dots.find(d=>d.id===+e.target.value);syncCrew();
  };
  $('showPaths').onclick=()=>{paths=!paths;$('showPaths').setAttribute('aria-pressed',paths);rideDraw()};
  $('velocity').onclick=()=>{
    velocity=!velocity;$('velocity').setAttribute('aria-pressed',velocity);
    $('vectors').hidden=!velocity;rideDraw();
  };
  $('removeDot').onclick=()=>{
    const g=groups[lab];
    g.dots=g.dots.filter(d=>d!==g.selected);
    g.selected=g.dots.at(-1)||null;syncCrew();
  };
  $('clearDots').onclick=()=>{
    groups[lab]=newGroup();groups[lab].demo=false;progress=0;syncCrew();
  };
  $('resetOrbit').onclick=()=>{
    $('headingAngle').value=36;$('tiltAngle').value=45;
    $('startDepth').value=$('aimDepth').value=0;
    if(!active()){groups[lab].demo=true;progress=0}
    syncCrew();
  };
  $('crossing').onclick=()=>{
    stopRide();
    // At half a lap the two crossings are equally close. Always move
    // the other particles forward along with the one we're following.
    const phase=wrap(progress),next=phase<.5?.5:1;
    if(active()){
      advanceDots((next-phase)/active().speed);
      active().phase=wrap(next);
    }
    progress=wrap(next);rideDraw();
  };
  $('dimension').onclick=()=>{
    if(route!=='great'&&!bursting()){follow(lab===4?2:lab+1);return}
    const running=!!rideFrame;
    const atSplit=bursting()&&view.mode==='seam'&&progress===view.interval.mid;
    if(bursting()&&view.mode==='slice')view.mode='whole';
    follow(lab===3?4:3,true);
    if(atSplit)seekTrip(view.interval.mid);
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
    if(drag.turn){
      if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)*fit(art.getBoundingClientRect())<4)return;
      drag.moved=true;
      drag.camera.yaw=drag.yaw+(x-drag.x)*.008;
      drag.camera.pitch=drag.pitch+(y-drag.y)*.008;
      drawWave();return;
    }
    if(drag.wave){
      const dx=x-drag.x,dy=y-drag.y;
      const moved=Math.hypot(dx,dy)*fit(art.getBoundingClientRect())>=4;
      drag.dx=moved?dx:0;drag.dy=moved?dy:0;
      drag.config={x:drag.x,y:drag.y,dx:moved?dx:origin.dx,dy:moved?dy:origin.dy,speed:moved?null:wave.speed};
      drag.wave=makeWave(drag.config);drawWave();return;
    }
    if(drag.window){
      const tick=view.ticks.find(p=>Math.abs(p.x-x)<18);
      const {before,after}=view.interval;
      seekTrip(tick?.t??(drag.base+before+(after-before)*Math.max(0,Math.min(1,(x-155)/1290))));
      return;
    }
    if(drag.time){seekTrip(Math.max(0,Math.min(1,(x-125)/1350)));return}
    if(drag.aim){
      const {pick}=drag,dx=x-drag.x,dy=y-drag.y;
      drag.dx=dx;drag.dy=dy;
      drag.shot=Math.hypot(dx,dy)*fit(art.getBoundingClientRect())>=4?
        DotArt.throwDot(pick,dx,dy,+$('startDepth').value/100,+$('aimDepth').value,lab===4?+$('tiltAngle').value:0):null;
      rideDraw();return;
    }
    if(drag.orbit){
      if(!following||route!=='great')return;
      const seam=[0,.5].find(t=>{
        const [a,b]=DotArt.rowBadge(orbit,t);return Math.hypot(x-a,y-b)<30;
      });
      seekTrip(seam??DotArt.rowPhase(orbit,x,y),true);return;
    }
    const h=drag.row?(x-1073)/459:(drag.y-y)/drag.radius;
    $('height').value=Math.round(100*h);redraw();
  }
  art.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    tracing=false;
    if(bursting()){
      const [x,y]=coords(e);
      if(glued()){
        const camera=view.orbitCamera;
        drag={pointer:e.pointerId,turn:true,x,y,camera,yaw:camera.yaw,pitch:camera.pitch};
        if(view.mode==='slice'){
          // Pick against the frame under the pointer before it moves.
          if(x<800){
            let distance=Math.max(22,10/fit(art.getBoundingClientRect()));
            for(const pin of view.dotPins){
              const d=Math.hypot(x-pin.x,y-pin.y);
              if(d<=distance){drag.pin=pin.id;distance=d}
            }
          }else for(const {cell,xy} of view.hits){
            const ways=xy.map(([a,b],i)=>{
              const [c,d]=xy[(i+1)%xy.length];
              return (x-a)*(d-b)-(y-b)*(c-a);
            });
            if(ways.every(v=>v>=0)||ways.every(v=>v<=0))drag.patch=cell;
          }
        }
      }else if(view.mode==='seam'&&y>=635&&y<=735){
        stopRide();drag={pointer:e.pointerId,window:true,base:progress>.5?.5:0};
      }else if(((view.mode==='mesh'||view.mode==='seam')&&y<669)||(view.mode==='maps'&&x>510&&x<1090&&y<538)){
        const camera=view.mode!=='seam'?view:lab===4&&x>1180&&y>300?view.tetCamera:view.ballCamera;
        drag={pointer:e.pointerId,turn:true,x,y,camera,yaw:camera.yaw,pitch:camera.pitch};
      }else if(DotArt.pickBall(x,y))drag={pointer:e.pointerId,wave,x,y};
      else if(y>=669&&y<=744){stopRide();drag={pointer:e.pointerId,time:true}}
      else return;
      tracing=true;art.setPointerCapture(e.pointerId);scrub(e);return;
    }
    if(following&&route==='great'){
      const [x,y]=coords(e);
      const pick=DotArt.pickBall(x,y,!empty()?currentPoint().w:0);
      if(pick){
        tracing=true;
        drag={pointer:e.pointerId,aim:true,pick,x,y,dx:0,dy:0};
        art.setPointerCapture(e.pointerId);rideDraw();
      }else if(!empty()&&y>=506&&y<=680){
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
  art.onpointerup=e=>{
    if(drag?.turn&&drag.pointer===e.pointerId){
      scrub(e);
      if(!drag.moved&&view.mode==='slice'){
        const {pin,patch}=drag;drag=null;
        if(pin!==undefined)trackCut(pin);
        else if(patch){view.sliceTet=view.sliceTet===patch?null:patch;drawWave()}
        else if(view.sliceTet)$('clearTet').click();
        else toggleRide();
        return;
      }else if(!drag.moved&&view.mode==='whole'){
        drag=null;
        if(view.fold===1&&Math.hypot(coords(e)[0]-1380,coords(e)[1]-386)<175)$('quarter').click();
        else toggleRide();
        return;
      }else if(!drag.moved&&view.mode==='seam'){
        let dist=16,edge;
        for(const {line,cells} of view.links)for(let j=1;j<line.length;j++){
          const [a,b]=line[j-1],dx=line[j][0]-a,dy=line[j][1]-b;
          const t=Math.max(0,Math.min(1,((drag.x-a)*dx+(drag.y-b)*dy)/(dx*dx+dy*dy||1)));
          const d=Math.hypot(drag.x-a-t*dx,drag.y-b-t*dy);
          if(d<dist){dist=d;edge=cells}
        }
        if(edge)followCell(edge[(edge.indexOf(view.cell)+1)%edge.length]);
      }else if(!drag.moved){
        const {x,y}=drag;
        // Faces were recorded in painter order. Test the nearest first.
        for(let i=view.hits.length-1;i>=0;i--){
          const {cell,xy}=view.hits[i];
          const sides=xy.map(([a,b],j)=>{
            const [c,d]=xy[(j+1)%xy.length];
            return (x-a)*(d-b)-(y-b)*(c-a);
          });
          if(sides.every(v=>v>0)||sides.every(v=>v<0)){
            view.selected=view.selected===cell?null:cell;
            setMesh();break;
          }
        }
      }
      drag=null;return;
    }
    if(drag?.wave&&drag.pointer===e.pointerId){
      scrub(e);origin=drag.config;wave=drag.wave;drag=null;
      progress=0;drawWave();
      if(!rideFrame&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggleRide();
      return;
    }
    if(!drag?.aim||drag.pointer!==e.pointerId)return;
    scrub(e);
    const {shot,x,y}=drag,g=groups[lab];drag=null;
    if(shot){
      const id=++g.serial;
      g.selected={...shot,id,color:pigments[(id-1)%pigments.length]};
      g.dots.push(g.selected);g.demo=false;
    }else{
      const tapped=g.dots.slice().reverse().find(d=>{
        const [a,b]=DotArt.ballPixel(d.orbit(d.phase));
        return Math.hypot(a-x,b-y)<Math.max(23,10/fit(art.getBoundingClientRect()));
      });
      if(tapped)g.selected=tapped;
    }
    syncCrew();
  };
  art.onlostpointercapture=art.onpointercancel=e=>{
    if(drag?.pointer===e.pointerId){drag=null;redraw()}
  };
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
    if(h==='#slice4'||/^#(burst|mesh|side|seam|fold|whole)[34]$/.test(h)){
      foldTime=null;
      if(h==='#slice4'){
        resetWhole();view.autoSpin=!matchMedia('(prefers-reduced-motion: reduce)').matches;
        view.openCut=22;view.followCut=true;view.dotIndex=5;view.sliceTet=null;
      }else if(h.startsWith('#whole')){
        resetWhole();view.autoSpin=!matchMedia('(prefers-reduced-motion: reduce)').matches;
      }
      view.foldStory=h.startsWith('#fold');
      view.fold=0;view.showCut=true;
      view.mode=view.foldStory?'seam':h.startsWith('#burst')?'maps':h.slice(1,-1);
      follow(+h.slice(-1),false,'burst');
    }
    else if(/^#geodesic[34]$/.test(h))follow(+h.slice(-1),false,'great');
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
