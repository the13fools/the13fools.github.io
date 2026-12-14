// Outside 3D view + inside-tunnel perspective lap (s in [16, 32]) with top-down locator inset.
// Keeps the path strictly inside the green washer material and stays in outside view for reduced motion.
Film.register({
  id: 'height', title: 'Add height', end: 130, kind: '3D model',
  cues: [
    [0, 'Thicken the sheet. The tunnel now extends all the way through.'],
    [12, 'The gold point travels once around the tunnel.'],
    [34, 'Flatten every point straight down. The loop still goes around the hole.'],
    [47, 'Restore the height. Now plug the entire tunnel.'],
    [60, 'With the plug in place, the same loop can contract.'],
    [69, 'How could we measure what changed?']
  ],
  controls: [...Washer.controls, {key:'height', label:'Height', min:0, max:0.6, step:0.01}],
  mount(ctx) {
    const draw3d = Washer.mount(ctx);
    // Make washer walls double-sided so inner tunnel and outer rim are visible from inside.
    ctx.root.traverse(o => {
      if (o.material) for (const m of [].concat(o.material)) m.side = 2;
    });

    // Interior corridor geometry (bottom floor, ceiling tint, radial ribs, eye-level thread & bead).
    const interior = new THREE.Group();
    function makeRing(r0, z0, r1, z1, color) {
      const pos = [], idx = [], N = 128;
      for (let i = 0; i < N; i++) {
        const a = 2 * Math.PI * i / N, x = Math.cos(a), y = Math.sin(a);
        pos.push(r0 * x, r0 * y, z0, r1 * x, r1 * y, z1);
        const a0 = 2 * i, b = (a0 + 2) % (2 * N);
        idx.push(a0, a0 + 1, b, b, a0 + 1, b + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.78, side: 2 }));
    }
    const floor = makeRing(Washer.inner, 0, Washer.outer, 0, 0x5ea998);
    const innerWall = makeRing(Washer.inner + 0.002, -1, Washer.inner + 0.002, 0, 0x1e5c55);
    const outerWall = makeRing(Washer.outer - 0.002, -1, Washer.outer - 0.002, 0, 0x4b9987);
    const ceiling = makeRing(Washer.inner, -0.003, Washer.outer, -0.003, 0x82cbb7);
    interior.add(floor, innerWall, outerWall, ceiling);

    // Subtle radial corridor ribs on floor and ceiling so motion along the tunnel is unmistakable.
    const ribMat = new THREE.LineBasicMaterial({ color: 0x1a564f, transparent: true, opacity: 0.35 });
    const floorRibs = new THREE.Group(), ceilRibs = new THREE.Group();
    for (let k = 0; k < 24; k++) {
      const a = 2 * Math.PI * k / 24, x = Math.cos(a), y = Math.sin(a);
      floorRibs.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(
        [new THREE.Vector3(Washer.inner * x, Washer.inner * y, 0.003),
         new THREE.Vector3(Washer.outer * x, Washer.outer * y, 0.003)]), ribMat));
      ceilRibs.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(
        [new THREE.Vector3(Washer.inner * x, Washer.inner * y, -0.005),
         new THREE.Vector3(Washer.outer * x, Washer.outer * y, -0.005)]), ribMat));
    }
    interior.add(floorRibs, ceilRibs);

    const midCurve = new THREE.CatmullRomCurve3(Array.from({length: 64}, (_, i) => {
      const a = i * Math.PI / 32;
      return new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    }), true);
    const midThread = new THREE.Mesh(new THREE.TubeGeometry(midCurve, 160, 0.014, 10, true),
      new THREE.MeshStandardMaterial({ color: 0xe6481c, roughness: 0.4 }));
    const midBead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 24, 16),
      new THREE.MeshStandardMaterial({ color: 0xffc226, roughness: 0.3 }));
    interior.add(midThread, midBead);
    ctx.root.add(interior);
    // Keep reference to Washer's top-face thread & bead so we hide duplicates during inside view.
    const outerThread = ctx.root.children[1], outerBead = ctx.root.children[2];

    const R = 36, cx = 48, cy = 54, innerR = +(R * Washer.inner).toFixed(2);
    ctx.overlay.innerHTML =
      '<div style="position:absolute;top:10px;right:10px;width:clamp(112px,19%,160px);background:rgba(255,255,255,0.93);border:1px solid #cedad4;border-radius:10px;padding:6px 6px 4px;box-shadow:0 2px 8px rgba(23,52,49,0.08)">' +
      '<svg viewBox="0 0 116 104" width="100%" role="img" aria-label="Top-down locator inset" font-family="system-ui,sans-serif">' +
      '<text id="loc-title" x="48" y="12" text-anchor="middle" font-size="10.5" font-weight="600" fill="#006f65">TOP VIEW</text>' +
      `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#cdeae0" stroke="#3b8273" stroke-width="1.6"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#ffffff" stroke="#2b6e61" stroke-width="1.5"/>` +
      `<circle id="loc-plug" cx="${cx}" cy="${cy}" r="${innerR}" fill="#8fd2bc" stroke="#2b6e61" stroke-width="1.5" stroke-dasharray="3 3"/>` +
      '<path id="loc-cone" fill="rgba(0,111,101,0.22)" stroke="#006f65" stroke-width="1" style="display:none"/>' +
      `<circle id="loc-loop" cx="${cx}" cy="${cy}" r="${+(R * 0.8).toFixed(2)}" fill="none" stroke="#d4451b" stroke-width="2.6"/>` +
      `<circle id="loc-mark" cx="${cx + R * 0.8}" cy="${cy}" r="4.5" fill="#ffbb22" stroke="#442908" stroke-width="1.4"/>` +
      '<text x="102" y="12" text-anchor="middle" font-size="10" font-weight="600" fill="#586c68">h</text>' +
      '<rect x="97" y="20" width="10" height="68" rx="4" fill="#edf2ee" stroke="#cedad4" stroke-width="1"/>' +
      '<rect id="loc-hbar" x="97" y="88" width="10" height="0" rx="4" fill="#379685"/>' +
      '</svg></div>';
    const titleEl = ctx.overlay.querySelector('#loc-title');
    const plug = ctx.overlay.querySelector('#loc-plug');
    const cone = ctx.overlay.querySelector('#loc-cone');
    const loop = ctx.overlay.querySelector('#loc-loop');
    const mark = ctx.overlay.querySelector('#loc-mark');
    const hbar = ctx.overlay.querySelector('#loc-hbar');
    const xAxis = new THREE.Vector3(1, 0, 0);

    return function draw(state, s) {
      draw3d(state, s);
      const inside = !ctx.motion.matches && s >= 16 && s <= 32 && state.height >= 0.12 && !state.filled;
      interior.visible = inside;
      if (inside) {
        outerThread.visible = false;
        outerBead.visible = false;
        const zMid = -state.height * 0.56;
        const zCam = -state.height * 0.34;
        floor.position.z = -state.height;
        floorRibs.position.z = -state.height;
        innerWall.scale.z = state.height;
        outerWall.scale.z = state.height;
        midThread.scale.setScalar(state.radius);
        midThread.position.z = zMid;
        midBead.position.set(state.radius * Math.cos(state.turn), state.radius * Math.sin(state.turn), zMid);

        // Place camera strictly inside the green washer corridor, slightly outside & above the thread.
        const rCam = Film.clamp(state.radius + 0.11, Washer.inner + 0.18, Washer.outer - 0.09);
        const camA = state.turn - 0.68;
        const lookA = state.turn + 0.28;
        const toWorld = (lx, ly, lz) => {
          const v = new THREE.Vector3(lx, ly, lz).applyAxisAngle(xAxis, -state.tilt);
          v.y += state.height * Math.sin(state.tilt) / 2;
          return v;
        };
        const camPos = toWorld(rCam * Math.cos(camA), rCam * Math.sin(camA), zCam);
        const lookPos = toWorld((state.radius * 0.94) * Math.cos(lookA), (state.radius * 0.94) * Math.sin(lookA), zMid);
        const up = new THREE.Vector3(0, 0, 1).applyAxisAngle(xAxis, -state.tilt);
        ctx.setPerspective(56, 0.03, 12);
        ctx.camera.up.copy(up);
        ctx.camera.position.copy(camPos);
        ctx.camera.lookAt(lookPos);

        // Draw viewing cone in top-right locator.
        const cpx = cx + R * rCam * Math.cos(camA), cpy = cy - R * rCam * Math.sin(camA);
        const aimA = Math.atan2(state.radius * Math.sin(lookA) - rCam * Math.sin(camA),
                                state.radius * Math.cos(lookA) - rCam * Math.cos(camA));
        const len = 18;
        const x1 = cpx + len * Math.cos(aimA - 0.42), y1 = cpy - len * Math.sin(aimA - 0.42);
        const x2 = cpx + len * Math.cos(aimA + 0.42), y2 = cpy - len * Math.sin(aimA + 0.42);
        cone.setAttribute('d', `M${cpx.toFixed(1)} ${cpy.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}Z`);
        cone.style.display = '';
        titleEl.textContent = 'INSIDE VIEW';
      } else {
        outerBead.visible = true;
        ctx.setOrtho();
        cone.style.display = 'none';
        titleEl.textContent = 'TOP VIEW';
      }

      const rPx = R * state.radius;
      const mx = cx + rPx * Math.cos(state.turn);
      const my = cy - rPx * Math.sin(state.turn);
      plug.style.display = state.filled ? '' : 'none';
      loop.style.display = state.radius > 0.002 ? '' : 'none';
      loop.setAttribute('r', rPx.toFixed(2));
      mark.setAttribute('cx', mx.toFixed(2));
      mark.setAttribute('cy', my.toFixed(2));
      const hFrac = Film.clamp(state.height / 0.6, 0, 1);
      const barH = 68 * hFrac;
      hbar.setAttribute('y', (88 - barH).toFixed(1));
      hbar.setAttribute('height', barH.toFixed(1));
    };
  },
  sample(s, edits) {
    const rise = Film.ramp(s,0,10) - Film.ramp(s,34,43) + Film.ramp(s,47,54);
    return Washer.sample({
      pull: 0.385*Film.ramp(s,24,32) + 0.615*Film.ramp(s,60,69),
      filled: s >= 56, height: 0.48*rise, tilt: 0.94*Film.ramp(s,0,10),
      turn: 2*Math.PI*Film.ramp(s,12,34)
    }, edits);
  }
});
