// Final chapter: cut-piece trace variable t, two theorem comparison steps,
// failing polynomial relation t² − t at t = 1/2, and the side-by-side animated 4-spheres finale (s >= 102).
Film.register({
  id:'gluing', title:'What survives?', end:720, kind:'Theorem',
  task:'Cut along Y. Keep the caps on Z. Distinguish the two injection theorems from the elementary polynomial step.',
  cues:[
    [0,'Every loop contracts. Where can a variable still live?'],
    [17,'On the cut pieces, the selected knot data allow a varying squared trace t.'],
    [42,'The first theorem keeps the powers of t independent on the bars and caps.'],
    [62,'The second protects their images when the central piece is attached.'],
    [84,'A relation among the surfaces would give a polynomial vanishing for varying t. All its coefficients must vanish.'],
    [102,'One independent class versus infinitely many. A diffeomorphism would have to preserve that dimension.']
  ],
  mount({ root, camera, overlay, motion }) {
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
    bar0.add(makeTorusKnot(2, 5, 0.16, 0.022, 0x007c76, 0),
             makeTorusKnot(2, 5, 0.16, 0.017, 0x2f9b8f, 0.55));
    const bar1 = new THREE.Group();
    bar1.position.set(0.23, -0.02, -0.04);
    bar1.rotation.set(-0.48, -0.4, -0.25);
    bar1.add(makeTorusKnot(2, 7, 0.17, 0.019, 0xd95525, 0),
             makeTorusKnot(2, 7, 0.17, 0.015, 0xe87b4f, 0.48));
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
    const ep1 = makeTorus(0.08, 0.020, 0x007c76); ep1.position.z = -0.028;
    const ep2 = makeTorus(0.08, 0.020, 0xd95525); ep2.position.z =  0.028;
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
      // Phase 1–5 (s < 102): Responsive HTML proof walkthrough with readable typography
      '<div id="gluing-proof" style="position:absolute;inset:0;display:grid;gap:8px;padding:10px 12px 42px;box-sizing:border-box;font-family:system-ui,sans-serif;color:#173431">' +
        '<div id="gp-left" style="display:flex;flex-direction:column;gap:7px;min-width:0;justify-content:center">' +
          '<div style="font-size:13px;font-weight:700;color:#006f65">Cut along Y · trace variable lives on Z</div>' +
          '<div id="gp-warn" style="font-size:12px;color:#ab401c;line-height:1.3">π₁(X) = 1 kills global winding. Parameter t belongs to cut pieces Z, not a global compass on X.</div>' +
          '<div style="display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center">' +
            '<div id="box-z" style="background:#fff;border:1.6px solid #006f65;border-radius:9px;padding:7px 8px;text-align:center">' +
              '<div style="font-size:12.5px;font-weight:700">Cut side Z</div>' +
              '<div style="font-size:11.5px;color:#586c68">bars + 4 caps</div>' +
              '<div id="trace-rule" style="font:11.5px ui-monospace,monospace;color:#006f65;margin-top:3px">1 pair → t = tr(G)tr(G⁻¹)<br>2 pairs → t²</div>' +
            '</div>' +
            '<div id="cut-y" style="font-size:12px;font-weight:700;color:#ab401c;border-left:2px dashed #ab401c;padding-left:4px">Y</div>' +
            '<div id="box-o" style="background:#f3f7f4;border:1.6px solid #8aa89f;border-radius:9px;padding:7px 8px;text-align:center">' +
              '<div style="font-size:12.5px;font-weight:700">Central piece O</div>' +
              '<div style="font-size:11.5px;color:#586c68">attaches across Y</div>' +
              '<div style="font:11.5px ui-monospace,monospace;color:#586c68;margin-top:3px">X = Z ∪_Y O</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">' +
            '<div id="step-1" style="background:#f2f6f3;border:1.5px solid #cedad4;border-radius:8px;padding:6px 8px">' +
              '<div style="font-size:12px;font-weight:700">Step 1 · Cut pieces Z</div>' +
              '<div style="font-size:11.5px;color:#586c68">Powers 1, t, t², … stay independent on Z (preprint §1, §4).</div>' +
            '</div>' +
            '<div id="step-2" style="background:#f2f6f3;border:1.5px solid #cedad4;border-radius:8px;padding:6px 8px">' +
              '<div style="font-size:12px;font-weight:700">Step 2 · Glue O along Y</div>' +
              '<div style="font-size:11.5px;color:#586c68">Gluing injectivity preserves independence in X (X-head).</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div id="gp-right" style="display:flex;flex-direction:column;gap:6px;min-width:0;justify-content:center;align-items:center">' +
          '<div id="poly-head" style="font-size:13px;font-weight:700;color:#006f65;text-align:center">Toy polynomial check on cut data</div>' +
          `<svg viewBox="0 0 236 138" style="width:100%;max-width:300px;background:#fff;border:1px solid #cedad4;border-radius:9px" role="img" aria-label="Toy polynomial graph showing t squared minus t failing at one half">` +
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
              `<text x="${(mx(0.5) + 10).toFixed(1)}" y="${(my(-0.25) + 12).toFixed(1)}" font-size="10.5" font-weight="600" fill="#ab401c" stroke="#ffffff" stroke-width="3" paint-order="stroke">t=½: −¼ ≠ 0</text>` +
            `</g>` +
            `<line id="t-line" x1="${mx(0.5).toFixed(1)}" y1="${gy0}" x2="${mx(0.5).toFixed(1)}" y2="${gy1}" stroke="#173431" stroke-dasharray="3 3" opacity="0.4"/>` +
            `<circle id="t-d1" cx="${mx(0.5).toFixed(1)}" cy="${my(0.5).toFixed(1)}" r="3.6" fill="#006f65" stroke="#fff" stroke-width="1"/>` +
            `<circle id="t-d2" cx="${mx(0.5).toFixed(1)}" cy="${my(0.25).toFixed(1)}" r="3.8" fill="#c8471c" stroke="#fff" stroke-width="1"/>` +
            `<text x="${gx1 - 4}" y="${(my(1.5) - 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#006f65">t</text>` +
            `<text x="${gx1 - 4}" y="${(my(2.05) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#c8471c">t²</text>` +
            `<text x="${gx0}" y="130" text-anchor="middle" font-size="10" fill="#586c68">0</text>` +
            `<text x="${mx(0.5).toFixed(1)}" y="130" text-anchor="middle" font-size="10" fill="#586c68">½</text>` +
            `<text x="${mx(1).toFixed(1)}" y="130" text-anchor="middle" font-size="10" fill="#586c68">1</text>` +
            `<text x="${gx1}" y="130" text-anchor="middle" font-size="10" fill="#586c68">1.5</text>` +
          `</svg>` +
          '<div id="poly-val" style="font:12px ui-monospace,monospace;color:#173431;text-align:center"></div>' +
        '</div>' +
      '</div>' +

      // Phase 6 (s >= 102): Side-by-side animated 4-spheres finale!
      '<div id="gluing-finale" style="position:absolute;inset:0;display:none;flex-direction:column;gap:6px;padding:8px 12px 40px;box-sizing:border-box;font-family:system-ui,sans-serif;color:#173431">' +
        '<div style="text-align:center;line-height:1.25">' +
          '<div style="font-size:13.5px;font-weight:700;color:#006f65">Independent surface classes · rational skein lasagna module</div>' +
          '<div style="font-size:11.5px;color:#586c68">Both are topological 4-spheres (dim 4) · schematic 3D assemblies side by side</div>' +
        '</div>' +
        '<div id="s4-grid" style="flex:1;min-height:0;display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:stretch">' +
          '<div style="display:flex;flex-direction:column;min-width:0;min-height:0">' +
            '<div id="std-title" style="font-size:13px;font-weight:700;color:#173431;text-align:center">Standard S⁴</div>' +
            '<div id="s4-std-slot" style="flex:1;min-height:0"></div>' +
            '<div id="std-card" style="background:rgba(255,255,255,0.92);border:1.5px solid #cedad4;border-radius:8px;padding:6px 8px;text-align:center;font-size:12px;line-height:1.3">' +
              '<b style="color:#173431">One</b> independent class · smooth B⁴ collapses Fⱼ → c·F₀' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-family:ui-monospace,monospace;font-size:12px">' +
            '<span style="background:#e7f4ef;color:#006f65;padding:3px 7px;border-radius:999px;font-weight:700">≈ top</span>' +
            '<span style="background:#feebde;color:#ab401c;padding:3px 7px;border-radius:999px;font-weight:700">≇ diff</span>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;min-width:0;min-height:0">' +
            '<div id="exotic-title" style="font-size:13px;font-weight:700;color:#006f65;text-align:center">Selected X(K(p₁), K(p₂))</div>' +
            '<div id="s4-exotic-slot" style="flex:1;min-height:0"></div>' +
            '<div id="exotic-card" style="background:rgba(255,255,255,0.92);border:1.5px solid #006f65;border-radius:8px;padding:6px 8px;text-align:center;font-size:12px;line-height:1.3">' +
              '<b style="color:#ab401c">Infinitely many</b> classes · 1, t, t², … survive (Thm 1.1)' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const proofEl = overlay.querySelector('#gluing-proof');
    const finaleEl = overlay.querySelector('#gluing-finale');
    const boxZ = overlay.querySelector('#box-z');
    const boxO = overlay.querySelector('#box-o');
    const cutY = overlay.querySelector('#cut-y');
    const step1 = overlay.querySelector('#step-1');
    const step2 = overlay.querySelector('#step-2');
    const failRel = overlay.querySelector('#fail-rel');
    const tLine = overlay.querySelector('#t-line');
    const tD1 = overlay.querySelector('#t-d1');
    const tD2 = overlay.querySelector('#t-d2');
    const polyVal = overlay.querySelector('#poly-val');
    const stdSlot = overlay.querySelector('#s4-std-slot');
    const exoticSlot = overlay.querySelector('#s4-exotic-slot');

    function fitGroup(group, slot, stageRect) {
      const r = slot.getBoundingClientRect();
      if (!stageRect.width || !stageRect.height || !r.width || !r.height) return;
      const nx = ((r.left + r.width / 2) - stageRect.left) / stageRect.width * 2 - 1;
      const ny = 1 - ((r.top + r.height / 2) - stageRect.top) / stageRect.height * 2;
      const ww = (r.width / stageRect.width) * 2 * camera.right;
      const wh = (r.height / stageRect.height) * 2 * camera.top;
      const scale = Math.max(0.25, Math.min(ww / 1.48, wh / 1.48));
      group.position.set(nx * camera.right, ny * camera.top, 0);
      group.scale.setScalar(scale);
    }

    return function draw(state, s) {
      const stageRect = overlay.getBoundingClientRect();
      const compact = stageRect.width > 0 && stageRect.width < 600;
      const finale = s >= 102;

      proofEl.style.display = finale ? 'none' : 'grid';
      finaleEl.style.display = finale ? 'flex' : 'none';
      stdGroup.visible = finale;
      exoticGroup.visible = finale;

      if (!finale) {
        proofEl.style.gridTemplateColumns = compact ? '1fr' : '1.18fr 1fr';
        proofEl.style.padding = compact ? '6px 8px 34px' : '10px 12px 42px';
        const hasCut = s >= 17, has1 = s >= 42, has2 = s >= 62, hasPoly = s >= 84;
        boxZ.style.background = hasCut ? '#e7f4ef' : '#ffffff';
        boxO.style.background = has2 ? '#e7f4ef' : '#f3f7f4';
        boxO.style.borderColor = has2 ? '#006f65' : '#8aa89f';
        cutY.style.opacity = has2 ? '0.35' : '1';
        step1.style.opacity = has1 ? '1' : '0.38';
        step1.style.borderColor = has1 ? '#006f65' : '#cedad4';
        step1.style.background = has1 ? '#e7f4ef' : '#f2f6f3';
        step2.style.opacity = has2 ? '1' : '0.38';
        step2.style.borderColor = has2 ? '#006f65' : '#cedad4';
        step2.style.background = has2 ? '#e7f4ef' : '#f2f6f3';

        failRel.style.display = hasPoly ? '' : 'none';
        const t = hasPoly ? 0.5 : (hasCut ? 0.2 + 1.15 * Film.ramp(s, 17, 82) : 0);
        const tx = mx(t).toFixed(1);
        tLine.setAttribute('x1', tx); tLine.setAttribute('x2', tx);
        tD1.setAttribute('cx', tx); tD1.setAttribute('cy', my(t).toFixed(1));
        tD2.setAttribute('cx', tx); tD2.setAttribute('cy', my(t * t).toFixed(1));
        polyVal.textContent = hasPoly
          ? 't² − t = 0 at 0, 1 — fails at ½ (−¼ ≠ 0) ⇒ all cₖ = 0'
          : hasCut ? `t = ${t.toFixed(2)}  ·  1, ${t.toFixed(2)}, ${(t * t).toFixed(2)}`
          : 'Every global loop contracts (π₁ = 1)';
      } else {
        fitGroup(stdGroup, stdSlot, stageRect);
        fitGroup(exoticGroup, exoticSlot, stageRect);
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
    return {detail:s<17?'No global winding':s<42?'Cut data · 1, t, t², …':s<62?'Theorem A · Z':
      s<84?'Theorem B · attach O':s<102?'Polynomial argument':'Standard S⁴ and selected examples'};
  }
});
