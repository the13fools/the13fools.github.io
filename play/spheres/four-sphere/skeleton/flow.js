// Agent: Larch (Claude Code) · 2026-12-15
// The four-sphere as the gradient flow of distance from the south pole, in the chart H ∪ {∞}.
//   dd = ρ · u,   u = x/|x| ∈ SU(2),   ρ = 2/(1+|x|²) = 1 + cos d.
// Level sets are 3-spheres of round radius sin d. We draw one as Hopf circles (right cosets u0·e^{it}),
// stereographically projected from u = −1, coloured by the spin vector s = u i ū, with frames R(u^k).
'use strict';
(() => {
  /* quaternions as [w, x, y, z] = w + xi + yj + zk */
  const qmul = (a, b) => [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
  const qconj = a => [a[0], -a[1], -a[2], -a[3]];
  const qpow = (u, k) => { // unit quaternion power: u = cos θ + n sin θ  ->  cos kθ + n sin kθ
    const s = Math.hypot(u[1], u[2], u[3]), th = Math.atan2(s, u[0]);
    if (s < 1e-12) return k % 2 && u[0] < 0 ? [-1, 0, 0, 0] : [1, 0, 0, 0];
    const f = Math.sin(k * th) / s;
    return [Math.cos(k * th), u[1] * f, u[2] * f, u[3] * f];
  };
  const rotate = (u, v) => qmul(qmul(u, [0, v[0], v[1], v[2]]), qconj(u)).slice(1); // SO(3) image of u

  /* samples: Hopf circles through base points q0 with spin vector s0 spread over S² */
  const fromTo = s => { // unit quaternion taking i to s
    const c = s[0], ax = [0, -s[2], s[1]], n = Math.hypot(ax[1], ax[2]);
    if (n < 1e-9) return c > 0 ? [1, 0, 0, 0] : [0, 0, 1, 0];
    const a = Math.acos(Math.max(-1, Math.min(1, c)));
    return [Math.cos(a / 2), 0, Math.sin(a / 2) * ax[1] / n, Math.sin(a / 2) * ax[2] / n];
  };
  const fibres = [];
  for (const [deg, count, framed] of [[78, 9, false], [112, 9, true], [148, 7, false], [180, 1, false]]) {
    const a = deg * Math.PI / 180;
    for (let m = 0; m < count; m++) {
      const b = 2 * Math.PI * m / count;
      const s = [Math.cos(a), Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)];
      fibres.push({ q0: fromTo(s), s, framed });
    }
  }
  const T = 120;
  const color = (s, alpha = 1) => {
    const hue = (Math.atan2(s[2], s[1]) * 180 / Math.PI + 360) % 360;
    return `hsla(${hue.toFixed(0)},70%,${(58 - 20 * s[0]).toFixed(0)}%,${alpha})`;
  };

  /* state */
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const dist = document.getElementById('dist');
  let yaw = 1.2, pitch = -0.45, k = 1, frames = true;

  function project(p) { // view rotation then mild perspective
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    let [x, y, z] = p;
    [x, z] = [cy * x + sy * z, -sy * x + cy * z];
    [y, z] = [cp * y - sp * z, sp * y + cp * z];
    const f = 1;
    return [x * f, y * f, z];
  }

  function draw() {
    const d = Math.PI * dist.value / 1000;
    const rho = 1 + Math.cos(d), rad = Math.sin(d);
    const W = cv.width, H = cv.height, S = Math.min(W, H) * 0.17 * rad;
    ctx.fillStyle = '#0f2526'; ctx.fillRect(0, 0, W, H);
    const ox = W / 2, oy = H / 2;
    ctx.lineCap = 'round';
    for (const fb of fibres) {
      // fibre polyline
      ctx.strokeStyle = color(fb.s, frames && !fb.framed ? 0.35 : 0.95);
      ctx.lineWidth = (frames && !fb.framed ? 1.6 : 3) * W / 1200;
      ctx.beginPath();
      let pen = false;
      const pts = [];
      for (let i = 0; i <= T; i++) {
        const t = 2 * Math.PI * i / T, u = qmul(fb.q0, [Math.cos(t), Math.sin(t), 0, 0]);
        const den = 1 + u[0];
        if (den < 0.06) { pen = false; pts.push(null); continue; }
        const P = project([u[1] / den, u[2] / den, u[3] / den]);
        const X = ox + S * P[0], Y = oy - S * P[1];
        pen ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); pen = true;
        pts.push({ X, Y, u });
      }
      ctx.stroke();
      if (!frames || !fb.framed) continue;
      // frames R(u^k) at every third sample
      const L = (14 + 30 * rho / 2) * (W / 1200);
      for (let i = 0; i < T; i += 10) {
        const p = pts[i]; if (!p) continue;
        const r = qpow(p.u, k);
        [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((e, m) => {
          const v = project(rotate(r, e));
          ctx.strokeStyle = ['#e0794f', '#5fc3b4', '#86a8e6'][m];
          ctx.globalAlpha = 0.35 + 0.65 * rho / 2;
          ctx.lineWidth = (2 + 1.5 * rho) * W / 1200;
          ctx.beginPath(); ctx.moveTo(p.X, p.Y); ctx.lineTo(p.X + L * v[0], p.Y - L * v[1]); ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
    }
    // poles
    if (rad < 0.06) {
      ctx.fillStyle = d < 1 ? '#e0794f' : '#86a8e6';
      ctx.beginPath(); ctx.arc(ox, oy, 10 * W / 1200 * 2, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = '#cfe0da'; ctx.font = `${26 * W / 1200}px ui-monospace,monospace`; ctx.textAlign = 'center';
      ctx.fillText(d < 1 ? 'south pole: source, u undefined' : 'north pole: sink, u undefined', ox, oy + 60 * W / 1200);
    }
    readouts(d, rho, rad);
    profile(d);
  }

  const fmt = x => (Math.abs(x) < 5e-4 ? 0 : x).toFixed(3);
  function readouts(d, rho, rad) {
    document.getElementById('r-d').textContent = `${fmt(d / Math.PI)}π`;
    document.getElementById('r-rho').textContent = fmt(rho);
    document.getElementById('r-dens').textContent = fmt(rho ** 4);
    document.getElementById('r-speed').textContent = rho < 1e-3 ? '∞' : fmt(1 / rho);
    document.getElementById('r-rad').textContent = fmt(rad);
    document.getElementById('r-prof').textContent = fmt(Math.sin(d / 2) ** 2);
    const txt = {
      1: 'Frames turn once through SU(2) over each level set. This degree-one map glues the spinor bundle S⁺ (|c₂| = 1). It is the rotation part of dd itself.',
      0: 'Every frame agrees: the trivial gluing, c₂ = 0. No function with only a source and a sink has this as its normalized gradient.',
      2: 'Frames wind twice: the bundle with |c₂| = 2.',
      '-1': 'Frames wind once the other way, u ↦ ū: the opposite spinor bundle, |c₂| = 1.',
    };
    document.getElementById('r-deg').textContent = txt[k];
  }

  function profile(d) {
    const svg = document.getElementById('profile');
    const NS = 'http://www.w3.org/2000/svg';
    svg.replaceChildren();
    const add = (tag, a) => { const e = document.createElementNS(NS, tag); for (const [k2, v] of Object.entries(a)) e.setAttribute(k2, v); svg.appendChild(e); return e; };
    const X = t => 28 + 276 * t / Math.PI, Y = v => 122 - 100 * v;
    add('line', { x1: 28, y1: 122, x2: 304, y2: 122, stroke: '#cedad2' });
    const curves = [
      [t => (1 + Math.cos(t)) / 2, '#006e68', 'ρ/2'],
      [t => (1 + Math.cos(t)) ** 4 / 16, '#a03e18', 'ρ⁴/16'],
      [t => Math.sin(t / 2) ** 2, '#2f5fa7', 'sin²(d/2)'],
    ];
    curves.forEach(([f, c, lab], i) => {
      let p = '';
      for (let j = 0; j <= 80; j++) { const t = Math.PI * j / 80; p += (j ? ' L' : 'M') + X(t).toFixed(1) + ',' + Y(f(t)).toFixed(1); }
      add('path', { d: p, fill: 'none', stroke: c, 'stroke-width': 2 });
      const tx = add('text', { x: 36 + 92 * i, y: 142, fill: c, 'font-size': 11, 'font-family': 'ui-monospace,monospace' }); tx.textContent = lab;
    });
    add('line', { x1: X(d), y1: 18, x2: X(d), y2: 122, stroke: '#153536', 'stroke-dasharray': '3 3' });
    const a = add('text', { x: 28, y: 14, 'font-size': 11, fill: '#536968', 'font-family': 'ui-monospace,monospace' }); a.textContent = 'S';
    const b = add('text', { x: 296, y: 14, 'font-size': 11, fill: '#536968', 'font-family': 'ui-monospace,monospace' }); b.textContent = 'N';
  }

  /* controls */
  dist.oninput = draw;
  const setView = f => {
    frames = f;
    document.getElementById('v-frames').setAttribute('aria-pressed', f);
    document.getElementById('v-hopf').setAttribute('aria-pressed', !f);
    draw();
  };
  document.getElementById('v-frames').onclick = () => setView(true);
  document.getElementById('v-hopf').onclick = () => setView(false);
  document.querySelectorAll('.degree button').forEach(b => b.onclick = () => {
    k = +b.dataset.k;
    document.querySelectorAll('.degree button').forEach(o => o.setAttribute('aria-pressed', o === b));
    draw();
  });
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, yaw, pitch]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    yaw = drag[2] + (e.clientX - drag[0]) * 0.01;
    pitch = Math.max(-1.4, Math.min(1.4, drag[3] + (e.clientY - drag[1]) * 0.01));
    draw();
  });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('dblclick', () => { yaw = 1.2; pitch = -0.45; draw(); });
  let raf = 0;
  document.getElementById('flowplay').onclick = () => {
    cancelAnimationFrame(raf);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { dist.value = 500; draw(); return; }
    const t0 = performance.now();
    const step = now => {
      const u = Math.min(1, (now - t0) / 7000);
      dist.value = Math.round(1000 * u); draw();
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  draw();
})();
