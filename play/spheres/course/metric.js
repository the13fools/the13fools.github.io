(() => {
  'use strict';
  const {Vector3:V, Quaternion:Q} = THREE;
  const $ = id => document.getElementById(id);
  const overlay = $('overlay'), ctx = overlay.getContext('2d');
  const x = new V(1,0,0), y = new V(0,1,0), z = new V(0,0,1);
  const pos = new V(), spin = new Q(), axis = new V();
  const right = new V(), up = new V(), front = new V();
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const deg = a => (a*180/Math.PI).toFixed(1)+'°';
  const smooth = s => (s=clamp(s,0,1), s*s*(3-2*s));
  let model, kind, selected, edge, hovered, mode='turn', drag;
  let width, height, scale, zoom, gap, iteration, history, startGap;
  let showSeams=false;
  let running=false, paused=false, ticks, time, raf, elapsed, last, seed=131;

  // A single depth-tested draw call. Each triangle has its own vertices even
  // when they coincide at the end of reconstruction.
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.05,50);
  const scene = new THREE.Scene();
  const geo = new THREE.BufferGeometry();
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 bary, tint;
      varying vec3 vBary, vTint;
      void main() {
        vBary = bary;
        vTint = tint;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 vBary, vTint;
      void main() {
        vec3 b = vBary / max(fwidth(vBary), vec3(.000001));
        float d = min(min(b.x,b.y),b.z);
        float gloss = .075*(vBary.x-vBary.z) + .038*sin(3.14*vBary.y);
        vec3 c = vTint + gloss;
        vec3 grad = dFdy(vBary);
        float rim = .5 + .45*sign(b.x <= min(b.y,b.z) ? grad.x : b.y < b.z ? grad.y : grad.z);
        c = mix(c, mix(c*.58,vec3(.98,1.,1.),rim), 1.-smoothstep(1.,3.4,d));
        c = mix(vec3(.045,.124,.168),c,smoothstep(.08,1.55,d));
        gl_FragColor = vec4(c,1.);
      }`
  });
  const mesh = new THREE.Mesh(geo,material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let renderer;
  const gl = $('gl').getContext('webgl2', {alpha:true,antialias:true});
  if (gl) renderer = new THREE.WebGLRenderer({canvas:$('gl'),context:gl,alpha:true,antialias:true});

  function sizeView() {
    const dpr = Math.min(2,window.devicePixelRatio||1);
    width = overlay.clientWidth;
    height = overlay.clientHeight;
    overlay.width = Math.round(width*dpr);
    overlay.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if (renderer) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width,height,false);
    }
    draw();
  }
  function home() {
    const pitch = {dome:.72, sheet:.44, saddle:.62, pair:-.47, sphere:.21}[kind];
    const yaw = kind==='pair' ? -.56 : .28;
    camera.quaternion.setFromAxisAngle(x,pitch).multiply(spin.setFromAxisAngle(y,yaw));
    if (kind==='pair') camera.quaternion.multiply(spin.setFromAxisAngle(z,1.29));
    zoom=1;
  }
  function updateCamera() {
    right.copy(x).applyQuaternion(camera.quaternion);
    front.copy(z).applyQuaternion(camera.quaternion);
    up.copy(y).applyQuaternion(camera.quaternion);
    camera.position.copy(front).multiplyScalar(15);
    const extent = {dome:3.05, saddle:3.45, sphere:2.12, sheet:2.18, pair:.83}[kind];
    const wide = {dome:1.23, saddle:1.08, sphere:1, sheet:1.08, pair:1.25}[kind];
    scale = zoom*Math.min(width*.92,height*.94*wide)/(2*extent*(1+gap*.0053));
    camera.left=-(camera.right=width/(2*scale));
    camera.bottom=-(camera.top=height/(2*scale));
    camera.updateProjectionMatrix();
  }
  function project(p) {
    return {x:width*.5+scale*p.dot(right),y:height*.5-scale*p.dot(up),z:p.dot(front)};
  }
  function hit(X,Y) {
    let best=null, depth=-Infinity;
    for (const f of model.faces) {
      const [a,b,c]=f.screen;
      const area=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
      if (Math.abs(area)<.001) continue;
      const u=((b.y-c.y)*(X-c.x)+(c.x-b.x)*(Y-c.y))/area;
      const v=((c.y-a.y)*(X-c.x)+(a.x-c.x)*(Y-c.y))/area;
      if (u<0 || v<0 || u+v>1) continue;
      const d=u*a.z+v*b.z+(1-u-v)*c.z;
      if (d>depth) {depth=d; best=f;}
    }
    return best;
  }
  const neighbor = () => edge.sides.find(s=>s.face!==selected);
  const active = () => edge.sides.find(s=>s.face===selected);
  function select(f) {
    selected=f;
    // Prefer a visible edge and a neighbor facing the camera.
    const score = e => {
      const [a,b]=e.sides;
      return Math.min(a.face.normal.dot(front), b.face.normal.dot(front))-.7*Math.abs(a.u.dot(front));
    };
    edge=f.seams.slice().sort((a,b)=>score(b)-score(a))[0];
  }
  function color(f,n,other) {
    if (f===selected) return [.92+.08*n.z,.48+.27*n.z,.12+.2*n.z];
    if (f===other) return [.18+.14*n.z,.69+.18*n.z,.59+.15*n.z];
    const light=clamp(.29+.32*n.z+.39*n.y-.31*n.x+(f.id*13%17)*.006,0,1);
    const lift = f===hovered ? .20 : 0;
    return [.075+.74*light+lift,.29+.62*light+lift,.47+.48*light+lift];
  }
  function fallback() {
    // Basic painter for browsers with WebGL disabled.
    for (const f of model.faces.slice().sort((a,b)=>a.depth-b.depth)) {
      ctx.beginPath();
      for (const p of f.screen) ctx.lineTo(p.x,p.y);
      ctx.closePath();
      ctx.fillStyle='rgb('+f.tint.map(t=>Math.round(255*t)).join(',')+')';
      ctx.fill();
      ctx.strokeStyle='#102d3a';
      ctx.lineWidth=1.35;
      ctx.stroke();
    }
  }
  function displayFaces() {
    const fit=model.fit(), other=neighbor().face;
    const blend=smooth(gap/14);
    const {position,tint}=geo.attributes;
    for (const f of model.faces) {
      const [a,b,c]=f.ids.map(i=>fit[i]);
      const center = new V().add(a).add(b).add(c).divideScalar(3);
      // Keep other faces in place while the user turns one rigid piece.
      if (ticks>=45) f.held=null;
      if (f.held) center.lerp(f.held,1-smooth(ticks/45));
      f.center3=center;
      const base = center.clone().multiplyScalar(1+gap*.0065).addScaledVector(f.offset,gap*.01);
      f.screen=f.local.map((v,k)=>{
        const rigid=pos.copy(v).applyQuaternion(f.q).add(base);
        rigid.lerp(fit[f.ids[k]],1-blend);
        position.setXYZ(3*f.id+k,rigid.x,rigid.y,rigid.z);
        return project(rigid);
      });
      const [p,q,r]=f.screen;
      f.depth=(p.z+q.z+r.z)/3;
      f.center={x:(p.x+q.x+r.x)/3,y:(p.y+q.y+r.y)/3};
      const normal = new V(q.x-p.x,p.y-q.y,(q.z-p.z)*scale)
        .cross(new V(r.x-p.x,p.y-r.y,(r.z-p.z)*scale)).normalize();
      f.tint=color(f,normal,other);
      for (let k=0;k<3;k++) tint.setXYZ(3*f.id+k,...f.tint);
    }
    position.needsUpdate=tint.needsUpdate=true;
    if (renderer) renderer.render(scene,camera);
    else fallback();
  }
  function line(a,b,color,w) {
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
    ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
  }
  function dot(p,r,color) {
    ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
  }
  function arrowPoints(s) {
    const p=s.face.screen[s.s], q=s.face.screen[s.r], c=s.face.center;
    const mid={x:(p.x+q.x)*.5,y:(p.y+q.y)*.5};
    // At a joined fit the actual mesh edge can differ slightly from the two
    // predicted vectors. Offset each arrow toward its own triangle to show both.
    const dx=s.u.dot(right)*edge.length*scale, dy=-s.u.dot(up)*edge.length*scale;
    const h=Math.min(.48,6/Math.max(1,Math.hypot(c.x-mid.x,c.y-mid.y)));
    const at=t=>({x:mid.x+t*dx+h*(c.x-mid.x),y:mid.y+t*dy+h*(c.y-mid.y)});
    return [at(-.38),at(.38)];
  }
  function arrow([a,b],color) {
    const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
    const k=Math.min(.25,9/(L||1)), w=clamp(L/15,1.8,3.6);
    ctx.lineCap=ctx.lineJoin='round';
    for (const [stroke,width] of [['#0a2130',w+3],[color,w]]) {
      line(a,b,stroke,width);
      for(const d of [-.55,.55]) line(b,{x:b.x-k*(dx+dy*d),y:b.y-k*(dy-dx*d)},stroke,width);
      dot(a,width*.85,stroke);
    }
  }
  function marks() {
    const a=arrowPoints(active()), b=arrowPoints(neighbor());
    const visible=f=>hit(f.center.x,f.center.y)===f;
    const va=visible(selected),vb=visible(neighbor().face);
    if (showSeams) {
      for (const e of model.seams) {
        const [i,j]=e.sides;
        if (!visible(i.face)||!visible(j.face)) continue;
        // Draw across each gap with endpoints inset into the faces so the
        // link remains visible even when the fitted positions coincide.
        const mid=s=>{
          const p=s.face.screen[s.s], q=s.face.screen[s.r], c=s.face.center;
          return {x:.36*(p.x+q.x)+.28*c.x,y:.36*(p.y+q.y)+.28*c.y};
        };
        const P=mid(i), Q=mid(j), strength=Math.min(1,i.u.angleTo(j.u)/1.1);
        line(P,Q,'#0c3344aa',2.7+1.5*strength);
        line(P,Q,'#b3ddd8',1.25);
        line(P,Q,'rgba(255,93,47,'+Math.sqrt(strength)+')',1.5+2.8*strength);
      }
    }
    if (kind==='pair') {
      for (const f of model.faces) if (visible(f)) {
        const c=f.center,n=f.normal;
        const p={x:c.x+scale*.33*n.dot(right),y:c.y-scale*.33*n.dot(up)};
        line(c,p,'#112e3b',3.4);
        ctx.setLineDash([3,4]);
        line(c,p,'#ffffff',1.8);
        ctx.setLineDash([]);
        dot(p,5,'#112e3b'); dot(p,3,'#fff');
      }
    }
    if (va && vb && gap>8) {
      ctx.setLineDash([3,5]);
      for (let k=0;k<2;k++) {
        line(a[k],b[k],'#0d2633aa',2.8);
        line(a[k],b[k],'#f6ffeb',1.15);
      }
      ctx.setLineDash([]);
    }
    if (va) arrow(a,'#ffbc47');
    if (vb) arrow(b,'#6affcb');
    for (const f of model.faces) if (f.pinned && visible(f)) {
      dot(f.center,5,'#102332');dot(f.center,2.6,'white');
    }
    $('legend').style.opacity=va && vb ? 1 : .8;
    $('face').textContent='Face '+(selected.id+1)+(va?'':' · hidden');
    $('neighbor').textContent='Face '+(neighbor().face.id+1)+(vb?'':' · hidden');
    $('nextEdge').textContent=selected.seams.length===1?'Swap faces':'Next edge ›';
  }
  function record() {
    history.push(model.energy);
    if (history.length>280) history=history.filter((_,i)=>!(i%2)||i===history.length-1);
  }
  function stats() {
    const a=active(),b=neighbor(),theta=a.u.angleTo(b.u);
    $('angle').textContent=deg(theta);
    $('bend').textContent=deg(a.face.normal.angleTo(b.face.normal));
    $('pointer').setAttribute('transform','rotate('+(-theta*180/Math.PI)+')');
    $('sector').setAttribute('d','M61 63H105A44 44 0 0 0 '+(61+44*Math.cos(theta))+' '+(63-44*Math.sin(theta))+'Z');
    $('pin').checked=selected.pinned;
    $('hinge').disabled=$('twist').disabled=selected.pinned;
    $('energy').textContent=model.energy<1e-12 ? '0' : model.energy<.0001 ? model.energy.toExponential(2) : model.energy.toFixed(4);
    $('strain').textContent=(model.strain*100).toFixed(2)+'%';
    $('iteration').textContent=iteration+' step'+(iteration===1?'':'s');
    $('gap').value=gap;
    $('gapValue').textContent=gap===0?'Joined fit':Math.ceil(gap)+'%';
    $('betaValue').textContent=model.beta.toFixed(3);
    const top=Math.max(...history,1e-10);
    const plot=history.map((v,i)=>[4+152*i/Math.max(1,history.length-1),
      4+41*clamp(Math.log10(top/Math.max(1e-15,v))/5,0,1)]);
    $('history').setAttribute('d','M'+plot.map(p=>p.join(' ')).join('L'));
    const dot=plot[plot.length-1];
    $('current').setAttribute('cx',dot[0]);$('current').setAttribute('cy',dot[1]);
  }
  function draw() {
    if (!model || !width) return;
    updateCamera();
    ctx.clearRect(0,0,width,height);
    displayFaces();
    marks();
    stats();
  }

  function stop(status,canResume=false) {
    cancelAnimationFrame(raf);
    running=false;
    paused=canResume;
    $('play').textContent=paused?'▶ Resume':'▶ Minimize';
    $('status').textContent=status;
  }
  function changed(status='Edited') {
    stop(status);
    model.evaluate();
    for (const f of model.faces) if (f.held) f.held=f.center3;
    history=[]; iteration=0; ticks=0;
    record();
    draw();
  }
  function prepare(kindName) {
    kind=$('shape').value=kindName;
    document.querySelector('.lab').classList.toggle('pair',kind==='pair');
    model=Metric.create(kind);
    seed=131;
    for (const f of model.faces) f.offset=new V();
    const N=model.faces.length*9, bary=new Float32Array(N);
    for (let i=0;i<N;i+=9) bary[i]=bary[i+4]=bary[i+8]=1;
    geo.dispose();
    for (const key of ['position','tint','bary'])
      geo.setAttribute(key,new THREE.Float32BufferAttribute(key==='bary'?bary:new Float32Array(N),3));
    $('counts').textContent=model.faces.length+' faces · '+model.seams.length+' shared edge'+(model.seams.length===1?'':'s');
    gap=kind==='pair'?82:66;
    $('beta').value=kind==='pair'?0:20;
    model.beta=weight();
    $('close').checked=true;
    $('edgeHelp').textContent=kind==='pair'?
      'Bend, then twist. The dotted stems are the face normals. Which turn changes the gap between the arrows?':
      'The gold and green arrows mark two copies of the same edge. Can you make them point the same way?';
    showSeams=false;
    $('seams').setAttribute('aria-pressed','false');
    home();
    updateCamera();
    if (kind!=='pair') model.scramble(seed,1.08);
    hovered=drag=null;
    setMode('turn');
    select(model.faces[0]);
    changed('Ready');
    if (kind!=='pair') {
      // Start on two visible faces with enough projected area to grab.
      const score=f=>{
        const [a,b,c]=f.screen;
        const size=Math.abs((a.x-b.x)*(c.y-a.y)-(a.y-b.y)*(c.x-a.x));
        return size/scale**2 - Math.hypot(f.center.x-width/2,f.center.y-height/2)/scale*.36;
      };
      const choices=model.faces.filter(f=>hit(f.center.x,f.center.y)===f);
      const pick=choices.sort((a,b)=>score(b)-score(a))[0];
      if (pick) select(pick);
      draw();
    }
  }
  function weight() {return (+$('beta').value/100)**2*.1;}
  function advance() {
    // Slow the first, typically largest, turns so the initial correction is visible.
    model.step(Math.min(.28,.023+.00009*ticks*ticks));
    ++iteration;
    ++ticks;
  }
  function animate(now) {
    if (!running) return;
    elapsed+=Math.min(.08,(now-last)*.001);
    last=now;
    // Use a fixed numerical schedule independent of frame rate.
    const duration=7, phase=clamp(elapsed/duration,0,1);
    const target=Math.floor(210*phase+630*phase**3);
    if (target>time) {
      while(time<target) {advance();++time;}
      record();
    }
    if ($('close').checked) gap=startGap*(1-smooth((phase-.07)/.89));
    if (phase===1) {
      if ($('close').checked) {
        gap=0;
        for (const f of model.faces) f.offset.set(0,0,0);
      }
      stop('Run complete');
    } else raf=requestAnimationFrame(animate);
    draw();
  }
  $('play').onclick=()=>{
    if (running) {stop('Paused',true);return;}
    if (!paused) {startGap=gap;elapsed=time=0;}
    paused=false;last=performance.now();
    running=true;
    $('status').textContent='Relaxing';
    $('play').textContent='Ⅱ Pause';
    raf=requestAnimationFrame(animate);
  };
  $('step').onclick=()=>{
    stop('Paused',running||paused);
    advance();
    record();
    draw();
  };
  $('mix').onclick=()=>{
    gap=Math.max(60,gap);
    model.scramble(++seed,1.28);
    changed('Shuffled');
  };
  $('beta').oninput=()=>{model.beta=weight();changed();};
  $('gap').oninput=()=>{
    if (paused) stop('Paused');
    if (running) $('close').checked=false;
    gap=+$('gap').value;
    if (!gap) for (const f of model.faces) {f.offset.set(0,0,0);f.held=null;}
    draw();
  };
  $('close').onchange=()=>{
    if (paused) stop('Paused');
    if (running && $('close').checked) {
      startGap=gap;elapsed=time=0;
    }
  };
  $('shape').onchange=()=>prepare($('shape').value);
  $('seams').onclick=()=>{
    showSeams=!showSeams;
    $('seams').setAttribute('aria-pressed',String(showSeams));
    setMode(mode);
    draw();
  };
  $('reset').onclick=()=>prepare(kind);
  $('home').onclick=()=>{home();draw();};
  $('pin').onchange=()=>{selected.pinned=$('pin').checked;draw();};
  function nextFace(sign) {
    const count=model.faces.length;
    select(model.faces[(selected.id+count+sign)%count]);
    draw();
  }
  $('nextFace').onclick=()=>nextFace(1);
  $('nextEdge').onclick=()=>{
    if (selected.seams.length===1) {
      selected=neighbor().face;
    } else {
      edge=selected.seams[(selected.seams.indexOf(edge)+1)%selected.seams.length];
    }
    draw();
  };
  function twist(dir,angle) {
    if (selected.pinned) return;
    gap=Math.max(28,gap);
    for (const f of model.faces) f.held=f.center3;
    model.turn(selected,dir,angle);
    changed();
  }
  $('hinge').onclick=()=>twist(active().u,Math.PI/6);
  $('twist').onclick=()=>twist(selected.normal,Math.PI/6);
  for (const [id,name] of [['startPair','pair'],['tryPair','pair'],['trySphere','sphere']]) $(id).onclick=()=>{
    prepare(name);
    document.querySelector('.lab').scrollIntoView({block:'start'});
  };
  function setMode(name) {
    mode=name;
    for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    $('help').textContent=showSeams?'Red links mark disagreement. Pale links mark a match.':{
      turn:'Drag a face to turn it. Drag the background to orbit.',
      spin:'Drag left or right to spin one face in its plane.',
      pull:'Move a face without changing its energy.',
      orbit:'Drag anywhere to orbit. Scroll over the mesh to zoom.'
    }[mode];
  }
  for (const b of document.querySelectorAll('[data-mode]')) b.onclick=()=>setMode(b.dataset.mode);
  function cursor(e) {
    const r=overlay.getBoundingClientRect();
    return {x:e.clientX-r.left,y:e.clientY-r.top};
  }
  overlay.onpointerdown=e=>{
    if (drag || e.button!==0) return;
    const p=cursor(e), f=hit(p.x,p.y);
    const action=e.shiftKey || !f ? 'orbit' : mode;
    if (f && action!=='orbit') select(f);
    drag={...p, action, id:e.pointerId};
    overlay.setPointerCapture(e.pointerId);
    draw();
  };
  overlay.onpointermove=e=>{
    const p=cursor(e);
    if (!drag) {
      const f=mode!=='orbit' && hit(p.x,p.y);
      if (hovered!==f) {hovered=f; draw();}
      return;
    }
    if (drag.id!==e.pointerId) return;
    const dx=p.x-drag.x, dy=p.y-drag.y;
    if (!dx && !dy) return;
    Object.assign(drag,p);
    if (drag.action==='orbit') {
      // Rotate about screen axes, including when looking over a pole.
      camera.quaternion.multiply(spin.setFromAxisAngle(y,-dx*.008));
      camera.quaternion.multiply(spin.setFromAxisAngle(x,-dy*.008));
    } else if (drag.action==='pull') {
      if (running) stop('Paused');
      gap=Math.max(35,gap);
      selected.offset.addScaledVector(right,dx*100/(scale*gap)).addScaledVector(up,-dy*100/(scale*gap));
    } else if (!selected.pinned) {
      if (drag.action==='spin') {
        twist(selected.normal,dx*.018);
        return;
      }
      axis.copy(up).multiplyScalar(dx).addScaledVector(right,dy).normalize();
      twist(axis,Math.hypot(dx,dy)*.014);
      return;
    }
    draw();
  };
  overlay.onlostpointercapture=e=>{if (drag && e.pointerId===drag.id) drag=null;};
  overlay.onpointerleave=()=>{if (!drag && hovered) {hovered=null;draw();}};
  overlay.addEventListener('wheel',e=>{
    if (mode!=='orbit') return;
    e.preventDefault();
    zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.5,3.5);
    draw();
  },{passive:false});
  overlay.onkeydown=e=>{
    if (e.key==='ArrowRight' || e.key==='ArrowLeft') nextFace(e.key==='ArrowRight'?1:-1);
    else if (e.key==='ArrowUp' || e.key==='ArrowDown') twist(selected.normal,(e.key==='ArrowUp'?1:-1)*Math.PI/12);
    else return;
    e.preventDefault();
  };
  sizeView();
  prepare(location.hash==='#pair'?'pair':'dome');
  new ResizeObserver(sizeView).observe($('view'));
})();
