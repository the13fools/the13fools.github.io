// Agent: Larch (Claude Code) · 2026-12-15
// Torus surgery from S⁴ to X (Alpöge–Claude full text §1.1.4–1.1.6, Remark 3.12, Theorem G.1, Corollary G.2).
// π₁(S⁴ − F) = Z = ⟨z⟩ with δ = z⁴, so δ₀ = δ − 4z is null-homologous.
// A slope a z + b δ₀ equals (a − 4b) z + b δ = p z + j δ; filling kills z^a.
'use strict';
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const text = (parent, x, y, s, attrs = {}) => { const t = el('text', { x, y, class: 'lbl', ...attrs }, parent); t.textContent = s; return t; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };

  let step = 3, basis = 'd', A = 1, B = 1; // default: z + δ₀, the slope of X up to sign

  // slope in the construction basis, sign-normalised so that p ≥ 0 (unoriented slope)
  const pj = () => { let p = A - 4 * B, j = B; if (p < 0 || (p === 0 && j < 0)) { p = -p; j = -j; } return [p, j]; };
  const fmt = (c1, n1, c2, n2) => {
    const term = (c, n) => (c === 0 ? '' : (Math.abs(c) === 1 ? (c < 0 ? '−' : '') : (c < 0 ? '−' : '') + Math.abs(c)) + n);
    const t1 = term(c1, n1), t2 = term(c2, n2);
    if (!t1) return t2 || '0';
    if (!t2) return t1;
    return t1 + (c2 < 0 ? ' − ' : ' + ') + term(Math.abs(c2), n2);
  };
  const status = () => {
    if (A === 1 && B === 0) return { name: 'S⁴', sphere: true, note: 'the old meridian: gluing back the same way gives the standard S⁴ (Theorem G.1)' };
    if (A === 1 && B === 1) return { name: 'X', sphere: true, note: 'a homotopy sphere not diffeomorphic to S⁴ (Theorem A)' };
    if (A === 1) return { name: 'homotopy sphere', sphere: true, note: 'simply connected, χ = 2; the paper says nothing about which smooth structure' };
    return { name: A === 0 ? 'π₁ = Z' : `π₁ = Z/${A}`, sphere: false, note: 'not a homotopy sphere' };
  };

  /* ---------- schematic: the flow, F, the tube ---------- */
  const scene = document.getElementById('sg-scene');
  const cx = 160, cy = 150, RA = 54, RB = 18, rt = 12;
  const tubePoint = (theta, phi, r = rt) => [cx + (RA + r * Math.cos(phi)) * Math.cos(theta), cy + (RB + 0.35 * r * Math.cos(phi)) * Math.sin(theta) - r * Math.sin(phi) * 0.75];
  function ring(parent, rOut, attrs) {
    // band around the core ellipse, drawn as outer and inner ellipse with even-odd fill
    const d = `M${cx + RA + rOut},${cy} A${RA + rOut},${RB + rOut * 0.75} 0 1 0 ${cx - RA - rOut},${cy} A${RA + rOut},${RB + rOut * 0.75} 0 1 0 ${cx + RA + rOut},${cy} Z ` +
      `M${cx + RA - rOut},${cy} A${Math.max(4, RA - rOut)},${Math.max(2, RB - rOut * 0.75)} 0 1 1 ${cx - RA + rOut},${cy} A${Math.max(4, RA - rOut)},${Math.max(2, RB - rOut * 0.75)} 0 1 1 ${cx + RA - rOut},${cy} Z`;
    return el('path', { d, 'fill-rule': 'evenodd', ...attrs }, parent);
  }
  function curve(parent, p, j, attrs) {
    // the loop p z + j δ on the tube: p turns round the cross-section, j turns along F
    let d = '';
    const N = 360, turns = Math.max(1, Math.abs(j));
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const theta = j === 0 ? 0.15 : 2 * Math.PI * j * t, phi = 2 * Math.PI * p * t;
      const [x, y] = tubePoint(theta, phi);
      d += (i ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    }
    return el('path', { d, fill: 'none', ...attrs }, parent);
  }
  function drawScene() {
    scene.replaceChildren();
    el('circle', { cx, cy, r: 128, fill: '#fffefa', stroke: '#d5ded8' }, scene);
    const sY = cy + 125, nY = cy - 125;
    for (let k = -3; k <= 3; k++) {
      el('path', { d: `M${cx},${sY} C${cx + k * 46},${cy + 60} ${cx + k * 46},${cy - 60} ${cx},${nY}`, fill: 'none', stroke: '#006e6866', 'stroke-width': 1.4 }, scene);
    }
    el('circle', { cx, cy: sY, r: 7, fill: 'var(--rust)' }, scene);
    el('circle', { cx, cy: nY, r: 7, fill: 'var(--blue)' }, scene);
    text(scene, cx + 12, sY + 4, 'source');
    text(scene, cx + 12, nY + 4, 'sink');
    const [p, j] = pj();
    if (step === 1) {
      ring(scene, 9, { fill: '#a03e1830', stroke: 'var(--rust)', 'stroke-width': 1.5 });
      text(scene, cx + RA + 18, cy - 14, 'F', { fill: 'var(--rust)' });
    } else if (step === 2) {
      ring(scene, rt + 2, { fill: '#fffefa', stroke: 'var(--ink)', 'stroke-width': 1.4, 'stroke-dasharray': '4 3' });
      curve(scene, 1, 0, { stroke: 'var(--ink)', 'stroke-width': 2 });
      text(scene, cx + RA + 24, cy + 6, 'z');
      el('path', { d: `M${cx - 30},${cy - RB - 20} Q${cx},${cy - RB - 30} ${cx + 30},${cy - RB - 20}`, fill: 'none', stroke: 'var(--muted)', 'stroke-width': 1.3, 'marker-end': 'url(#sg-tip)' }, scene);
      text(scene, cx - 6, cy - RB - 34, 'δ', { class: 'lbl muted' });
      text(scene, cx - 120, cy + 52, '∂(tube) = T³', { class: 'lbl muted' });
      text(scene, cx - 120, cy + 68, 'π₁(S⁴ − F) = ⟨z⟩, δ = z⁴', { class: 'lbl muted' });
    } else {
      ring(scene, rt + 2, { fill: status().sphere ? '#006e6826' : '#b7861b26', stroke: 'var(--teal)', 'stroke-width': 1.4 });
      curve(scene, 1, 0, { stroke: '#15353655', 'stroke-width': 1.3, 'stroke-dasharray': '3 3' });
      curve(scene, p, j, { stroke: 'var(--rust)', 'stroke-width': 2.2 });
      text(scene, cx - 120, cy + 52, `new rim: ${fmt(p, 'z', j, 'δ')}`, { fill: 'var(--rust)' });
      text(scene, cx - 120, cy + 68, `result: ${status().name}`, { class: 'lbl muted' });
    }
    const m = el('marker', { id: 'sg-tip', viewBox: '0 0 6 6', refX: 3, refY: 3, markerWidth: 5, markerHeight: 5, orient: 'auto' }, el('defs', {}, scene));
    el('path', { d: 'M0,0 L6,3 L0,6 z', fill: 'var(--muted)' }, m);
    document.getElementById('sg-caption').textContent = [
      'The standard S⁴ with its source-to-sink flow, and a torus F inside it. F is drawn unknotted here. The real F is smoothly knotted, and the paper gives no picture of it in S⁴.',
      'Remove an open tube T² × D² around F, which cuts the flow. The exterior has a 3-torus boundary and π₁ = Z, generated by the meridian z. The fold’s fixed curve pushes off to δ = z⁴.',
      `Glue T² × D² back so that the rust loop bounds the new disc. The dashed loop is the old meridian z. With z the result is S⁴ again; with 3z − δ it is X. The flow must be rebuilt inside the new piece, and the papers don’t say how many zeros that needs.`,
    ][step - 1];
  }

  /* ---------- the boundary torus square ---------- */
  const tor = document.getElementById('sg-torus');
  function drawTorus() {
    tor.replaceChildren();
    const x0 = 60, y0 = 30, s = 220;
    el('rect', { x: x0, y: y0, width: s, height: s, fill: '#fffefa', stroke: 'var(--ink)', 'stroke-width': 1.4 }, tor);
    for (const [x1, y1, x2, y2] of [[x0, y0, x0 + s, y0], [x0, y0 + s, x0 + s, y0 + s]]) el('line', { x1, y1, x2, y2, stroke: 'var(--teal)', 'stroke-width': 3 }, tor);
    for (const [x1, y1, x2, y2] of [[x0, y0, x0, y0 + s], [x0 + s, y0, x0 + s, y0 + s]]) el('line', { x1, y1, x2, y2, stroke: 'var(--gold)', 'stroke-width': 3 }, tor);
    text(tor, x0 + s / 2, y0 + s + 22, 'z  →', { 'text-anchor': 'middle' });
    text(tor, x0 - 14, y0 + s / 2, basis === 'd' ? 'δ' : 'δ₀', { 'text-anchor': 'end' });
    const [p, j] = pj();
    const v = basis === 'd' ? [p, j] : (A < 0 || (A === 0 && B < 0) ? [-A, -B] : [A, B]);
    const seg = (vx, vy, attrs) => {
      // straight line of slope (vx, vy) through the origin, cut where it crosses the square's edges
      const n = Math.max(Math.abs(vx), Math.abs(vy)) * 8 + 8;
      let px = 0.13, py = 0.37, d = '';
      for (let i = 0; i <= 400 * n; i++) {
        const t = i / (400 * n), X = ((0.13 + vx * t) % 1 + 1) % 1, Y = ((0.37 + vy * t) % 1 + 1) % 1;
        const jump = i > 0 && (Math.abs(X - px) > 0.5 || Math.abs(Y - py) > 0.5);
        d += (i === 0 || jump ? ' M' : ' L') + (x0 + s * X).toFixed(1) + ',' + (y0 + s - s * Y).toFixed(1);
        px = X; py = Y;
      }
      el('path', { d, fill: 'none', ...attrs }, tor);
    };
    seg(1, 0, { stroke: '#15353666', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
    seg(v[0], v[1], { stroke: 'var(--rust)', 'stroke-width': 2.6 });
    el('circle', { cx: x0 + 0.13 * s, cy: y0 + s - 0.37 * s, r: 4, fill: 'var(--ink)' }, tor);
    text(tor, x0 + s, y0 - 10, basis === 'd' ? fmt(p, 'z', j, 'δ') : fmt(v[0], 'z', v[1], 'δ₀'), { 'text-anchor': 'end', fill: 'var(--rust)' });
  }

  /* ---------- slope lattice, readout, meridian disc ---------- */
  const lat = document.getElementById('sg-lattice');
  function drawLattice() {
    lat.replaceChildren();
    const X = a => 50 + a * 58, Y = b => 104 - b * 24;
    el('rect', { x: X(1) - 18, y: Y(3) - 14, width: 36, height: Y(-3) - Y(3) + 28, rx: 10, fill: '#006e6814', stroke: '#006e6840' }, lat);
    text(lat, X(1), 204, 'a = 1: homotopy spheres', { 'text-anchor': 'middle', class: 'lbl muted' });
    for (let a = 0; a <= 4; a++) text(lat, X(a), 14, `a=${a}`, { 'text-anchor': 'middle', class: 'lbl muted' });
    for (let b = -3; b <= 3; b++) text(lat, 16, Y(b) + 4, `b=${b}`, { 'text-anchor': 'middle', class: 'lbl muted', 'font-size': 10 });
    for (let a = 0; a <= 4; a++) for (let b = -3; b <= 3; b++) {
      if (gcd(a, b) !== 1 || (a === 0 && b !== 1)) continue;
      const sel = a === A && b === B;
      const c = el('circle', { cx: X(a), cy: Y(b), r: sel ? 9 : 6, fill: sel ? 'var(--rust)' : a === 1 ? 'var(--teal)' : '#b9c7c1', stroke: '#fffefa', 'stroke-width': 2, tabindex: 0, role: 'button', 'aria-label': `slope ${a} z + ${b} δ₀`, style: 'cursor:pointer' }, lat);
      const pick = () => { A = a; B = b; drawAll(); };
      c.addEventListener('click', pick);
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      if (a === 1 && (b === 0 || b === 1)) text(lat, X(a) + 14, Y(b) + 4, b === 0 ? 'S⁴' : 'X', { fill: 'var(--ink)' });
    }
  }
  function drawProngs() {
    const svg = document.getElementById('sg-prongs');
    svg.replaceChildren();
    const st = status(), [p] = pj(), tx = document.getElementById('sg-prongtext');
    if (!st.sphere) { svg.style.display = 'none'; tx.textContent = ''; return; }
    svg.style.display = '';
    const cx2 = 70, cy2 = 75, R = 62, n = p, k = n / 2;
    el('circle', { cx: cx2, cy: cy2, r: R, fill: '#fffefa', stroke: '#d5ded8' }, svg);
    const span = 2 * Math.PI / n;
    for (let s = 0; s < n; s++) {
      const a = s * span;
      el('line', { x1: cx2, y1: cy2, x2: cx2 + R * Math.cos(a), y2: cy2 - R * Math.sin(a), stroke: 'var(--ink)', 'stroke-width': 2 }, svg);
      for (const c of [0.08, 0.22, 0.42, 0.68]) {
        let d = '', pen = false;
        for (let i = 1; i < 200; i++) {
          const phi = a + span * i / 200, r = Math.pow(c / Math.abs(Math.sin(k * phi)), 1 / k);
          if (r > 1) { pen = false; continue; }
          d += (pen ? ' L' : ' M') + (cx2 + R * r * Math.cos(phi)).toFixed(1) + ',' + (cy2 - R * r * Math.sin(phi)).toFixed(1); pen = true;
        }
        el('path', { d, fill: 'none', stroke: 'var(--teal)', 'stroke-width': 1.1 }, svg);
      }
    }
    el('circle', { cx: cx2, cy: cy2, r: 3.5, fill: 'var(--rust)' }, svg);
    const idx = (2 - n) / 2, idxs = idx === 0 ? '0' : (idx > 0 ? '+' : '−') + (Number.isInteger(Math.abs(idx)) ? Math.abs(idx) : Math.abs(2 * idx) + '/2');
    text(svg, 150, 50, `ζ² = u${n === 1 ? '' : supNum(n)}`);
    text(svg, 150, 72, `${n} prong${n === 1 ? '' : 's'} · cone ${n === 1 ? '' : n}π`, { class: 'lbl muted' });
    text(svg, 150, 94, `line-field index ${idxs}`, { class: 'lbl muted' });
    tx.textContent = n === 1 || n === 3
      ? `On the meridian disc of the new piece, the rim ${n === 1 ? 'z' : '3z − δ'} makes ${n} half-turn${n === 1 ? '' : 's'} of the normal coordinate ζ. This is the paper’s Figure 4${n === 1 ? '(b)' : '(c)'}.`
      : `The same computation gives ${n} half-turns of ζ here: z turns ζ by a half, and δ keeps it fixed. The paper analyses only slopes z and 3z − δ.`;
  }
  const supNum = n => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
  function readout() {
    const st = status(), [p, j] = pj();
    const exact = fmt(A - 4 * B, 'z', B, 'δ'), norm = fmt(p, 'z', j, 'δ');
    document.getElementById('sg-read').textContent =
      `${fmt(A, 'z', B, 'δ₀')}${B === 0 ? '' : ' = ' + exact}${exact === norm ? '' : ` (slope ${norm} up to sign)`} · kills z${A === 1 ? '' : supNum(A)} · ${st.name}: ${st.note}`;
  }
  function drawAll() { drawScene(); drawTorus(); drawLattice(); readout(); drawProngs(); }

  document.querySelectorAll('#surgery .toolbar [data-step]').forEach(b => b.onclick = () => {
    step = +b.dataset.step;
    document.querySelectorAll('#surgery .toolbar [data-step]').forEach(o => o.setAttribute('aria-pressed', o === b));
    drawScene();
  });
  const setBasis = v => {
    basis = v;
    document.getElementById('fr-d').setAttribute('aria-pressed', v === 'd');
    document.getElementById('fr-d0').setAttribute('aria-pressed', v === 'd0');
    drawTorus();
  };
  document.getElementById('fr-d').onclick = () => setBasis('d');
  document.getElementById('fr-d0').onclick = () => setBasis('d0');
  drawAll();
})();
