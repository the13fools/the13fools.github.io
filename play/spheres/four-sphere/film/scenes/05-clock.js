// S¹ × H(K): independent clock angle and fixed clay point.
// Changing the angle NEVER rotates the clay; 0° and 360° yield identical S¹ coordinates.
Film.register({
  id:'clock', title:'One more coordinate', end:375, kind:'3D → 4D',
  task:'Hold a clay point fixed while a clock makes a full turn. Then freeze the angle and move the point.',
  cues:[
    [0,'Pick a point in the clay. Now give it an independent clock reading.'],
    [12,'A full turn brings you back to your original location.'],
    [45,'At every angle there is an entire copy of the clay. Together they form one knot bar.']
  ],
  controls:[{key:'degrees', label:'Clock angle', min:0, max:360, step:1}],
  mount({ root, overlay }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // Stationary knotted exterior H(K) on the left — never rotated by state.degrees.
    const clay = new THREE.Group();
    clay.position.set(-0.76, 0.06, 0);
    clay.rotation.set(0.38, -0.32, 0);
    const trefoilAt = (t, dr = 0) => {
      const r = 0.34 + 0.16 * Math.cos(3 * t) + dr;
      return V(r * Math.cos(2 * t), r * Math.sin(2 * t), 0.16 * Math.sin(3 * t));
    };
    const sA = new THREE.CatmullRomCurve3(Array.from({length: 120}, (_, i) => trefoilAt(2 * Math.PI * i / 120, -0.04)), true);
    const sB = new THREE.CatmullRomCurve3(Array.from({length: 120}, (_, i) => trefoilAt(2 * Math.PI * i / 120,  0.04)), true);
    const route = new THREE.CatmullRomCurve3(Array.from({length: 120}, (_, i) => trefoilAt(2 * Math.PI * i / 120,  0.12)), true);
    clay.add(
      new THREE.Mesh(new THREE.TubeGeometry(sA, 160, 0.032, 12, true),
        new THREE.MeshStandardMaterial({ color: 0x1e6c65, roughness: 0.48 })),
      new THREE.Mesh(new THREE.TubeGeometry(sB, 160, 0.032, 12, true),
        new THREE.MeshStandardMaterial({ color: 0x359184, roughness: 0.48 })),
      new THREE.Mesh(new THREE.TubeGeometry(route, 140, 0.011, 8, true),
        new THREE.MeshStandardMaterial({ color: 0xde451c, roughness: 0.45 }))
    );
    const clayPoint = new THREE.Mesh(new THREE.SphereGeometry(0.048, 24, 16),
      new THREE.MeshStandardMaterial({ color: 0xffbb22, roughness: 0.35 }));
    clay.add(clayPoint);
    root.add(clay);

    // SVG overlay: right-side S¹ clock coordinate (distinct from chapter 03's compass) + labels.
    const cx = 330, cy = 108, R = 48;
    const ticks = Array.from({length: 12}, (_, i) => {
      const a = i * Math.PI / 6, major = i % 3 === 0;
      const r0 = R - (major ? 7 : 4);
      const x1 = cx + r0 * Math.sin(a), y1 = cy - r0 * Math.cos(a);
      const x2 = cx + R * Math.sin(a), y2 = cy - R * Math.cos(a);
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${major ? '#173431' : '#a9bdb6'}" stroke-width="${major ? 1.8 : 1.1}"/>`;
    }).join('');

    overlay.innerHTML =
      `<svg viewBox="0 0 460 250" width="100%" height="100%" role="img" aria-label="Stationary clay exterior H(K) paired with independent S1 clock coordinate" font-family="system-ui,sans-serif">` +
      `<text x="122" y="22" text-anchor="middle" font-size="13.5" font-weight="600" fill="#006f65">Clay exterior H(K) · fixed</text>` +
      `<text x="${cx}" y="22" text-anchor="middle" font-size="13.5" font-weight="600" fill="#006f65">Clock location S¹</text>` +
      `<text x="235" y="114" text-anchor="middle" font-size="22" font-family="Georgia,serif" fill="#586c68">×</text>` +
      `<circle cx="${cx}" cy="${cy}" r="${R}" fill="rgba(255,255,255,0.92)" stroke="#173431" stroke-width="2.2"/>` +
      ticks +
      `<text x="${cx}" y="${cy - R - 8}" text-anchor="middle" font-size="12" fill="#173431">0° ≡ 360°</text>` +
      `<text x="${cx + R + 17}" y="${cy + 4}" text-anchor="middle" font-size="12" fill="#586c68">90°</text>` +
      `<text x="${cx}" y="${cy + R + 16}" text-anchor="middle" font-size="12" fill="#586c68">180°</text>` +
      `<text x="${cx - R - 19}" y="${cy + 4}" text-anchor="middle" font-size="12" fill="#586c68">270°</text>` +
      `<line id="clock-hand" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R}" stroke="#006f65" stroke-width="2.5" stroke-linecap="round"/>` +
      `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#173431"/>` +
      `<circle id="clock-bead" cx="${cx}" cy="${cy - R}" r="6.2" fill="#ffbb22" stroke="#173431" stroke-width="1.8"/>` +
      `<text id="clock-xy" x="${cx}" y="196" text-anchor="middle" font-size="12.5" font-family="ui-monospace,monospace" fill="#173431"></text>` +
      `<text id="clay-note" x="122" y="196" text-anchor="middle" font-size="12.5" fill="#586c68"></text>` +
      `</svg>`;

    const hand = overlay.querySelector('#clock-hand');
    const bead = overlay.querySelector('#clock-bead');
    const clockXY = overlay.querySelector('#clock-xy');
    const clayNote = overlay.querySelector('#clay-note');

    return function draw(state, s) {
      // Clock position depends strictly on state.radians (so 0° and 360° are identical).
      const th = state.radians;
      const bx = cx + R * Math.sin(th), by = cy - R * Math.cos(th);
      hand.setAttribute('x2', bx.toFixed(2));
      hand.setAttribute('y2', by.toFixed(2));
      bead.setAttribute('cx', bx.toFixed(2));
      bead.setAttribute('cy', by.toFixed(2));

      const cosT = Math.cos(th), sinT = Math.sin(th);
      const fmt = v => Math.abs(v) < 1e-6 ? '0.00' : (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2);
      clockXY.textContent = `S¹ = (${fmt(cosT)}, ${fmt(sinT)})`;

      // Clay stays stationary; after s = 45 the point moves independently while clock holds.
      const moveFrac = Film.ramp(s, 46, 68);
      clayPoint.position.copy(route.getPointAt((0.12 + 0.55 * moveFrac) % 1));
      clayNote.textContent = moveFrac > 0.01 ? 'Point moving in H(K) · clock independent' : 'Point fixed in H(K) · clay does not rotate';
    };
  },
  sample(s, edits) {
    const degrees = edits.degrees ?? Math.round(360*Film.ramp(s,12,45));
    return {degrees, radians:(degrees%360)*Math.PI/180, detail:`S¹ × H(K) · ${degrees}°`};
  }
});
