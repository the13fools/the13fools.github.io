// Agent: Larch (Claude Code) · 2026-12-15
// Line field of a quadratic differential and the SU(2) lift of the cone rotation.
// Model: Alpöge–Claude full text §1.1.6 (ζ² = u or u³) and §1.3 (types, cube roots of −1).
'use strict';
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const arrowDefs = (svg, id, color) => {
    const m = el('marker', { id, viewBox: '0 0 8 8', refX: 6, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto' }, el('defs', {}, svg));
    el('path', { d: 'M0,0 L8,4 L0,8 z', fill: color }, m);
  };

  /* ---------- line field ---------- */
  const LF = document.getElementById('linefield');
  const loop = document.getElementById('loop');
  let prong = 3;
  const cx = 160, cy = 150, Rd = 128, rLoop = 0.55;
  // Horizontal direction of q at u = re^{iφ}: three-prong q = u du²  -> θ = −φ/2 (mod π)
  //                                           one-prong   q = du²/u -> θ = +φ/2 (mod π)
  const theta = phi => (prong === 3 ? -phi / 2 : phi / 2);

  function drawLineField() {
    LF.replaceChildren();
    arrowDefs(LF, 'lf-tip', 'var(--rust)');
    el('circle', { cx, cy, r: Rd, fill: '#fffefa', stroke: '#d5ded8' }, LF);
    // faint stripes: level curves of Im ζ, with ζ² = u^prong
    const k = prong / 2, sectors = prong === 3 ? 3 : 1, span = 2 * Math.PI / sectors;
    for (const c of [0.06, 0.16, 0.3, 0.48, 0.7]) for (let s = 0; s < sectors; s++) {
      let d = '', pen = false;
      for (let i = 1; i < 300; i++) {
        const phi = s * span + span * i / 300, r = Math.pow(c / Math.abs(Math.sin(k * phi)), 1 / k);
        if (r > 1) { pen = false; continue; }
        d += (pen ? ' L' : ' M') + (cx + Rd * r * Math.cos(phi)).toFixed(1) + ',' + (cy - Rd * r * Math.sin(phi)).toFixed(1); pen = true;
      }
      el('path', { d, fill: 'none', stroke: '#006e6830', 'stroke-width': 1.2 }, LF);
    }
    // the line field itself: short headless segments
    const step = 0.13;
    for (let x = -1; x <= 1.001; x += step) for (let y = -1; y <= 1.001; y += step) {
      const r = Math.hypot(x, y);
      if (r > 0.95 || r < 0.06) continue;
      const t = theta(Math.atan2(y, x)), L = 0.045;
      const px = cx + Rd * x, py = cy - Rd * y, dx = Rd * L * Math.cos(t), dy = -Rd * L * Math.sin(t);
      el('line', { x1: px - dx, y1: py - dy, x2: px + dx, y2: py + dy, stroke: 'var(--teal)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, LF);
    }
    el('circle', { cx, cy, r: 4.5, fill: 'var(--ink)' }, LF);
    el('circle', { cx, cy, r: Rd * rLoop, fill: 'none', stroke: 'var(--muted)', 'stroke-dasharray': '3 4' }, LF);
    // traveller with a continuously transported arrow, plus a ghost of the starting arrow
    const s = loop.value / 1000, phi = 2 * Math.PI * s, t = theta(phi), t0 = theta(0);
    const px = cx + Rd * rLoop * Math.cos(phi), py = cy - Rd * rLoop * Math.sin(phi), A = 30;
    const sx = cx + Rd * rLoop, sy = cy;
    el('line', { x1: sx, y1: sy, x2: sx + A * Math.cos(t0), y2: sy - A * Math.sin(t0), stroke: 'var(--muted)', 'stroke-width': 2, 'stroke-dasharray': '3 3', 'marker-end': 'url(#lf-tip)', opacity: .45 }, LF);
    el('line', { x1: px, y1: py, x2: px + A * Math.cos(t), y2: py - A * Math.sin(t), stroke: 'var(--rust)', 'stroke-width': 2.6, 'marker-end': 'url(#lf-tip)' }, LF);
    el('circle', { cx: px, cy: py, r: 5, fill: '#fffefa', stroke: 'var(--rust)', 'stroke-width': 2 }, LF);
    const turned = (t - t0) / Math.PI;
    const frac = Math.abs(turned) < 1e-9 ? '0' : (turned > 0 ? '+' : '−') + (Math.abs(turned) === 1 ? 'π' : Math.abs(turned).toFixed(2) + 'π');
    document.getElementById('loopread').textContent =
      `index ${prong === 3 ? '−½' : '+½'} · arrow turned ${frac}` + (s >= 1 ? ' · back reversed' : '');
  }
  loop.oninput = drawLineField;
  const setProng = p => {
    prong = p;
    document.getElementById('lf-1').setAttribute('aria-pressed', p === 1);
    document.getElementById('lf-3').setAttribute('aria-pressed', p === 3);
    drawLineField();
  };
  document.getElementById('lf-1').onclick = () => setProng(1);
  document.getElementById('lf-3').onclick = () => setProng(3);
  let raf = 0;
  document.getElementById('loopplay').onclick = () => {
    cancelAnimationFrame(raf);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { loop.value = 1000; drawLineField(); return; }
    const t0 = performance.now();
    const step = now => {
      const u = Math.min(1, (now - t0) / 3200);
      loop.value = Math.round(1000 * u); drawLineField();
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  drawLineField();

  /* ---------- spin lift of the third of a turn ---------- */
  const SL = document.getElementById('spinlift');
  let k = 0, central = false;
  function drawSpin() {
    SL.replaceChildren();
    arrowDefs(SL, 'sl-tip-r', 'var(--rust)');
    arrowDefs(SL, 'sl-tip-t', 'var(--teal)');
    // left: prongs and frame. The frame angle is the SO(3) image of h^k, a rotation about the axis normal to the disc.
    const fx = 74, fy = 128, fr = 56;
    const frameAngle = central ? 0 : -120 * k;              // degrees; −1 maps to the identity rotation
    const prongAngle = -120 * k;                             // the screw motion turns the prongs regardless
    el('circle', { cx: fx, cy: fy, r: fr, fill: '#fffefa', stroke: '#d5ded8' }, SL);
    for (const a of [0, 120, 240]) {
      const r = (a + prongAngle) * Math.PI / 180;
      el('line', { x1: fx, y1: fy, x2: fx + fr * Math.cos(r), y2: fy - fr * Math.sin(r), stroke: '#15353640', 'stroke-width': 2 }, SL);
    }
    const f = frameAngle * Math.PI / 180, L = 42;
    el('line', { x1: fx, y1: fy, x2: fx + L * Math.cos(f), y2: fy - L * Math.sin(f), stroke: 'var(--rust)', 'stroke-width': 3, 'marker-end': 'url(#sl-tip-r)' }, SL);
    el('line', { x1: fx, y1: fy, x2: fx + L * 0.7 * Math.cos(f + Math.PI / 2), y2: fy - L * 0.7 * Math.sin(f + Math.PI / 2), stroke: 'var(--teal)', 'stroke-width': 3, 'marker-end': 'url(#sl-tip-t)' }, SL);
    el('circle', { cx: fx, cy: fy, r: 4, fill: 'var(--ink)' }, SL);
    const t1 = el('text', { x: fx, y: 250, class: 'lbl', 'text-anchor': 'middle' }, SL); t1.textContent = 'frame in SO(3)';
    // right: the lift on the great circle through 1 and j of SU(2). Half the angle of the frame.
    const sx = 244, sy = 128, sr = 54;
    el('circle', { cx: sx, cy: sy, r: sr, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.4 }, SL);
    for (const [a, lab] of [[0, '1'], [90, 'j'], [180, '−1'], [270, '−j']]) {
      const r = a * Math.PI / 180;
      const t = el('text', { x: sx + (sr + 15) * Math.cos(r), y: sy - (sr + 15) * Math.sin(r) + 4, class: 'lbl muted', 'text-anchor': 'middle' }, SL); t.textContent = lab;
    }
    // central lift: h = −1 jumps between ±1; non-central: h^k = e^{−πjk/3}
    const spinAngle = central ? (k % 2 ? 180 : 0) : -60 * k;
    const trail = [];
    for (let i = 0; i <= k; i++) trail.push(central ? (i % 2 ? 180 : 0) : -60 * i);
    trail.forEach((a, i) => {
      const r = a * Math.PI / 180;
      el('circle', { cx: sx + sr * Math.cos(r), cy: sy - sr * Math.sin(r), r: i === k ? 7 : 3.5, fill: i === k ? 'var(--rust)' : '#a03e1866' }, SL);
    });
    const t2 = el('text', { x: sx, y: 250, class: 'lbl', 'text-anchor': 'middle' }, SL); t2.textContent = 'lift in SU(2)';
    const kk = ((k % 6) + 6) % 6;
    const word = central ? (k % 2 ? '−1' : '1') : ['1', 'e^{−πj/3}', 'e^{−2πj/3}', '−1', 'e^{−4πj/3}', 'e^{−5πj/3}'][kk];
    const rot = central ? 'identity' : (k % 3 === 0 ? 'identity' : `${(120 * k) % 360}°`);
    document.getElementById('liftread').textContent =
      `h^${k} = ${word} · frame rotated ${rot}` + (k > 0 && k % 3 === 0 && !central && k % 6 === 3 ? ' · frame back, lift = −1' : '');
  }
  document.getElementById('third').onclick = () => { k = (k + 1) % 7; drawSpin(); };
  document.getElementById('thirdreset').onclick = () => { k = 0; drawSpin(); };
  const setLift = c => {
    central = c; k = 0;
    document.getElementById('lift-c').setAttribute('aria-pressed', c);
    document.getElementById('lift-n').setAttribute('aria-pressed', !c);
    drawSpin();
  };
  document.getElementById('lift-n').onclick = () => setLift(false);
  document.getElementById('lift-c').onclick = () => setLift(true);
  drawSpin();

  /* ---------- two papers, one path ----------
     OpenAI §10.2–10.4: sectors (x, y), SU(2) entry e^{2πix}, line twist e^{2πiy}; order-3 lifts need 3x ≡ 1/2, 3y ≡ 0.
       Non-central paths: x = 1/6 → 1/4 with β = 2x and y = 0, +2x, −2x. Central: x = 1/2, y = ±1/3 → 0 with β = 1/3.
     Alpöge–Claude §23 (Lemma 23.6): types (y1, y2), entries exp(π(y_i − 1/2)j), a = (1 − τ)/6, κ = 1 − 2a.
       (a, a) → (0, 0) is y00; (a, −1/2); (−1/2, κ/4); (−1/2, −1/2) fixed. */
  const PS = document.getElementById('paths'), tau = document.getElementById('tau');
  function drawPaths() {
    PS.replaceChildren();
    const t = tau.value / 1000;
    // ---- left: OpenAI
    const LX = x => 78 + x * 2 * 310, LY = y => 172 - y * 2 * 92;
    el('rect', { x: 40, y: 30, width: 380, height: 260, rx: 10, fill: '#fffefa', stroke: '#e3e9e3' }, PS);
    const tl = el('text', { x: 54, y: 52, class: 'lbl' }, PS); tl.textContent = 'OpenAI · sectors (x, y) · count mod 3';
    el('line', { x1: LX(0), y1: LY(0), x2: LX(0.5) + 10, y2: LY(0), stroke: '#cedad2' }, PS);
    el('line', { x1: LX(0), y1: LY(-0.5), x2: LX(0), y2: LY(0.5), stroke: '#cedad2' }, PS);
    for (const [v, s] of [[1 / 6, '⅙'], [1 / 4, '¼'], [1 / 2, '½']]) { const q = el('text', { x: LX(v), y: LY(-0.5) + 18, class: 'lbl muted', 'text-anchor': 'middle' }, PS); q.textContent = 'x=' + s; }
    for (const [v, s] of [[1 / 3, '⅓'], [-1 / 3, '−⅓'], [0.5, '½'], [-0.5, '−½']]) { const q = el('text', { x: LX(0) - 8, y: LY(v) + 4, class: 'lbl muted', 'text-anchor': 'end', 'font-size': 11 }, PS); q.textContent = s; }
    const nonc = [[0, 'one solution'], [1, 'empty'], [-1, 'empty']];
    nonc.forEach(([sg, lab]) => {
      el('line', { x1: LX(1 / 6), y1: LY(sg / 3), x2: LX(1 / 4), y2: LY(sg / 2), stroke: sg === 0 ? 'var(--rust)' : '#a03e1866', 'stroke-width': 2 }, PS);
      el('circle', { cx: LX(1 / 6), cy: LY(sg / 3), r: 6, fill: 'var(--ink)' }, PS);
      el('circle', { cx: LX(1 / 4), cy: LY(sg / 2), r: 6, fill: sg === 0 ? 'var(--rust)' : '#fffefa', stroke: 'var(--rust)', 'stroke-width': 1.6 }, PS);
      const q = el('text', { x: LX(1 / 4) + (sg === 0 ? 10 : -12), y: LY(sg / 2) + 4, class: 'lbl muted', 'font-size': 11, 'text-anchor': sg === 0 ? 'start' : 'end' }, PS); q.textContent = lab;
      const x = 1 / 6 + t / 12, y = sg * 2 * x;
      el('circle', { cx: LX(x), cy: LY(y), r: 4, fill: 'var(--teal)' }, PS);
    });
    for (const sg of [1, -1]) {
      el('line', { x1: LX(0.5), y1: LY(sg / 3), x2: LX(0.5), y2: LY(0) + sg * 8, stroke: 'var(--blue)', 'stroke-width': 2, 'stroke-dasharray': '4 3' }, PS);
    }
    for (const sg of [1, 0, -1]) el('circle', { cx: LX(0.5), cy: LY(sg / 3), r: 6, fill: 'var(--blue)' }, PS);
    ['central: 3 equal', '→ 0 mod 3'].forEach((s2, i) => { const cl = el('text', { x: LX(0.5) + 14, y: LY(1 / 3) - 30 + 14 * i, class: 'lbl muted', 'text-anchor': 'end', 'font-size': 11 }, PS); cl.textContent = s2; });
    // ---- right: Alpöge–Claude
    const RX = y => 670 + y * 2 * 150, RY = y => 172 - y * 2 * 92;
    el('rect', { x: 480, y: 30, width: 380, height: 260, rx: 10, fill: '#fffefa', stroke: '#e3e9e3' }, PS);
    const tr = el('text', { x: 494, y: 52, class: 'lbl' }, PS); tr.textContent = 'Alpöge–Claude · types (y₁, y₂) · count mod 2';
    el('rect', { x: RX(-0.5), y: RY(0.5), width: RX(0.5) - RX(-0.5), height: RY(-0.5) - RY(0.5), fill: 'none', stroke: '#cedad2' }, PS);
    el('line', { x1: RX(-0.5), y1: RY(0), x2: RX(0.5), y2: RY(0), stroke: '#eef1eb' }, PS);
    el('line', { x1: RX(0), y1: RY(-0.5), x2: RX(0), y2: RY(0.5), stroke: '#eef1eb' }, PS);
    const a = (1 - t) / 6, kap = 1 - 2 * a;
    const types = [
      { s: [1 / 6, 1 / 6], e: [0, 0], now: [a, a], win: true, lab: 'y₀₀ → seed', dx: -10, dy: 20, anchor: 'end' },
      { s: [1 / 6, -0.5], e: [0, -0.5], now: [a, -0.5], lab: 'empty', dx: 0, dy: -12, anchor: 'middle' },
      { s: [-0.5, 1 / 6], e: [-0.5, 0.25], now: [-0.5, kap / 4], lab: 'empty', dx: 12, dy: 4, anchor: 'start' },
      { s: [-0.5, -0.5], e: [-0.5, -0.5], now: [-0.5, -0.5], lab: 'empty', dx: 12, dy: -8, anchor: 'start' },
    ];
    for (const ty of types) {
      el('line', { x1: RX(ty.s[0]), y1: RY(ty.s[1]), x2: RX(ty.e[0]), y2: RY(ty.e[1]), stroke: ty.win ? 'var(--rust)' : '#a03e1866', 'stroke-width': 2 }, PS);
      el('circle', { cx: RX(ty.s[0]), cy: RY(ty.s[1]), r: 6, fill: 'var(--ink)' }, PS);
      el('circle', { cx: RX(ty.e[0]), cy: RY(ty.e[1]), r: 6, fill: ty.win ? 'var(--rust)' : '#fffefa', stroke: 'var(--rust)', 'stroke-width': 1.6 }, PS);
      el('circle', { cx: RX(ty.now[0]), cy: RY(ty.now[1]), r: 4, fill: 'var(--teal)' }, PS);
      const q = el('text', { x: RX(ty.e[0]) + ty.dx, y: RY(ty.e[1]) + ty.dy, class: 'lbl muted', 'font-size': 11, 'text-anchor': ty.anchor }, PS); q.textContent = ty.lab;
    }
    for (const [v, s] of [[-0.5, '−½'], [0, '0'], [1 / 6, '⅙'], [0.5, '½']]) {
      const q = el('text', { x: RX(v), y: RY(-0.5) + 18, class: 'lbl muted', 'text-anchor': 'middle', 'font-size': 11 }, PS); q.textContent = s;
    }
    const yl = el('text', { x: RX(0.5) + 8, y: RY(-0.5) + 18, class: 'lbl muted', 'font-size': 11 }, PS); yl.textContent = 'y₁';
    const yl2 = el('text', { x: RX(-0.5) - 8, y: RY(0.5) + 4, class: 'lbl muted', 'font-size': 11, 'text-anchor': 'end' }, PS); yl2.textContent = 'y₂';
    // ---- shared readout: the winning entry turns by the same angle in both
    const coneDeg = 120 + 60 * t, angle = 60 + 30 * t;
    document.getElementById('tauread').textContent =
      `cone angle ${coneDeg.toFixed(0)}° · OpenAI x = ${(1 / 6 + t / 12).toFixed(3)} · Alpöge y = ${a.toFixed(3)} · winning SU(2) entry turned ${angle.toFixed(0)}° in both` +
      (t >= 1 ? ' · fourth root: the spin lift of a half-turn' : t === 0 ? ' · sixth root: cubes to −1' : '');
  }
  tau.oninput = drawPaths;
  drawPaths();
})();
