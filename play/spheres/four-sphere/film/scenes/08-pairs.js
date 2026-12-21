// Surface configurations, local replacement and the standard sphere calculation.
Film.register({
  id:'pairs',title:'Test with surfaces',end:605,kind:'Surfaces',
  task:'Match each signed disk point to a torus. Compare local replacement with an evaluation on standard S⁴.',
  cues:[
    [0,'Return to cap 0. With no surfaces selected we have the empty configuration, F₀.'],
    [7,'The cap is a product. Choose a point in its disk and you get a whole torus.'],
    [14,'Pick two points. Orient the two tori in opposite ways. Together they form F₁.'],
    [22,'The signs tell us the orientations. Follow the white dots in opposite directions.'],
    [30,'Add a second pair in the same cap. Four tori give F₂.'],
    [38,'Does adding a pair give a genuinely new class? First we need a rule for comparing surfaces.'],
    [46,'Zoom in on a single patch. Where it crosses the boundary of a small four-ball, it draws a link L.'],
    [54,'Keep the outside fixed. Replace the inside with its Khovanov label in Kh(L).'],
    [62,'Try this on standard S⁴. Remove one point away from the surfaces. What remains is ordinary ℝ⁴.'],
    [66,'The surfaces are compact, so one large smooth ball can hold them all.'],
    [70,'Nothing meets the boundary now. The label is a number, so the configuration reduces to a multiple of F₀.'],
    [76,'On standard S⁴ only one independent class remains. What happens on the sphere we built?']
  ],
  controls:[{key:'pairs',label:'Opposite pairs',min:0,max:3,step:1}],
  mount({root,overlay,fit,camera,motion}) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const tau = 2 * Math.PI;
    const torusPt = (u, v, minor, major = 0.48) => {
      const a = major + minor * Math.cos(v);
      return V(a * Math.cos(u), a * Math.sin(u), minor * Math.sin(v));
    };

    const stackGroup = new THREE.Group();
    stackGroup.rotation.set(-1.30, 0, 0);

    // Pre-allocate up to 6 tori (3 opposite pairs) with meridian lines and flow beads.
    const tori = [];
    for (let i = 0; i < 6; i++) {
      const positive = i % 2 === 0;
      const color = positive ? 0x007c76 : 0xd95525;
      const minor = 0.095;
      const g = new THREE.Group();
      const pts = [], idx = [], M = 84, N = 28;
      for (let a = 0; a < M; a++) for (let b = 0; b < N; b++) {
        pts.push(...torusPt(tau * a / M, tau * b / N, minor).toArray());
        const p0 = a * N + b, p1 = ((a + 1) % M) * N + b, p2 = a * N + (b + 1) % N, p3 = ((a + 1) % M) * N + (b + 1) % N;
        idx.push(p0, p1, p2, p2, p1, p3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.46 })));

      const gMat = new THREE.LineBasicMaterial({ color: 0x162b29, transparent: true, opacity: 0.22 });
      for (let k = 0; k < 8; k++) {
        const ring = Array.from({length: 28}, (_, j) => torusPt(tau * k / 8, tau * j / 28, minor + 0.003));
        g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring), gMat));
      }
      const beads = [0, Math.PI].map(offset => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12),
          new THREE.MeshStandardMaterial({ color: 0xfff8df, roughness: 0.25 }));
        g.add(mesh);
        return { mesh, offset };
      });
      stackGroup.add(g);
      tori.push({ g, beads, dir: positive ? 1 : -1, minor });
    }
    root.add(stackGroup);

    const color=i=>i%2?'#c5491c':'#00746e';
    const repeat=fn=>tori.map((_,i)=>fn(i)).join('');
    overlay.innerHTML=`
      <div class="shot pairs-shot">
        <strong>Disk in cap 0</strong><strong>Selected tori</strong>
        <div id="disk-slot"></div><div id="stack-slot"></div>
        <span id="pairs-note"></span>
      </div>
      <svg id="pair-guides" width="100%" height="100%" aria-label="Each signed point selects one torus">
        <circle id="normal-disk" fill="#e1f1ea" stroke="#5f9284" stroke-width="2"/>
        ${repeat(i=>`<g id="disk-pt-${i}">
          <line stroke="${color(i)}" stroke-width="1.6" stroke-dasharray="4 4"/>
          <circle r="10" fill="${color(i)}"/>
          <text y="5" text-anchor="middle" font-size="16" font-weight="600" fill="white">${i%2?'−':'+'}</text>
        </g>`)}
        <text id="empty-mark" fill="#587c72" font-size="50" text-anchor="middle">∅</text>
      </svg>
      <div id="eval-patch" class="shot evaluation">
        <strong>Local rule · one patch in a four-ball</strong>
        <svg viewBox="0 0 320 180" role="img" aria-label="A surface crosses a ball. The orange intersection stays fixed during replacement.">
          <circle cx="160" cy="90" r="80" fill="#daf1e9" fill-opacity=".65" stroke="#377f72" stroke-width="2"/>
          <path fill="#7bc2b1" fill-rule="evenodd" stroke="#286c61"
            d="M8 124L63 56H312L257 124Z M80 90a80 25 0 1 0 160 0a80 25 0 1 0 -160 0"/>
          <ellipse id="inner-patch" cx="160" cy="90" rx="80" ry="25" fill="#7bc2b1"/>
          <path d="M80 90A80 25 0 0 1 240 90" stroke="#b34219" stroke-width="3" stroke-dasharray="5 3" fill="none"/>
          <path d="M80 90A80 25 0 0 0 240 90" stroke="#cf4817" stroke-width="4" fill="none"/>
          <path d="M80 90A80 80 0 0 0 240 90" fill="#c4e8da" fill-opacity=".25" stroke="#377f72" stroke-width="2"/>
          <text x="160" y="96" id="patch-label" font-size="19" text-anchor="middle" fill="#173431"></text>
        </svg>
        <span id="patch-note"></span>
      </div>
      <div id="eval-ball" class="shot evaluation">
        <strong>Standard S⁴ with one point removed</strong>
        <svg viewBox="-34 -25 68 50" role="img" aria-label="A smooth ball expands around the entire configuration">
          <circle id="engulf-ring" fill="#d9eee8" fill-opacity=".68" stroke="#348577" stroke-width=".5"/>
          ${repeat(i=>`<ellipse rx="14" ry="2.5" fill="none" stroke="${color(i)}" stroke-width=".86"/>`)}
          <text id="ball-empty" text-anchor="middle" y="3" font-size="9" fill="#377769">∅</text>
        </svg>
        <span id="ball-note"></span>
      </div>`;
    const find=s=>overlay.querySelector(s);
    const panel=find('.pairs-shot'),guides=find('#pair-guides'),disk=find('#normal-disk');
    const diskSlot=find('#disk-slot'),stack=find('#stack-slot'),empty=find('#empty-mark');
    const patch=find('#eval-patch'),ball=find('#eval-ball');
    const rings=ball.querySelectorAll('ellipse');
    const pts=tori.map((_,i)=>find('#disk-pt-'+i));
    const anchor=V(0,0,0);
    return function draw({pairs,signs},s) {
      const count=signs.length;
      const showStack=s<46;
      panel.hidden=!showStack;
      guides.style.display=showStack?'':'none';
      stackGroup.visible=showStack;
      patch.hidden=s<46 || s>=62;
      ball.hidden=s<62;
      if (s>=62) {
        const done=s>=70;
        find('#engulf-ring').setAttribute('r',(11+12*Film.ramp(s,65,70)).toFixed(1));
        rings.forEach((ring,i)=>{
          ring.style.display=i<count?'':'none';
          ring.setAttribute('cy',(i-(count-1)/2)*5.7);
        });
        find('#ball-empty').style.display=count?'none':'';
        find('#ball-note').textContent=done
          ? (count?'F'+'₀₁₂₃'[pairs]+' = c · F₀':'F₀ = 1 · F₀')+'   ·   One independent surface class'
          : s<65?'S⁴ ∖ {point} ≅ ℝ⁴':'Expanding the four-ball';
        return;
      }
      if(s>=46) {
        const replaced=s>=54;
        find('#inner-patch').style.display=replaced?'none':'';
        find('#patch-label').textContent=replaced?'v ∈ Kh(L)':'patch';
        find('#patch-note').textContent=replaced?'Same orange link, same exterior':'Orange link L = surface ∩ ∂B⁴';
        return;
      }

      // Project the leftmost point of each torus. The other end of the
      // leader sits at a signed point in the disk, even after a resize.
      fit(stackGroup,stack,1.3,Math.max(1.15,.58+.325*(count-1)));
      const box=overlay.getBoundingClientRect(), d=diskSlot.getBoundingClientRect(), b=stack.getBoundingClientRect();
      const x=d.x-box.x+d.width/2,y=d.y-box.y+d.height/2;
      const radius=.485*Math.min(d.width,d.height);
      disk.setAttribute('cx',x);disk.setAttribute('cy',y);disk.setAttribute('r',radius);
      empty.setAttribute('x',b.x-box.x+b.width/2);
      empty.setAttribute('y',y+16);
      empty.style.display=count?'none':'';
      find('#pairs-note').textContent=count?'Pair each + with a −':'F₀ · empty configuration';
      stackGroup.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      tori.forEach(({g,dir,minor,beads},i)=>{
        g.visible=i<count;
        pts[i].style.display=g.visible?'':'none';
        if(!g.visible)return;
        const offset=(count-1)/2-i;
        g.position.z=offset*.325;
        for(const {mesh,offset:phase} of beads) {
          mesh.position.copy(torusPt(dir*tau*(motion.matches?0:s/7)+phase,.35,minor+.015));
        }
        anchor.set(-.48-minor,0,0);
        g.localToWorld(anchor).project(camera);
        const py=y-offset*Math.min(46,(2*radius-26)/Math.max(count-1,1));
        pts[i].setAttribute('transform',`translate(${x} ${py})`);
        const line=pts[i].querySelector('line');
        line.setAttribute('x2',(1+anchor.x)*box.width/2-x);
        line.setAttribute('y2',(1-anchor.y)*box.height/2-py);
      });
    };
  },
  sample(s,edits) {
    const pairs=edits.pairs??(s<14?0:s<30?1:2);
    const signs=Array.from({length:2*pairs},(_,i)=>i%2?-1:1);
    const detail=s>=46 && s<62?'Local example · one disk':
      `F${'₀₁₂₃'[pairs]} · ${pairs} ${pairs===1?'pair':'pairs'} · ${signs.length} tori`;
    const explanation=s<46?'Choose how many opposite pairs to place in cap 0. Each point in the disk selects one torus.':
      s<62?'This rule works one patch at a time. The pair count changes the whole configuration shown at 1:02.':
      'Every finite collection fits in a large enough smooth ball in standard ℝ⁴.';
    return {pairs,signs,detail,explanation};
  }
});
