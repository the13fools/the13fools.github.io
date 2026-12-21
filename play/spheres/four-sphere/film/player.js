// Player owns the only renderer, animation loop, DOM controls and navigation.
// A scene owns its group, its overlay, and a deterministic draw function.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {chapters, frame, playEnd} = Film;
  const clock = seconds => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
  const screen = $('screen');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas:screen, antialias:true, alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  } catch (err) {
    console.warn('WebGL unavailable. Showing captions and storyboards.', err);
  }
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0.1,30);
  const sun = new THREE.DirectionalLight(0xfff9eb,1.8);
  sun.position.set(-3,4,6);
  scene.add(root, new THREE.HemisphereLight(0xffffff,0xe0efed,1.8), sun);

  let current, draw, at=0, edits={}, running=false, previous, raf;
  const inputs = new Map();
  const links = chapters.map(c => {
    const a = document.createElement('a');
    a.href = '#'+c.id;
    a.classList.toggle('ready',!!c.mount);
    a.textContent = c.title;
    const time = document.createElement('time');
    time.textContent = clock(c.start);
    a.append(time);
    a.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      select(c);
    };
    $('list').append(a);
    $('jump').add(new Option(clock(c.start)+' · '+c.title+(c.mount?'':' (board)'),c.id));
    return a;
  });

  function release() {
    draw?.dispose?.();
    const assets = new Set();
    root.traverse(o => {
      if (o.geometry) assets.add(o.geometry);
      if (o.material) for (const m of [].concat(o.material)) assets.add(m);
    });
    for (const a of assets) a.dispose();
    root.clear();
    root.position.set(0,0,0);
    root.rotation.set(0,0,0);
    root.scale.setScalar(1);
    $('overlay').replaceChildren();
  }

  function setOrtho() {
    camera.isOrthographicCamera = true;
    camera.position.set(0,0,6);
    camera.up.set(0,1,0);
    camera.rotation.set(0,0,0);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
  }
  function setPerspective(fov = 52, near = 0.03, far = 20) {
    const w = $('stage').clientWidth || 1, h = $('stage').clientHeight || 1;
    const top = near * Math.tan(fov * Math.PI / 360);
    const right = top * w / h;
    camera.isOrthographicCamera = false;
    camera.projectionMatrix.makePerspective(-right, right, top, -top, near, far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  // Fit a centered model into the same layout box as its HTML labels.
  function fit(group, slot, width, height) {
    const box = slot.getBoundingClientRect(), stage = $('overlay').getBoundingClientRect();
    const units = 2 * camera.top / stage.height;
    group.scale.setScalar(units * Math.min(box.width / width, box.height / height));
    group.position.set((box.x + box.width/2 - stage.x - stage.width/2) * units,
      (stage.y + stage.height/2 - box.y - box.height/2) * units, 0);
  }

  function mount(c) {
    release();
    current = c;
    $('stage').dataset.scene = c.id;
    for(const note of $('notes').children) {
      note.hidden=!note.dataset.for.split(' ').includes(c.id);
      if(note.hidden) note.open=false;
    }
    edits = {};
    setOrtho();
    draw = renderer && c.mount ? c.mount({root,camera,fit,overlay:$('overlay'),motion,setOrtho,setPerspective}) : null;
    $('board').hidden = !!draw;
    screen.hidden = !draw;
    screen.setAttribute('aria-label',c.title);
    $('task').textContent = c.task || 'This scene needs WebGL. The timeline and captions still work.';
    $('kind').textContent = c.kind;
    $('chapter').textContent = (c.index+1)+'. '+c.title;
    $('jump').value = c.id;
    links.forEach((link,i) => {
      if (i===c.index) link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
    });
    // Last local slider position holds this shot. Next explicitly changes chapters.
    $('time').max = c.duration;
    $('next').disabled = c.index===chapters.length-1;
    $('controls').replaceChildren();
    inputs.clear();
    $('explore').hidden = !c.controls?.length;
    for (const def of c.controls || []) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      const out = document.createElement('output');
      input.id = 'field-'+def.key;
      input.type = def.type || 'range';
      input.setAttribute('aria-label',def.label);
      if (input.type==='range') {
        input.min=def.min; input.max=def.max; input.step=def.step;
      }
      label.append(def.label,input);
      if (input.type==='range') label.append(out);
      $('controls').append(label);
      inputs.set(def.key,{input,out});
      input.onpointerdown = pause;
      input.oninput = () => {
        pause();
        edits[def.key] = input.type==='checkbox' ? input.checked : input.valueAsNumber;
        paint();
      };
    }
    // Replace rather than push during playback so Back still exits the film.
    if (location.hash !== '#'+c.id) history.replaceState(null,'','#'+c.id);
  }

  function paint() {
    let f = frame(at,edits);
    if (current !== f.chapter) {
      mount(f.chapter);
      f = frame(at);
    }
    $('time').value = f.local;
    $('stamp').textContent = clock(Math.min(current.duration, Math.round(f.local)))+' / '+clock(current.duration);
    const exploring = Object.keys(edits).length > 0;
    $('caption').textContent = exploring ? (f.state.explanation || 'Change the controls to test what stays the same.') : f.caption;
    $('detail').textContent = f.state.detail || '';
    $('detail').hidden = !f.state.detail;
    for (const [key,{input,out}] of inputs) {
      const value = f.state[key];
      if (input.type==='checkbox') input.checked = value;
      else { input.value=value; out.value=Number(value.toFixed(2)); }
    }
    $('restore').disabled = !exploring;
    $('hint').textContent = !draw ? 'Play or scrub to preview captions. This chapter has no active 3D view.' :
      $('restore').disabled ? 'Space plays or pauses. Drag the timeline to stop and inspect a frame.' :
        'Exploring a paused frame. Play or scrub to return to the film.';
    if (draw) {
      draw(f.state,f.local);
      renderer.render(scene,camera);
    }
  }

  function pause() {
    running=false;
    cancelAnimationFrame(raf);
    $('play').textContent='Play';
  }
  function select(c) {
    pause();
    edits={};
    at=c.start;
    paint();
  }
  function tick(now) {
    if (!running) return;
    const end=playEnd(current.index);
    if (previous!==undefined) at+=(now-previous)/1000;
    previous=now;
    if (at>=end) { at=end; pause(); }
    paint();
    if (running) raf=requestAnimationFrame(tick);
  }
  function play() {
    if (running) return;
    edits={};
    if (at>=current.end-0.001) at=current.start;
    running=true;
    previous=undefined;
    $('play').textContent='Pause';
    raf=requestAnimationFrame(tick);
  }
  // Storyboards can play their cues manually, but never auto-advance into another shot.
  function toggle() { if (running) pause(); else play(); }
  function resize() {
    if (!renderer) return;
    const w=$('stage').clientWidth,h=$('stage').clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    camera.top=1.22*Math.max(1,h/w);
    camera.bottom=-camera.top;
    camera.right=camera.top*w/h;
    camera.left=-camera.right;
    camera.updateProjectionMatrix();
    if (current) paint();
  }
  const byId = id => chapters.find(c=>c.id===id) || chapters[0];
  $('jump').onchange = e=>select(byId(e.target.value));
  $('play').onclick = toggle;
  $('replay').onclick = ()=>{select(current);play()};
  $('next').onclick = ()=>select(chapters[current.index+1]);
  $('time').onpointerdown = pause;
  $('time').oninput = e=>{
    pause();
    edits={};
    at=Math.min(current.start+e.target.valueAsNumber,current.end-0.001);
    paint();
  };
  $('restore').onclick = ()=>{edits={};paint()};
  document.addEventListener('keydown', e=>{
    if (e.code==='Space' && !e.repeat && !e.target.closest('input,select,a,button,summary')) {
      e.preventDefault();toggle();
    }
  });
  $('notes').addEventListener('toggle',e=>{if(e.target.open) pause()},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()});
  window.addEventListener('hashchange',()=>select(byId(location.hash.slice(1))));
  screen.addEventListener('webglcontextlost', pause);
  screen.addEventListener('webglcontextrestored', paint);
  new ResizeObserver(resize).observe($('stage'));
  resize();
  select(byId(location.hash.slice(1)));
})();
