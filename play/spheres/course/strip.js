(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {hypot,sin,cos,min,max,PI}=Math;
  const clamp=(v,a,b)=>min(b,max(a,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const point=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const ease=t=>t*t*(3-2*t);
  const gold='#ffbd55', mint='#60efca', ink='#092534', pale='#e6f6ed';
  const tolerance=1e-7;
  const closed=m=>m.gap<tolerance;
  const gapText=g=>g<tolerance?'Closed':g<.01?'< 0.01 widths':g.toFixed(2)+' widths';
  const angles=b=>b*180/PI;
  const hashes=['#arrows','#walk','#close'];
  const overlay=$('overlay'), ctx=overlay.getContext('2d');
  let width,height,scale,part,model,frames,comparison=0,walk=0,frame=0;
  let cameraYaw=0,cameraPitch=0,drag,animation,task;
  let middle,worldRight,worldUp,worldFront,comparing=false;
  const {Vector3:V,Matrix4:M,Quaternion:Q}=THREE;
  const Z=new V(0,0,1), Y=new V(0,1,0);
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.05,80);
  const scene=new THREE.Scene();
  const gl=$('gl').getContext('webgl2',{alpha:true,antialias:true});
  const renderer=gl ? new THREE.WebGLRenderer({canvas:$('gl'),context:gl,alpha:true,antialias:true}) : null;
  const surface=new THREE.BufferGeometry();
  const buffer=new THREE.Float32BufferAttribute(new Float32Array(12*6*3),3);
  const colors=new THREE.Float32BufferAttribute(new Float32Array(12*6*3),3);
  surface.setAttribute('position',buffer);
  surface.setAttribute('tone',colors);
  const panel=new THREE.Mesh(surface,new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    vertexShader:`
      attribute vec3 tone;
      varying vec3 colorFace;
      void main() {
        colorFace=tone;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 colorFace;
      void main() {
        gl_FragColor=vec4(colorFace,1.);
      }`
  }));
  panel.frustumCulled=false;
  scene.add(panel);
  // Use the depth buffer for the rim, hinges and diagonal seams, even when
  // the camera looks through a narrow gap at the far wall.
  const tube=new THREE.CylinderGeometry(1,1,1,10);
  const bead=new THREE.SphereGeometry(1,16,10);
  const pool={};
  const orient=new Q(),trans=new M(),dim=new V();
  function instance(geometry,color,p,q,s) {
    const key=(geometry===tube?'edge':'point')+color;
    if(!pool[key]) {
      const group=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({color}),64);
      group.frustumCulled=false;
      group.count=0;
      scene.add(group);
      pool[key]=group;
    }
    const group=pool[key];
    trans.compose(p,q,s);
    group.setMatrixAt(group.count++,trans);
  }
  const xyz=(p,z)=>new V(p[0],p[1],z);
  function segment(a,b,r,c) {
    const delta=b.clone().sub(a), len=delta.length();
    if(len<1e-8) return;
    instance(tube,c,a.clone().lerp(b,.5),orient.setFromUnitVectors(Y,delta.divideScalar(len)),dim.set(r,len,r));
  }
  function ball(p,r,c) {
    instance(bead,c,p,orient.identity(),dim.setScalar(r));
  }
  function view() {
    const {points}=model;
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    middle=new V((min(...xs)+max(...xs))*.5,(min(...ys)+max(...ys))*.5,.5);
    const a=cameraYaw,t=cameraPitch;
    worldRight=new V(cos(a),sin(a),0);
    worldUp=new V(-sin(a)*sin(t),cos(a)*sin(t),cos(t));
    worldFront=new V(sin(a)*cos(t),-cos(a)*cos(t),sin(t));
    let w=0,h=0;
    for(const p of points) {
      const r=xyz(p,.5).sub(middle);
      w=max(w,Math.abs(r.dot(worldRight)));
      h=max(h,Math.abs(r.dot(worldUp))+.5*cos(t));
    }
    scale=min((width-48)/max(.2,2*w),(height-64)/max(1.2,2*h),width*.30,height*.47);
    camera.left=-(camera.right=width*.5/scale);
    camera.bottom=-(camera.top=height*.5/scale);
    camera.position.copy(middle).addScaledVector(worldFront,35);
    camera.quaternion.setFromRotationMatrix(new M().makeBasis(worldRight,worldUp,worldFront));
    camera.updateProjectionMatrix();
  }
  function project(p,z) {
    const d=xyz(p,z).sub(middle);
    return [width*.5+scale*d.dot(worldRight),height*.5-scale*d.dot(worldUp)];
  }
  function stroke(a,b,c,w,dash=[]) {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.strokeStyle=c;
    ctx.lineWidth=w;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function dot(p,r,c) {
    ctx.beginPath();ctx.arc(...p,r,0,2*PI);ctx.fillStyle=c;ctx.fill();
  }
  function label(p,text,c) {
    ctx.font='600 13px ui-monospace,monospace';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    const w=ctx.measureText(text).width;
    const x=clamp(p[0],w*.5+11,width-w*.5-11);
    const y=clamp(p[1],15,height-15);
    ctx.beginPath();
    ctx.roundRect(x-w*.5-8,y-12,w+16,24,6);
    ctx.fillStyle='#082330ed';ctx.fill();
    ctx.fillStyle=c;ctx.fillText(text,x,y+1);
  }
  function arrow(p,color,shift=0) {
    const a=project(p,0),b=project(p,1);
    a[0]+=shift;b[0]+=shift;
    const l=Math.min((a[1]-b[1])*.35,12);
    if(l<5) {
      dot(b,7,ink);dot(b,5,color);dot(b,2,ink);
      return;
    }
    for(const [width,c] of [[7.2,ink],[4,color]]) {
      stroke(a,b,c,width);
      for(const sign of [-1,1]) stroke(b,[b[0]+sign*l*.56,b[1]+l],c,width);
      dot(a,width,c);
    }
  }
  function ground() {
    // Faint parallel rulings keep the plane of the walk visible as the strip folds.
    const space=max(.5,Math.ceil(32/scale)*.5);
    const radius=min(18,Math.ceil(width/scale/space));
    ctx.save();
    for(let i=-radius;i<=radius;i++) for(let j=-radius;j<=radius;j++) {
      const p=project([middle.x+i*space,middle.y+j*space],-.12);
      const fade=1-((p[0]-width/2)/(.54*width))**2-((p[1]-height/2)/(.54*height))**2;
      if(fade<=0||j*space>6) continue;
      ctx.globalAlpha=fade*.28;
      dot(p,1.1,'#a3d6d6');
    }
    ctx.restore();
  }
  function geometry() {
    const {points}=model;
    for(const obj of Object.values(pool)) obj.count=0;
    const fallback=[];
    const r=clamp(1.45/scale,.014,.036);
    for(let i=0;i<12;i++) {
      const p=points[i],q=points[i+1];
      const a=xyz(p,0), b=xyz(q,0), c=xyz(q,1), d=xyz(p,1);
      const normal=new V(p[1]-q[1],q[0]-p[0],0);
      const facing=normal.dot(worldFront);
      const light=clamp(.51-.32*normal.x-.28*normal.y+.03*(i%2),0,1);
      const walkAt=part===1 && walk>i && walk<=i+1;
      const base=walkAt ? [.92,.66,.28] :
        [.22+.40*light,.50+.29*light,.63+.24*light];
      const vertices=[a,b,d,b,c,d];
      vertices.forEach((v,j)=>{
        buffer.setXYZ(6*i+j,v.x,v.y,v.z);
        const tint=.145*v.z+(j>2?.035:-.047)-.05;
        colors.setXYZ(6*i+j,base[0]+tint,base[1]+tint,base[2]+tint);
      });
      segment(b,d,r*.54,'#335968');
      segment(a,b,r,'#102f3d');
      segment(d,c,r*1.18,'#b2dfdc');
      if(i>0) {
        segment(a,d,r,'#123748');
        ball(d,r*1.65,'#e3f4e4');
        ball(a,r*1.4,'#719698');
      }
      if(!renderer) fallback.push({p,q,facing,base});
    }
    buffer.needsUpdate=colors.needsUpdate=true;
    for(const obj of Object.values(pool)) obj.instanceMatrix.needsUpdate=true;
    if(renderer) renderer.render(scene,camera);
    else {
      for(const {p,q,base} of fallback.sort((a,b)=>a.facing-b.facing)) {
        const vs=[project(p,0),project(q,0),project(q,1),project(p,1)];
        ctx.beginPath();
        for(const pt of vs) ctx.lineTo(...pt);
        ctx.closePath();ctx.fillStyle='rgb('+base.map(v=>Math.round(255*v)).join(',')+')';
        ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle=ink;ctx.stroke();
        stroke(vs[1],vs[3],'#335968',1);
        stroke(vs[2],vs[3],'#b2dfdc',2);
      }
    }
  }
  function drawOverlay() {
    const p=model.points;
    const a=p[0],b=p[12];
    const u=project(a,0),v=project(b,0);
    const z=closed(model);
    ctx.lineCap=ctx.lineJoin='round';
    if(!z && part!==1) {
      stroke(u,v,ink,3,[4,6]);
      stroke(u,v,pale,1.6,[4,6]);
    }
    const far=project(b,1), near=project(a,1);
    // On-screen measurement marks stay legible even looking through a panel.
    arrow(b,mint,z?3:0);
    arrow(a,gold,z?-3:0);
    if(part===0 && comparison>0) {
      const copy=point(a,b,comparison);
      stroke(near,project(copy,1),gold,1.5,[3,5]);
      arrow(copy,gold,comparison===1?-4:0);
    }
    if(part===1) {
      for(let i=0;i<walk;i++) {
        const start=project(p[i],1),end=project(Strip.walk(model,min(walk,i+1)),1);
        stroke(start,end,ink,6);
        stroke(start,end,gold,3.5);
        dot(start,4,ink);dot(start,2.4,gold);
      }
      const w=project(Strip.walk(model,walk),1);
      dot(w,9,ink);dot(w,6.5,gold);dot(w,3.1,pale);
      if(walk>0 && !(walk===12 && z)) {
        stroke(near,w,ink,2.7,[4,6]);
        stroke(near,w,pale,1.6,[4,6]);
      }
      label([w[0],w[1]-22],Math.floor(walk)+' / 12',gold);
    } else if(!z && part===0 && comparison===1) {
      label([far[0],far[1]-21],'0° turn',pale);
    }
    const center=point(u,v,.5);
    if(part!==1 || walk===12)
      label([center[0],center[1]+22],z?'Seam closed':gapText(model.gap),z?mint:pale);
  }
  function image() {
    if(!width||!height||!model) return;
    view();
    ctx.clearRect(0,0,width,height);
    ctx.lineJoin=ctx.lineCap='round';
    if(!renderer) ground();
    geometry();
    drawOverlay();
  }
  function resize() {
    width=overlay.clientWidth;
    height=overlay.clientHeight;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    overlay.width=Math.round(width*dpr);overlay.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(renderer) { renderer.setPixelRatio(dpr);renderer.setSize(width,height,false); }
    image();
  }
  const arrowColor='#b56309', endColor='#09755f', dark='#18343e';
  function miniature() {
    const mini=$('mini');
    const path=(points,color,w,extra='')=>'<polyline fill="none" stroke="'+color+'" stroke-width="'+w+'" points="'+points.map(p=>p.join(',')).join(' ')+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
    const circle=([x,y],r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
    let html='';
    if(part===0) {
      const shift=closed(model)?0:Math.min(114,Math.sqrt(model.gap)*42);
      const a=150-shift,b=150+shift;
      const shaft=(x,color,extra='')=>'<g '+extra+'>'+path([[x,82],[x,18]],color,4)+
        path([[x-8,28],[x,17],[x+8,28]],color,4)+circle([x,82],5.6,color)+'</g>';
      for(const y of [18,82])html+=path([[a,y],[b,y]],'#8daca4',1.6,'stroke-dasharray="3 5"');
      html+=shaft(b,endColor);
      if(comparison>0)html+=shaft(a,arrowColor,'opacity=".32"');
      html+=shaft(mix(a,b,comparison)-(comparison===1||shift<4?4:0),arrowColor);
      $('caption').textContent='End edges · front view';
      mini.setAttribute('aria-label','Two parallel arrows before and after sliding');
    } else {
      const points=model.points, xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const mx=(min(...xs)+max(...xs))/2, my=(min(...ys)+max(...ys))/2;
      const r=min(265/(max(...xs)-min(...xs)),84/(max(...ys)-min(...ys)));
      const map=([x,y])=>[150+(x-mx)*r,53-(y-my)*r];
      const chain=points.map(map);
      const start=chain[0],end=chain[12];
      html+=path(chain,'#699299',2.6);
      const pos=part===1?walk:12;
      const route=chain.slice(0,1+Math.floor(pos));
      route.push(map(Strip.walk(model,pos)));
      html+=path(route,part===1?arrowColor:dark,3.2);
      for(const [i,q] of chain.entries())html+=circle(q,3.2,i<=pos&&part===1?arrowColor:dark);
      if(!closed(model)||pos<12)html+=path([start,route[route.length-1]],'#a34127',2.2,'stroke-dasharray="4 5"');
      html+=circle(start,6,arrowColor)+circle(end,closed(model)?3.4:6,endColor);
      if(part===1)html+=circle(route[route.length-1],7,dark)+circle(route[route.length-1],4,'#ffce81');
      $('caption').textContent='Rim · from above';
      mini.setAttribute('aria-label','Top view of the twelve steps with a dashed line across the gap');
    }
    mini.innerHTML=html;
  }
  function sync() {
    const done=closed(model);
    $('distance').textContent=gapText(model.gap);
    $('distance').previousElementSibling.textContent=part===1&&walk<12?'From start':'End gap';
    $('distance').classList.toggle('closed',done);
    $('degrees').textContent=(+$('bend').value).toFixed(1)+'°';
    let note;
    if(part===0) {
      $('measure').textContent='Arrow angle';
      $('value').textContent='0°';
      $('slide').disabled=done;
      $('slide').textContent=done?'Already together':task==='compare'?'Pause':comparison===1?'Return the copy':'Slide a copy →';
      note=done?'At 30° the ends meet. Open the strip a little. Do the arrows still agree?':
        comparison===1?'A slide was enough. The arrows agreed even when their corners were far apart.':
        'Bend the strip. Watch which measurement changes and which stays put.';
    } else if(part===1) {
      if(walk<12) {
        const d=hypot(...Strip.walk(model,walk));
        $('distance').textContent=d===0?'0 widths':gapText(d);
        $('distance').classList.remove('closed');
      }
      $('measure').textContent='Walked';
      $('value').textContent=walk.toFixed(Number.isInteger(walk)?0:1)+' of 12';
      $('pace').value=Math.floor(walk);
      $('position').textContent=Math.floor(walk)+' / 12';
      $('playWalk').textContent=task==='walk'?'Ⅱ Pause':walk===12?'↺ Walk again':walk===0?'▶ Walk the rim':'▶ Continue';
      $('stepWalk').disabled=walk===12;
      note=walk===0?'The dot starts at home. Watch the dashed line as you take a few steps.':
        walk<12?'The gold path counts the steps you took. The dashed line measures how far you are from home.':
        done?'Twelve steps brought you home. Try a smaller bend and walk the same distance again.':
        'You walked 12 widths. The end gap measures how far you are from home in a straight line.';
    } else {
      $('frame').value=frame;
      $('frameCount').textContent=frame+' / '+(frames.length-1);
      $('measure').textContent='Hinge angles';
      const largest=angles(max(...model.bends)),smallest=angles(min(...model.bends));
      $('value').textContent=largest-smallest<.05?largest.toFixed(1)+'°':smallest.toFixed(1)+'° – '+largest.toFixed(1)+'°';
      const even=frames.length===1||comparing;
      $('even').hidden=!even;
      $('movie').hidden=even;
      $('solve').textContent=comparing?'← Return to my strip':even?'Open to 22°':task==='solve'?'Ⅱ Pause':done?'↺ Replay':frame>0?'▶ Continue':'▶ Minimize gap';
      $('oneStep').hidden=even;
      $('oneStep').disabled=done;
      $('regular').hidden=even;
      note=comparing?'With 30° at every hinge you get a regular twelve-sided tube. Return to your strip to see the difference.':
        frames.length===1?'You already closed the strip by hand. Open it to 22° and let the solver find a different way home.':
        done?'The ends meet, even though the hinges bend by different amounts. Compare this with 30° at every hinge.':
        +$('bend').value===0&&frame===0?'The straight strip needs a nudge. Its first step gives every hinge a 0.25° bend.':
        'Watch the gap shrink. The squares keep their side lengths throughout the motion.';
    }
    $('observation').textContent=note;
    miniature();image();
  }
  function halt() {
    cancelAnimationFrame(animation);task=null;
  }
  function animate(name,duration,update) {
    if(task===name) {halt();sync();return;}
    halt();
    task=name;
    const begin=performance.now();
    function tick(now) {
      const t=clamp((now-begin)/duration,0,1);
      update(t);
      if(t===1)task=null;
      sync();
      if(task) animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
    sync();
  }
  function seek(step) {
    frame=clamp(Math.round(step),0,frames.length-1);
    model=frames[frame];
  }
  function choose(n) {
    halt();
    part=n;
    comparing=false;
    $('even').hidden=true;
    for(let i=0;i<3;i++) {
      $('part'+i).hidden=i!==part;
      const link=document.querySelector('.chapters a[href="'+hashes[i]+'"]');
      if(i===part)link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
    }
    $('next').textContent=['Walk the rim →','Close the loop →','What did we learn? ↓'][part];
    $('prev').hidden=part===0;
    $('curl').hidden=part===2;
    $('movie').hidden=part!==2;
    if(part===2) {
      if(!frames)frames=Strip.solve(Strip.uniform(+$('bend').value));
      $('frame').max=frames.length-1;
      seek(frame);
    } else model=Strip.uniform(+$('bend').value);
    sync();
  }
  function route() {
    choose(Math.max(0,hashes.indexOf(location.hash)));
  }
  function move(n) {
    if(n>2) { $('lesson').scrollIntoView();return; }
    if(location.hash===hashes[n]) choose(n);
    else location.hash=hashes[n];
    const nav=document.querySelector('.chapters');
    if(nav.getBoundingClientRect().top<0)nav.scrollIntoView();
  }
  $('next').onclick=()=>move(part+1);
  $('prev').onclick=()=>move(part-1);
  window.addEventListener('hashchange',route);
  $('slide').onclick=()=>{
    const start=comparison===1?0:comparison;
    if(comparison===1) { comparison=0;sync();return; }
    animate('compare',1750*(1-start),t=>comparison=mix(start,1,ease(t)));
  };
  $('playWalk').onclick=()=>{
    if(walk===12)walk=0;
    const start=walk;
    animate('walk',(12-start)*680,t=>{
      const s=mix(start,12,t);
      walk=Math.floor(s)+ease(min(1,(s%1)/.78));
    });
  };
  $('stepWalk').onclick=()=>{halt();walk=min(12,Math.floor(walk)+1);sync();};
  $('pace').oninput=()=>{halt();walk=+$('pace').value;sync();};
  $('solve').onclick=()=>{
    if(comparing) {comparing=false;seek(frame);sync();return;}
    if(frames.length===1) {setBend(22);return;}
    if(frame===frames.length-1)seek(0);
    const start=frame, left=frames.length-1-frame;
    // The first iterations make the largest change. Hold each of them longer.
    animate('solve',max(800,4900*Math.sqrt(left/(frames.length-1))),t=>seek(start+left*(.1*t+.9*t*t*t)));
  };
  $('oneStep').onclick=()=>{halt();seek(frame+1);sync();};
  $('frame').oninput=()=>{halt();seek(+$('frame').value);sync();};
  function setBend(angle) {
    $('bend').value=angle;
    comparison=frame=0;frames=null;
    choose(part);
  }
  $('bend').oninput=()=>setBend(+$('bend').value);
  $('flat').onclick=()=>{setBend(0);move(0);$('three').click();};
  $('openAgain').onclick=()=>{setBend(+$('bend').value===30?18:+$('bend').value);move(1);};
  $('regular').onclick=()=>{halt();comparing=true;model=Strip.uniform(30);sync();};
  function setCamera(a,t) {
    cameraYaw=a;
    cameraPitch=clamp(t,.045,PI/2);
    $('three').setAttribute('aria-pressed',String(cameraPitch<PI/2));
    $('topView').setAttribute('aria-pressed',String(cameraPitch===PI/2));
    image();
  }
  $('three').onclick=()=>setCamera(-.10,.64);
  $('topView').onclick=()=>setCamera(0,PI/2);
  $('reset').onclick=()=>{walk=0;setBend(22);$('three').click();};
  overlay.onpointerdown=e=>{
    if(e.button||drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    overlay.setPointerCapture(e.pointerId);
  };
  overlay.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    setCamera(cameraYaw-(e.clientX-drag.x)*.008,cameraPitch+(e.clientY-drag.y)*.008);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  overlay.onlostpointercapture=()=>drag=null;
  overlay.onkeydown=e=>{
    const turns={ArrowLeft:[.14,0],ArrowRight:[-.14,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};
    if(!turns[e.key])return;
    e.preventDefault();
    const [a,t]=turns[e.key];setCamera(cameraYaw+a,cameraPitch+t);
  };
  setCamera(-.10,.64);
  resize();
  route();
  new ResizeObserver(resize).observe($('view'));
})();
