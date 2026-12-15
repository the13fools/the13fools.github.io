(()=>{
  const $=id=>document.getElementById(id);
  const tau=2*Math.PI;
  // t1 is held fixed. u is the long direction on this particular
  // boundary slice, v the angular coordinate of the disk being replaced.
  const point=(u,v,r=.36)=>new THREE.Vector3(
    (.91+r*Math.cos(v))*Math.sin(u),r*Math.sin(v),(.91+r*Math.cos(v))*Math.cos(u));
  const path=(s,surgery)=>point(surgery?-tau*s:0,tau*(surgery?3:1)*s,.378);
  const segments=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n));
  let pitch=.58, yaw=-.45, moving=false, after=true, progress=0, raf, last;
  const svgNS='http://www.w3.org/2000/svg';
  function makePanel(id,color) {
    const chart=$(id+'-chart'),canvas=$(id);
    chart.innerHTML=`<rect x="20" y="6" width="116" height="96" rx="2" fill="white" stroke="#6d9289"/>
      <path d="M49 6v96M78 6v96M107 6v96M20 30h116M20 54h116M20 78h116" stroke="#dee7e1" fill="none"/>
      <path class="trail" stroke="${color}" stroke-opacity=".26" stroke-width="2.6" fill="none"/>
      <path class="traced" stroke="${color}" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      <circle class="dot" r="5" fill="#ffc12c" stroke="#4c3300" stroke-width="1.3"/>
      <g font-size="11" font-family="system-ui" fill="#355953" text-anchor="middle">
        <text x="78" y="120">${id==='e'?'base circle →':'old rim μ →'}</text>
        <text transform="translate(12 54) rotate(-90)">${id==='e'?'fiber ↑':'torus t₂ ↑'}</text>
      </g>`;
    const trail=chart.querySelector('.trail'),traced=chart.querySelector('.traced'),dot=chart.querySelector('.dot');
    const counter=$(id+'-count');
    let renderTorus;
    try{renderTorus=mount(canvas,color)}catch(err){
      console.warn('Using unrolled coordinates',err.message);
      canvas.hidden=true;
      chart.parentElement.style.gridTemplateColumns='1fr';
    }
    let prev;
    return function update(s,op){
      const turns=op?3:1;
      if(op!==prev) {
        trail.setAttribute('d',op?'M20 6L136 38M20 38L136 70M20 70L136 102':'M20 54H136');
        chart.setAttribute('aria-label',op?'Three rightward passes and one downward turn':'One horizontal turn');
        canvas.setAttribute('aria-label',op?'New rim winding three times around the tube and once backward along the torus':'A single turn around the tube');
        prev=op;
      }
      // The square is cut along a different longitude in the straight case.
      const dx=20+116*(s===1?1:turns*s%1), dy=op?6+96*s:54;
      dot.setAttribute('cx',dx);
      dot.setAttribute('cy',dy);
      if(op) {
        const segs=[], full=Math.floor(Math.min(2.999999,3*s));
        for(let k=0;k<full;k++) segs.push(`M20 ${6+32*k}L136 ${38+32*k}`);
        const frac=s===1?1:3*s-full;
        if(frac>0||s===1) segs.push(`M20 ${6+32*full}L${(20+116*frac).toFixed(2)} ${(6+32*(full+frac)).toFixed(2)}`);
        traced.setAttribute('d',segs.join(''));
      } else {
        traced.setAttribute('d',s>0?`M20 54H${(20+116*s).toFixed(2)}`:'');
      }
      const fmt=x=>Number.isInteger(x)?String(x):x.toFixed(2);
      counter.textContent=id==='e'?`${fmt(s)} of 1 base turn`:op?
        `${fmt(3*s)} of 3 around · ${fmt(s)} of 1 back`:`${fmt(s)} of 1 old rim turn`;
      renderTorus?.(s,op);
    };
  }
  function mount(canvas,color){
    const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
    const scene=new THREE.Scene(),group=new THREE.Group();
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,20);
    camera.position.z=6;
    const light=new THREE.DirectionalLight(0xfff6e3,1.95);
    light.position.set(-2,4,3);
    scene.add(group,light,new THREE.HemisphereLight(0xffffff,0xc5e4db,1.72));
    const ring=new THREE.CatmullRomCurve3(segments(96,s=>point(tau*s,0,0)),true);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(ring,144,.36,64,true),
      new THREE.MeshStandardMaterial({color:0xbed5ce,roughness:.65})));
    const grid=new THREE.LineBasicMaterial({color:0x355c51,opacity:.24,transparent:true});
    for(const [n,along] of [[20,true],[10,false]])for(let i=0;i<n;i++) {
      const loop=segments(130,t=>along?point(i*tau/n,t*tau,.361):point(t*tau,i*tau/n,.361));
      group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(loop),grid));
    }
    const routes=[false,true].map(op=>{
      const curve=new THREE.CatmullRomCurve3(segments(240,t=>path(t,op)),true);
      const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,360,.03,12,true),
        new THREE.MeshStandardMaterial({color,roughness:.6}));
      // Dashed continuation through the occluded portions of the path.
      // Dashes in the same ink blend into the solid foreground line.
      const route=new THREE.Group();
      const ink=new THREE.LineBasicMaterial({color,transparent:true,opacity:.52,depthTest:false,depthWrite:false});
      const marks=op?55:21;
      for(let i=0;i<marks;i++) {
        const pts=segments(7,t=>path((i+.64*t)/marks,op));
        const dash=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),ink);
        route.add(dash);
      }
      route.add(mesh);
      group.add(route);
      return route;
    });
    const bead=new THREE.Mesh(new THREE.SphereGeometry(.084,28,18),new THREE.MeshStandardMaterial({color:0xffb216}));
    group.add(bead);
    // A faint locator stays visible on the far side of the torus.
    const ghost=new THREE.Mesh(bead.geometry,new THREE.MeshStandardMaterial({color:0xf8ab1a,transparent:true,opacity:.5,depthTest:false,depthWrite:false}));
    ghost.renderOrder=2;
    group.add(ghost);
    let w=0,h=0;
    new ResizeObserver(()=>{
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(!w||!h)return;
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      renderer.setSize(w,h,false);
      const top=Math.max(1.38,1.42*h/w);
      camera.top=top;camera.bottom=-top;camera.right=top*w/h;camera.left=-camera.right;
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
    }).observe(canvas);
    let drag;
    canvas.onpointerdown=e=>{
      drag=[e.clientX,e.clientY,pitch,yaw];canvas.setPointerCapture(e.pointerId);
    };
    canvas.onlostpointercapture=()=>drag=null;
    canvas.onpointermove=e=>{
      if(!drag)return;
      pitch=drag[2]+(e.clientY-drag[1])*.015;yaw=drag[3]+(e.clientX-drag[0])*.015;
      draw();
    };
    canvas.ondblclick=()=>{pitch=.58;yaw=-.45;draw()};
    return (s,op)=>{
      routes[0].visible=!op;routes[1].visible=op;
      group.rotation.set(pitch,yaw,0,'XYZ');
      bead.position.copy(path(s,op));ghost.position.copy(bead.position);
      if(w&&h)renderer.render(scene,camera);
    };
  }
  const left=makePanel('e','#006d68'),right=makePanel('ac','#da4d1d');
  function updateExplain(){
    if(!after){
      $('explain').textContent='Both diagrams now show a single meridian. The surrounding pieces differ, so matching these loops does not identify the two manifolds.';
      return;
    }
    if(progress>=.98){
      $('explain').textContent='After three turns around the tube and one full turn backward along the torus, the orange loop closes cleanly back at its starting point.';
    }else if(progress>=.62){
      $('explain').textContent='At ⅔ the orange loop has wrapped twice around the tube and shifted two thirds along the torus. One final pass brings it home.';
    }else{
      $('explain').textContent='At ⅓ the orange loop has gone around the tube once. Its endpoint has shifted a third of the way along the torus. Only after three turns does it close.';
    }
  }
  function draw(){
    left(progress,false);right(progress,after);
    $('time').value=Math.round(progress*900);
    $('stamp').textContent=Math.round(progress*100)+'%';
    $('third').disabled=!after;
    updateExplain();
  }
  function select(op){
    after=op;
    $('before').setAttribute('aria-pressed',!op);
    $('after').setAttribute('aria-pressed',op);
    $('name').textContent=op?'X':'Q';
    $('ac-title').textContent=op?'Refill one torus neighborhood':'Keep the original rim';
    $('ac-desc').textContent=op?'The new loop goes three times around the old rim and once backward along the torus.':
      'Before regluing, the original meridian goes once around the normal disk. This gives the quotient Q.';
    draw();
  }
  function pause(){
    cancelAnimationFrame(raf);moving=false;
    $('play').textContent=progress===1?'Trace again':'Trace loops';
  }
  function tick(now){
    progress=Math.min(1,progress+Math.max(0,now-last)/10500);
    last=now;draw();
    if(progress===1)pause();else raf=requestAnimationFrame(tick);
  }
  $('play').onclick=()=>{
    if(moving)return pause();
    if(progress===1)progress=0;
    last=performance.now();moving=true;$('play').textContent='Pause';raf=requestAnimationFrame(tick);
  };
  $('time').oninput=e=>{progress=e.target.valueAsNumber/900;pause();draw()};
  $('third').onclick=()=>{progress=1/3;pause();draw()};
  $('before').onclick=()=>select(false);
  $('after').onclick=()=>select(true);
  $('reset').onclick=()=>{progress=0;pause();pitch=.58;yaw=-.45;select(true)};
  document.addEventListener('keydown',e=>{
    if(e.code==='Space'&&!e.repeat&&!e.target.closest('input,button,a,select,summary')){
      e.preventDefault();$('play').click();
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  select(true);
})();
