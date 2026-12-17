// Agent: Larch (Claude Code) · 2026-12-16 · double cuts through the 4D Willmore flow (mesh3d/run_willmore4.py)
(function () {
  const D = window.FINE;
  if (!D) { document.querySelector('.intro p').insertAdjacentHTML('afterend', '<p class="below">The mesh failed to load. Reload the page to try again.</p>'); return; }
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const P = new Uint16Array(b64(D.pent).buffer), NP = D.npent, NV = D.nv;
  const FR = D.frames, CHEN = D.chen;
  const NS = 'http://www.w3.org/2000/svg', tip = document.getElementById('tip');
  const el = (p, tag, a, txt) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a || {})) e.setAttribute(k, v); if (txt != null) e.textContent = txt; p.appendChild(e); return e; };
  const BLUE = [37, 110, 214], MID = [205, 208, 212], RED = [214, 64, 56];
  const cutColor = u => { const t = Math.max(-1, Math.min(1, u)); const [a, b, s] = t < 0 ? [MID, BLUE, -t] : [MID, RED, t]; return a.map((v, k) => v + (b[k] - v) * s); };
  const EDGES = [], TRIS = [];
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) EDGES.push([i, j]);
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) TRIS.push([[i, j], [i, k], [j, k]]);
  const eidx = (i, j) => EDGES.findIndex(e => e[0] === i && e[1] === j);
  const TRI_E = TRIS.map(t => t.map(([i, j]) => eidx(i, j)));
  const state = { frame: 0, w: 0, v: 0, yaw: -0.6, pitch: 0.35 };
  const cache = new Map();
  function frameX(i) {
    if (!cache.has(i)) {
      const q = new Int16Array(b64(FR[i].X).buffer), X = new Float32Array(q.length);
      for (let k = 0; k < q.length; k++) X[k] = q[k] * D.scale;
      let lo = [Infinity, Infinity], hi = [-Infinity, -Infinity], c = [0, 0, 0, 0, 0];
      for (let v = 0; v < NV; v++) {
        for (let d = 0; d < 5; d++) c[d] += X[5 * v + d] / NV;
        lo = [Math.min(lo[0], X[5 * v + 4]), Math.min(lo[1], X[5 * v + 3])];
        hi = [Math.max(hi[0], X[5 * v + 4]), Math.max(hi[1], X[5 * v + 3])];
      }
      cache.set(i, { X, c, lo, hi, ext: Math.max(...X.map(Math.abs)) });
    }
    return cache.get(i);
  }
  // double cut: x4 = cw (first), x3 = cv (second); returns polygons in (x0, x1, x2)
  function cut(i, cw, cv) {
    const { X } = frameX(i);
    // Break ties where the slice coincides with a grid face.
    cw+=1.39e-6; cv+=2.17e-6;
    const polys = [];
    const a = new Float64Array(5), b = new Float64Array(5);
    for (let k = 0; k < NP; k++) {
      let pos = 0;
      for (let j = 0; j < 5; j++) { const v = P[5 * k + j]; a[j] = X[5 * v + 4] - cw; b[j] = X[5 * v + 3] - cv; if (a[j] > 0) pos++; }
      if (pos === 0 || pos === 5) continue;
      const pts = new Array(10).fill(null);           // first-cut points on crossing edges: [x0,x1,x2,b]
      EDGES.forEach(([p, q], e) => {
        if ((a[p] > 0) === (a[q] > 0)) return;
        const t = a[p] / (a[p] - a[q]), vp = P[5 * k + p], vq = P[5 * k + q];
        pts[e] = [0, 1, 2].map(d => X[5 * vp + d] + t * (X[5 * vq + d] - X[5 * vp + d])).concat([b[p] + t * (b[q] - b[p])]);
      });
      const out = [];
      for (const te of TRI_E) {                       // a crossing triangle gives a segment
        const s = te.filter(e => pts[e]);
        if (s.length !== 2) continue;
        const A = pts[s[0]], B = pts[s[1]];
        if ((A[3] > 0) === (B[3] > 0)) continue;
        const t = A[3] / (A[3] - B[3]);
        out.push([0, 1, 2].map(d => A[d] + t * (B[d] - A[d])));
      }
      if (out.length < 3) continue;
      const c = [0, 1, 2].map(d => out.reduce((s, p) => s + p[d], 0) / out.length);
      const e1 = [0, 1, 2].map(d => out[0][d] - c[d]);
      let nrm = null;
      for (let m = 1; m < out.length; m++) {
        const e = [0, 1, 2].map(d => out[m][d] - c[d]);
        const n = [e1[1] * e[2] - e1[2] * e[1], e1[2] * e[0] - e1[0] * e[2], e1[0] * e[1] - e1[1] * e[0]];
        if (Math.hypot(...n) > (nrm ? Math.hypot(...nrm) : 1e-12)) nrm = n;
      }
      if (!nrm) continue;
      const e2 = [nrm[1] * e1[2] - nrm[2] * e1[1], nrm[2] * e1[0] - nrm[0] * e1[2], nrm[0] * e1[1] - nrm[1] * e1[0]];
      out.sort((p, q) => {
        const ang = r => { const d = [0, 1, 2].map(k2 => r[k2] - c[k2]); return Math.atan2(d[0] * e2[0] + d[1] * e2[1] + d[2] * e2[2], d[0] * e1[0] + d[1] * e1[1] + d[2] * e1[2]); };
        return ang(p) - ang(q);
      });
      out.normal=nrm;
      polys.push(out);
    }
    return polys;
  }
  function draw(canvas, polys, scale, rgb, ref) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const ca = Math.cos(state.yaw), sa = Math.sin(state.yaw), cb = Math.cos(state.pitch), sb = Math.sin(state.pitch);
    const s = Math.min(w, h) * scale, cx = w / 2, cy = h / 2;
    const rot = q => { const x1 = q[0] * ca - q[1] * sa, y1 = q[0] * sa + q[1] * ca; return [x1, y1 * cb - q[2] * sb, y1 * sb + q[2] * cb]; };
    const Lt = [-0.4, -0.7, 0.6], ln = Math.hypot(...Lt);
    const out = polys.map(p => {
      const V = p.map(rot);
      // Near a vertex the first three points can be nearly collinear.
      const n=rot(p.normal), nn=Math.hypot(...n);
      return { V, depth: V.reduce((t, q) => t + q[1], 0) / V.length, lam: Math.abs((n[0] * Lt[0] + n[1] * Lt[1] + n[2] * Lt[2]) / (nn * ln)) };
    }).sort((p, q) => q.depth - p.depth);
    for (const o of out) {
      const sh = 0.55 + 0.45 * o.lam;
      ctx.fillStyle = ctx.strokeStyle = `rgb(${rgb.map(x => Math.round(x * sh)).join(',')})`;
      ctx.beginPath(); o.V.forEach((q, i) => { const X = cx + s * q[0], Y = cy - s * q[2]; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
      ctx.closePath(); ctx.fill(); ctx.lineWidth = 0.5; ctx.stroke();
    }
    if (ref && ref.rho > 0) {
      const c = rot(ref.c);
      ctx.setLineDash([5, 4]); ctx.strokeStyle = '#536968'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx + s * c[0], cy - s * c[2], s * ref.rho, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
    }
    return out.length;
  }
  const main = document.getElementById('cv'), strip = document.getElementById('strip');
  const CUTS = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];
  strip.innerHTML = CUTS.map((u, k) => `<figure><canvas data-k="${k}"></canvas><figcaption id="cap${k}"></figcaption></figure>`).join('');
  const wRange = () => { const f = frameX(state.frame); return Math.max(-f.lo[0], f.hi[0]); };
  const vRange = () => { const f = frameX(state.frame); return Math.max(-f.lo[1], f.hi[1]); };
  strip.querySelectorAll('canvas').forEach(cv => cv.addEventListener('click', () => { state.w = CUTS[+cv.dataset.k] * wRange(); wsl.value = Math.round(CUTS[+cv.dataset.k] * 100); render(); }));
  function render(full = true) {
    const f = FR[state.frame], fx = frameX(state.frame), last = FR[FR.length - 1];
    const scale = 0.28 / Math.max(...FR.map((_, i) => i === 0 || i === FR.length - 1 ? frameX(i).ext : 0));
    const wr = wRange();
    const rho = Math.sqrt(Math.max(last.r * last.r - (state.w - fx.c[4]) ** 2 - (state.v - fx.c[3]) ** 2, 0));
    const n = draw(main, cut(state.frame, state.w, state.v), scale, cutColor(state.w / wr), { c: [fx.c[0], fx.c[1], fx.c[2]], rho });
    document.getElementById('v-desc').textContent=n?n+' intersected cells':'Empty cut. Move both sliders toward the middle.';
    document.getElementById('advance').disabled=state.frame===FR.length-1;
    strip.querySelectorAll('canvas').forEach((cv, k) => {
      const c = CUTS[k] * wr;
      if(full)draw(cv, cut(state.frame, c, state.v), scale, cutColor(CUTS[k]));
      cv.classList.toggle('on', Math.abs(c - state.w) < 0.02 * wr);
      document.getElementById('cap' + k).textContent = 'w = ' + c.toFixed(2);
    });
    document.getElementById('wmark').style.left = (50 + 50 * state.w / wr) + '%';
    for (const [id, val] of [['v-w', state.w], ['v-v', state.v], ['w-read', state.w], ['vv-read', state.v]]) document.getElementById(id).textContent = val.toFixed(2);
    document.getElementById('t-read').textContent = state.frame+' / '+(FR.length-1);
    document.getElementById('r-w4').textContent = f.W4.toFixed(0);
    document.getElementById('r-mem').textContent = (Math.abs(f.mem) < 5e-4 ? 0 : f.mem).toFixed(3);
    document.getElementById('r-round').textContent = (100 * f.round).toFixed(2) + '%';
    document.getElementById('r-newton').textContent = state.frame ? f.newton : '–';
    charts();
    return n;
  }
  function charts() {
    const mk = (id, val, lo, hi, ticks, fmt, ref) => {
      const svg = document.getElementById(id); svg.innerHTML = '';
      const W = 520, H = 230, L = 52, R = W - 20, T = 14, B = H - 36;

      const X = t => L + FR.findIndex(f=>f.t===t)/(FR.length-1) * (R - L), Y = v => B - (Math.log10(Math.max(v, lo)) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)) * (B - T);
      for (const v of ticks) { el(svg, 'line', { x1: L, x2: R, y1: Y(v), y2: Y(v), stroke: 'var(--grid)' }); el(svg, 'text', { x: L - 6, y: Y(v) + 4, 'text-anchor': 'end' }, fmt(v)); }
      if (ref) { el(svg, 'line', { x1: L, x2: R, y1: Y(ref), y2: Y(ref), stroke: '#8a9a92', 'stroke-dasharray': '5 4' }); el(svg, 'text', { x: R - 4, y: Y(ref) - 5, 'text-anchor': 'end', class: 'lab' }, 'Chen’s bound'); }
      for (const t of [0,5,10,15,20,25,30]) el(svg, 'text', { x: X(FR[t].t), y: B + 16, 'text-anchor': 'middle' }, t);
      el(svg, 'line', { x1: L, x2: R, y1: B, y2: B, stroke: 'var(--axis)' });
      el(svg, 'text', { x: (L + R) / 2, y: H - 4, 'text-anchor': 'middle' }, 'solver step');
      const fr = FR;
      el(svg, 'path', { d: fr.map((f, i) => `${i ? 'L' : 'M'}${X(f.t)},${Y(val(f))}`).join(''), fill: 'none', stroke: 'var(--s1)', 'stroke-width': 2.2 });
      fr.forEach((f, i) => { const c = el(svg, 'circle', { cx: X(f.t), cy: Y(val(f)), r: 7, class: 'hit' }); c.addEventListener('mousemove', e => { tip.innerHTML = `t ${f.t.toFixed(4)}<br>∫|H|⁴ <b>${f.W4.toFixed(0)}</b> (${(100 * (f.W4 / CHEN - 1)).toFixed(1)}% vs bound)<br>out of round ${(100 * f.round).toFixed(2)}%`; tip.hidden = false; tip.style.left = Math.min(e.clientX + 14, innerWidth - 270) + 'px'; tip.style.top = e.clientY + 14 + 'px'; }); c.addEventListener('mouseleave', () => { tip.hidden = true; }); c.addEventListener('click', () => setFrame(i)); });
      { const f = FR[state.frame]; el(svg, 'circle', { cx: X(f.t), cy: Y(val(f)), r: 5, fill: 'var(--s1)', stroke: 'var(--surface)', 'stroke-width': 2 }); }
    };
    mk('ch', f => f.W4 / CHEN, 0.93, 5.2, [1, 2, 3, 4, 5], v => v + '×', 1);
    mk('ch2', f => f.round, 0.02, 0.20, [0.02, 0.05, 0.1, 0.2], v => +(v * 100).toPrecision(1) + '%');
  }
  const flow = document.getElementById('flow'), wsl = document.getElementById('wcut'), vsl = document.getElementById('vcut');
  flow.max = FR.length - 1;
  function setFrame(i) { if(playF)pf.click(); tip.hidden=true; state.frame = i; flow.value = i; state.w = +wsl.value / 100 * wRange(); state.v = +vsl.value / 100 * vRange(); render(); }
  flow.addEventListener('input', () => setFrame(+flow.value));
  wsl.addEventListener('input', () => { state.w = +wsl.value / 100 * wRange(); render(false); });
  vsl.addEventListener('input', () => { state.v = +vsl.value / 100 * vRange(); render(); });
  document.getElementById('f0').addEventListener('click', () => setFrame(0));
  document.getElementById('f1').addEventListener('click', () => setFrame(FR.length - 1));
  let playF = false, playS = false, lastT = 0, dir = 1, running = false;
  const pf = document.getElementById('play'), ps = document.getElementById('sweep');
  pf.addEventListener('click', () => { playF = !playF; pf.setAttribute('aria-pressed', playF); pf.textContent = playF ? 'Pause' : 'Play flow'; if (playF && state.frame === FR.length - 1) setFrame(0); kick(); });
  ps.addEventListener('click', () => { playS = !playS; ps.setAttribute('aria-pressed', playS); ps.textContent = playS ? 'Stop sweep' : 'Sweep the first cut'; kick(); });
  function kick() { if (!running && (playF || playS)) { running = true; requestAnimationFrame(tick); } }
  function tick(ts) {
    if (!playF && !playS) { running = false; return; }
    if (ts - lastT > 155) {
      lastT = ts;
      if (playF) { if (state.frame < FR.length - 1) { state.frame++; flow.value = state.frame; state.w = +wsl.value / 100 * wRange(); state.v = +vsl.value / 100 * vRange(); } else { playF = false; pf.setAttribute('aria-pressed', false); pf.textContent = 'Play flow'; } }
      if (playS) { let v = +wsl.value + 4 * dir; if (v > 100 || v < -100) { dir = -dir; v = Math.max(-100, Math.min(100, v)); } wsl.value = v; state.w = v / 100 * wRange(); }
      render(playF);
    }
    requestAnimationFrame(tick);
  }
  let drag = null;
  main.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, state.yaw, state.pitch]; main.setPointerCapture(e.pointerId); });
  main.addEventListener('pointermove', e => { if (!drag) return; state.yaw = drag[2] + (e.clientX - drag[0]) * 0.01; state.pitch = Math.max(-1.4, Math.min(1.4, drag[3] + (e.clientY - drag[1]) * 0.01)); render(false); });
  main.addEventListener('pointerup', () => { drag = null; render(); });
  addEventListener('resize', () => render());

  document.getElementById('advance').onclick=()=>setFrame(Math.min(state.frame+1,FR.length-1));
  document.getElementById('read').innerHTML='The estimate falls from <b>33,043 to 11,640</b> on the first step. By step 10 it reaches <b>7,282</b>. The next 20 steps bring it to <b>7,275</b>, about 8% above the smooth round value. The chart measures bending with the current cell volumes. The solver uses different weights. <a href="#terms">Try changing the weights below ↓</a>';
  const size=document.getElementById('size');
  size.oninput=()=>{
    const s=size.value/100, cost=s**12;
    document.getElementById('ratio').textContent=s.toFixed(2)+'×';
    document.getElementById('fixed').value=cost;
    document.getElementById('cost').textContent=cost.toPrecision(4)+'×';
    document.getElementById('response').textContent=s===1?'Try 0.50×. Which score changes?':'The shape is identical. The fixed-weight bending term is now '+(cost*100).toPrecision(3)+'% of its original value. The bars exclude the other penalties.';
  };
  size.oninput();
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return;
    if(playF)pf.click();
    if(playS)ps.click();
    const sweep=document.getElementById('f4sweep');
    if(sweep.getAttribute('aria-pressed')==='true')sweep.click();
  });
  window.__shell4 = { render, setFrame, state, data: D, cut };
  setFrame(location.hash==='#finish'?FR.length-1:0);
  window.addEventListener('hashchange',()=>{if(location.hash==='#finish')setFrame(FR.length-1)});
})();
