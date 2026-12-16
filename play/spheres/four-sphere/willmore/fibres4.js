// Agent: Larch (Claude Code) · 2026-12-16 · Hopf fibres of the 3-sphere cuts of the 4D flow.
// Uses Rowan's hopf/orbits.js (Orbits.project) with window.SHELL4 and SHELL4_FIBRES.
(function () {
  const D = window.SHELL4, F = window.SHELL4_FIBRES, O = typeof Orbits !== 'undefined' ? Orbits : null;
  if (!D || !F || !O) return;
  if (F.nv && F.nv !== D.nv) { console.warn('shell4-fibres.js was built for a different mesh; rerun mesh3d/hopf_fibres4.py'); return; }
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const IDS = new Int32Array(b64(F.ids).buffer), W = new Float32Array(b64(F.w).buffer);
  const S = F.samples, NF = F.nfibres, NH = F.heights.length;
  const SETS = { link: [25, 31], torus: [...Array(12).keys()].map(k => 25 + k), nested: [...Array(36).keys()].map(k => 13 + k), all: [...Array(NF).keys()] };
  const state = { frame: D.frames.length - 1, h: 2, set: 'link', sign: 1, yaw: 0.76, pitch: 0.18 };
  const cache = new Map();
  function frameX(i) {
    if (!cache.has(i)) {
      const q = new Int16Array(b64(D.frames[i].X).buffer), X = new Float32Array(q.length);
      for (let k = 0; k < q.length; k++) X[k] = q[k] * D.scale;
      cache.set(i, X);
    }
    return cache.get(i);
  }
  const colour = (f, shade) => {
    if(state.set==='link')return f===25?'#ffca50':'#4aeee0';
    const lat = F.lat[f], lon = F.lon[f];
    if (lat === 0) return `hsl(42,95%,${Math.round(62 * shade)}%)`;
    if (lat > 3.1) return `hsl(6,90%,${Math.round(66 * shade)}%)`;
    return `hsl(${Math.round(160 + 200 * lon / (2 * Math.PI)) % 360},80%,${Math.round((48 + 22 * Math.cos(lat)) * shade)}%)`;
  };
  // samples of one cut: 5D points; drop the cut direction w (x4) and centre in (x0..x3)
  function cutFibres(i, hIdx) {
    const X = frameX(i), out = [];
    let c = [0, 0, 0, 0], n = 0;
    for (const f of SETS[state.set]) {
      const pts = [];
      for (let s = 0; s < S; s++) {
        const k = (hIdx * NF + f) * S + s, p = [0, 0, 0, 0];
        for (let j = 0; j < 5; j++) { const v = IDS[5 * k + j], w = W[5 * k + j]; for (let d = 0; d < 4; d++) p[d] += w * X[5 * v + d]; }
        pts.push(p); for (let d = 0; d < 4; d++) c[d] += p[d]; n++;
      }
      out.push({ f, pts });
    }
    c = c.map(x => x / n);
    for (const o of out) o.q = o.pts.map(p => O.project(p.map((x, d) => x - c[d]), state.sign));
    return out;
  }
  const canvas = document.getElementById('fc4'), ctx = canvas.getContext('2d');
  function draw() {
    const dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const ca = Math.cos(state.yaw), sa = Math.sin(state.yaw), cb = Math.cos(state.pitch), sb = Math.sin(state.pitch);
    const scale = Math.min(w, h) / (state.set==="link"?4.6:6.2), cx = w / 2, cy = h / 2;
    const rot = q => { const x1 = q[0] * ca - q[1] * sa, y1 = q[0] * sa + q[1] * ca; return [x1, y1 * cb - q[2] * sb, y1 * sb + q[2] * cb]; };
    const segs = [];
    for (const o of cutFibres(state.frame, state.h)) {
      const P = o.q.map(q => (q && Math.hypot(...q) < 9) ? rot(q) : null);
      for (let s = 0; s < S; s++) { const a = P[s], b = P[(s + 1) % S]; if (a && b) segs.push({ a, b, f: o.f, depth: (a[1] + b[1]) / 2 }); }
    }
    segs.sort((p, q) => q.depth - p.depth);
    ctx.lineCap = 'round';
    for (const g of segs) {
      const near = Math.max(0, Math.min(1, 0.5 - g.depth / 6));
      ctx.strokeStyle = colour(g.f, 0.7 + 0.45 * near);
      ctx.lineWidth = (state.set === 'all' ? 1.4 : 2.2) + 2.6 * near;
      ctx.beginPath(); ctx.moveTo(cx + scale * g.a[0], cy - scale * g.a[2]); ctx.lineTo(cx + scale * g.b[0], cy - scale * g.b[2]); ctx.stroke();
    }
    ctx.fillStyle = '#b9cfc8'; ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('h = '+F.heights[state.h]+' · '+(state.sign>0?'top':'bottom')+' pole',12,h-12);
    document.getElementById('f4t').textContent = state.frame+' / '+(D.frames.length-1);
    document.getElementById('f4n').textContent = SETS[state.set].length;
    document.querySelectorAll('[data-f4h]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f4h === state.h));
    document.querySelectorAll('[data-f4set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f4set === state.set));
    return segs.length;
  }
  const sl = document.getElementById('f4flow');
  sl.max = D.frames.length - 1; sl.value = state.frame;
  sl.addEventListener('input', () => { state.frame = +sl.value; draw(); });
  document.querySelectorAll('[data-f4h]').forEach(b => b.addEventListener('click', () => { state.h = +b.dataset.f4h; draw(); }));
  document.querySelectorAll('[data-f4set]').forEach(b => b.addEventListener('click', () => { state.set = b.dataset.f4set; draw(); }));
  document.getElementById('f4pole').addEventListener('click', () => { state.sign = -state.sign; draw(); });
  document.getElementById('f4start').addEventListener('click', () => { state.frame = 0; sl.value = 0; draw(); });
  document.getElementById('f4end').addEventListener('click', () => { state.frame = D.frames.length - 1; sl.value = state.frame; draw(); });
  let sweeping = false, last = 0, dir = 1;
  const sw = document.getElementById('f4sweep');
  sw.addEventListener('click', () => { sweeping = !sweeping; sw.setAttribute('aria-pressed', sweeping); sw.textContent = sweeping ? 'Stop' : 'Sweep through the cuts'; if (sweeping) requestAnimationFrame(tick); });
  function tick(ts) { if (!sweeping) return; if (ts - last > 600) { last = ts; let h = state.h + dir; if (h >= NH || h < 0) { dir = -dir; h = state.h + dir; } state.h = h; draw(); } requestAnimationFrame(tick); }
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, state.yaw, state.pitch]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; state.yaw = drag[2] + (e.clientX - drag[0]) * 0.01; state.pitch = Math.max(-1.4, Math.min(1.4, drag[3] + (e.clientY - drag[1]) * 0.01)); draw(); });
  canvas.addEventListener('pointerup', () => { drag = null; });
  addEventListener('resize', draw);
  window.__fibres4 = { draw, state };
  draw();
})();
