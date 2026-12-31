const BoundaryFold=(()=>{
  'use strict';
  const {PI,sin,cos,abs,sqrt,hypot,min,max,round}=Math;
  const {camera,pen,gold,ink}=Hemispheres;
  const $=id=>document.getElementById(id),rad=PI/180;
  const paint=$('caps'),surface=paint.getContext('2d');
  const el=$('sewing'),ctx=el.getContext('2d'),p=pen(ctx);
  const sample=$('templatePair'),key=sample.getContext('2d'),mini=pen(key);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let open=false,balls=false,four=false,f=0,freeDepth=0,angle=125,yaw=0,pitch=0,manual=false;
  let height=0,sweepDirection=1,levelMotion='ride',poleTime=0;
  let seamMode=false,turn=0,tour=false;
  let fromFilm=false,shot=null,marks=[],marksOnScreen=[],selected=0;
  const progress=()=>seamMode?turn:f;
  let W,H,ratio,pixels,drag=null,frame=0,last=0,paintKey='';
  let phase=198,moving=false,bending=false,scanning=false,delay=0,slow=0,path;
  let resume=null;
  const throughPath=()=>balls&&!four&&$('pathCut').checked;
  const following=()=>balls&&!four&&$('followCut').checked;
  const playing=()=>moving||bending||scanning;
  const exactly=n=>abs(phase-n)<1e-7;
  const bead=()=>FoldGeometry.orbit(phase,balls,undefined,four);
  const inspector=()=>!seamMode&&$('rimInspector').open;
  const distance=a=>(a+720)%360;
  const all=()=>seamMode||balls&&$(four?'fourShells':'cages').checked;
  const at=(fn,n=100)=>Array.from({length:n+1},(_,i)=>fn(2*PI*i/n));
  function resize(){
    if(!open||!el.clientWidth)return;
    W=el.clientWidth;H=el.clientHeight;
    ratio=min(max(1.45,devicePixelRatio||1),2,Math.sqrt(885000/(W*H)));
    for(const c of [el,paint,sample]){
      c.width=round(c.clientWidth*ratio);
      c.height=round(c.clientHeight*ratio);
    }
    pixels=surface.createImageData(paint.width,paint.height);
    paintKey='';
    for(const c of [ctx,key]){
      c.setTransform(ratio,0,0,ratio,0,0);
      c.lineJoin=c.lineCap='round';
    }
    draw();
  }

  // Each trail is clipped to the side where that part of the trip took
  // place. Even its oldest sample moves with the current fold.
  function track(pen,position,tiny=false,offCut=false,stroke=null,crossings=[]){
    const q=bead(),now=position(q),r=tiny?5.4:W<480?7:9;
    const age=distance(phase-270),approach=distance(270-phase);
    const pulse=max(0,1-min(age,approach)/29);
    const ends=path.map(arc=>arc.map(position));
    for(let i=0;i<2;i++){
      const arc=path[i],pts=ends[i];
      const tail=pts.filter((_,j)=>distance(phase-arc[j].degrees)<=47);
      if(arc[0].side===q.side)tail.push(now);
      if(stroke){
        stroke(pts,'#0b1d32b0',5.4);
        stroke(pts,'#ffe2a3',2.3,'#ffecc5cd');
        if(tail.length>1)stroke(tail,'#ffb43f',4.4,'#ffd260');
      }else{
        pen.line(pts,tiny?'#fffcf3':'#0b1d32b0',tiny?4:5.4);
        pen.line(pts,tiny?'#9a5621':'#ffe2a3',tiny?1.5:2.2);
        pen.line(tail,tiny?'#c4650a':'#ffb43f',tiny?3:4.4);
      }
    }
    const one=[ends[0].at(-1),ends[1][0]],two=[ends[0][0],ends[1].at(-1)];
    const dots=exactly(270)&&(tiny||f<1)?two:exactly(90)&&(tiny||four&&f<1)?one:[now];
    const sw=tiny?sample.clientWidth:W,sh=tiny?sample.clientHeight:H;
    const badge=tiny?6.6:W<480?8:10;
    const placed=[];
    // Keep labels outside the path and attach both leaders when the two
    // projections are close. Coinciding pixels do not imply a closed gap.
    function pins(points,n){
      const col=n===1?'#bcefe4':'#ffb4c9';
      const gap=hypot(points[0][0]-points[1][0],points[0][1]-points[1][1]);
      const groups=gap<2*badge+5?[points]:points.map(pt=>[pt]);
      for(const group of groups){
        const x=(group[0][0]+group.at(-1)[0])/2,y=(group[0][1]+group.at(-1)[1])/2;
        const sx=(x-sw*.5)/(sw*.5),sy=(y-sh*.5)/(sh*.5);
        // The center of an open pair has no radial direction. Keep 1
        // below that join even as the first frame begins to bend.
        const base=tiny?Math.atan2(n===1?1:-1,sx*.6):
          n===1&&!manual?PI/2:Math.atan2(sy,sx);
        let loc,best=Infinity;
        for(const offset of [0,.38,-.38,.78,-.78,1.22,-1.22,1.65,-1.65,2.1,-2.1,PI]){
          const a=base+offset,len=badge+r+(tiny?4:9);
          const ex=x+len*cos(a),ey=y+len*sin(a);
          const u=max(badge+2,min(sw-badge-2,ex)),v=max(badge+2,min(sh-badge-2,ey));
          let score=abs(offset)*6+hypot(u-ex,v-ey);
          for(const pt of placed)score+=max(0,2*badge+4-hypot(pt[0]-u,pt[1]-v))*18;
          // Reserve room for the bead along the entire route. Otherwise
          // a label would dodge the bead and snap back on every lap.
          for(const arc of ends)for(let i=0;i<arc.length;i+=3){
            score+=max(0,badge+r+2-hypot(arc[i][0]-u,arc[i][1]-v));
          }
          if(score<best){best=score;loc=[u,v]}
          if(score<.001)break;
        }
        placed.push(loc);
        for(const pt of group){
          pen.line([pt,loc],tiny?'#526670':col,1.25);
          pen.disc(pt,tiny?2:3,col,ink,1);
        }
        pen.disc(loc,badge,ink,col,1.4);
        pen.label(loc,String(n),'white',badge+2);
      }
    }
    if(!four||$('fourRoute').checked){
      // In the seam view the two crossings belong to different shells.
      // Only the label in this shell is a landmark on the current S².
      if(!seamMode||abs(height+Hemispheres.orbitHeight)<.015)pins(two,2);
      if(!seamMode||abs(height-Hemispheres.orbitHeight)<.015)pins(one,1);
    }
    for(const crossing of crossings){
      const pt=position(crossing);
      const dt=min(distance(phase-crossing.degrees),distance(crossing.degrees-phase));
      const flash=max(0,1-dt/16);
      pen.disc(pt,5+9*flash,null,ink,4);
      pen.disc(pt,5+9*flash,null,'#fff1a8',2.2);
    }
    if(f<1&&pulse>0&&!tiny&&(!four||$('fourRoute').checked)){
      ctx.save();ctx.globalAlpha=pulse;
      for(const pt of two)pen.disc(pt,r+8-4*pulse,null,'#ffbbcd',2.2);
      ctx.restore();
    }
    for(const pt of dots){
      if(offCut){
        pen.disc(pt,r,ink,gold,2.6);pen.disc(pt,2.5,gold);
      }else{
        pen.disc(pt,r+2,'#fff6c9',ink,1.4);
        pen.bead(pt,r);
      }
    }
  }

  function miniature(){
    const width=sample.clientWidth,height=sample.clientHeight;
    if(!width||!height)return;
    const r=min(width*.196,height*.394),cy=height/2;
    key.clearRect(0,0,width,height);
    const view=balls?camera(.27,-.39):camera(0,0);
    const maps={};
    for(const side of [-1,1]){
      const x=(2+side)*width/4,col=side<0?'#11765e':fromFilm?'#c13b21':'#7355af';
      const pos=(a,b,z=0)=>{
        const [u,v,t]=view([-side*a,b,z]);
        return [x+r*u,cy-r*v,t];
      };
      maps[side]=pos;
      mini.disc([x,cy],r,col+'1d',col+'8c',1.4);
      if(balls){
        for(let j=0;j<4;j++){
          const a=j*PI/4;
          mini.wire(at(t=>pos(sin(t)*cos(a),sin(t)*sin(a),cos(t))),col);
        }
        for(const z of [-.66,0,.66]){
          const u=sqrt(1-z*z);
          mini.line(at(t=>pos(u*cos(t),u*sin(t),z)),col+'40');
        }
      }
      const rim=t=>pos(cos(t),sin(t),0);
      mini.line(at(rim),col,1.3);
      if(!balls){
        for(let j=0;j<6;j++){
          const a=j*PI/6;mini.line([rim(a),rim(a+PI)],col+'50');
        }
        mini.disc([x,cy],r/2,null,col+'55');
      }
    }
    track(mini,q=>maps[q.side](...q.v.map(x=>x*q.radius)),true);
  }
  function paintPairs(g,project){
    marksOnScreen=[];
    const show=!four&&(!balls||throughPath()&&all());
    $('matchBar').hidden=!show;
    if(!show)return;
    const enabled=$('showPairs').checked;
    $('nextPair').hidden=!enabled;
    if(!enabled){text('whichPair','Find matching points on both sides');return}
    const r=W<450?4.1:5.6;
    for(const [i,m] of marks.entries()){
      const pts=[-1,1].map(s=>project(g.circle(s,m.angle,m.w)));
      for(const pt of pts){
        marksOnScreen.push({pt,i});p.disc(pt,r,m.color,ink,1.5);
      }
    }
    const mark=marks[selected],pair=marksOnScreen.filter(q=>q.i===selected).map(q=>q.pt);
    p.line(pair,ink,3.6,[3,5]);p.line(pair,'#ffefd1',1.8,[3,5]);
    for(const pt of pair){
      p.disc(pt,r+5,null,'#fff6db',2);p.disc(pt,r,mark.color,ink,1.5);
    }
    // Read separation before projection. A pair can overlap on the screen
    // while the two marks are still separated in the original coordinates.
    const gap=2*g.C*(1-sqrt(1-mark.w**2)*cos(mark.angle));
    text('whichPair','Pair '+(selected+1)+' · '+(g.C===0?'Joined':'Gap '+(gap<.005?'< 0.01':gap.toFixed(2))));
  }
  function nearestMark(e){
    let best=16,index=-1;
    for(const {pt,i} of marksOnScreen){
      const d=hypot(e.offsetX-pt[0],e.offsetY-pt[1]);
      if(d<best){best=d;index=i}
    }
    return index;
  }
  $('showPairs').onchange=()=>draw();
  $('nextPair').onclick=()=>{selected=(selected+1)%marks.length;draw()};
  function draw(){
    if(!open||!pixels)return;
    const whole=FoldGeometry.shape(f);
    const section=throughPath()?FoldGeometry.inclination:0;
    const carry=four?whole.carry:q=>FoldGeometry.inSection(whole.carry(q),section);
    const current=carry(bead());
    if(four&&levelMotion==='ride')height=current[4];
    const g=four?FoldGeometry.shape(f,height):whole,{S,C,radius}=g;
    // Keep the last free cut independent of the disk view and bead.
    const w=!balls||four||throughPath()?0:following()?current[3]:freeDepth;
    const gapToCut=pt=>four?abs(pt[4]-height):abs(pt[3]-w);
    const offCut=balls&&gapToCut(current)>.00001;
    const cage=all();
    if(!manual){
      yaw=balls?.37*S*S:.07+.1*S;
      pitch=balls?.78+.47*S*S:.17+1.11*S;
      if(seamMode){yaw+=.8*turn;pitch-=1.02*turn}
      if(shot){
        const change=f-shot.f;
        yaw=shot.yaw+change*(balls?.27:.37);
        pitch=shot.pitch+change*(balls?.41:1.1);
      }
    }
    const {project:view,cut,sight}=FoldGeometry.projection(g,camera(yaw,pitch),balls,turn);
    const [dx,dy]=view([0,0,0,1]);
    // Each half fits in a unit ball about its rim center. An orthogonal
    // projection cannot enlarge it, even when the cut is edge-on.
    const [,ey]=view([1,0,0]);
    const halfWidth=1+C,halfHeight=max(1.04,1+C*abs(ey));
    const scale=min((W/2-18)/halfWidth,(H/2-(W<480?23:29))/halfHeight);
    const origin=[W*.5,H*.5];
    const project=pt=>{
      const [a,b,c]=view(pt),gap=pt.length===5?gapToCut(pt):abs(pt[3]-w);
      return [origin[0]+scale*a,origin[1]-scale*b,c,
        gap<1e-6&&g.occluded(pt,sight),gap];
    };
    const nextKey=[f,w,g.height,yaw,pitch,balls,turn].join('/');
    if(nextKey!==paintKey){
      paint.style.opacity=1-turn;
      if(cut&&turn<1){
        FoldGeometry.shade(pixels,g,w,cut,scale*ratio,
          (origin[0]+scale*dx*w)*ratio,(origin[1]-scale*dy*w)*ratio);
        if(fromFilm)GapCues.tint(pixels,1);
        surface.putImageData(pixels,0,0);
      }else surface.clearRect(0,0,paint.width,paint.height);
      paintKey=nextKey;
    }
    ctx.clearRect(0,0,W,H);
    const hidden=pt=>pt[3];
    // The rear part of a marked curve is still traceable through the cap.
    function line(pts,color,thick=1,rear=null){
      let start=0,back=hidden(pts[0]);
      for(let i=1;i<pts.length;i++){
        const next=hidden(pts[i]);
        if(next!==back||i===pts.length-1){
          if(!back||rear)p.line(pts.slice(start,i+1),back?rear:color,back?max(1.3,thick*.8):thick,back?[5,4]:[]);
          start=i;back=next;
        }
      }
    }
    const sides=[-1,1];
    const rim=(s,t,k=w)=>project(g.circle(s,t,k));
    const seam=f===1?[1]:sides;
    // At closure the two grids and rims lie on top of each other. Merge
    // their colors and fade the duplicate as their separation vanishes.
    const blend=min(1,C*scale/13);
    function rimColor(s){
      if(seamMode)return '#ffd580';
      const src=s<0?[132,238,210]:fromFilm?[255,125,86]:[192,176,255];
      return '#'+[197,232,239].map((v,i)=>round(v+(src[i]-v)*blend).toString(16).padStart(2,'0')).join('');
    }
    function envelope(s,col){
      // Project the full boundary sphere, including the invisible layers.
      // The eigenvalues of A Aᵀ give the squared radii of its silhouette.
      const [x,y]=project([s*C,0,0,0]);
      const [ax,ay]=view([-s*C,0,S]),[bx,by]=view([0,1,0]);
      const a=ax*ax+bx*bx+dx*dx,b=-ax*ay-bx*by-dx*dy,c=ay*ay+by*by+dy*dy;
      const d=hypot(a-c,2*b),rx=scale*radius*sqrt((a+c+d)/2),ry=scale*radius*sqrt(max(0,(a+c-d)/2));
      if(ry<.5)return;
      ctx.save();
      ctx.translate(x,y);ctx.rotate(.5*Math.atan2(2*b,a-c));
      ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,2*PI);
      ctx.save();ctx.scale(rx,ry);
      const tint=ctx.createRadialGradient(0,0,.15,0,0,1);
      tint.addColorStop(0,col+'06');tint.addColorStop(.82,col+(seamMode?'2e':'18'));tint.addColorStop(1,col+(seamMode?'77':'46'));
      ctx.fillStyle=tint;ctx.fill();ctx.restore();
      ctx.strokeStyle=col+'dd';ctx.lineWidth=1.6;ctx.setLineDash([]);ctx.stroke();
      ctx.restore();
    }
    if(cage&&radius>0){
      // The ball boundaries are two copies of S² indexed by (t,w).
      // Every neighboring layer folds at the same angle as the active one.
      for(const s of seam){
        ctx.save();if(s<0)ctx.globalAlpha=blend;
        const col=rimColor(s);
        envelope(s,col);
        // The null direction of the two screen rows separates the
        // near and far halves of each spherical boundary grid.
        const [ax,ay]=view([-s*C,0,S]),[bx,by]=view([0,1,0]);
        const front=Hemispheres.cross([ax,bx,dx],[ay,by,dy]);
        const shell=(u,v,k)=>{
          const pt=project(g.lift(s,radius*u,radius*v,radius*k));
          pt[2]=-s*(front[0]*u+front[1]*v+front[2]*k);
          return pt;
        };
        for(let i=-2;i<=2;i++){
          const k=sin(i*PI/6),r=cos(i*PI/6);
          if(i!==0||w!==0)p.wire(at(t=>shell(r*cos(t),r*sin(t),k),96),col);
        }
        for(let i=0;i<5;i++){
          const a=i*PI/5;
          p.wire(at(t=>shell(cos(t)*cos(a),cos(t)*sin(a),sin(t)),96),col);
        }
        ctx.restore();
      }
    }
    ctx.save();ctx.globalAlpha=1-turn;
    for(const s of sides){
      const surfacePoint=(t,k)=>project(g.grid(s,t,k,w));
      const count=cage?4:6;
      for(let j=1;j<4;j++)line(at(t=>surfacePoint(t,j/4),108),cage?'#f2faff2d':'#f2faff54',1);
      for(let j=0;j<2*count;j++){
        const t=j*PI/count;
        line(Array.from({length:42},(_,i)=>surfacePoint(t,i/41)),cage?'#f7fff83d':'#f7fff85c',1);
      }
    }
    ctx.restore();
    for(const s of seam){
      const curve=at(t=>rim(s,t),192),color=rimColor(s);
      ctx.save();if(s<0)ctx.globalAlpha=blend;
      line(curve,'#0b2536cf',4.6);
      line(curve,color,2.65,color+'ca');
      if(abs(w)===radius)p.disc(curve[0],4.5,color,ink,1);
      ctx.restore();
    }
    if(inspector()){
      const pair=sides.map(s=>rim(s,angle*rad));
      const gap=2*C*(1-sqrt(max(0,radius*radius-w*w))*cos(angle*rad));
      const pink='#ff9abc';
      if(gap>1e-7)p.line(pair,pink,1.5,[3,5]);
      for(const pt of pair)p.disc(pt,6,pink,ink,1.5);
      $('separation').textContent=gap<1e-7?'Together':'Gap '+(gap<.005?'< 0.01':gap.toFixed(2));
      $('around').disabled=abs(w)>=radius;
    }
    // In a parallel slice most of the orbit lies outside the surface.
    // Draw the projected route as fine dots and keep the recent trail bold.
    function projectedPath(pts,color,thick){
      if(thick>5||four&&!$('fourRoute').checked)return;
      ctx.save();
      if(seamMode&&offCut)ctx.globalAlpha=.36;
      p.line(pts,color,thick,[2,5]);
      for(let j=1;j<pts.length;j++){
        if(min(pts[j-1][4],pts[j][4])<.018)p.line([pts[j-1],pts[j]],color,thick);
      }
      ctx.restore();
    }
    const crossings=four&&levelMotion!=='ride'&&$('fourRoute').checked?FoldGeometry.atHeight(g):[];
    if(seamMode)SeamView.draw({g,turn,phase,current,off:offCut,yaw,pitch,project,scale,origin,context:ctx});
    paintPairs(g,project);
    track(p,q=>project(carry(q)),false,offCut,balls&&!throughPath()?projectedPath:line,crossings);
    if(four&&!seamMode)SliceMovie.draw(sample,key,mini,g,phase,current[4],f,yaw,pitch,levelMotion,offCut,crossings,fromFilm);
    if(!four)miniature();
    controls(C,offCut,w,f===0&&abs(sight[2])<.09);
  }
  function text(id,value){
    if($(id).textContent!==value)$(id).textContent=value;
  }
  function controls(C,offCut,w,edgeOn){
    const pct=f===1?100:min(99,round(100*f));
    $('orbit').value=phase;
    $('amount').value=progress()===1?1000:min(999,round(1000*progress()));
    $('amount').setAttribute('aria-valuetext',seamMode?round(turn*90)+' degrees':pct+'% folded');
    const place=exactly(90)?'At 1':exactly(270)?'At 2':bead().side<0?'South':'North';
    $('orbit').setAttribute('aria-valuetext',place+' · '+round(phase)+'°');
    text('whichHalf',place);
    text('moveBead',moving?'Ⅱ Bead':'▶ Bead');
    text('percent',seamMode?round(turn*90)+'°':pct+'%');
    text('bend',(bending?'Ⅱ ':progress()===1?'↺ ':'▶ ')+(seamMode?'Turn':'Fold'));
    text('gap2',f===1?'Closed':(C<.005?'<1':round(C*100))+'% left');
    $('gapTrack').style.setProperty('--gap',(C*48)+'%');
    text('pauseAll',playing()?'Ⅱ Pause all':'▶ Resume');
    text('watchCrossing',slow>0&&moving?'Normal speed':'Replay 2 slowly');
    if(!four)text('foldCaption',edgeOn&&balls&&all()&&abs(w)<1?
      'You’re looking edge-on at the cut. Each disk looks like a line inside a round ball.':
      f===1?
      'One continuous loop. Compare crossing 2 here with the jump on the open maps.':
      exactly(270)?'One bead, shown twice at 2. Move the fold slider to bring its two copies together.':
      abs(phase-90)<=22?'The halves already touch at 1. The bead can cross here without a jump.':
      abs(phase-270)<=22?(phase<270?'The bead is leaving North at 2. Find the matching 2 on South.':
        'The bead just arrived on South. The gap between the two 2s is only in the drawing.'):
      f===0?'The halves touch at 1. The bead has to jump between the two copies of 2.':
      'As the rims bend together, the jump at 2 gets shorter.');
    if(balls&&!four){
      text('scan',scanning?'Stop':'Sweep');
      $('sliceDepth').value=round(w*100);
      text('cutRead',throughPath()?'Tilted':'w = '+(abs(w)<.005?0:w).toFixed(2));
      if(throughPath()){
        text('cutHint',!all()?'One cut holds the whole loop. Turn on Show balls to see how far the balls extend past it.':
          f===0?'Drag up or down. Each grid is a sphere. The colored disk slices through the ball inside.':
          'One cut holds the whole loop. The grids show the boundaries of both solid balls.');
      }else{
        text('cutHint',following()?'The cut moves with the bead. Dots trace the parts of the loop outside this cut.':
          offCut?'The hollow bead is outside this cut. Choose Follow bead to bring the cut to it.':
          'The bead is in this cut. Drag the depth slider to look through the other layers.');
      }
    }
    for(const b of document.querySelectorAll('[data-at]'))b.setAttribute('aria-pressed',!moving&&exactly(+b.dataset.at));
    for(const b of document.querySelectorAll('[data-bend]'))b.setAttribute('aria-pressed',+b.dataset.bend===+$('amount').value);
  }
  // The orbit, bending and independent depth sweep are separate transports.
  // In particular, finishing a fold leaves the bead clock running.
  function pause(){
    if(playing())resume={moving,bending,scanning};
    cancelAnimationFrame(frame);
    frame=last=0;moving=bending=scanning=false;
    draw();
  }
  function toggle(){
    if(playing())return pause();
    ({moving,bending,scanning}=resume||{moving:true,bending:progress()<1,scanning:false});
    update();
  }
  function schedule(){
    if(moving||bending||scanning){
      if(!frame)frame=requestAnimationFrame(tick);
    }else{
      cancelAnimationFrame(frame);frame=last=0;
    }
  }
  function update(){
    if(four&&levelMotion==='sweepLevel'&&playing())scanning=true;
    resume=null;
    draw();schedule();
  }
  function tick(now){
    frame=0;
    const dt=last?min(.1,(now-last)/1000):0;
    last=now;
    const step=slow>0&&moving?dt/3:dt;
    if(moving){
      phase=(phase+step*48)%360;
      slow=max(0,slow-dt);
    }
    if(bending){
      if(delay>0)delay-=step;
      else if(seamMode)turn=min(1,turn+step/3.6);
      else f=min(1,f+step/10.8);
      if(progress()===1)bending=false;
    }
    if(scanning&&four){
      if(poleTime>0)poleTime-=dt;
      else{
        const next=max(-1,min(1,height+sweepDirection*dt/5));
        // Stop exactly where the two ball maps agree, even if a frame
        // crosses zero. The independent particle clock continues to run.
        if(seamMode&&height*sweepDirection<0&&next*sweepDirection>=0){
          height=0;poleTime=1.5;
        }else height=next;
        if(tour&&height===1){
          tour=scanning=false;levelMotion='holdLevel';$('holdLevel').checked=true;
        }else if(abs(height)===1){sweepDirection*=-1;poleTime=.45}
      }
    }else if(scanning){
      freeDepth=min(1,freeDepth+dt/6);
      if(freeDepth===1)scanning=false;
    }
    update();
  }
  function movie(start=198,run=true){
    last=0;
    manual=false;shot=null;
    turn=freeDepth=yaw=pitch=slow=0;
    tour=false;f=seamMode?1:0;
    if(seamMode&&!run)turn=1;
    phase=start;
    $('pathCut').checked=true;$('cages').checked=true;
    if(four){
      height=0;levelMotion='ride';$('ride').checked=true;
      $('fourShells').checked=$('fourRoute').checked=true;
    }
    scanning=false;
    moving=bending=run;
    // Let the first open crossing happen before the two halves curl up.
    delay=seamMode?.4:start===198?2.1:.65;
    update();
  }
  function current(){
    return open?{phase,running:moving,f,freeDepth,yaw,pitch,manual,bending,scanning,slow,delay,resume,four,height,levelMotion,seamMode}:null;
  }
  function activate(stage,start,state,showSeam=false){
    cancelAnimationFrame(frame);frame=last=0;
    drag=null;el.style.cursor='';moving=bending=scanning=false;
    open=stage===2||stage===3||stage===4;
    if(!open)return;
    balls=stage>=3;four=stage===4;
    shot=state?.shot||null;
    fromFilm=!!shot;
    $('foldLab').classList.toggle('filmFold',fromFilm);
    marks=GapCues.pairs(stage);
    selected=marks.findIndex(m=>m.focus);
    $('showPairs').checked=!!shot&&!four;
    seamMode=showSeam;tour=false;turn=0;
    $('foldLab').classList.toggle('trace',seamMode);
    $('amount').setAttribute('aria-label',seamMode?'Turn the camera toward the seam':'Progress of the fold');
    el.setAttribute('aria-label',seamMode?'Drag to turn the gold shell. In seam view drag the diamond or use Shift and arrow keys to move the mark.':'A gold bead crosses the two moving halves. Drag or use arrow keys to rotate.');
    const stops=seamMode?[[0,'Fold view'],[333,'30°'],[667,'60°'],[1000,'Seam view']]:
      [[0,'Unfolded'],[500,'Halfway'],[900,'Almost closed'],[1000,'Glued']];
    document.querySelectorAll('[data-bend]').forEach((b,i)=>{
      b.dataset.bend=stops[i][0];b.textContent=stops[i][1];
    });
    path=FoldGeometry.route(balls,four);
    $('foldLab').classList.toggle('four',four);
    $('cutControls').hidden=!balls||four;
    $('diskHint').hidden=balls;
    for(const id of ['levelControls','levelTag','firstStop'])$(id).hidden=!four;
    $('pieces').textContent=four?'One lap · Two crossings':balls?'Same bead · Open balls':'Same bead · Open disks';
    $('matchTitle').textContent=four?'Height of the bead':'Watch crossing 2';
    $('templatePair').setAttribute('aria-label',four?'Particle height over one lap. The horizontal line marks the slice.':'The original maps show the same bead at the same instant.');
    $('foldNext').href=seamMode?'#why4':four?'#seam4':balls?'#fold4':'#fold3';
    $('foldNext').textContent=seamMode?'How the construction works →':four?'Explore the shared S³ →':balls?'Next · Fold two 4-balls →':'Next · Fold two solid balls →';
    pixels=null;
    if(state){
      ({phase,running:moving,f,freeDepth,yaw,pitch,manual,bending,scanning,slow,delay,resume}=state);
      if(four){
        levelMotion=state.four?state.levelMotion:'ride';
        height=state.four?state.height:0;$(levelMotion).checked=true;
      }
      if(!balls||!!state.four!==four){
        scanning=false;
        if(resume)resume=resume.moving||resume.bending?{...resume,scanning:false}:null;
      }
      if(seamMode||state.seamMode){
        f=1;manual=false;slow=delay=0;
        bending=seamMode&&!reduce.matches&&(moving||scanning||bending);
        turn=seamMode&&!bending?1:0;resume=null;
      }
      schedule();
    }else movie(start,!reduce.matches);
    resize();
  }
  $('restartMovie').onclick=()=>movie();
  $('pauseAll').onclick=toggle;
  for(const b of document.querySelectorAll('[data-at]'))b.onclick=()=>{
    pause();phase=+b.dataset.at;slow=0;delay=0;draw();
  };
  $('moveBead').onclick=()=>{moving=!moving;if(!moving)slow=0;update()};
  $('orbit').oninput=e=>{moving=false;slow=0;phase=+e.target.value;update()};
  $('watchCrossing').onclick=()=>{
    if(slow>0&&moving)slow=0;
    else {phase=233;slow=4.7}
    moving=true;update();
  };
  $('bend').onclick=()=>{
    if(progress()===1){if(seamMode)turn=0;else f=0}
    bending=!bending;delay=0;update();
  };
  function setFold(value){bending=false;delay=0;if(seamMode)turn=value;else f=value;update()}
  $('amount').oninput=e=>setFold(+e.target.value/1000);
  for(const b of document.querySelectorAll('[data-bend]'))b.onclick=()=>setFold(+b.dataset.bend/1000);
  $('around').oninput=e=>{angle=+e.target.value;draw()};
  $('rimInspector').ontoggle=draw;
  function setCut(value){
    $('freeCut').checked=true;scanning=false;freeDepth=value;update();
  }
  $('central').onclick=()=>setCut(0);
  $('scan').onclick=()=>{
    if(!scanning){
      if(following()||throughPath()||freeDepth===0||freeDepth>=.999)freeDepth=-1;
      $('freeCut').checked=true;
    }
    scanning=!scanning;update();
  };
  $('sliceDepth').oninput=e=>setCut(+e.target.value/100);
  for(const radio of document.querySelectorAll('[name=section]'))radio.onchange=()=>{scanning=false;update()};
  $('cages').onchange=draw;
  function levelMode(mode,value=height){
    tour=false;
    const held=resume;
    height=value;levelMotion=mode;$(mode).checked=true;
    scanning=mode==='sweepLevel';
    if(scanning){sweepDirection=height>.85?-1:1;poleTime=0}
    update();
    if(!playing()&&held&&(held.moving||held.bending))resume={...held,scanning:false};
  }
  for(const radio of document.querySelectorAll('[name=levelMode]'))radio.onchange=()=>levelMode(radio.id);
  $('level').oninput=e=>levelMode('holdLevel',+e.target.value);
  $('levelZero').onclick=()=>levelMode('holdLevel',0);
  $('fourShells').onchange=$('fourRoute').onchange=draw;
  for(const b of document.querySelectorAll('[data-level]'))b.onclick=()=>levelMode('holdLevel',+b.dataset.level);
  $('rideAgain').onclick=()=>{
    levelMode('ride');
    $('foldLab').scrollIntoView({block:'nearest'});
  };
  function inspect(when){
    turn=1;manual=false;
    moving=bending=scanning=tour=false;slow=delay=0;
    phase=when;levelMotion='ride';$('ride').checked=true;
    update();
  }
  function traceSeam(){
    turn=1;manual=false;bending=false;
    levelMode('sweepLevel',-1);tour=true;poleTime=.55;
  }
  $('landFirst').onclick=()=>inspect(90);
  $('landSecond').onclick=()=>inspect(270);
  $('seamTour').onclick=traceSeam;
  function reveal(){
    $('foldLab').scrollIntoView({block:'start'});
  }
  $('showHit').onclick=()=>{inspect(90);reveal()};
  $('meetMiddle').onclick=()=>{
    turn=1;manual=false;bending=false;
    levelMode('holdLevel',0);reveal();
  };
  $('traceAll').onclick=()=>{traceSeam();reveal()};
  $('front').onclick=()=>{manual=false;draw()};
  $('edgeView').onclick=()=>{manual=true;yaw=0;pitch=1.42;draw()};
  function spin(x,y){
    manual=true;yaw+=x*.01;pitch+=y*.01;draw();
  }
  el.onpointerdown=e=>{
    const pair=nearestMark(e);
    if(pair!==-1){selected=pair;draw();return}
    const mark=seamMode&&SeamView.near(e.offsetX,e.offsetY);
    el.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,mark};
  };
  el.onpointermove=e=>{
    el.style.cursor=seamMode&&SeamView.near(e.offsetX,e.offsetY)?'crosshair':nearestMark(e)!==-1?'pointer':'';
    if(e.pointerId!==drag?.id)return;
    if(drag.mark){if(SeamView.pick(e.offsetX,e.offsetY))draw();return}
    spin(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
  };
  el.onpointercancel=el.onlostpointercapture=()=>{drag=null};
  el.onkeydown=e=>{
    if(e.key===' '){e.preventDefault();if(!e.repeat)toggle();return}
    const change={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
    if(change){
      e.preventDefault();
      if(seamMode&&turn===1&&e.shiftKey){SeamView.step(...change);draw()}
      else spin(...change);
    }
  };
  const observer=new ResizeObserver(resize);observer.observe(el);observer.observe(sample);observer.observe($('seamMaps'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&open)pause()});
  return {activate,pause,current};
})();
