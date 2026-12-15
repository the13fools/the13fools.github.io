// Circuit 0 transport and cap attachment: T² survives with an open aperture,
// while the separate boundary-circuit rim S¹ at each torus point fills with D² to form T² × D².
// circuits and transport are loaded from ../model.js.
Film.register({
  id:'seam', title:'Around the boundary', end:470, kind:'4D assembly',
  task:'Highlight each interface, return both basis directions to their start, then fill the circuit at a fixed torus point.',
  cues:[
    [0,'Two knot bars and two fixed bars attach to one central piece.'],
    [14,'Follow the first boundary circuit. Watch both directions on the torus.'],
    [26,'From 06 to 57 we travel through bar 67. Remember this passage as d.'],
    [38,'The seam at 5 takes us from 57 to 05. Watch the two colored directions change.'],
    [50,'Bar 03 takes us home. Call this passage a. Our trip used d followed by a.'],
    [63,'The basis comes back unchanged. The construction specifies how to identify the returning torus.'],
    [70,'Fix the gold point p. Its trip around the circuit traces the separate circle on the right.'],
    [76,'Fill that circle with a disk. Both colored directions on the torus stay in place.'],
    [82,'The blue point q gets a disk too. Do this at every torus point to make the cap T² × D².']
  ],
  mount({ root, camera, overlay }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const tau = 2 * Math.PI;
    const torusPt = (u, v, minor = 0.24, major = 0.50) => {
      const a = major + minor * Math.cos(v);
      return V(a * Math.cos(u), a * Math.sin(u), minor * Math.sin(v));
    };

    // Build 3D torus T² with an ALWAYS-OPEN doughnut hole (no cap disk ever placed in the aperture).
    const torusGroup = new THREE.Group();
    torusGroup.rotation.set(0.86, 0, -0.22);

    const pts = [], idx = [], M = 96, N = 32;
    for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) {
      pts.push(...torusPt(tau * i / M, tau * j / N).toArray());
      const a = i * N + j, b = ((i + 1) % M) * N + j, c = i * N + (j + 1) % N, d = ((i + 1) % M) * N + (j + 1) % N;
      idx.push(a, b, c, c, b, d);
    }
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    tGeo.setIndex(idx);
    tGeo.computeVertexNormals();
    torusGroup.add(new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ color: 0xdbded5, roughness: 0.52 })));

    // Meridian & longitude guide lines on T².
    const gMat = new THREE.LineBasicMaterial({ color: 0x1b3330, transparent: true, opacity: 0.22 });
    for (let k = 0; k < 8; k++) {
      const ring = Array.from({length: 40}, (_, j) => torusPt(tau * k / 8, tau * j / 40, 0.244));
      torusGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring), gMat));
    }
    for (let k = 0; k < 4; k++) {
      const ring = Array.from({length: 72}, (_, i) => torusPt(tau * i / 72, tau * k / 4, 0.244));
      torusGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring), gMat));
    }

    // Marked points p (gold) and q (blue) pinned on the front of T².
    // Both basis curves pass through p at step 0 and return through p at step 4.
    const pLocal = torusPt(1.20, 0.75, 0.262);
    const qLocal = torusPt(2.18, 0.75, 0.262);
    const pointP = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 16),
      new THREE.MeshStandardMaterial({ color: 0xffbb22, roughness: 0.28 }));
    pointP.position.copy(pLocal);
    const pointQ = new THREE.Mesh(new THREE.SphereGeometry(0.056, 24, 16),
      new THREE.MeshStandardMaterial({ color: 0x2d6cdf, roughness: 0.28 }));
    pointQ.position.copy(qLocal);
    pointQ.visible = false;
    torusGroup.add(pointP, pointQ);

    // Pre-build the two basis curves for each of the 5 steps of circuit 0 (zero per-frame allocation).
    const c0 = circuits[0];
    const stepGroups = [];
    for (let st = 0; st <= c0.jumps.length; st++) {
      const [a, b, c, d] = transport(c0, st);
      const g = new THREE.Group();
      const makeCurve = (uW, vW, color) => {
        const at = t => torusPt(uW * t + 1.20, vW * t + 0.75, 0.260);
        const curve = new THREE.CatmullRomCurve3(Array.from({length: 160}, (_, i) => at(tau * i / 160)), true);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.020, 10, true),
          new THREE.MeshStandardMaterial({ color, roughness: 0.35 })));
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.040, 20, 14),
          new THREE.MeshStandardMaterial({ color, roughness: 0.25 }));
        g.add(bead);
        return { bead, at };
      };
      const m1 = makeCurve(a, c, 0x007c76);
      const m2 = makeCurve(b, d, 0xd95525);
      torusGroup.add(g);
      stepGroups.push({ g, movers: [m1, m2] });
    }
    root.add(torusGroup);

    // Circuit 0 interface graph SVG (left panel on desktop).
    const nodes = [[30,54],[158,54],[94,150],[94,24],[158,124],[30,124],[68,76],[120,76]];
    const edgeMarkup = [];
    for (const [ci, poly] of circuits.entries()) {
      for (const key of poly.slots) {
        const [x1, y1] = nodes[key[0]], [x2, y2] = nodes[key[1]];
        const d = key === '23' ? 'M94 150 C212 180 212 -4 94 24' : `M${x1} ${y1}L${x2} ${y2}`;
        edgeMarkup.push(`<path id="edge-${key}" d="${d}" fill="none" stroke="${ci === 0 ? '#007c76' : '#c0ccc6'}" stroke-width="${ci === 0 ? 3 : 1.5}" stroke-linecap="round"/>`);
      }
    }
    const nodeMarkup = nodes.map(([x, y], i) =>
      `<g transform="translate(${x} ${y})"><circle id="node-${i}" r="11" fill="#faf9f5" stroke="#284b45" stroke-width="1.5"/>` +
      (i >= 6 ? '<circle r="8.2" fill="none" stroke="#284b45" stroke-width="1"/>' : '') +
      `<text text-anchor="middle" y="3.8" font-size="10" font-family="ui-monospace,monospace" fill="#173431">${i}</text></g>`
    ).join('');

    // Separate circuit rim S¹ -> D² SVG (right panel).
    // Four interfaces at 12, 3, 6, 9 o'clock around the extra S¹ factor.
    const rimCx = 96, rimCy = 78, rimR = 42;
    const rimSlots = [
      { key: '03', ang: 0,           lx: 96,  ly: 22 },
      { key: '06', ang: Math.PI / 2, lx: 155, ly: 82 },
      { key: '57', ang: Math.PI,     lx: 96,  ly: 141 },
      { key: '05', ang: 3*Math.PI/2, lx: 36,  ly: 82 }
    ];
    const rimStopsMarkup = rimSlots.map(rs => {
      const sx = rimCx + rimR * Math.sin(rs.ang), sy = rimCy - rimR * Math.cos(rs.ang);
      return `<circle id="rim-stop-${rs.key}" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4.5" fill="#ffffff" stroke="#006f65" stroke-width="1.8"/>` +
        `<text id="rim-lbl-${rs.key}" x="${rs.lx}" y="${rs.ly}" text-anchor="middle" font-size="11.5" font-family="ui-monospace,monospace" fill="#586c68">${rs.key}</text>`;
    }).join('');

    overlay.innerHTML =
      '<div id="seam-layout" style="position:absolute;inset:0;display:grid;gap:8px;padding:10px 12px 42px;box-sizing:border-box;font-family:system-ui,sans-serif;color:#173431">' +
        '<div id="seam-left" style="display:flex;flex-direction:column;align-items:center;justify-content:space-between;min-width:0;min-height:0">' +
          '<div style="font-size:12.5px;font-weight:600;color:#006f65;text-align:center">Circuit 0 · 03→06→57→05</div>' +
          `<svg viewBox="0 0 198 168" style="width:100%;max-width:220px;flex:1;min-height:0" role="img" aria-label="Eight-seam circuit 0 graph">${edgeMarkup.join('')}${nodeMarkup}</svg>` +
          '<div id="seam-mat-box" style="width:100%;background:rgba(255,255,255,0.92);border:1px solid #cedad4;border-radius:8px;padding:6px 8px;font-size:11.5px;line-height:1.35">' +
            '<div><b style="color:#006f65">Matrix:</b> <span id="seam-mat" style="font-family:ui-monospace,monospace"></span></div>' +
            '<div style="color:#586c68;font-size:11px">Homology matrix alone ≠ full gluing map</div>' +
          '</div>' +
        '</div>' +
        '<div id="seam-mid" style="display:flex;flex-direction:column;align-items:center;min-width:0;min-height:0">' +
          '<div id="seam-torus-title" style="font-size:12.5px;font-weight:600;color:#006f65;text-align:center">Torus T² · hole stays open</div>' +
          '<div id="torus-slot" style="flex:1;width:100%;min-height:0;position:relative"></div>' +
          '<div id="seam-basis-note" style="font-size:12px;text-align:center;line-height:1.35">' +
            '<span style="color:#007c76;font-weight:600">● <span id="basis-1">(1,0)</span></span> &nbsp; ' +
            '<span style="color:#d95525;font-weight:600">● <span id="basis-2">(0,1)</span></span> &nbsp; ' +
            '<span style="color:#a66c00;font-weight:600">● p</span>' +
            '<span id="legend-q" style="color:#2d6cdf;font-weight:600;display:none"> &nbsp; ● q</span>' +
          '</div>' +
        '</div>' +
        '<div id="seam-right" style="display:flex;flex-direction:column;align-items:center;justify-content:space-between;min-width:0;min-height:0">' +
          '<div id="rim-title" style="font-size:12.5px;font-weight:600;color:#006f65;text-align:center">One trip around the circuit</div>' +
          `<svg id="rim-svg" viewBox="0 0 214 176" style="width:100%;max-width:240px;flex:1;min-height:0" role="img" aria-label="Separate boundary circuit rim S1 filled by disk D2">` +
            // Separate rim circle for p (open white interior before s = 76)
            `<circle id="rim-open" cx="${rimCx}" cy="${rimCy}" r="${rimR}" fill="#ffffff" stroke="#006f65" stroke-width="2.4"/>` +
            // Green filling disk D² for p (shown ONLY when s >= 76)
            `<circle id="rim-disk" cx="${rimCx}" cy="${rimCy}" r="${rimR}" fill="#8fd2bc" stroke="#006f65" stroke-width="2.4" stroke-dasharray="5 4" style="display:none"/>` +
            `<path id="rim-arc" fill="none" stroke="#d99a16" stroke-width="3.2" stroke-linecap="round"/>` +
            rimStopsMarkup +
            `<circle id="rim-p" cx="${rimCx}" cy="${rimCy - rimR}" r="6.0" fill="#ffbb22" stroke="#442908" stroke-width="1.6"/>` +
            `<text id="rim-center" x="${rimCx}" y="${rimCy + 4}" text-anchor="middle" font-size="12" font-weight="600" fill="#586c68">{p} × S¹</text>` +
            // Second point q disk (shown at s >= 82, cleanly separated with zero text overlap)
            `<g id="rim-disk-q" style="display:none">` +
              `<circle cx="174" cy="136" r="27" fill="rgba(45,108,223,0.18)" stroke="#2d6cdf" stroke-width="2" stroke-dasharray="4 3"/>` +
              `<circle cx="174" cy="109" r="5" fill="#2d6cdf" stroke="#ffffff" stroke-width="1.4"/>` +
              `<text x="174" y="140" text-anchor="middle" font-size="11" font-weight="600" fill="#1e4aa8">{q}×D²</text>` +
            `</g>` +
          `</svg>` +
          '<div id="seam-cap" style="font-size:12px;font-weight:600;color:#173431;text-align:center;line-height:1.3"></div>' +
        '</div>' +
        '<div id="seam-compact-bar" style="display:none;grid-column:1/-1;background:rgba(255,255,255,0.92);border:1px solid #cedad4;border-radius:7px;padding:4px 8px;font-size:12px;text-align:center;color:#173431"></div>' +
      '</div>' +
      '<span id="pin-p" style="position:absolute;transform:translate(-50%,-135%);background:#fff8df;color:#442908;border:1.5px solid #c98a10;border-radius:999px;padding:0 5px;font:700 11px/1.4 system-ui,sans-serif">p</span>' +
      '<span id="pin-q" style="position:absolute;transform:translate(-50%,-135%);background:#eaf1ff;color:#1e4aa8;border:1.5px solid #2d6cdf;border-radius:999px;padding:0 5px;font:700 11px/1.4 system-ui,sans-serif;display:none">q</span>';

    const layoutEl = overlay.querySelector('#seam-layout');
    const leftEl = overlay.querySelector('#seam-left');
    const compactBar = overlay.querySelector('#seam-compact-bar');
    const torusSlot = overlay.querySelector('#torus-slot');
    const slotEdges = Object.fromEntries(c0.slots.map(k => [k, overlay.querySelector('#edge-' + k)]));
    const nodeEls = nodes.map((_, i) => overlay.querySelector('#node-' + i));
    const matEl = overlay.querySelector('#seam-mat');
    const basis1El = overlay.querySelector('#basis-1');
    const basis2El = overlay.querySelector('#basis-2');
    const legendQ = overlay.querySelector('#legend-q');
    const rimDisk = overlay.querySelector('#rim-disk');
    const rimDiskQ = overlay.querySelector('#rim-disk-q');
    const rimArc = overlay.querySelector('#rim-arc');
    const rimP = overlay.querySelector('#rim-p');
    const rimCenter = overlay.querySelector('#rim-center');
    const rimStopEls = Object.fromEntries(rimSlots.map(rs => [rs.key, {
      dot: overlay.querySelector('#rim-stop-' + rs.key),
      lbl: overlay.querySelector('#rim-lbl-' + rs.key)
    }]));
    const capEl = overlay.querySelector('#seam-cap');
    const pinP = overlay.querySelector('#pin-p');
    const pinQ = overlay.querySelector('#pin-q');

    return function draw(state, s) {
      const [a, b, c, d] = state.basis;
      const stageRect = overlay.getBoundingClientRect();
      const compact = stageRect.width > 0 && stageRect.width < 580;

      // Responsive layout: 3 columns on wide screens, clean 2-column + bottom strip on phones.
      if (compact) {
        layoutEl.style.gridTemplateColumns = '1fr 1fr';
        layoutEl.style.gridTemplateRows = '1fr auto';
        layoutEl.style.padding = '6px 8px 34px';
        leftEl.style.display = 'none';
        compactBar.style.display = 'block';
        compactBar.textContent = `M = [${a},${b}; ${c},${d}] · Homology matrix ≠ full gluing`;
      } else {
        layoutEl.style.gridTemplateColumns = '1.02fr 1.12fr 1.02fr';
        layoutEl.style.gridTemplateRows = '1fr';
        layoutEl.style.padding = '10px 12px 42px';
        leftEl.style.display = 'flex';
        compactBar.style.display = 'none';
      }

      // Position & scale the 3D torus strictly inside #torus-slot so it never overlaps labels.
      const slotRect = torusSlot.getBoundingClientRect();
      if (stageRect.width > 0 && stageRect.height > 0 && slotRect.width > 0 && slotRect.height > 0) {
        const nx = ((slotRect.left + slotRect.width / 2) - stageRect.left) / stageRect.width * 2 - 1;
        const ny = 1 - ((slotRect.top + slotRect.height / 2) - stageRect.top) / stageRect.height * 2;
        const worldW = (slotRect.width / stageRect.width) * 2 * camera.right;
        const worldH = (slotRect.height / stageRect.height) * 2 * camera.top;
        const fit = Math.max(0.24, Math.min(worldW / 1.72, worldH / 1.58));
        torusGroup.position.set(nx * camera.right, ny * camera.top, 0);
        torusGroup.scale.setScalar(fit);
      }

      // Update left circuit graph & matrix readout.
      for (const [k, el] of Object.entries(slotEdges)) {
        const active = k === state.slot;
        el.setAttribute('stroke', active ? '#d95525' : '#007c76');
        el.setAttribute('stroke-width', active ? '4.8' : '2.8');
      }
      nodeEls.forEach((el, i) => {
        const on = state.slot.includes(String(i));
        el.setAttribute('fill', on ? '#feebde' : '#faf9f5');
        el.setAttribute('stroke', on ? '#d95525' : '#284b45');
      });
      matEl.textContent = `[${a}, ${b}; ${c}, ${d}]`;
      basis1El.textContent = `(${a},${c})`;
      basis2El.textContent = `(${b},${d})`;

      // Show only the active step's pre-built basis curves on T².
      stepGroups.forEach((sg, idx) => {
        sg.g.visible = idx === state.step;
        if (sg.g.visible) {
          const t = tau * (s / 8);
          for (const { bead, at } of sg.movers) bead.position.copy(at(t));
        }
      });

      // Separate boundary-circuit rim: p travels around S¹ during s in [14, 62];
      // at s >= 76 the separate rim fills with D²; at s >= 82 a second point q gets its own disk.
      const trip = state.step >= 4 ? 1 : (state.step + Film.ramp(s,14+12*state.step,26+12*state.step))/4;
      const ang = tau * trip;
      const px = rimCx + rimR * Math.sin(ang), py = rimCy - rimR * Math.cos(ang);
      rimP.setAttribute('cx', px.toFixed(1));
      rimP.setAttribute('cy', py.toFixed(1));
      if (trip > 0.002 && trip < 0.998) {
        const large = trip > 0.5 ? 1 : 0;
        rimArc.setAttribute('d', `M${rimCx} ${rimCy - rimR}A${rimR} ${rimR} 0 ${large} 1 ${px.toFixed(1)} ${py.toFixed(1)}`);
      } else {
        rimArc.setAttribute('d', '');
      }
      for (const [k, els] of Object.entries(rimStopEls)) {
        const active = k === state.slot;
        els.dot.setAttribute('fill', active ? '#d95525' : '#ffffff');
        els.dot.setAttribute('stroke', active ? '#d95525' : '#006f65');
        els.lbl.setAttribute('fill', active ? '#d95525' : '#586c68');
        els.lbl.setAttribute('font-weight', active ? '700' : '400');
      }

      const filled = s >= 76;
      const showSecond = s >= 82;
      rimDisk.style.display = filled ? '' : 'none';
      rimDiskQ.style.display = showSecond ? '' : 'none';
      pointQ.visible = showSecond;
      legendQ.style.display = showSecond ? '' : 'none';
      rimCenter.textContent = filled ? '{p} × D²' : '{p} × S¹';
      rimCenter.setAttribute('fill', filled ? '#173431' : '#586c68');

      capEl.textContent = showSecond
        ? 'Every point on T² gets a disk → T² × D²'
        : filled
          ? 'Rim filled by D² · torus T² stays open'
          : state.step === 4
            ? 'Basis returned to I · rim still open'
            : `Interface ${state.slot} · step ${state.step} of 4`;

      // Project pinned 3D points p and q to screen coordinates for crisp labels on T².
      torusGroup.updateMatrixWorld(true);
      const placePin = (el, localPt, visible) => {
        el.style.display = visible ? '' : 'none';
        if (!visible) return;
        const wp = localPt.clone().applyMatrix4(torusGroup.matrixWorld).project(camera);
        el.style.left = (50 + 50 * wp.x) + '%';
        el.style.top = (50 - 50 * wp.y) + '%';
      };
      placePin(pinP, pLocal, true);
      placePin(pinQ, qLocal, showSecond);
    };
  },
  sample(s) {
    const circuit = circuits[0];
    const step = Film.clamp(Math.floor((s-14)/12),0,circuit.jumps.length);
    const slot = step ? circuit.jumps[step-1][3] : circuit.slots[0];
    return {step,slot,basis:transport(circuit,step),detail:`Circuit 0 · interface ${slot} · step ${step}`};
  }
});
