// Energy lab (Wren, 2026-11-30): the sphere energy exactly as the page writes it,
//   E(X) = (k_s/2) sum_{edges} (theta_ij - theta_0)^2 + c_r sum_{non-edges} exp(-theta^2 / 2 s_r^2)
//        + (mu/n) sum_m f_m sum_{triples with m edges} area^2
//        + w_1 sum_{m = 1: edge ab, lone c} exp(-phi^2 / 2 s_1^2),  phi = angle(c, midpoint of ab)      (lone vertex pushed off the edge)
//        + w_2 sum_{m = 2: path a-c-b} exp(-(th_ac^2 + th_bc^2 + th_ab^2) / 2 s_2^2)                   (open ends pushed apart)
// as in the recorded runs' solver (transport-solver.js: springGrad 'layout', famGrad, wedgeGrad), without the transport step.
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
    ex17: { label: '17 vertices, a 5-clique', make: () => plantedGraph(17, 5, 0.3, 3) },   // edge density 0.3 so the drawing stays readable
    tiny: { label: '10 vertices, a 4-clique', make: () => tinyGraph() },
    small: { label: '30 vertices, a 7-clique', make: () => plantedGraph(30, 7, 0.5, 11) },
    medium: { label: '60 vertices, a 10-clique', make: () => plantedGraph(60, 10, 0.5, 5) },
    n120: { label: '120 vertices, a 12-clique', make: () => plantedGraph(120, 12, 0.5, 5) },   // the phase figure's graph
    none: { label: '60 vertices, no clique', make: () => plantedGraph(60, 0, 0.5, 5) },
  };
  // presets for (k_s, theta_0 in degrees, mu, f_0, f_1, f_2, f_3)
  const PRESETS = {
    gather: { label: 'Gather (recorded stage 1)', ks: 5, th0: 10, mu: 10, f: [-8, 0.1, 0.1, 4], rc: 0.5, rs: 30, w1: 1, s1: 15, w2: 1, s2: 15 },
    quench: { label: 'Quench (recorded stage 2)', ks: 5, th0: 10, mu: 10, f: [-16, 0.1, 0, 1], rc: 0, rs: 30, w1: 0, s1: 15, w2: 0, s2: 15 },
    collapse: { label: 'Collapse', ks: 5, th0: 10, mu: 10, f: [-1, 0.1, 0, 1], rc: 0, rs: 30, w1: 0, s1: 15, w2: 0, s2: 15 },
  };
  PRESETS.spread = PRESETS.quench;

  const PHASE_STEPS = 320;
  // Mean pairwise angles (degrees) after 320 steps on the n120 graph, three starts per ratio (phase_sweep.json behind phases.svg):
  // within the clique, within a random 12-set of non-clique vertices, and over all vertices.
  const PHASE_CURVE = { r: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4],
    clique: [52.9, 45.2, 41.0, 38.2, 36.2, 28.1, 24.2, 17.3, 15.8, 7.4, 8.1, 8.1, 7.2, 8.2, 7.4, 8.9, 7.2],
    all: [88.5, 88.2, 87.7, 85.2, 77.8, 65.0, 55.3, 45.2, 27.7, 8.6, 9.2, 9.2, 8.3, 9.0, 8.1, 9.7, 8.0],
    control: [93.0, 90.8, 91.5, 90.5, 83.6, 78.6, 71.5, 61.6, 42.0, 8.0, 9.5, 9.4, 8.3, 8.8, 8.1, 9.7, 7.9] };
  function phaseWeights(ratio) {
    return { ...PRESETS.quench, ks: 1, f: [-4, 0, 0, 4 * ratio], dim: 3 };
  }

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
    const parts = [0, 0, 0, 0, 0, 0, 0, 0], d = new Float64Array(n * n), dD = Gr ? new Float64Array(n * n) : null;   // spring, area m0..m3, non-edge, E1, E2
    const rc = P.rc || 0, rs2 = 2 * ((P.rs || 30) * D2R) ** 2, w1 = P.w1 || 0, s12 = ((P.s1 || 15) * D2R) ** 2, w2 = P.w2 || 0, s22 = ((P.s2 || 15) * D2R) ** 2;
    const pairG = (i, j, dEdth, c) => { if (!Gr) return; const g = -dEdth / Math.sqrt(Math.max(1 - c * c, 1e-12));   // dE/dx_i = dE/dth * (-x_j / sin th)
      for (let q = 0; q < D; q++) { Gr[D * i + q] += g * X[D * j + q]; Gr[D * j + q] += g * X[D * i + q]; } };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const c = Math.max(-1, Math.min(1, dot(X, D, i, j)));
      d[i * n + j] = 2 - 2 * c;
      if (!A[i * n + j]) { if (rc) { const th = Math.acos(c), e = rc * Math.exp(-th * th / rs2); parts[5] += e; pairG(i, j, -e * 2 * th / rs2, c); } continue; }
      const th = Math.acos(c), dl = th - t0; parts[0] += 0.5 * k * dl * dl;
      if (Gr) { const sn = Math.sqrt(Math.max(1 - c * c, 1e-12)), g = -k * dl / sn;   // dE/dc = dE/dth * dth/dc
        for (let q = 0; q < D; q++) { Gr[D * i + q] += g * X[D * j + q]; Gr[D * j + q] += g * X[D * i + q]; } }
    }
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const d1 = d[a * n + b], eab = A[a * n + b];
      for (let c = b + 1; c < n; c++) {
        const eac = A[a * n + c], ebc = A[b * n + c], m = eab + eac + ebc, w = f[m] * s;
        const d2 = d[a * n + c], d3 = d[b * n + c];
        if (w) { const q = 2 * (d1 * d2 + d1 * d3 + d2 * d3) - d1 * d1 - d2 * d2 - d3 * d3;
          parts[1 + m] += w * Math.max(q, 0) / 16;
          if (dD && q > 0) { const g = w / 16; dD[a * n + b] += g * 2 * (d2 + d3 - d1); dD[a * n + c] += g * 2 * (d1 + d3 - d2); dD[b * n + c] += g * 2 * (d1 + d2 - d3); } }
        if (m === 1 && w1) {   // edge (u, v), lone vertex z pushed away from the edge's midpoint
          const [u, v, z] = eab ? [a, b, c] : eac ? [a, c, b] : [b, c, a];
          let mn = 0; for (let q = 0; q < D; q++) { const t = X[D * u + q] + X[D * v + q]; mn += t * t; } mn = Math.sqrt(mn);
          if (mn > 1e-9) { let uu = 0; for (let q = 0; q < D; q++) uu += X[D * z + q] * (X[D * u + q] + X[D * v + q]) / mn; uu = Math.max(-1, Math.min(1, uu));
            const ph = Math.acos(uu), e = w1 * Math.exp(-ph * ph / (2 * s12)); parts[6] += e;
            if (Gr) { const sn = Math.sqrt(Math.max(1 - uu * uu, 0)), gu = sn > 1e-9 ? e * ph / (s12 * sn) : e / s12;
              for (let q = 0; q < D; q++) { const Mq = (X[D * u + q] + X[D * v + q]) / mn; Gr[D * z + q] += gu * Mq; const tq = gu * (X[D * z + q] - uu * Mq) / mn; Gr[D * u + q] += tq; Gr[D * v + q] += tq; } } } }
        if (m === 2 && w2) {   // path u-z-v with uv a non-edge: open ends pushed apart
          const pr = [[a, b, d1], [a, c, d2], [b, c, d3]], th = pr.map(([, , dd]) => Math.acos(Math.max(-1, Math.min(1, 1 - dd / 2))));
          const e = w2 * Math.exp(-(th[0] ** 2 + th[1] ** 2 + th[2] ** 2) / (2 * s22));
          if (e > 1e-12) { parts[7] += e; pr.forEach(([i, j, dd], k) => pairG(i, j, -e * th[k] / s22, 1 - dd / 2)); } }
      } }
    if (Gr) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const g = dD[i * n + j]; if (!g) continue;   // d_ij = 2 - 2 x_i.x_j
      for (let q = 0; q < D; q++) { Gr[D * i + q] -= 2 * g * X[D * j + q]; Gr[D * j + q] -= 2 * g * X[D * i + q]; } }
    return { E: parts.reduce((x, y) => x + y, 0), parts };   // parts: [spring, area m0, m1, m2, m3, non-edge, E1, E2]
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
    const n = G.n, A = G.A, out = { edge: null, nonedge: null, t: [null, null, null, null] }, has = v => prefer && prefer.includes(v);
    let best = -1, bestN = -1;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const sc = has(i) + has(j);
      if (A[i * n + j]) { if (sc > best) { best = sc; out.edge = [i, j]; } } else if (sc > bestN) { bestN = sc; out.nonedge = [i, j]; } }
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
    // terms: 0 edge spring, 1 non-edge repulsion, 2 empty triple, 3 one edge, 4 two edges, 5 closed triangle
    const TERM_COL = ['#22242f', '#3f8f86', '#7d8296', '#4f7bb5', '#7a5aa8', '#e05a1c'];
    const st = { ex: 'n120', P: phaseWeights(1.75), seed: 1, run: false, hi: 5, yaw: 0.6, pitch: 0.35, steps: 0 };
    const phaseButtons = [...rootEl.querySelectorAll('[data-weight-ratio]')];
    const ratioInput = $('#elRatio'), ratioOutput = $('#elRatioValue'), phaseStatus = $('#elPhaseStatus');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let activeRatio = null;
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
      if (st.hi === null) return [];
      if (st.hi === 0) return prim.edge ? [prim.edge] : [];
      if (st.hi === 1) return prim.nonedge ? [prim.nonedge] : [];
      const t = prim.t[st.hi - 2]; return t ? [t] : [];
    }
    function drawPrim(ctx, P2, grp, term) {
      const col = TERM_COL[term]; ctx.save(); ctx.lineWidth = 2.4; ctx.strokeStyle = col; ctx.fillStyle = col + '33';
      if (grp.length === 3) {
        const [a, b, c] = grp, e = [[a, b], [a, c], [b, c]];
        ctx.beginPath(); ctx.moveTo(...P2[a]); ctx.lineTo(...P2[b]); ctx.lineTo(...P2[c]); ctx.closePath(); ctx.fill();
        for (const [u, v] of e) { ctx.setLineDash(G.A[u * G.n + v] ? [] : [4, 3]); ctx.beginPath(); ctx.moveTo(...P2[u]); ctx.lineTo(...P2[v]); ctx.stroke(); }
      } else { ctx.setLineDash(G.A[grp[0] * G.n + grp[1]] ? [] : [4, 3]); ctx.beginPath(); ctx.moveTo(...P2[grp[0]]); ctx.lineTo(...P2[grp[1]]); ctx.stroke(); }
      ctx.setLineDash([]); for (const v of grp) { ctx.beginPath(); ctx.arc(...P2[v], 6, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
      ctx.restore();
    }
    function drawGraph() {
      const [ctx, w, h] = sizeCanvas(gc), n = G.n, R = Math.min(w, h) * 0.42, P2 = G.pos.map(([x, y]) => [w / 2 + R * x, h / 2 - R * y]);
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (G.A[i * n + j]) {
        const cl = G.clique[i] && G.clique[j]; ctx.strokeStyle = cl ? '#e05a1c88' : n > 60 ? '#9aa0b414' : '#9aa0b455'; ctx.lineWidth = cl ? 1.3 : 0.7;
        ctx.beginPath(); ctx.moveTo(...P2[i]); ctx.lineTo(...P2[j]); ctx.stroke(); }
      for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(...P2[i], (G.clique[i] ? 4.5 : 3.5) * (n > 60 ? 0.75 : 1), 0, 2 * Math.PI); ctx.fillStyle = G.clique[i] ? '#e05a1c' : '#9aa0b4'; ctx.fill(); }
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
      // faint equator and two meridians, rotated with the view, so the sphere reads as 3D (back halves fainter)
      for (const circ of [t => [Math.cos(t), 0, Math.sin(t)], t => [Math.cos(t), Math.sin(t), 0], t => [0, Math.cos(t), Math.sin(t)]]) {
        let prev = null;
        for (let s_ = 0; s_ <= 72; s_++) { const c = circ(2 * Math.PI * s_ / 72), x1 = cyw * c[0] + syw * c[2], z1 = -syw * c[0] + cyw * c[2], y2 = cp * c[1] - sp * z1, z2 = sp * c[1] + cp * z1, p = [cx + R * x1, cy - R * y2, z2];
          if (prev) { ctx.strokeStyle = (prev[2] + p[2]) > 0 ? '#9aa0b455' : '#9aa0b422'; ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); } prev = p; } }
      const idx = [...Array(n).keys()].sort((a, b) => P3[a][2] - P3[b][2]);
      for (const i of idx) { const front = P3[i][2] > 0, cl = G.clique[i]; ctx.globalAlpha = front ? 1 : 0.3;
        ctx.beginPath(); ctx.arc(...P2[i], cl ? 5 : 3.2, 0, 2 * Math.PI); ctx.fillStyle = cl ? '#e05a1c' : '#9aa0b4'; ctx.fill(); }
      ctx.globalAlpha = 1; for (const grp of highlighted()) drawPrim(ctx, P2, grp, st.hi);
      if (D > 3) { ctx.fillStyle = '#5c5d70'; ctx.font = '12px system-ui'; ctx.fillText(`S${'⁰¹²³⁴⁵⁶⁷⁸⁹'[D - 1]}, shown along its three widest directions`, 10, h - 10); }
    }
    function readout(o) {
      const sp = cliqueSpread(G, X, st.P.dim);
      $('#elStats').innerHTML = (Number.isNaN(sp.clique) ? '' : `<b style="color:#e05a1c">Clique: ${sp.clique.toFixed(0)}°</b> apart on average · `) + `<b>all vertices: ${sp.all.toFixed(0)}°</b> · step ${st.steps}`;
      drawChart(sp);
      const pt = [o.parts[0], o.parts[5], o.parts[1], o.parts[2] + o.parts[6], o.parts[3] + o.parts[7], o.parts[4]];
      rootEl.querySelectorAll('[data-term]').forEach(el => { const t = +el.dataset.term, v = el.querySelector('.el-val'); if (v) v.textContent = pt[t].toFixed(2); });
    }
    function eqHTML() {
      const chip = (t, html) => `<button type="button" class="el-term" data-term="${t}" style="--c:${TERM_COL[t]}" aria-pressed="${st.hi === t}">${html}<span class="el-val"></span></button>`;
      return `<span class="el-eqlabel">E(X) =</span> ` + [
        chip(0, '<i>k</i><sub>s</sub>/2 Σ<sub>edges</sub> (θ − θ<sub>0</sub>)²'),
        chip(1, '<i>c</i> Σ<sub>non-edges</sub> e<sup>−θ²/2σ²</sup>'),
        chip(2, '<i>μf</i><sub>0</sub>/<i>n</i> Σ<sub><i>m</i>=0</sub> area²'),
        chip(3, '<i>w</i><sub>1</sub> Σ<sub><i>m</i>=1</sub> e<sup>−φ²/2σ²</sup>'),
        chip(4, '<i>w</i><sub>2</sub> Σ<sub><i>m</i>=2</sub> e<sup>−Σθ²/2σ²</sup>'),
        chip(5, '<i>μf</i><sub>3</sub>/<i>n</i> Σ<sub><i>m</i>=3</sub> area²')].join(' + ');
    }
    function controlsHTML() {
      const opt = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${v.label}</option>`).join('');
      const sl = (id, lab, min, max, stp, val, t) => `<label class="el-slider" style="--c:${TERM_COL[t]}"><span>${lab}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${stp}" value="${val}"><output>${val}</output></label>`;
      return `<div class="el-row"><label>Graph <select id="elEx">${opt(EXAMPLES, st.ex)}</select></label>
        <label>Weights <select id="elPreset"><option value="" selected>Custom</option>${opt({ gather: PRESETS.gather, quench: PRESETS.quench, collapse: PRESETS.collapse }, '')}</select></label>
        <label>Sphere <select id="elDim"><option value="3">S²</option><option value="5">S⁴</option><option value="9">S⁸</option></select></label>
        <button type="button" class="btn" id="elRun">Run</button><button type="button" class="btn" id="elNew">New start</button></div>
        <div class="el-row">${sl('elKs', '<i>k</i><sub>s</sub>', 0, 10, 0.5, st.P.ks, 0)}${sl('elRc', '<i>c</i>', 0, 2, 0.1, st.P.rc, 1)}${sl('elF0', '<i>f</i><sub>0</sub>', -20, 0, 0.5, st.P.f[0], 2)}${sl('elW1', '<i>w</i><sub>1</sub>', 0, 3, 0.1, st.P.w1, 3)}${sl('elW2', '<i>w</i><sub>2</sub>', 0, 3, 0.1, st.P.w2, 4)}${sl('elF3', '<i>f</i><sub>3</sub>', 0, 16, 0.1, st.P.f[3], 5)}</div>
        <p class="el-note"><i>m</i> counts the edges of a triple. Angle φ measures the distance from the lone vertex to the edge midpoint. Presets set the mixed-triple area weights <i>f</i><sub>1</sub> and <i>f</i><sub>2</sub>.</p>`;
    }
    $('#elEq').innerHTML = eqHTML(); $('#elControls').innerHTML = controlsHTML();
    function syncSliders() { $('#elKs').value = st.P.ks; $('#elRc').value = st.P.rc; $('#elF0').value = st.P.f[0]; $('#elW1').value = st.P.w1; $('#elW2').value = st.P.w2; $('#elF3').value = st.P.f[3];
      rootEl.querySelectorAll('.el-slider').forEach(l => { l.querySelector('output').textContent = l.querySelector('input').value; }); }
    function setRunning(run) {
      st.run = run;
      $('#elRun').textContent = run ? 'Pause' : 'Run';
    }
    function setActiveRatio(ratio) {
      activeRatio = ratio;
      phaseButtons.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.weightRatio) === ratio));
    }
    function selectTerm(term) {
      st.hi = term;
      rootEl.querySelectorAll('.el-term').forEach(button => {
        button.setAttribute('aria-pressed', Number(button.dataset.term) === term);
      });
    }
    function drawChart(sp) {   // the sweep behind phases.svg, with this run's current angles marked at its ratio
      const cv = $('#elChart'); if (!cv) return; const [ctx, w, h] = sizeCanvas(cv), L = 34, Rm = 8, T = 16, B = 26;
      const xs = r => L + (w - L - Rm) * r / 4, ys = a => T + (h - T - B) * (1 - a / 100);
      ctx.clearRect(0, 0, w, h); ctx.font = '11px system-ui'; ctx.textBaseline = 'middle';
      [[0, 1.1, '#f1f0f5', 'spread', '#5c5d70'], [1.1, 2.1, '#fbe6d6', 'clique gathers', '#e05a1c'], [2.1, 4, '#eceaf2', 'all collapse', '#5c5d70']].forEach(([a, b, f, t, c]) => {
        ctx.fillStyle = f; ctx.fillRect(xs(a), T, xs(b) - xs(a), h - T - B); ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.fillText(t, (xs(a) + xs(b)) / 2, T - 8); });
      ctx.fillStyle = '#5c5d70'; ctx.textAlign = 'right'; [0, 45, 90].forEach(a => ctx.fillText(a + '°', L - 4, ys(a)));
      ctx.textAlign = 'center'; [0, 1, 2, 3, 4].forEach(r => ctx.fillText(r, xs(r), h - B + 10)); ctx.fillText('closed-triangle pull ÷ empty-triple push', (L + w) / 2, h - 6);
      [['all', '#22242f', []], ['control', '#9aa0b4', [4, 3]], ['clique', '#e05a1c', []]].forEach(([k, c, d]) => {
        ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.setLineDash(d); ctx.beginPath(); PHASE_CURVE.r.forEach((r, i) => { const x = xs(r), y = ys(PHASE_CURVE[k][i]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); });
      ctx.setLineDash([]);
      if (activeRatio !== null && st.ex === 'n120') { const x = xs(activeRatio); ctx.strokeStyle = '#22242f55'; ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, h - B); ctx.stroke();
        [[sp.all, '#22242f'], [sp.clique, '#e05a1c']].forEach(([a, c]) => { if (Number.isNaN(a)) return; ctx.beginPath(); ctx.arc(x, ys(a), 4.5, 0, 2 * Math.PI); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }); }
    }
    function showState() {
      readout(energy(G, X, st.P));
      drawGraph();
      drawSphere();
    }
    function runPhase(ratio) {
      setActiveRatio(ratio);
      ratioInput.value = ratio;
      ratioOutput.value = ratio;
      st.P = phaseWeights(ratio);
      st.ex = 'n120';
      st.seed = 1;
      selectTerm(null);
      $('#elEx').value = st.ex;
      $('#elDim').value = st.P.dim;
      $('#elPreset').value = '';
      reset(true);
      syncSliders();
      phaseStatus.textContent = `Relaxing at ratio ${ratio} from the shared starting layout.`;
      showState();
      setRunning(true);
    }
    function leaveComparison() {
      setActiveRatio(null);
      phaseStatus.textContent = 'Custom settings.';
    }
    phaseButtons.forEach(button => button.addEventListener('click', () => runPhase(Number(button.dataset.weightRatio))));
    ratioInput.addEventListener('input', () => { ratioOutput.value = ratioInput.value; });
    $('#elRatioRun').addEventListener('click', () => runPhase(Number(ratioInput.value)));
    rootEl.querySelectorAll('.el-term').forEach(b => b.addEventListener('click', () => { selectTerm(st.hi === +b.dataset.term ? null : +b.dataset.term); drawGraph(); drawSphere(); }));
    $('#elEx').addEventListener('change', e => { leaveComparison(); st.ex = e.target.value; reset(true); showState(); });
    $('#elPreset').addEventListener('change', e => {
      const preset = PRESETS[e.target.value];
      if (!preset) return;
      leaveComparison();
      Object.assign(st.P, preset, {f: [...preset.f]});
      syncSliders();
      showState();
    });
    $('#elDim').addEventListener('change', e => { leaveComparison(); st.P.dim = +e.target.value; reset(false); showState(); });
    $('#elRun').addEventListener('click', () => {
      if (activeRatio !== null && st.steps >= PHASE_STEPS) runPhase(activeRatio);
      else setRunning(!st.run);
    });
    $('#elNew').addEventListener('click', () => { leaveComparison(); st.seed++; reset(false); showState(); });
    const settings = {
      elKs: v => { st.P.ks = v; }, elRc: v => { st.P.rc = v; },
      elW1: v => { st.P.w1 = v; }, elW2: v => { st.P.w2 = v; },
      elF0: v => { st.P.f[0] = v; }, elF3: v => { st.P.f[3] = v; }
    };
    for (const [id, update] of Object.entries(settings)) {
      $('#' + id).addEventListener('input', e => {
        leaveComparison();
        $('#elPreset').value = '';
        update(Number(e.target.value));
        syncSliders();
        showState();
      });
    }
    let drag = null;
    sc.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; sc.setPointerCapture(e.pointerId); });
    sc.addEventListener('pointermove', e => { if (!drag) return; st.yaw += (e.clientX - drag[0]) * 0.01; st.pitch += (e.clientY - drag[1]) * 0.01; drag = [e.clientX, e.clientY]; if (!st.run) drawSphere(); });
    sc.addEventListener('pointerup', () => { drag = null; });
    reset(true); showState();
    let visible = true, started = false; if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !started && !reduceMotion) { started = true; runPhase(1.75); } }).observe(rootEl);
    window.addEventListener('resize', () => { drawGraph(); drawSphere(); });
    (function loop() {
      if (st.run && visible) {
        const batch = activeRatio === null ? (G.n > 40 ? 2 : 6) : Math.min(8, PHASE_STEPS - st.steps);
        for (let i = 0; i < batch; i++) {
          step(G, X, st.P, 0.05, 2, Gr);
          st.steps++;
        }
        const complete = activeRatio !== null && st.steps === PHASE_STEPS;
        if (complete) {
          setRunning(false);
          phaseStatus.textContent = `Ratio ${activeRatio} after ${PHASE_STEPS} steps.`;
        }
        if (complete || !reduceMotion || activeRatio === null) {
          readout(energy(G, X, st.P));
          drawSphere();
        }
      }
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
