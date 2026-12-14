// Straight tunnel cutaway (1 then 2 tunnels) followed by a separate knotted exterior block.
// No interpolated self-crossing between straight and knotted models.
Film.register({
  id:'clay', title:'Keep the clay', end:305, kind:'3D knots',
  task:'Show a transverse washer slice. Switch to a knotted block and trace an exterior route with a locator map.',
  cues:[
    [0,'A slice across the straight tunnel gives us the same washer.'],
    [25,'Remove two parallel tubes. Keep the clay and the tunnel walls.'],
    [42,'Here is a different block. Both tunnels now follow one knot.']
  ],
  mount({ root, overlay }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // Helper: wireframe clay bounding block (BufferGeometry, no BoxGeometry needed).
    function wireBox(w, h, d, color) {
      const hw = w / 2, hh = h / 2, hd = d / 2;
      const edges = [
        [-hw,-hh,-hd, hw,-hh,-hd], [hw,-hh,-hd, hw,hh,-hd], [hw,hh,-hd, -hw,hh,-hd], [-hw,hh,-hd, -hw,-hh,-hd],
        [-hw,-hh, hd, hw,-hh, hd], [hw,-hh, hd, hw,hh, hd], [hw,hh, hd, -hw,hh, hd], [-hw,hh, hd, -hw,-hh, hd],
        [-hw,-hh,-hd,-hw,-hh, hd], [hw,-hh,-hd, hw,-hh, hd], [hw,hh,-hd, hw,hh, hd], [-hw,hh,-hd,-hw,hh, hd]
      ];
      const g = new THREE.Group();
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 });
      for (const [x1,y1,z1,x2,y2,z2] of edges) {
        const geom = new THREE.BufferGeometry().setFromPoints([V(x1,y1,z1), V(x2,y2,z2)]);
        g.add(new THREE.Line(geom, mat));
      }
      return g;
    }

    // Helper: flat disk/annulus ribbon in XY at z.
    function diskRing(cx, cy, r0, r1, z, color) {
      const pos = [], idx = [], N = 72;
      for (let i = 0; i < N; i++) {
        const a = 2 * Math.PI * i / N, x = Math.cos(a), y = Math.sin(a);
        pos.push(cx + r0*x, cy + r0*y, z, cx + r1*x, cy + r1*y, z);
        const a0 = 2*i, b = (a0 + 2) % (2*N);
        idx.push(a0, a0+1, b, b, a0+1, b+1);
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geom.setIndex(idx);
      geom.computeVertexNormals();
      return new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ color, roughness: 0.78 }));
    }

    // Helper: straight open tunnel wall along Z.
    function tunnelWall(cx, cy, r, len, color) {
      const pos = [], idx = [], N = 64, z0 = -len / 2, z1 = len / 2;
      for (let i = 0; i < N; i++) {
        const a = 2 * Math.PI * i / N, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        pos.push(x, y, z0, x, y, z1);
        const a0 = 2*i, b = (a0 + 2) % (2*N);
        idx.push(a0, b, a0+1, b, b+1, a0+1);
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geom.setIndex(idx);
      geom.computeVertexNormals();
      return new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ color, roughness: 0.55, side: 2 }));
    }

    // Model A: Straight tunnel cutaway (1 tunnel, then 2 parallel tunnels).
    const straightGroup = new THREE.Group();
    const oneTunnel = new THREE.Group();
    const twoTunnels = new THREE.Group();

    // 1-tunnel clay slice: annulus + straight bored tunnel + orange meridian loop
    oneTunnel.add(
      wireBox(1.5, 1.35, 0.9, 0x3b7a6f),
      diskRing(0, 0, 0.25, 0.62, 0.45, 0x8fd2bc),
      tunnelWall(0, 0, 0.25, 0.9, 0x226861)
    );
    const ringCurve = new THREE.CatmullRomCurve3(
      Array.from({length: 64}, (_, i) => V(0.42 * Math.cos(i * Math.PI / 32), 0.42 * Math.sin(i * Math.PI / 32), 0.47)),
      true
    );
    oneTunnel.add(new THREE.Mesh(new THREE.TubeGeometry(ringCurve, 128, 0.018, 10, true),
      new THREE.MeshStandardMaterial({ color: 0xde451c, roughness: 0.45 })));
    const bead1 = new THREE.Mesh(new THREE.SphereGeometry(0.044, 24, 16),
      new THREE.MeshStandardMaterial({ color: 0xffbb22, roughness: 0.35 }));
    oneTunnel.add(bead1);

    // 2-tunnel clay block: two parallel bored tunnels side by side
    twoTunnels.add(
      wireBox(1.65, 1.3, 0.9, 0x3b7a6f),
      diskRing(-0.36, 0, 0.21, 0.35, 0.45, 0x8fd2bc),
      diskRing( 0.36, 0, 0.21, 0.35, 0.45, 0x8fd2bc),
      tunnelWall(-0.36, 0, 0.21, 0.9, 0x226861),
      tunnelWall( 0.36, 0, 0.21, 0.9, 0x226861)
    );
    const loop2Curve = new THREE.CatmullRomCurve3(
      Array.from({length: 64}, (_, i) => V(-0.36 + 0.30 * Math.cos(i * Math.PI / 32), 0.30 * Math.sin(i * Math.PI / 32), 0.47)),
      true
    );
    twoTunnels.add(new THREE.Mesh(new THREE.TubeGeometry(loop2Curve, 96, 0.016, 10, true),
      new THREE.MeshStandardMaterial({ color: 0xde451c, roughness: 0.45 })));

    straightGroup.add(oneTunnel, twoTunnels);
    straightGroup.rotation.set(0.32, -0.38, 0);

    // Model B: Separately prepared knotted exterior (two parallel trefoil tunnels + exterior route).
    const knotGroup = new THREE.Group();
    knotGroup.add(wireBox(1.8, 1.65, 0.95, 0x3b7a6f));
    const trefoilAt = (t, dr = 0, dz = 0) => {
      const r = 0.46 + 0.22 * Math.cos(3 * t) + dr;
      return V(r * Math.cos(2 * t), r * Math.sin(2 * t), 0.22 * Math.sin(3 * t) + dz);
    };
    const strandA = new THREE.CatmullRomCurve3(Array.from({length: 120}, (_, i) => trefoilAt(2 * Math.PI * i / 120, -0.055, 0)), true);
    const strandB = new THREE.CatmullRomCurve3(Array.from({length: 120}, (_, i) => trefoilAt(2 * Math.PI * i / 120,  0.055, 0)), true);
    const extPath = new THREE.CatmullRomCurve3(Array.from({length: 120}, (_, i) => trefoilAt(2 * Math.PI * i / 120,  0.14,  0.05)), true);
    knotGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(strandA, 180, 0.042, 12, true),
        new THREE.MeshStandardMaterial({ color: 0x1e6c65, roughness: 0.5 })),
      new THREE.Mesh(new THREE.TubeGeometry(strandB, 180, 0.042, 12, true),
        new THREE.MeshStandardMaterial({ color: 0x359184, roughness: 0.5 })),
      new THREE.Mesh(new THREE.TubeGeometry(extPath, 180, 0.015, 10, true),
        new THREE.MeshStandardMaterial({ color: 0xde451c, roughness: 0.45 }))
    );
    const knotBead = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16),
      new THREE.MeshStandardMaterial({ color: 0xffbb22, roughness: 0.35 }));
    knotGroup.add(knotBead);

    root.add(straightGroup, knotGroup);

    // Top-right locator inset showing transverse annulus (straight) or exterior plan (knotted).
    const knotSvgPts = Array.from({length: 90}, (_, i) => {
      const t = 2 * Math.PI * i / 90, r = 20 + 9.5 * Math.cos(3 * t);
      return `${(58 + r * Math.cos(2 * t)).toFixed(1)},${(58 - r * Math.sin(2 * t)).toFixed(1)}`;
    }).join(' ');
    overlay.innerHTML =
      '<div style="position:absolute;top:10px;right:10px;width:clamp(112px,20%,164px);background:rgba(255,255,255,0.93);border:1px solid #cedad4;border-radius:10px;padding:6px;box-shadow:0 2px 8px rgba(23,52,49,0.08)">' +
      '<svg viewBox="0 0 116 108" width="100%" role="img" aria-label="Cross-section and exterior locator" font-family="system-ui,sans-serif">' +
      '<text id="clay-tag" x="58" y="13" text-anchor="middle" font-size="10.5" font-weight="600" fill="#006f65">SECTION · ANNULUS</text>' +
      '<g id="loc-1">' +
        '<circle cx="58" cy="60" r="35" fill="#cdeae0" stroke="#3b8273" stroke-width="1.6"/>' +
        '<circle cx="58" cy="60" r="14" fill="#ffffff" stroke="#226861" stroke-width="1.6"/>' +
        '<circle cx="58" cy="60" r="24" fill="none" stroke="#de451c" stroke-width="2.3"/>' +
        '<circle id="loc-b1" cx="82" cy="60" r="4.2" fill="#ffbb22" stroke="#442908" stroke-width="1.3"/>' +
      '</g>' +
      '<g id="loc-2" style="display:none">' +
        '<rect x="14" y="28" width="88" height="64" rx="10" fill="#cdeae0" stroke="#3b8273" stroke-width="1.6"/>' +
        '<circle cx="40" cy="60" r="13" fill="#ffffff" stroke="#226861" stroke-width="1.6"/>' +
        '<circle cx="76" cy="60" r="13" fill="#ffffff" stroke="#226861" stroke-width="1.6"/>' +
        '<circle cx="40" cy="60" r="20" fill="none" stroke="#de451c" stroke-width="2"/>' +
      '</g>' +
      '<g id="loc-knot" style="display:none">' +
        `<polygon points="${knotSvgPts}" fill="none" stroke="#226861" stroke-width="4.5" stroke-linejoin="round"/>` +
        `<polygon points="${knotSvgPts}" fill="none" stroke="#de451c" stroke-width="1.4" stroke-dasharray="3 3" stroke-linejoin="round"/>` +
        '<circle id="loc-bk" cx="87" cy="58" r="4.2" fill="#ffbb22" stroke="#442908" stroke-width="1.3"/>' +
      '</g>' +
      '</svg></div>';

    const tag = overlay.querySelector('#clay-tag');
    const loc1 = overlay.querySelector('#loc-1');
    const loc2 = overlay.querySelector('#loc-2');
    const locK = overlay.querySelector('#loc-knot');
    const locB1 = overlay.querySelector('#loc-b1');
    const locBK = overlay.querySelector('#loc-bk');

    return function draw(state, s) {
      straightGroup.visible = !state.knotted;
      knotGroup.visible = state.knotted;
      oneTunnel.visible = !state.knotted && state.count === 1;
      twoTunnels.visible = !state.knotted && state.count === 2;

      loc1.style.display = !state.knotted && state.count === 1 ? '' : 'none';
      loc2.style.display = !state.knotted && state.count === 2 ? '' : 'none';
      locK.style.display = state.knotted ? '' : 'none';

      if (!state.knotted) {
        tag.textContent = state.count === 1 ? 'SECTION · ANNULUS' : 'TWO TUNNELS';
        const yaw = -0.38 + 0.55 * Film.ramp(s, 6, 36);
        straightGroup.rotation.set(0.32, yaw, 0);
        const a = 2 * Math.PI * Film.ramp(s, 3, 22);
        bead1.position.set(0.42 * Math.cos(a), 0.42 * Math.sin(a), 0.47);
        locB1.setAttribute('cx', (58 + 24 * Math.cos(a)).toFixed(1));
        locB1.setAttribute('cy', (60 - 24 * Math.sin(a)).toFixed(1));
      } else {
        tag.textContent = 'KNOTTED · H(K)';
        const f = Film.ramp(s, 42, 68);
        knotGroup.rotation.set(0.36, -0.35 + 0.9 * f, 0);
        const pt = extPath.getPointAt(f % 1);
        knotBead.position.copy(pt);
        const t = 2 * Math.PI * f, r = 20 + 9.5 * Math.cos(3 * t) + 5;
        locBK.setAttribute('cx', (58 + r * Math.cos(2 * t)).toFixed(1));
        locBK.setAttribute('cy', (58 - r * Math.sin(2 * t)).toFixed(1));
      }
    };
  },
  sample(s) {
    const knotted = s >= 42;
    return { knotted, count: s < 25 ? 1 : 2, detail: knotted ? 'Knotted block' : 'Straight block' };
  }
});
