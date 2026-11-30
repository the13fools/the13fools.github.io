// Energy lab (Wren, 2026-11-30): the sphere energy exactly as the page writes it,
//   E(X) = (k_s/2) sum_{ij in E} (theta_ij - theta_0)^2 + (mu/n) sum_{m=0..3} f_m sum_{triples with m edges} area(x_a, x_b, x_c)^2,
// on small example graphs, minimized by projected gradient descent on S^j (points are unit vectors in R^D, D = j + 1).
// area is the chord-triangle area, which depends only on pairwise distances, so every formula below works in any D.
// The core (graphs, energy, step) runs in Node for tests; the UI attaches when a document is present.
(function (root) {
  'use strict';
  const D2R = Math.PI / 180;

  function mulberry32(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // Example graphs: n vertices, adjacency (Uint8Array n*n), clique membership, and a fixed 2D drawing for the graph view.
  function plantedGraph(n, k, p, seed) {
    const rnd = mulberry32(seed), A = new Uint8Array(n * n), clique = new Uint8Array(n);
    const order = [...Array(n).keys()].sort(() => rnd() - 0.5);
    for (let i = 0; i < k; i++) clique[order[i]] = 1;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const e = (clique[i] && clique[j]) || rnd() < p ? 1 : 0; A[i * n + j] = A[j * n + i] = e;
    }
    // drawing: everyone on a circle, in a shuffled order, so the clique is not visually grouped
    const pos = []; for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n; pos.push([Math.cos(t), Math.sin(t)]); }
    return { n, A, clique, pos };
  }
  function tinyGraph() {
    // 10 vertices: a 4-clique {0,1,2,3}, a few other edges; every primitive type occurs and is easy to see
    const n = 10, A = new Uint8Array(n * n), clique = new Uint8Array(n), E = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [2, 8], [8, 9], [5, 9], [1, 6]];
    for (const [a, b] of E) A[a * n + b] = A[b * n + a] = 1;
    for (const v of [0, 1, 2, 3]) clique[v] = 1;
    const pos = [[-0.55, 0.45], [-0.15, 0.75], [-0.6, -0.05], [-0.1, 0.15], [0.35, 0.55], [0.8, 0.35], [0.6, -0.2], [0.75, -0.7], [0.0, -0.55], [0.45, -0.95]];
    return { n, A, clique, pos };
  }
  const EXAMPLES = {
    tiny: { label: 'Ten vertices, a 4-clique', make: () => tinyGraph() },
    small: { label: '30 vertices, a 7-clique', make: () => plantedGraph(30, 7, 0.5, 11) },
    medium: { label: '60 vertices, a 10-clique', make: () => plantedGraph(60, 10, 0.5, 5) },
    none: { label: '60 vertices, no clique', make: () => plantedGraph(60, 0, 0.5, 5) },
  };
  // presets for (k_s, theta_0 in degrees, mu, f_0, f_1, f_2, f_3)
  const PRESETS = {
    spread: { label: 'Spread', ks: 5, th0: 10, mu: 10, f: [-16, 0.1, 0, 1] },
    partial: { label: 'Partly contracted', ks: 5, th0: 10, mu: 10, f: [-8, 0.1, 0, 1] },
    collapse: { label: 'Collapse', ks: 5, th0: 10, mu: 10, f: [-1, 0.1, 0, 1] },
  };

  function gauss(rnd) { let u = 0; while (u === 0) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }
  function randomStart(n, seed, D) {
    D = D || 3; const rnd = mulberry32(seed), X = new Float64Array(D * n);
    for (let i = 0; i < n; i++) { let r = 0; for (let q = 0; q < D; q++) { const g = gauss(rnd); X[D * i + q] = g; r += g * g; }
      r = Math.sqrt(r); for (let q = 0; q < D; q++) X[D * i + q] /= r; }
    return X;
  }
  function dot(X, D, i, j) { let s = 0; for (let q = 0; q < D; q++) s += X[D * i + q] * X[D * j + q]; return s; }

  // Energy and gradient. Returns { E, parts: [spring, T0, T1, T2, T3] } and fills Gr (Euclidean gradient).
  function energy(G, X, P, Gr) {
    const n = G.n, A = G.A, k = P.ks, t0 = P.th0 * D2R, s = P.mu / n, f = P.f, D = P.dim || 3;
    if (Gr) Gr.fill(0);
    const parts = [0, 0, 0, 0, 0], d = new Float64Array(n * n), dD = Gr ? new Float64Array(n * n) : null;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const c = Math.max(-1, Math.min(1, dot(X, D, i, j)));
      d[i * n + j] = 2 - 2 * c;
      if (!A[i * n + j]) continue;
      const th = Math.acos(c), dl = th - t0; parts[0] += 0.5 * k * dl * dl;
      if (Gr) { const sn = Math.sqrt(Math.max(1 - c * c, 1e-12)), g = -k * dl / sn;   // dE/dc = dE/dth * dth/dc
        for (let q = 0; q < D; q++) { Gr[D * i + q] += g * X[D * j + q]; Gr[D * j + q] += g * X[D * i + q]; } }
    }
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const d1 = d[a * n + b], eab = A[a * n + b];
      for (let c = b + 1; c < n; c++) {
        const m = eab + A[a * n + c] + A[b * n + c], w = f[m] * s; if (!w) continue;
        const d2 = d[a * n + c], d3 = d[b * n + c], q = 2 * (d1 * d2 + d1 * d3 + d2 * d3) - d1 * d1 - d2 * d2 - d3 * d3;
        parts[1 + m] += w * Math.max(q, 0) / 16;
        if (dD && q > 0) { const g = w / 16; dD[a * n + b] += g * 2 * (d2 + d3 - d1); dD[a * n + c] += g * 2 * (d1 + d3 - d2); dD[b * n + c] += g * 2 * (d1 + d2 - d3); }
      } }
    if (Gr) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const g = dD[i * n + j]; if (!g) continue;   // d_ij = 2 - 2 x_i.x_j
      for (let q = 0; q < D; q++) { Gr[D * i + q] -= 2 * g * X[D * j + q]; Gr[D * j + q] -= 2 * g * X[D * i + q]; } }
    return { E: parts.reduce((x, y) => x + y, 0), parts };
  }

  // One projected gradient step: tangent gradient, per-point move capped at maxMove degrees, then renormalize.
  function step(G, X, P, eta, maxMove, Gr) {
    const n = G.n, D = P.dim || 3, cap = (maxMove || 2) * D2R; Gr = Gr || new Float64Array(D * n);
    const out = energy(G, X, P, Gr), t = new Float64Array(D);
    for (let i = 0; i < n; i++) {
      let gd = 0; for (let q = 0; q < D; q++) gd += Gr[D * i + q] * X[D * i + q];
      let gn = 0; for (let q = 0; q < D; q++) { t[q] = Gr[D * i + q] - gd * X[D * i + q]; gn += t[q] * t[q]; }
      gn = Math.sqrt(gn); if (gn < 1e-12) continue; const mv = Math.min(eta * gn, cap);
      let r = 0; for (let q = 0; q < D; q++) { const v = X[D * i + q] - mv * t[q] / gn; X[D * i + q] = v; r += v * v; }
      r = Math.sqrt(r); for (let q = 0; q < D; q++) X[D * i + q] /= r;
    }
    return out;
  }

  // How tightly the clique sits: mean pairwise angle (degrees) of clique vertices and of all vertices.
  function cliqueSpread(G, X, D) {
    D = D || 3; const n = G.n; let sc = 0, nc = 0, sa = 0, na = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const th = Math.acos(Math.max(-1, Math.min(1, dot(X, D, i, j)))) / D2R;
      sa += th; na++; if (G.clique[i] && G.clique[j]) { sc += th; nc++; } }
    return { clique: nc ? sc / nc : NaN, all: sa / na };
  }

  // One example triple for each m (and one edge), preferring the given vertices, for highlighting.
  function examplePrimitives(G, prefer) {
    const n = G.n, A = G.A, out = { edge: null, t: [null, null, null, null] }, has = v => prefer && prefer.includes(v);
    let best = -1;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (A[i * n + j]) { const sc = has(i) + has(j); if (sc > best) { best = sc; out.edge = [i, j]; } }
    const score = [-1, -1, -1, -1];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
      const m = A[a * n + b] + A[a * n + c] + A[b * n + c], sc = has(a) + has(b) + has(c);
      if (sc > score[m]) { score[m] = sc; out.t[m] = [a, b, c]; } }
    return out;
  }


  // ---------------------------------------------------------------- UI
  function mountUI(rootEl) {
    const $ = sel => rootEl.querySelector(sel);
    const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#222';
    const TERM_COL = ['#22242f', '#7d8296', '#4f7bb5', '#7a5aa8', '#e05a1c'];   // spring, m = 0, 1, 2, 3
    const TERM_NAME = ['edge spring', 'empty triple (m = 0)', 'one edge (m = 1)', 'two edges (m = 2)', 'closed triangle (m = 3)'];
    const st = { ex: 'tiny', P: Object.assign({ dim: 3 }, JSON.parse(JSON.stringify(PRESETS.spread))), seed: 1, run: true, hi: 4, yaw: 0.6, pitch: 0.35, steps: 0 };
    let G, X, prim, Gr;
    const gc = $('#elGraph'), sc = $('#elSphere');

    function reset(newGraph) {
      if (newGraph) { G = EXAMPLES[st.ex].make(); }
      X = randomStart(G.n, st.seed, st.P.dim); Gr = new Float64Array(st.P.dim * G.n); st.steps = 0;
      const pref = []; for (let i = 0; i < G.n; i++) if (G.clique[i]) pref.push(i);
      prim = examplePrimitives(G, pref.slice(0, 4));
    }
    function sizeCanvas(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return [ctx, r.width, r.height]; }
    function highlighted() {   // list of vertex index groups to draw for the selected term
      if (st.hi === 0) return prim.edge ? [prim.edge] : [];
      const t = prim.t[st.hi - 1]; return t ? [t] : [];
    }
    function drawPrim(ctx, P2, grp, term) {
      const col = TERM_COL[term]; ctx.save(); ctx.lineWidth = 2.4; ctx.strokeStyle = col; ctx.fillStyle = col + '33';
      if (grp.length === 3) {
        const [a, b, c] = grp, e = [[a, b], [a, c], [b, c]];
        ctx.beginPath(); ctx.moveTo(...P2[a]); ctx.lineTo(...P2[b]); ctx.lineTo(...P2[c]); ctx.closePath(); ctx.fill();
        for (const [u, v] of e) { ctx.setLineDash(G.A[u * G.n + v] ? [] : [4, 3]); ctx.beginPath(); ctx.moveTo(...P2[u]); ctx.lineTo(...P2[v]); ctx.stroke(); }
      } else { ctx.beginPath(); ctx.moveTo(...P2[grp[0]]); ctx.lineTo(...P2[grp[1]]); ctx.stroke(); }
      ctx.setLineDash([]); for (const v of grp) { ctx.beginPath(); ctx.arc(...P2[v], 6, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
      ctx.restore();
    }
    function drawGraph() {
      const [ctx, w, h] = sizeCanvas(gc), n = G.n, R = Math.min(w, h) * 0.42, P2 = G.pos.map(([x, y]) => [w / 2 + R * x, h / 2 - R * y]);
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (G.A[i * n + j]) {
        const cl = G.clique[i] && G.clique[j]; ctx.strokeStyle = cl ? '#e05a1c88' : '#9aa0b455'; ctx.lineWidth = cl ? 1.3 : 0.7;
        ctx.beginPath(); ctx.moveTo(...P2[i]); ctx.lineTo(...P2[j]); ctx.stroke(); }
      for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(...P2[i], G.clique[i] ? 4.5 : 3.5, 0, 2 * Math.PI); ctx.fillStyle = G.clique[i] ? '#e05a1c' : '#9aa0b4'; ctx.fill(); }
      for (const grp of highlighted()) drawPrim(ctx, P2, grp, st.hi);
    }
    function pca3() {   // top three principal directions of the cloud (power iteration with deflation)
      const D = st.P.dim, n = G.n; if (D === 3) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      const C = new Float64Array(D * D); for (let i = 0; i < n; i++) for (let a = 0; a < D; a++) for (let b = 0; b < D; b++) C[a * D + b] += X[D * i + a] * X[D * i + b];
      const V = []; for (let k = 0; k < 3; k++) { let v = new Float64Array(D).map((_, q) => q === k ? 1 : 0.1);
        for (let it = 0; it < 60; it++) { const u = new Float64Array(D); for (let a = 0; a < D; a++) for (let b = 0; b < D; b++) u[a] += C[a * D + b] * v[b];
          for (const w of V) { let p = 0; for (let q = 0; q < D; q++) p += u[q] * w[q]; for (let q = 0; q < D; q++) u[q] -= p * w[q]; }
          let r = Math.hypot(...u); if (r < 1e-12) break; v = u.map(x => x / r); } V.push(v); }
      return V;
    }
    function drawSphere() {
      const [ctx, w, h] = sizeCanvas(sc), n = G.n, D = st.P.dim, R = Math.min(w, h) * 0.42, cx = w / 2, cy = h / 2, V = pca3();
      const cyw = Math.cos(st.yaw), syw = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
      const P3 = []; for (let i = 0; i < n; i++) { const c = V.map(v => { let s_ = 0; for (let q = 0; q < D; q++) s_ += v[q] * X[D * i + q]; return s_; });
        const x1 = cyw * c[0] + syw * c[2], z1 = -syw * c[0] + cyw * c[2], y2 = cp * c[1] - sp * z1, z2 = sp * c[1] + cp * z1; P3.push([x1, y2, z2]); }
      const P2 = P3.map(([x, y]) => [cx + R * x, cy - R * y]);
      ctx.clearRect(0, 0, w, h); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.strokeStyle = '#22242f'; ctx.lineWidth = 1; ctx.stroke();
      const idx = [...Array(n).keys()].sort((a, b) => P3[a][2] - P3[b][2]);
      for (const i of idx) { const front = P3[i][2] > 0, cl = G.clique[i]; ctx.globalAlpha = front ? 1 : 0.3;
        ctx.beginPath(); ctx.arc(...P2[i], cl ? 5 : 3.2, 0, 2 * Math.PI); ctx.fillStyle = cl ? '#e05a1c' : '#9aa0b4'; ctx.fill(); }
      ctx.globalAlpha = 1; for (const grp of highlighted()) drawPrim(ctx, P2, grp, st.hi);
      if (D > 3) { ctx.fillStyle = '#5c5d70'; ctx.font = '12px system-ui'; ctx.fillText(`S${'⁰¹²³⁴⁵⁶⁷⁸⁹'[D - 1]}, shown along its three widest directions`, 10, h - 10); }
    }
    function readout(o) {
      const sp = cliqueSpread(G, X, st.P.dim);
      $('#elStats').textContent = `step ${st.steps} · E = ${o.E.toFixed(2)}` + (isNaN(sp.clique) ? ` · mean angle between vertices ${sp.all.toFixed(0)}°` : ` · mean angle within the clique ${sp.clique.toFixed(0)}°, between all vertices ${sp.all.toFixed(0)}°`);
      rootEl.querySelectorAll('[data-term]').forEach(el => { const t = +el.dataset.term, v = el.querySelector('.el-val'); if (v) v.textContent = o.parts[t].toFixed(2); });
    }
    function eqHTML() {
      const chip = (t, html) => `<button type="button" class="el-term" data-term="${t}" style="--c:${TERM_COL[t]}" aria-pressed="${st.hi === t}">${html}<span class="el-val"></span></button>`;
      return `<span class="el-eqlabel">E(X) =</span> ` + chip(0, '<i>k</i><sub>s</sub>/2 Σ<sub>edges</sub> (θ − θ<sub>0</sub>)²') + ' + <i>μ</i>/<i>n</i> · [ ' +
        [0, 1, 2, 3].map(m => chip(m + 1, `<i>f</i><sub>${m}</sub> Σ<sub><i>m</i>=${m}</sub> area²`)).join(' + ') + ' ]';
    }
    function controlsHTML() {
      const opt = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${v.label}</option>`).join('');
      const sl = (id, lab, min, max, stp, val, t) => `<label class="el-slider" style="--c:${TERM_COL[t]}"><span>${lab}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${stp}" value="${val}"><output>${val}</output></label>`;
      return `<div class="el-row"><label>Graph <select id="elEx">${opt(EXAMPLES, st.ex)}</select></label>
        <label>Weights <select id="elPreset">${opt(PRESETS, 'spread')}</select></label>
        <label>Sphere <select id="elDim"><option value="3">S²</option><option value="5">S⁴</option><option value="9">S⁸</option></select></label>
        <button type="button" class="btn" id="elRun">Pause</button><button type="button" class="btn" id="elNew">New start</button></div>
        <div class="el-row">${sl('elKs', '<i>k</i><sub>s</sub>', 0, 10, 0.5, st.P.ks, 0)}${[0, 1, 2, 3].map(m => sl('elF' + m, `<i>f</i><sub>${m}</sub>`, -20, 4, 0.1, st.P.f[m], m + 1)).join('')}</div>`;
    }
    $('#elEq').innerHTML = eqHTML(); $('#elControls').innerHTML = controlsHTML();
    function syncSliders() { $('#elKs').value = st.P.ks; [0, 1, 2, 3].forEach(m => { $('#elF' + m).value = st.P.f[m]; });
      rootEl.querySelectorAll('.el-slider').forEach(l => { l.querySelector('output').textContent = l.querySelector('input').value; }); }
    rootEl.querySelectorAll('.el-term').forEach(b => b.addEventListener('click', () => { st.hi = +b.dataset.term; rootEl.querySelectorAll('.el-term').forEach(x => x.setAttribute('aria-pressed', x === b)); drawGraph(); drawSphere(); }));
    $('#elEx').addEventListener('change', e => { st.ex = e.target.value; reset(true); drawGraph(); });
    $('#elPreset').addEventListener('change', e => { const p = PRESETS[e.target.value]; st.P.ks = p.ks; st.P.th0 = p.th0; st.P.mu = p.mu; st.P.f = p.f.slice(); syncSliders(); reset(false); });
    $('#elDim').addEventListener('change', e => { st.P.dim = +e.target.value; reset(false); });
    $('#elRun').addEventListener('click', e => { st.run = !st.run; e.target.textContent = st.run ? 'Pause' : 'Run'; });
    $('#elNew').addEventListener('click', () => { st.seed++; reset(false); });
    $('#elKs').addEventListener('input', e => { st.P.ks = +e.target.value; syncSliders(); });
    [0, 1, 2, 3].forEach(m => $('#elF' + m).addEventListener('input', e => { st.P.f[m] = +e.target.value; syncSliders(); }));
    let drag = null;
    sc.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; sc.setPointerCapture(e.pointerId); });
    sc.addEventListener('pointermove', e => { if (!drag) return; st.yaw += (e.clientX - drag[0]) * 0.01; st.pitch += (e.clientY - drag[1]) * 0.01; drag = [e.clientX, e.clientY]; if (!st.run) drawSphere(); });
    sc.addEventListener('pointerup', () => { drag = null; });
    reset(true); drawGraph();
    let visible = true; if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(rootEl);
    window.addEventListener('resize', () => { drawGraph(); drawSphere(); });
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; if (reduce) { st.run = false; $('#elRun').textContent = 'Run'; }
    let o = energy(G, X, st.P); readout(o); drawSphere();
    (function loop() {
      if (st.run && visible) { const k = G.n > 40 ? 2 : 6; for (let i = 0; i < k; i++) { o = step(G, X, st.P, 0.05, 2, Gr); st.steps++; } readout(o); drawSphere(); }
      requestAnimationFrame(loop);
    })();
  }
  if (typeof document !== 'undefined') {
    const go = () => { const el = document.getElementById('energy-lab'); if (el) mountUI(el); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }

  const core = { EXAMPLES, PRESETS, plantedGraph, tinyGraph, randomStart, energy, step, cliqueSpread, examplePrimitives, mulberry32 };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  root.EnergyLab = core;
})(typeof globalThis !== 'undefined' ? globalThis : this);
