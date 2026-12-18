// Interactive 3D schematics for three complementary pictures of exotic 4-sphere obstructions:
// 1. Surface permissions (global equator membrane refusing to flatten + closed torus pairs F_j)
// 2. The cork (contractible patch with smooth boundary involution resisting interior smoothing)
// 3. The 2+2=4 traffic jam (Whitney disk self-intersection, Casson loops, S² × S² stabilization)
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = sel => [...document.querySelectorAll(sel)];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const tau = 2 * Math.PI;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x, a, b) => {
    const u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // --- Shared 3D geometry helpers (compatible with khovanov/three.min.js subset) ---
  function makeWireOrb(radius, color = 0x5c847d, opacity = 0.28) {
    const g = new THREE.Group();
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    for (let k = -2; k <= 2; k++) {
      const lat = k * Math.PI / 6, r = radius * Math.cos(lat), y = radius * Math.sin(lat);
      const pts = Array.from({ length: 64 }, (_, i) => V(r * Math.cos(tau * i / 64), y, r * Math.sin(tau * i / 64)));
      g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat));
    }
    for (let k = 0; k < 6; k++) {
      const lon = k * Math.PI / 6;
      const pts = Array.from({ length: 64 }, (_, i) => {
        const a = tau * i / 64;
        return V(radius * Math.cos(a) * Math.cos(lon), radius * Math.sin(a), radius * Math.cos(a) * Math.sin(lon));
      });
      g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat));
    }
    return g;
  }

  function makeTorus(major, minor, color, M = 64, N = 22) {
    const pts = [], idx = [];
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
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.44 }));
  }

  function makeTorusKnot(p, q, major, tubeR, color) {
    const N = 160;
    const pts = Array.from({ length: N }, (_, i) => {
      const t = tau * i / N, r = major + 0.08 * Math.cos(q * t);
      return V(r * Math.cos(p * t), r * Math.sin(p * t), 0.08 * Math.sin(q * t));
    });
    return new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), N, tubeR, 10, true),
      new THREE.MeshStandardMaterial({ color, roughness: 0.42 })
    );
  }

  function makeTubeArc(points, radius, color, opacity = 1) {
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: 0.42, transparent: opacity < 1, opacity, side: 2
    });
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false), 64, radius, 14, false), mat);
  }

  // Reusable WebGL viewport wrapper with drag rotation and fallback
  function createViewport(canvas, onDrag) {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      const alt = document.createElement('div');
      alt.className = 'fallback';
      alt.textContent = 'WebGL unavailable';
      canvas.replaceWith(alt);
      return null;
    }
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
    camera.position.z = 8;
    const sun = new THREE.DirectionalLight(0xfff8eb, 1.85);
    sun.position.set(-2.6, 4.2, 5.2);
    const fill = new THREE.DirectionalLight(0xd7f0ea, 0.65);
    fill.position.set(3.2, -2.5, 2.0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc7e2db, 1.35), sun, fill);
    const root = new THREE.Group();
    scene.add(root);

    let w = 0, h = 0, halfBase = 1.32;
    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      const aspect = w / h;
      const half = Math.max(halfBase, (halfBase + 0.08) / Math.min(1, aspect));
      camera.top = half;
      camera.bottom = -half;
      camera.right = half * aspect;
      camera.left = -half * aspect;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }
    new ResizeObserver(resize).observe(canvas);

    let drag = null;
    canvas.onpointerdown = e => {
      drag = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onlostpointercapture = () => { drag = null; };
    canvas.onpointermove = e => {
      if (!drag) return;
      const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
      drag = [e.clientX, e.clientY];
      onDrag(dx * 0.012, dy * 0.012);
    };
    canvas.ondblclick = () => resetRotation();

    return {
      scene, root, camera,
      setHalf(val) { halfBase = val; resize(); },
      render() {
        if (!w || !h) resize();
        if (w && h) renderer.render(scene, camera);
      },
      clear() {
        const assets = new Set();
        root.traverse(o => {
          if (o.geometry) assets.add(o.geometry);
          if (o.material) for (const m of [].concat(o.material)) assets.add(m);
        });
        for (const a of assets) a.dispose();
        root.clear();
      }
    };
  }

  // --- Shared rotation & playback state ---
  let page;
  let submode;
  let progress = 0.65;
  let playing = false, raf = 0, lastTime = 0;
  let yaw = -0.35, pitch = 0.52;

  function applyDrag(dyaw, dpitch) {
    yaw += dyaw;
    pitch = clamp(pitch + dpitch, -1.25, 1.25);
    renderCurrent();
  }
  function resetRotation() {
    yaw = page === 'whitney' ? -0.42 : -0.35;
    pitch = page === 'whitney' ? 0.44 : 0.52;
    renderCurrent();
  }

  const vpLeft = createViewport($('leftCanvas'), applyDrag);
  const vpRight = createViewport($('rightCanvas'), applyDrag);
  const vpSingle = createViewport($('singleCanvas'), applyDrag);

  // =========================================================================
  // SCENE 1: SURFACE PERMISSIONS (Spanning surfaces + Closed torus pairs)
  // =========================================================================
  function buildEquatorMembrane(root, isExotic) {
    const group = new THREE.Group();
    group.add(makeWireOrb(1.06, 0x4f7d75, 0.28));

    // Shared global equator loop K (gentle 3D spatial loop on the global equator S³)
    const R = 0.78;
    const loopPt = th => V(
      R * Math.cos(th),
      0.08 * Math.sin(3 * th),
      R * Math.sin(th)
    );
    const loopCurve = new THREE.CatmullRomCurve3(Array.from({ length: 120 }, (_, i) => loopPt(tau * i / 120)), true);
    group.add(new THREE.Mesh(
      new THREE.TubeGeometry(loopCurve, 120, 0.028, 12, true),
      new THREE.MeshStandardMaterial({ color: 0xe69f18, roughness: 0.30 })
    ));

    // Parametric radial membrane (NR rings × NT angles) spanning loop K
    const NR = 26, NT = 72;
    const pos = new Float32Array((NR + 1) * (NT + 1) * 3);
    const idx = [];
    for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) {
      const a = i * (NT + 1) + j, b = a + 1, c = a + (NT + 1), d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({
      color: isExotic ? 0x2c8b7f : 0x168d80,
      roughness: 0.45,
      transparent: true,
      opacity: 0.88,
      side: 2
    });
    const membrane = new THREE.Mesh(geo, mat);
    group.add(membrane);

    // Subtle concentric contour rings on the membrane so flattening vs buckling is crystal clear
    const ringLines = [0.35, 0.65].map(frac => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((NT + 1) * 3), 3));
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 }));
      group.add(line);
      return { frac, line };
    });

    // Both sides start from the SAME genus-2 candidate surface (two smooth handles).
    // On standard S⁴, simplifying compresses the handles away into a flat genus-0 disk.
    // On the hypothetical exotic complement, the same handles resist compression and stay genus 2.
    const makeHandle = (angle, xOff, zOff, span, height) => {
      const hg = new THREE.Group();
      const c = Math.cos(angle), s = Math.sin(angle);
      const pts = Array.from({ length: 48 }, (_, i) => {
        const u = i / 47;
        const localX = (u - 0.5) * span;
        const localY = Math.sin(u * Math.PI) * height;
        const localZ = 0.03 * Math.sin(u * Math.PI);
        return V(
          xOff + localX * c - localZ * s,
          localY,
          zOff + localX * s + localZ * c
        );
      });
      const archMat = new THREE.MeshStandardMaterial({
        color: 0x168d80, roughness: 0.40, side: 2
      });
      const arch = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false), 56, 0.064, 14, false),
        archMat
      );
      const collarMat = new THREE.MeshStandardMaterial({ color: 0x0c5b53, roughness: 0.52, side: 2 });
      const f1 = makeTorus(0.080, 0.016, 0x0c5b53, 32, 12);
      f1.material = collarMat;
      f1.rotation.x = Math.PI / 2;
      f1.position.set(pts[0].x, 0.012, pts[0].z);
      const f2 = makeTorus(0.080, 0.016, 0x0c5b53, 32, 12);
      f2.material = collarMat;
      f2.rotation.x = Math.PI / 2;
      f2.position.set(pts[47].x, 0.012, pts[47].z);
      hg.add(arch, f1, f2);
      group.add(hg);
      return { hg, archMat, collarMat };
    };
    const handles = [
      makeHandle(0.28, -0.05, 0.06, 0.62, 0.42),
      makeHandle(1.85, 0.06, -0.05, 0.54, 0.35)
    ];

    root.add(group);
    const teal = mat.color.clone().setHex(0x168d80);
    const tealDark = mat.color.clone().setHex(0x0c5b53);
    const coral = mat.color.clone().setHex(0xc94a22);
    const coralDark = mat.color.clone().setHex(0x7c2a11);
    const warmSage = mat.color.clone().setHex(0x5f8f82);

    return function update(t) {
      // t = 0: both sides start as the same genus-2 candidate surface; t = 1: simplify attempt
      const wave = 1 - smooth(t, 0, 0.80);
      const resist = isExotic ? smooth(t, 0.20, 0.95) : 0;
      const evalY = (rFrac, th) => {
        const edgeY = 0.08 * Math.sin(3 * th) * (rFrac * rFrac);
        const env = (1 - rFrac * rFrac);
        const ripple = wave * 0.16 * env * Math.cos(2 * th + 0.5) * Math.sin(rFrac * Math.PI);
        const dome = wave * 0.08 * env;
        return edgeY + ripple + dome;
      };
      const arr = geo.attributes.position.array;
      let k = 0;
      for (let i = 0; i <= NR; i++) {
        const rFrac = i / NR, r = R * rFrac;
        for (let j = 0; j <= NT; j++) {
          const th = tau * j / NT;
          arr[k++] = r * Math.cos(th);
          arr[k++] = evalY(rFrac, th);
          arr[k++] = r * Math.sin(th);
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();

      for (const { frac, line } of ringLines) {
        const larr = line.geometry.attributes.position.array;
        const r = R * frac;
        let p = 0;
        for (let j = 0; j <= NT; j++) {
          const th = tau * j / NT;
          larr[p++] = r * Math.cos(th);
          larr[p++] = evalY(frac, th) + 0.008;
          larr[p++] = r * Math.sin(th);
        }
        line.geometry.attributes.position.needsUpdate = true;
      }

      if (!isExotic) {
        // Standard S⁴: handle 2 compresses away first, then handle 1, leaving a flat genus-0 disk
        const h2 = 1 - smooth(t, 0.12, 0.52);
        const h1 = 1 - smooth(t, 0.44, 0.86);
        handles[1].hg.visible = h2 > 0.015;
        handles[1].hg.scale.set(0.55 + 0.45 * h2, Math.max(0.01, h2), 0.55 + 0.45 * h2);
        handles[0].hg.visible = h1 > 0.015;
        handles[0].hg.scale.set(0.55 + 0.45 * h1, Math.max(0.01, h1), 0.55 + 0.45 * h1);
        mat.color.copy(teal);
        handles.forEach(h => { h.archMat.color.copy(teal); h.collarMat.color.copy(tealDark); });
      } else {
        // Hypothetical exotic complement: handles resist compression and turn warm coral under tension
        const taut = 1 - 0.10 * Math.sin(resist * Math.PI);
        handles.forEach(h => {
          h.hg.visible = true;
          h.hg.scale.set(1, taut, 1);
          h.archMat.color.copy(teal).lerp(coral, resist);
          h.collarMat.color.copy(tealDark).lerp(coralDark, resist);
        });
        mat.color.copy(teal).lerp(warmSage, 0.65 * resist);
      }
      group.rotation.set(pitch, yaw, 0);
    };
  }

  function buildLasagnaView(root, isExotic) {
    const group = new THREE.Group();
    group.add(makeWireOrb(1.02, 0x4f7d75, 0.34));

    if (!isExotic) {
      const inf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0x153536, roughness: 0.35 }));
      inf.position.set(0, 1.02, 0);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.76, 32, 22),
        new THREE.MeshStandardMaterial({ color: 0x6dc4ad, roughness: 0.35, transparent: true, opacity: 0.25, depthWrite: false }));
      ball.position.set(0, -0.06, 0);
      const stack = new THREE.Group();
      stack.position.set(0, -0.06, 0);
      stack.rotation.x = 1.05;
      const tori = [];
      for (let i = 0; i < 4; i++) {
        const m = makeTorus(0.32, 0.064, i % 2 ? 0xd95525 : 0x007c76);
        m.position.z = (i - 1.5) * 0.14;
        stack.add(m);
        tori.push(m);
      }
      group.add(inf, ball, stack);
      root.add(group);
      return function update(t) {
        // As t grows, the smooth 4-ball encloses the tori and contracts them toward F_0 (a point/scalar)
        const engulf = smooth(t, 0.05, 0.5);
        const collapse = smooth(t, 0.45, 0.96);
        ball.scale.setScalar(0.55 + 0.52 * engulf);
        const s = Math.max(0.06, 1 - 0.92 * collapse);
        stack.scale.setScalar(s);
        group.rotation.set(pitch, yaw, 0);
      };
    } else {
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2ece7, roughness: 0.55 }));
      const b0 = new THREE.Group();
      b0.position.set(-0.36, 0.02, 0.06);
      b0.rotation.set(0.55, 0.45, 0.2);
      b0.add(makeTorusKnot(2, 5, 0.25, 0.032, 0x007c76));
      const b1 = new THREE.Group();
      b1.position.set(0.36, -0.02, -0.06);
      b1.rotation.set(-0.48, -0.4, -0.25);
      b1.add(makeTorusKnot(2, 7, 0.26, 0.028, 0xd95525));
      group.add(core, b0, b1);

      const capCoords = [[-0.50, 0.52, 0.20], [0.52, 0.48, -0.15], [-0.52, -0.48, -0.15], [0.50, -0.52, 0.18]];
      capCoords.forEach(([x, y, z], i) => {
        const cap = makeTorus(0.17, 0.04, i === 0 ? 0xe5a928 : 0xcfa44e);
        cap.position.set(x, y, z);
        cap.rotation.set(0.95, 0.35 * (i % 2 ? 1 : -1), 0.25);
        group.add(cap);
      });
      const pairStack = new THREE.Group();
      pairStack.position.set(-0.50, 0.52, 0.20);
      pairStack.rotation.set(0.95, -0.35, 0.25);
      for (let i = 0; i < 4; i++) {
        const m = makeTorus(0.105, 0.022, i % 2 ? 0xd95525 : 0x007c76);
        m.position.z = (i - 1.5) * 0.055;
        pairStack.add(m);
      }
      group.add(pairStack);
      root.add(group);
      return function update(t) {
        // Tori refuse to collapse; subtle pulse highlights persistence
        const pulse = 1 + 0.12 * smooth(t, 0.3, 0.9);
        pairStack.scale.setScalar(pulse);
        group.rotation.set(pitch, yaw, 0);
      };
    }
  }

  // =========================================================================
  // SCENE 2: THE CORK (Contractible patch + smooth boundary involution)
  // =========================================================================
  function buildCorkScene(root, isTwisted) {
    const group = new THREE.Group();
    // Outer ambient S⁴ shell
    group.add(makeWireOrb(1.06, 0x5c847d, 0.24));

    // Contractible patch W: parametric pillow disk with deformable interior grid
    const NR = 24, NT = 64, R = 0.68;
    const pos = new Float32Array((NR + 1) * (NT + 1) * 3);
    const idx = [];
    for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) {
      const a = i * (NT + 1) + j, b = a + 1, c = a + (NT + 1), d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x6ab4a5, roughness: 0.48, transparent: true, opacity: 0.86, side: 2
    });
    group.add(new THREE.Mesh(geo, mat));

    // Radial meridian spokes drawn on W so the boundary twist vs interior recoil is unmistakable
    const spokes = Array.from({ length: 8 }, (_, sIdx) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((NR + 1) * 3), 3));
      const color = sIdx % 2 === 0 ? 0x0b524c : 0xa63f1c;
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.82 }));
      group.add(line);
      return { baseAngle: tau * sIdx / 8, line };
    });

    // Gold sewing boundary ∂W + 8 paired stitch beads around the rim
    const rim = makeTorus(R, 0.036, 0xe6a11b, 72, 16);
    rim.rotation.x = Math.PI / 2;
    group.add(rim);

    const beadGroup = new THREE.Group();
    const beads = Array.from({ length: 8 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 12),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x007c76 : 0xd95525, roughness: 0.3 }));
      const a = tau * i / 8;
      m.position.set(R * Math.cos(a), 0, R * Math.sin(a));
      beadGroup.add(m);
      return m;
    });
    group.add(beadGroup);

    // Non-extendable interior scar ring (shown on cork side when trying to comb twist inward)
    const scar = makeTorus(0.24, 0.032, 0xc94218, 48, 14);
    scar.rotation.x = Math.PI / 2;
    scar.visible = false;
    group.add(scar);

    root.add(group);
    const sage = mat.color.clone().setHex(0x6ab4a5);
    const tense = mat.color.clone().setHex(0xb86f58);

    return function update(t, combInside) {
      const twistAng = isTwisted ? Math.PI * t : 0; // 0° -> 180° involution on ∂W
      const strain = isTwisted && combInside ? smooth(t, 0.15, 0.95) : 0;

      const evalPt = (u, a0) => {
        // u in [0, 1] from center to boundary ∂W. Smooth dome everywhere—no jagged volcano peak.
        let twist = 0;
        if (isTwisted) {
          twist = combInside
            ? twistAng * smooth(u, 0.28, 0.88)
            : twistAng * Math.pow(u, 2.2);
        }
        const a = a0 + twist;
        const r = R * u;
        const pillow = 0.22 * (1 - u * u);
        return [r * Math.cos(a), pillow, r * Math.sin(a)];
      };

      const arr = geo.attributes.position.array;
      let k = 0;
      for (let i = 0; i <= NR; i++) {
        const u = i / NR;
        for (let j = 0; j <= NT; j++) {
          const [px, py, pz] = evalPt(u, tau * j / NT);
          arr[k++] = px; arr[k++] = py; arr[k++] = pz;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();

      for (const { baseAngle, line } of spokes) {
        const la = line.geometry.attributes.position.array;
        let p = 0;
        for (let i = 0; i <= NR; i++) {
          const [px, py, pz] = evalPt(i / NR, baseAngle);
          la[p++] = px; la[p++] = py + 0.012; la[p++] = pz;
        }
        line.geometry.attributes.position.needsUpdate = true;
      }

      beadGroup.rotation.y = -twistAng;
      if (isTwisted) {
        scar.visible = strain > 0.08;
        const uRing = 0.34;
        scar.scale.setScalar(0.65 + 0.32 * strain);
        scar.position.y = 0.22 * (1 - uRing * uRing) + 0.012;
        mat.color.copy(sage).lerp(tense, 0.42 * strain);
      }
      group.rotation.set(pitch, yaw, 0);
    };
  }

  // =========================================================================
  // SCENE 3: THE 2+2=4 TRAFFIC JAM (Whitney disk, Casson loops, S² × S²)
  // =========================================================================
  function buildWhitneyScene(root) {
    const group = new THREE.Group();
    group.add(makeWireOrb(1.26, 0x5c847d, 0.18));

    // Sheet A: horizontal teal surface
    const NU = 36, NV = 18;
    function makeSheet(color, opacity = 0.88) {
      const pos = new Float32Array((NU + 1) * (NV + 1) * 3);
      const idx = [];
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
        const a = i * (NV + 1) + j, b = a + 1, c = a + (NV + 1), d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
        color, roughness: 0.45, transparent: opacity < 1, opacity, side: 2
      }));
      group.add(m);
      return g;
    }
    const geoA = makeSheet(0x168d80, 0.86);
    const geoB = makeSheet(0xd45628, 0.86);

    // Opposite-sign intersection markers (+ and -)
    const dotPlus = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 14),
      new THREE.MeshStandardMaterial({ color: 0xffc024, roughness: 0.25 }));
    const dotMinus = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 14),
      new THREE.MeshStandardMaterial({ color: 0xffc024, roughness: 0.25 }));
    group.add(dotPlus, dotMinus);

    // Translucent amber Whitney guiding disk D between + and -
    const diskPos = new Float32Array(25 * 13 * 3), diskIdx = [];
    for (let i = 0; i < 24; i++) for (let j = 0; j < 12; j++) {
      const a = i * 13 + j, b = a + 1, c = a + 13, d = c + 1;
      diskIdx.push(a, c, b, b, c, d);
    }
    const diskGeo = new THREE.BufferGeometry();
    diskGeo.setAttribute('position', new THREE.Float32BufferAttribute(diskPos, 3));
    diskGeo.setIndex(diskIdx);
    const diskMesh = new THREE.Mesh(diskGeo, new THREE.MeshStandardMaterial({
      color: 0xf0ad24, roughness: 0.38, transparent: true, opacity: 0.48, side: 2, depthWrite: false
    }));
    group.add(diskMesh);

    // Clean self-intersection collar sitting right on the guiding disk + one attached secondary loop
    const jamGroup = new THREE.Group();
    const jamDot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 14),
      new THREE.MeshStandardMaterial({ color: 0x9e1c0a, roughness: 0.28 }));
    jamDot.position.set(0, 0.03, 0.06);
    const jamRing = makeTorus(0.115, 0.020, 0xc23414, 40, 14);
    jamRing.position.set(0, 0.03, 0.06);
    jamRing.rotation.x = Math.PI / 2;
    const fingerArc = makeTubeArc([
      V(-0.08, 0.03, 0.06), V(-0.06, 0.24, 0.14), V(0.06, 0.24, 0.14), V(0.08, 0.03, 0.06)
    ], 0.022, 0xe05d28, 0.95);
    jamGroup.add(jamDot, jamRing, fingerArc);
    group.add(jamGroup);

    // Stabilization S² × S² bypass bridge/lane positioned clearly above Sheet A with zero rim clipping
    const lanePts = Array.from({ length: 48 }, (_, i) => {
      const u = i / 47;
      const x = -0.66 + 1.32 * u;
      const y = 0.24 + 0.52 * Math.sin(u * Math.PI);
      const z = 0.08 * Math.sin(u * Math.PI);
      return V(x, y, z);
    });
    const laneBridge = makeTubeArc(lanePts, 0.175, 0x3b9e8d, 0.24);
    const laneRim1 = makeTorus(0.175, 0.015, 0x006e68, 36, 12);
    laneRim1.position.set(-0.66, 0.24, 0);
    laneRim1.rotation.y = Math.PI / 2;
    const laneRim2 = makeTorus(0.175, 0.015, 0x006e68, 36, 12);
    laneRim2.position.set(0.66, 0.24, 0);
    laneRim2.rotation.y = Math.PI / 2;
    const laneGroup = new THREE.Group();
    laneGroup.add(laneBridge, laneRim1, laneRim2);
    group.add(laneGroup);

    root.add(group);

    return function update(t) {
      // Stage 1: t in [0, 0.35]  -> sheets intersect at + and -, Whitney disk appears
      // Stage 2: t in [0.35, 0.68] -> Whitney push jams (self-intersection + Casson loops)
      // Stage 3: t in [0.68, 1.0] -> S² × S² bypass lane opens, coral sheet lifts cleanly over teal, intersections cancel!
      const showDisk = smooth(t, 0.06, 0.26) * (1 - smooth(t, 0.72, 0.90));
      const push = smooth(t, 0.32, 0.60);
      const stabilize = smooth(t, 0.66, 0.96);
      const jam = smooth(t, 0.42, 0.60) * (1 - smooth(t, 0.68, 0.84));

      // Sheet A (teal): clean horizontal ribbon sitting well below the stabilized bypass arch
      const aArr = geoA.attributes.position.array;
      let k = 0;
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1;
        for (let j = 0; j <= NV; j++) {
          const v = (j / NV) * 2 - 1;
          const x = 0.94 * u;
          const z = 0.54 * v;
          const y = -0.14 - 0.05 * Math.cos(u * Math.PI) + 0.08 * jam * Math.exp(-6 * (u * u + v * v));
          aArr[k++] = x; aArr[k++] = y; aArr[k++] = z;
        }
      }
      geoA.attributes.position.needsUpdate = true;
      geoA.computeVertexNormals();

      // Sheet B (coral): dips cleanly beneath Sheet A at x = ±0.44, jams in stage 2, then arches smoothly through the S² × S² bypass above Sheet A
      const bArr = geoB.attributes.position.array;
      k = 0;
      const dipDepth = (1 - 0.30 * push) * (1 - stabilize);
      const liftOver = 0.50 * stabilize;
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1;
        for (let j = 0; j <= NV; j++) {
          const v = (j / NV) * 2 - 1;
          const x = 0.94 * u;
          const z = 0.34 * v + 0.06 * stabilize * Math.exp(-2.4 * u * u);
          const base = 0.16 + 0.12 * Math.cos(u * Math.PI * 0.5);
          const dip = -0.62 * dipDepth * Math.exp(-3.4 * u * u);
          const bypassBump = liftOver * Math.exp(-2.2 * u * u);
          const y = base + dip + bypassBump + 0.04 * Math.sin(v * 2.0);
          bArr[k++] = x; bArr[k++] = y; bArr[k++] = z;
        }
      }
      geoB.attributes.position.needsUpdate = true;
      geoB.computeVertexNormals();

      // Intersection beads (+ and -) sit right where Sheet B crosses Sheet A, then cancel cleanly
      const sep = 0.44 * (1 - 0.34 * push);
      const beadScale = Math.max(0.001, 1 - smooth(t, 0.74, 0.90));
      dotPlus.visible = beadScale > 0.02;
      dotMinus.visible = beadScale > 0.02;
      dotPlus.scale.setScalar(beadScale);
      dotMinus.scale.setScalar(beadScale);
      dotPlus.position.set(-sep, -0.14, 0);
      dotMinus.position.set(sep, -0.14, 0);

      // Whitney guiding disk D between + and -
      diskMesh.visible = showDisk > 0.02;
      diskMesh.material.opacity = 0.48 * showDisk;
      if (diskMesh.visible) {
        const dArr = diskGeo.attributes.position.array;
        k = 0;
        for (let i = 0; i <= 24; i++) {
          const u = (i / 24) * 2 - 1;
          const x = sep * u;
          const hMax = 0.34 * Math.sqrt(Math.max(0, 1 - u * u));
          for (let j = 0; j <= 12; j++) {
            const v = j / 12;
            const y = -0.14 + hMax * (v * 1.4 - 0.35);
            const z = 0.09 * Math.sin(v * Math.PI) * (1 - u * u);
            dArr[k++] = x; dArr[k++] = y; dArr[k++] = z;
          }
        }
        diskGeo.attributes.position.needsUpdate = true;
        diskGeo.computeVertexNormals();
      }

      jamGroup.visible = jam > 0.02;
      jamGroup.scale.setScalar(0.45 + 0.55 * jam);
      laneGroup.visible = stabilize > 0.02;
      laneGroup.scale.setScalar(0.60 + 0.40 * stabilize);

      group.rotation.set(pitch, yaw, 0);
    };
  }

  // =========================================================================
  // PAGE CONTROLLER & UI BINDINGS
  // =========================================================================
  let drawLeft = null, drawRight = null, drawSingle = null;

  const pageMeta = {
    surfaces: {
      prompt: 'What does a failed compression tell us?',
      instruction: 'Imagine a fixed knot K in the boundary of a punctured four-manifold. These are schematic attempts to reduce the genus of a spanning surface. The gold circle stands for K.',
      submodes: [['equator', 'Spanning surfaces'], ['lasagna', 'Closed torus pairs Fⱼ']],
      sliderLabel: 'Simplify',
      dual: true
    },
    cork: {
      prompt: 'Cut out a contractible patch and twist its sewing',
      instruction: 'Compare the identity and the boundary involution. The angle animates a diagram. Only the endpoints represent gluing maps.',
      submodes: [['boundary', 'Twist boundary ∂W'], ['comb', 'Try smoothing inside']],
      sliderLabel: 'Boundary twist',
      dual: true
    },
    whitney: {
      prompt: 'Why dimension 4? Where the Whitney trick jams',
      instruction: 'A Whitney move requires a framed embedded disk with clean interior. Compare a failed attempt with a schematic move after stabilization.',
      submodes: [],
      sliderLabel: 'Sequence',
      dual: false
    }
  };

  const connections = {
    equator: 'A diffeomorphism would carry a smoothly embedded disk to another smooth disk with the corresponding boundary. Watching one membrane wrinkle only shows that one attempt failed. How could we rule out every possible map?',
    lasagna: 'Above, the Khovanov preprint asks whether the torus pairs give independent classes on knot-bar spheres Xᵢ. Below, the torus in Alpöge–Claude’s X plays a different role. It marks where to cut and reglue the sphere.',
    boundary: 'Cutting and regluing can change a smooth structure. To detect a change, we need a test that would give compatible results if a diffeomorphism existed. The cork shows the general idea. X uses a different operation, surgery on a torus.',
    comb: 'The crease shows one failed extension. Even ruling out every extension of this particular twist would leave open other ways of matching the whole manifolds. A global obstruction has to exclude all of them.',
    whitney: 'An intersection in one chosen disk does not rule out every smooth cancellation. And adding S² × S² changes the space. To test the original sphere, the two papers study equations on the whole four-manifold.'
  };

  function mountCurrent() {
    vpLeft?.clear();
    vpRight?.clear();
    vpSingle?.clear();
    drawLeft = drawRight = drawSingle = null;

    const meta = pageMeta[page];
    $('picture-connection').textContent = connections[page === 'whitney' ? page : submode];
    $('dualPanels').hidden = !meta.dual;
    $('singlePanel').hidden = meta.dual;

    if (page === 'surfaces') {
      if (submode === 'equator') {
        if (vpLeft) drawLeft = buildEquatorMembrane(vpLeft.root, false);
        if (vpRight) drawRight = buildEquatorMembrane(vpRight.root, true);
      } else {
        if (vpLeft) drawLeft = buildLasagnaView(vpLeft.root, false);
        if (vpRight) drawRight = buildLasagnaView(vpRight.root, true);
      }
    } else if (page === 'cork') {
      if (vpLeft) drawLeft = buildCorkScene(vpLeft.root, false);
      if (vpRight) drawRight = buildCorkScene(vpRight.root, true);
    } else {
      if (vpSingle) {
        vpSingle.setHalf(1.42);
        drawSingle = buildWhitneyScene(vpSingle.root);
      }
    }
    renderCurrent();
  }

  function renderCurrent() {
    const pct = Math.round(progress * 100);
    $('scrub').value = pct;
    // The full count can link back to this precise frame, even in a new tab.
    const forward = $('full-count');
    const url = new URL(forward.href);
    url.searchParams.set('view', page === 'whitney' ? page : submode);
    url.searchParams.set('at', pct);
    url.searchParams.set('yaw', yaw.toFixed(4));
    url.searchParams.set('pitch', pitch.toFixed(4));
    if (forward.href !== url.href) forward.href = url.href;

    if (page === 'surfaces') {
      $('scrubOut').textContent = pct + '%';
      if (submode === 'equator') {
        drawLeft?.(progress);
        drawRight?.(progress);
        const stdGenus = progress < 0.35 ? 2 : progress < 0.72 ? 1 : 0;
        $('leftBadge').textContent = stdGenus === 0 ? 'Genus 0 · flat disk' : `Genus ${stdGenus} · compressing…`;
        $('rightBadge').textContent = progress > 0.25 ? 'Genus 2 · handles persist' : 'Genus 2 · start';
        $('leftLabel').textContent = 'Model A · Disk found';
        $('rightLabel').textContent = 'Model B · Attempt stalls';
        $('leftSub').textContent = stdGenus === 0
          ? 'Two compressions would give a disk. The changing frames depict surgery, not an isotopy.'
          : 'Compressing handles of the same starting surface.';
        $('rightSub').textContent = progress > 0.25
          ? 'This attempt leaves both handles. Could a different disk work?'
          : 'A second attempt starts with the same genus.';
        $('vLeft').textContent = 'Same boundary knot';
        $('vMid').textContent = stdGenus === 0 ? 'One upper bound' : 'Compressing handles';
        $('vMid').className = stdGenus === 0 ? 'different' : '';
        $('vReason').textContent = 'A genus-two surface gives an upper bound of two. Failing to compress this one surface gives no lower bound. In the pretzel example, it takes a lattice obstruction to prove a lower bound.';
      } else {
        drawLeft?.(progress);
        drawRight?.(progress);
        $('leftBadge').textContent = '1 class · F₀ spans';
        $('rightBadge').textContent = '∞ classes · F₀, F₁, F₂, …';
        $('leftLabel').textContent = 'Standard smooth S⁴';
        $('rightLabel').textContent = 'Knot-bar sphere Xᵢ';
        $('leftSub').textContent = progress > 0.65
          ? 'One smooth 4-ball encloses all tori; they reduce to a multiple of F₀.'
          : 'Remove a point ∞ and expand a single smooth 4-ball.';
        $('rightSub').textContent = 'The preprint finds independent classes from different numbers of torus pairs.';
        $('vLeft').textContent = 'Same boundary knot';
        $('vMid').textContent = '1 vs. ∞ classes';
        $('vMid').className = 'different';
        $('vReason').textContent = 'In the December 2026 preprint, the rational skein lasagna module is 1-dimensional on standard S⁴ (spanned by F₀) and infinite-dimensional on selected knot-bar spheres Xᵢ.';
      }
    } else if (page === 'cork') {
      const deg = Math.round(progress * 180);
      $('scrubOut').textContent = deg + '°';
      const comb = submode === 'comb';
      drawLeft?.(progress, false);
      drawRight?.(progress, comb);
      $('leftBadge').textContent = '0° · identity sewing';
      $('rightBadge').textContent = comb && deg > 30 ? `${deg}° · interior jams` : deg===180 ? "Boundary involution" : deg ? "Transition sketch" : "Identity";
      $('leftLabel').textContent = 'Standard attachment';
      $('rightLabel').textContent = 'Cork twist τ on ∂W';
      $('leftSub').textContent = 'Contractible patch W glued by the identity along gold ∂W.';
      $('rightSub').textContent = comb && deg > 30
        ? 'This proposed extension creases. One crease cannot rule out all smooth extensions.'
        : 'The gold rim represents a three-dimensional boundary. The half-turn represents a change of identification.';
      $('vLeft').textContent = 'Contractible W (no holes)';
      $('vMid').textContent = deg === 180 ? 'Cork involution' : deg ? 'Illustrating a twist' : 'Untwisted';
      $('vMid').className = deg > 20 ? 'different' : '';
      $('vReason').textContent = 'A genuine cork involution extends homeomorphically over W. A smooth isotopy from the identity would extend through a boundary collar, contradicting its failure to extend diffeomorphically.';
    } else {
      $('scrubOut').textContent = pct + '%';
      drawSingle?.(progress);
      const stage = progress < 0.34 ? 1 : progress < 0.68 ? 2 : 3;
      $('singleBadge').className = stage === 2 ? 'badge exotic' : 'badge';
      $('singleBadge').textContent = stage === 1
        ? '1 · Opposite intersections (+, −)'
        : stage === 2
          ? '2 · Extra intersection'
          : '3 · + S² × S² · Jam clears';
      $('singleLabel').textContent = stage === 1
        ? 'Two sheets meet in a canceling pair'
        : stage === 2
          ? 'Traffic jam in dimension 4'
          : 'A move in a different manifold';
      $('singleSub').textContent = stage === 1
        ? 'An amber Whitney guiding disk connects the + and − intersections.'
        : stage === 2
          ? 'A transverse disk and sheet can meet in isolated points. Any new intersection spoils this proposed move.'
          : 'The diagram suggests how extra spheres can help. One stabilization is not promised to suffice.';
      $('vLeftHead').textContent = 'Dimension 4';
      $('vMidHead').textContent = 'Status';
      $('vLeft').textContent = stage === 3 ? 'Stabilized (+ S² × S²)' : '2 + 2 = 4';
      $('vMid').textContent = stage === 2 ? 'This disk fails' : stage === 3 ? 'Intersections canceled' : 'Guiding disk ready';
      $('vMid').className = stage === 2 ? 'different' : '';
      $('vReason').textContent = stage === 3
        ? 'By Wall’s theorem, connected sum with enough copies of S² × S² makes any exotic 4-sphere diffeomorphic to the stabilized standard sphere. This changes the manifold under study.'
        : 'In four dimensions a two-dimensional disk can meet another sheet at isolated points. Each attempt to repair the disk can introduce new intersections.';
      all('#quickBtns button').forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === stage)));
    }

    if (page !== 'whitney') {
      $('vLeftHead').textContent = 'Topology';
      $('vMidHead').textContent = 'Smooth structure';
    }

    vpLeft?.render();
    vpRight?.render();
    vpSingle?.render();
  }

  function setPlaying(on) {
    cancelAnimationFrame(raf);
    playing = on;
    $('playBtn').textContent = playing ? 'Pause' : progress >= 0.99 ? 'Replay' : 'Play';
    if (playing) {
      if (progress >= 0.99) progress = 0;
      lastTime = performance.now();
      const tick = now => {
        if (!playing) return;
        const dur = page === 'whitney' ? 8500 : 5200;
        progress = Math.min(1, progress + Math.max(0, now - lastTime) / dur);
        lastTime = now;
        renderCurrent();
        if (progress >= 1) setPlaying(false);
        else raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
  }

  function loadPage() {
    setPlaying(false);
    const hash = location.hash.slice(1);
    const scene = Object.hasOwn(pageMeta, hash);
    if (page && (!scene || hash === page)) return;
    const params = new URLSearchParams(location.search);
    const savedView = params.get('view');
    const savedPage = savedView === 'whitney' ? 'whitney' :
      Object.keys(pageMeta).find(id => pageMeta[id].submodes.some(([key]) => key === savedView));
    const restore = !page && savedPage && (!scene || savedPage === hash);
    page = scene ? hash : savedPage || 'surfaces';
    const meta = pageMeta[page];

    all('.tabs a').forEach(a => {
      if (a.hash === '#' + page) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    all('.lesson').forEach(el => { el.hidden = el.dataset.page !== page; });

    $('prompt').textContent = meta.prompt;
    $('instruction').textContent = meta.instruction;
    $('sliderLabel').textContent = meta.sliderLabel;

    // Build submode switcher
    const sw = $('submodes');
    sw.replaceChildren();
    sw.hidden = meta.submodes.length === 0;
    if (meta.submodes.length) {
      submode = restore ? savedView : meta.submodes[0][0];
      meta.submodes.forEach(([key, label]) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.setAttribute('aria-pressed', String(key === submode));
        b.onclick = () => {
          submode = key;
          all('#submodes button').forEach(btn => btn.setAttribute('aria-pressed', String(btn === b)));
          if (page === 'cork' && key === 'comb' && progress < 0.75) progress = 1;
          setPlaying(false);
          mountCurrent();
        };
        sw.append(b);
      });
    }

    // Build quick-jump stage buttons for Whitney tab
    const qb = $('quickBtns');
    qb.replaceChildren();
    qb.hidden = page !== 'whitney';
    if (page === 'whitney') {
      [['1 · Disk', 0.22], ['2 · Jam (4D)', 0.56], ['3 · + S²×S²', 1]].forEach(([label, val]) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.onclick = () => { progress = val; setPlaying(false); renderCurrent(); };
        qb.append(b);
      });
    }

    progress = page === 'surfaces' ? (reduced.matches ? 1 : 0.78)
      : page === 'cork' ? 0.85
      : 0.56;
    yaw = page === 'whitney' ? -0.42 : -0.35;
    pitch = page === 'whitney' ? 0.44 : 0.52;
    if (restore) {
      const read = (key, fallback, min, max) => {
        const n = Number(params.get(key));
        return params.has(key) && Number.isFinite(n) ? clamp(n, min, max) : fallback;
      };
      progress = read('at', progress * 100, 0, 100) / 100;
      yaw = read('yaw', yaw, -10000, 10000);
      pitch = read('pitch', pitch, -1.25, 1.25);
    }
    setPlaying(false);
    mountCurrent();
  }

  $('playBtn').onclick = () => setPlaying(!playing);
  $('scrub').oninput = e => { progress = e.target.valueAsNumber / 100; setPlaying(false); renderCurrent(); };
  $('resetBtn').onclick = () => { setPlaying(false); resetRotation(); };
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && !e.repeat && !e.target.closest('input,button,a,select,summary')) {
      e.preventDefault();
      $('playBtn').click();
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPlaying(false); });
  window.addEventListener('hashchange', loadPage);
  loadPage();
})();
