// Final chapter: cut-piece trace variable t, two theorem comparison steps,
// failing polynomial relation t² − t at t = 1/2, and the side-by-side animated 4-spheres finale (s >= 102).
Film.register({
  id:'gluing', title:'What survives?', end:720, kind:'Theorem',
  task:'Cut along Y. Keep the caps on Z. Distinguish the two injection theorems from the elementary polynomial step.',
  cues:[
    [0,'Every loop in X contracts. To find a test that can vary, cut X open again.'],
    [8,'Cut along the boundary Y. Keep the bars and all four caps together on the side called Z.'],
    [17,'On Z the two orientations of a torus contribute two traces. A trace adds the diagonal entries of a matrix.'],
    [26,'Multiply the two traces and call the result t. Each new pair contributes one more factor of t.'],
    [34,'The paper chooses special satellite knots so that t takes infinitely many values on the cut pieces.'],
    [42,'First, the authors prove that the local replacement rules on Z keep the powers of t independent.'],
    [52,'This takes a Khovanov calculation. An extra relation here could make two different surface combinations look the same.'],
    [62,'Now attach the central piece O. Could gluing introduce a new relation?'],
    [71,'A bound on degrees rules that out for these classes. We can still distinguish all the powers after gluing.'],
    [84,'Try a relation. If F₂ and F₁ were equal, t² − t would have to vanish for every allowed value of t.'],
    [89,'As an illustration, 0 and 1 pass the test. At ½ the difference is −¼.'],
    [94,'A nonzero polynomial has only finitely many roots. A relation that holds at infinitely many values must have every coefficient zero.'],
    [102,'The standard sphere has one independent surface class. The selected examples have infinitely many.'],
    [108,'A diffeomorphism would preserve that count. These spheres are homeomorphic, yet their smooth structures differ.']
  ],
  mount({ root, fit, overlay, motion }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const tau = 2 * Math.PI;

    function makeWireOrb(radius, color, opacity) {
      const g = new THREE.Group();
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      for (let k = -2; k <= 2; k++) {
        const lat = k * Math.PI / 6, r = radius * Math.cos(lat), y = radius * Math.sin(lat);
        const pts = Array.from({length: 72}, (_, i) => V(r * Math.cos(tau * i / 72), y, r * Math.sin(tau * i / 72)));
        g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat));
      }
      for (let k = 0; k < 6; k++) {
        const lon = k * Math.PI / 6;
        const pts = Array.from({length: 72}, (_, i) => {
          const a = tau * i / 72;
          return V(radius * Math.cos(a) * Math.cos(lon), radius * Math.sin(a), radius * Math.cos(a) * Math.sin(lon));
        });
        g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat));
      }
      return g;
    }

    function makeTorus(major, minor, color) {
      const pts = [], idx = [], M = 64, N = 20;
      for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) {
        const u = tau * i / M, v = tau * j / N, a = major + minor * Math.cos(v);
        pts.push(a * Math.cos(u), a * Math.sin(u), minor * Math.sin(v));
        const p0 = i * N + j, p1 = ((i + 1) % M) * N + j, p2 = i * N + (j + 1) % N, p3 = ((i + 1) % M) * N + (j + 1) % N;
        idx.push(p0, p1, p2, p2, p1, p3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.42 }));
    }

    function makeTorusKnot(p, q, major, tubeR, color, phaseOff = 0) {
      const N = 160;
      const pts = Array.from({length: N}, (_, i) => {
        const t = tau * i / N;
        const r = major + 0.085 * Math.cos(q * t + phaseOff);
        return V(r * Math.cos(p * t), r * Math.sin(p * t), 0.085 * Math.sin(q * t + phaseOff));
      });
      const curve = new THREE.CatmullRomCurve3(pts, true);
      return new THREE.Mesh(new THREE.TubeGeometry(curve, N, tubeR, 10, true),
        new THREE.MeshStandardMaterial({ color, roughness: 0.42 }));
    }

    // Left 3D 4-sphere: Standard smooth S⁴ with smooth 4-ball B⁴ engulfing the cap torus pair.
    const stdGroup = new THREE.Group();
    const stdSpin = new THREE.Group();
    stdSpin.add(makeWireOrb(0.62, 0x4b7b74, 0.42));
    // Removed point ∞ at the north pole outside B⁴
    const infDot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x173431, roughness: 0.35 }));
    infDot.position.set(0, 0.62, 0);
    stdSpin.add(infDot);
    // Smooth 4-ball B⁴ containing the entire torus-pair configuration
    const smoothBall = new THREE.Mesh(new THREE.SphereGeometry(0.46, 36, 24),
      new THREE.MeshStandardMaterial({ color: 0x7bc6ae, roughness: 0.35, transparent: true, opacity: 0.24, depthWrite: false }));
    smoothBall.position.set(0, -0.05, 0);
    const stdPair = new THREE.Group();
    stdPair.position.set(0, -0.05, 0);
    stdPair.rotation.x = 1.05;
    const sp1 = makeTorus(0.18, 0.042, 0x007c76); sp1.position.z = -0.06;
    const sp2 = makeTorus(0.18, 0.042, 0xd95525); sp2.position.z =  0.06;
    stdPair.add(sp1, sp2);
    stdSpin.add(smoothBall, stdPair);
    stdGroup.add(stdSpin);

    // Right 3D 4-sphere: Selected knot-bar sphere X(K(p₁), K(p₂)) (schematic assembly).
    const exoticGroup = new THREE.Group();
    const exoticSpin = new THREE.Group();
    // Same outer topological S⁴ silhouette
    exoticSpin.add(makeWireOrb(0.62, 0x4b7b74, 0.42));
    // Central piece O
    const coreO = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 18),
      new THREE.MeshStandardMaterial({ color: 0xdfeae4, roughness: 0.58 }));
    exoticSpin.add(coreO);
    // Two distinct knot bars: teal K(p₁) on left, vermilion K(p₂) on right
    const bar0 = new THREE.Group();
    bar0.position.set(-0.23, 0.02, 0.04);
    bar0.rotation.set(0.55, 0.45, 0.2);
    bar0.add(makeTorusKnot(2, 5, 0.16, 0.022, 0x007c76, 0));
    const bar1 = new THREE.Group();
    bar1.position.set(0.23, -0.02, -0.04);
    bar1.rotation.set(-0.48, -0.4, -0.25);
    bar1.add(makeTorusKnot(2, 7, 0.17, 0.019, 0xd95525, 0));
    exoticSpin.add(bar0, bar1);
    // Four fixed ochre caps T² × D² around the assembly (Cap 0 top-front carries the animated torus pair)
    const capCoords = [[-0.32, 0.34, 0.14], [0.34, 0.32, -0.10], [-0.34, -0.32, -0.10], [0.32, -0.34, 0.12]];
    capCoords.forEach(([x, y, z], i) => {
      const cap = makeTorus(0.105, 0.026, i === 0 ? 0xe5a928 : 0xcfa44e);
      cap.position.set(x, y, z);
      cap.rotation.set(0.95, 0.35 * (i % 2 ? 1 : -1), 0.25);
      exoticSpin.add(cap);
    });
    // Animated opposite torus pair inside Cap 0 (identical local pair to Standard S⁴)
    const exPair = new THREE.Group();
    exPair.position.set(-0.32, 0.34, 0.14);
    exPair.rotation.set(0.95, -0.35, 0.25);
    const ep1 = makeTorus(0.059, 0.015, 0x007c76); ep1.position.z = -0.028;
    const ep2 = makeTorus(0.059, 0.015, 0xd95525); ep2.position.z =  0.028;
    exPair.add(ep1, ep2);
    exoticSpin.add(exPair);
    exoticGroup.add(exoticSpin);

    stdGroup.visible = false;
    exoticGroup.visible = false;
    root.add(stdGroup, exoticGroup);

    // Toy polynomial plot (t in [0, 1.5], y in [-0.4, 2.3]) highlighting p(t) = t² − t failing at t = 1/2.
    const gx0 = 26, gx1 = 220, gy0 = 14, gy1 = 114;
    const mx = t => gx0 + (t / 1.5) * (gx1 - gx0);
    const my = v => gy0 + ((2.2 - v) / 2.6) * (gy1 - gy0);
    const curve = fn => Array.from({length: 46}, (_, i) => {
      const t = 1.5 * i / 45;
      return (i ? 'L' : 'M') + mx(t).toFixed(1) + ' ' + my(fn(t)).toFixed(1);
    }).join('');

    overlay.innerHTML =
      `<div id="gluing-proof" class="shot">
        <div id="gp-left">
          <strong id="gp-heading"></strong>
          <div class="cut-diagram">
            <div id="box-z"><b>Z</b>Bars and four caps</div>
            <span id="cut-y">Y</span>
            <div id="box-o"><b>O</b>Central piece</div>
          </div>
          <div id="trace-rule"></div>
          <span id="gp-note"></span>
        </div>
        <div id="gp-right">
          <strong>Example · could F₂ equal F₁?</strong>` +
          `<svg viewBox="0 0 236 138" class="polynomial" role="img" aria-label="Toy polynomial graph showing t squared minus t failing at one half">` +
            `<line x1="${gx0}" y1="${my(0).toFixed(1)}" x2="${gx1}" y2="${my(0).toFixed(1)}" stroke="#b8c9c2" stroke-width="1.1"/>` +
            `<path d="${curve(() => 1)}" fill="none" stroke="#6d827c" stroke-width="1.5" opacity="0.5"/>` +
            `<path d="${curve(t => t)}" fill="none" stroke="#006f65" stroke-width="1.8"/>` +
            `<path d="${curve(t => t * t)}" fill="none" stroke="#c8471c" stroke-width="2"/>` +
            // Proposed relation p(t) = t² - t (shown prominently at s >= 84)
            `<g id="fail-rel" style="display:none">` +
              `<path d="${curve(t => t * t - t)}" fill="none" stroke="#7c3aa6" stroke-width="2.2" stroke-dasharray="4 3"/>` +
              `<line x1="${mx(0.5).toFixed(1)}" y1="${my(0).toFixed(1)}" x2="${mx(0.5).toFixed(1)}" y2="${my(-0.25).toFixed(1)}" stroke="#ab401c" stroke-width="2.6"/>` +
              `<circle cx="${mx(0).toFixed(1)}" cy="${my(0).toFixed(1)}" r="3.5" fill="#006f65"/>` +
              `<circle cx="${mx(1).toFixed(1)}" cy="${my(0).toFixed(1)}" r="3.5" fill="#006f65"/>` +
              `<circle cx="${mx(0.5).toFixed(1)}" cy="${my(-0.25).toFixed(1)}" r="4.5" fill="#ab401c" stroke="#fff" stroke-width="1.2"/>` +
              `<text x="${gx1 - 2}" y="${(my(0.18) + 4).toFixed(1)}" text-anchor="end" font-size="10" font-weight="600" fill="#7c3aa6">t² − t</text>` +
            `</g>` +
            `<line id="t-line" x1="${mx(0.5).toFixed(1)}" y1="${gy0}" x2="${mx(0.5).toFixed(1)}" y2="${gy1}" stroke="#173431" stroke-dasharray="3 3" opacity="0.4"/>` +
            `<circle id="t-d1" cx="${mx(0.5).toFixed(1)}" cy="${my(0.5).toFixed(1)}" r="3.6" fill="#006f65" stroke="#fff" stroke-width="1"/>` +
            `<circle id="t-d2" cx="${mx(0.5).toFixed(1)}" cy="${my(0.25).toFixed(1)}" r="3.8" fill="#c8471c" stroke="#fff" stroke-width="1"/>` +
            `<text x="${gx1 + 4}" y="${(my(1) + 3.5).toFixed(1)}" text-anchor="start" font-size="9.5" fill="#6d827c">1</text>` +
            `<text x="${gx1 - 10}" y="${(my(1.5) + 17).toFixed(1)}" text-anchor="end" font-size="10" font-weight="600" fill="#006f65">t</text>` +
            `<text x="${gx1 - 18}" y="${(my(2.05) - 3).toFixed(1)}" text-anchor="end" font-size="10" font-weight="600" fill="#c8471c">t²</text>` +
            `<text x="${gx0}" y="130" text-anchor="middle" font-size="10" fill="#586c68">0</text>` +
            `<text x="${mx(0.5).toFixed(1)}" y="130" text-anchor="middle" font-size="10" fill="#586c68">½</text>` +
            `<text x="${mx(1).toFixed(1)}" y="130" text-anchor="middle" font-size="10" fill="#586c68">1</text>` +
            `<text x="${gx1}" y="130" text-anchor="middle" font-size="10" fill="#586c68">1.5</text>` +
          `</svg>` +
          `<span id="poly-val"></span>
        </div>
      </div>
      <div id="gluing-finale" class="shot">
        <div><strong>Independent surface classes</strong><br>Rational skein lasagna module</div>
        <div id="s4-grid">
          <b id="std-title">Standard S⁴</b><b id="exotic-title">Selected X</b>
          <div id="s4-std-slot"></div><div id="s4-exotic-slot"></div>
          <div id="std-card"><strong>One</strong><br>F₀ spans</div>
          <div id="exotic-card"><strong>Infinitely many</strong><br>F₀, F₁, F₂, …</div>
        </div>
        <span>Selected satellite knots only · Theorem 1.1</span>
      </div>`;

    const find=selector=>overlay.querySelector(selector);
    const proof=find('#gluing-proof'), finaleEl=find('#gluing-finale');
    const left=find('#gp-left'), plot=find('#gp-right'), title=find('#gp-heading');
    const trace=find('#trace-rule'), note=find('#gp-note');
    const tLine=find('#t-line'), tD1=find('#t-d1'), tD2=find('#t-d2');
    const stdSlot=find('#s4-std-slot'), exoticSlot=find('#s4-exotic-slot');
    // Each beat replaces the preceding explanation, so later steps stay offscreen.
    const beats=[
      [0,'The closed sphere X','π₁(X) = 1','Every winding test gives the same answer.'],
      [8,'Cut along Y','X = Z ∪ᵧ O','Keep the selected tori in cap 0 on Z.'],
      [17,'One opposite pair','<span>⊕ &nbsp; tr(G)</span> &nbsp; <em>⊖ &nbsp; tr(G⁻¹)</em>','G records a trip on the cut piece. Reverse the trip to get G⁻¹.'],
      [26,'One factor for each pair','F₁ → t = tr(G) tr(G⁻¹)<br>F₂ → t × t = t²','F₀ has no factors. Its value is 1.'],
      [34,'Special satellite knots','K(p₁), K(p₂)','The choice of primes matters. The variable t belongs to the cut pieces.'],
      [42,'Step 1 · Calculate on Z','1, t, t², …','The first injection keeps these powers independent on the cut side.'],
      [62,'Step 2 · Attach O','X = Z ∪ᵧ O','Track the same classes as the two sides meet.'],
      [71,'Step 2 · After gluing','F₀ ↦ 1 &nbsp; F₁ ↦ t &nbsp; F₂ ↦ t²','The second injection preserves the images of these powers in the comparison space.']
    ];
    return function draw(state,s) {
      const finale=s>=102;
      proof.hidden=finale;
      finaleEl.hidden=!finale;
      stdGroup.visible=exoticGroup.visible=finale;
      if (s<84) {
        left.hidden=false;
        plot.hidden=true;
        const [start,heading,math,reason]=beats.findLast(([time])=>s>=time);
        if(title.textContent!==heading || trace.dataset.beat!==String(start)) {
          title.textContent=heading;
          trace.dataset.beat=start;
          trace.innerHTML=math;
          note.textContent=reason;
        }
        const cut=Film.ramp(s,8,12)-Film.ramp(s,62,69);
        left.style.setProperty('--gap',(cut*9)+'%');
        left.classList.toggle('separated',s>=8 && s<69);
      } else if (!finale) {
        left.hidden=true;
        plot.hidden=false;
        const example=s<86?0:s<89?1:.5;
        const tx=mx(example).toFixed(1);
        tLine.setAttribute('x1',tx); tLine.setAttribute('x2',tx);
        tD1.setAttribute('cx',tx); tD1.setAttribute('cy',my(example));
        tD2.setAttribute('cx',tx); tD2.setAttribute('cy',my(example**2));
        find('#fail-rel').style.display=s>=89?'':'none';
        find('#poly-val').textContent=s<89?`At t = ${example}, t² − t = 0`:
          s<94?'t² − t fails at ½. The difference is −¼.':'Infinitely many roots force the zero polynomial.';
      } else {
        fit(stdGroup,stdSlot,1.48,1.48);
        fit(exoticGroup,exoticSlot,1.48,1.48);
        const elapsed = s - 102;
        const spin = motion.matches ? 0.35 : 0.35 + elapsed * 0.52;
        stdSpin.rotation.set(0.24, spin, 0.06);
        exoticSpin.rotation.set(0.24, spin, 0.06);
        // Gentle synchronized breathing of the smooth 4-ball B⁴ and opposite torus pairs
        const pulse = motion.matches ? 0 : Math.sin(elapsed * 1.4);
        smoothBall.scale.setScalar(1 + 0.045 * pulse);
        stdPair.rotation.z = motion.matches ? 0 : elapsed * 0.6;
        exPair.rotation.z = motion.matches ? 0 : elapsed * 0.6;
      }
    };
  },
  sample(s) {
    return {detail:s<8?'Closed sphere':s<17?'Boundary Y':s<42?'Trace data on Z':s<62?'First injection':
      s<84?'Second injection':s<102?'Illustrative values':'Schematic comparison'};
  }
});
