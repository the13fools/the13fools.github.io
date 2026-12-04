// Energy Lab on larger graphs (Wren, 2026-12-02): the Energy Lab's sphere energy (../energy-lab.js) computed exactly,
// without the O(n^3) triple loop, so graphs of a few thousand vertices run in the browser.
//
//   E(X) = (k_s/2) sum_{edges} (theta - theta_0)^2 + c sum_{non-edges} exp(-theta^2 / 2 s^2) + (mu/n) sum_{triples} f(m) area^2
//
// (the one- and two-edge Gaussian terms w_1, w_2 of the gather energy are left out here: they need a loop over triples).
// Area term, as in phase-code-coloring/experiments/2026-11-20/famgrad_mlx.py: with d = squared chords and e = A_ab,
//   dE/dd_ab = (mu / 8n) [ al_e Ta_ab + be_e Tb_ab + ga_e Tg_ab ],  al = (f0, f1), be = (f1 - f0, f2 - f1), ga = (f2 - 2f1 + f0, f3 - 2f2 + f1),
//   Ta = R_a + R_b - n d_ab,  Tb = P_a + P_b + (AD)_ab + (AD)_ba - d_ab (deg_a + deg_b),  Tg = W_ab - d_ab C_ab,
//   R = row sums of D, P = row sums of A o D, C = A^2 (common neighbours), W_ab = sum_c A_ac A_bc (d_ac + d_bc).
// d = 2 - 2 x.x makes everything but W low rank. W is needed per pair only on edges (from one pass over the graph's
// triangles); the ga_0 W part on all pairs enters the gradient and energy only through n x D products.
// The energy is homogeneous of degree 2 in d, so E_area = (1/2) sum_{a<b} d_ab dE/dd_ab.
// Checked against ../energy-lab.js (the brute-force triple loop) by check.js in the session scratchpad.
(function (root) {
  'use strict';
  const D2R = Math.PI / 180;

  function mulberry32(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function gauss(rnd) { let u = 0; while (u === 0) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }

  // ------------------------------------------------------------------ graphs (adjacency Uint8Array n*n, marks Uint8Array n)
  // 'plain': the Energy Lab's generator (energy-lab.js plantedGraph, p = 1/2), so seeds match the proposal page.
  function plainGraph(n, k, seed) {
    const rnd = mulberry32(seed), A = new Uint8Array(n * n), marks = new Uint8Array(n);
    const order = [...Array(n).keys()].sort(() => rnd() - 0.5);
    for (let i = 0; i < k; i++) marks[order[i]] = 1;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const e = (marks[i] && marks[j]) || rnd() < 0.5 ? 1 : 0; A[i * n + j] = A[j * n + i] = e;
    }
    return { n, A, marks };
  }
  // 'matched': G(n, 1/2), then each missing clique edge is added with a degree-preserving switch (transport-solver.js experimentGraph),
  // so clique vertices keep their degrees. 'null': G(n, 1/2) with a random k-set marked.
  function matchedGraph(n, k, seed, planted) {
    const edges = mulberry32(seed * 7919 + 3), selection = mulberry32(seed + 773), switches = mulberry32(seed + 555);
    const A = new Uint8Array(n * n), labels = Array.from({ length: n }, (_, i) => i);
    for (let i = 0; i < n; i++) {
      const j = i + Math.floor(selection() * (n - i)); [labels[i], labels[j]] = [labels[j], labels[i]];
      for (let b = i + 1; b < n; b++) A[i * n + b] = A[b * n + i] = +(edges() < 0.5);
    }
    const clique = labels.slice(0, k), outside = labels.slice(k), marks = new Uint8Array(n);
    for (const v of clique) marks[v] = 1;
    if (!planted) return { n, A, marks };
    const setEdge = (a, b, v) => { A[a * n + b] = A[b * n + a] = v; };
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
      const a = clique[i], b = clique[j]; if (A[a * n + b]) continue;
      const offset = Math.floor(switches() * outside.length); let changed = false;
      for (let q = 0; q < outside.length && !changed; q++) {
        const u = outside[(q + offset) % outside.length]; if (!A[a * n + u]) continue;
        for (let r = 0; r < outside.length; r++) {
          const v = outside[(r + offset) % outside.length];
          if (u === v || !A[b * n + v] || A[u * n + v]) continue;
          setEdge(a, b, 1); setEdge(u, v, 1); setEdge(a, u, 0); setEdge(b, v, 0); changed = true; break;
        }
      }
      if (!changed) throw new Error('Could not finish the degree-matched planting; try a smaller clique or another graph seed.');
    }
    return { n, A, marks };
  }
  function makeGraph(kind, n, k, seed) {
    return kind === 'plain' ? plainGraph(n, k, seed) : matchedGraph(n, k, seed, kind === 'matched');
  }

  // Per-graph precomputation: degrees, upper-neighbour bitsets, common-neighbour counts C = A^2, the graph's triangle count T,
  // and P = triangles inside the marked set.
  function prepare(G) {
    const n = G.n, A = G.A, W = (n + 31) >>> 5, up = new Uint32Array(n * W), full = new Uint32Array(n * W), deg = new Int32Array(n);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (A[a * n + b]) {
      deg[a]++; full[a * W + (b >>> 5)] |= 1 << (b & 31); if (b > a) up[a * W + (b >>> 5)] |= 1 << (b & 31);
    }
    const C = new Uint16Array(n * n);
    const pop = x => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24; };
    let T = 0;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      let s = 0; const oa = a * W, ob = b * W; for (let w = 0; w < W; w++) s += pop(full[oa + w] & full[ob + w]);
      C[a * n + b] = C[b * n + a] = s; if (A[a * n + b]) T += s;
    }
    T /= 3;
    const mk = []; for (let v = 0; v < n; v++) if (G.marks[v]) mk.push(v);
    let P = 0; for (let i = 0; i < mk.length; i++) for (let j = i + 1; j < mk.length; j++) if (A[mk[i] * n + mk[j]])
      for (let l = j + 1; l < mk.length; l++) if (A[mk[i] * n + mk[l]] && A[mk[j] * n + mk[l]]) P++;
    Object.assign(G, { W, up, deg, C, T, P, marked: mk });
    return G;
  }

  function randomStart(n, seed, D) {
    const rnd = mulberry32(seed), X = new Float64Array(D * n);
    for (let i = 0; i < n; i++) { let r = 0; for (let q = 0; q < D; q++) { const g = gauss(rnd); X[D * i + q] = g; r += g * g; }
      r = Math.sqrt(r); for (let q = 0; q < D; q++) X[D * i + q] /= r; }
    return X;
  }

  // Scratch buffers for one graph size and dimension.
  function workspace(n, D) {
    return { n, D, g: new Float64Array(n * n), tg: new Float64Array(n * n), Y: new Float64Array(n * D), Z: new Float64Array(n * D),
      R: new Float64Array(n), Pv: new Float64Array(n), Gr: new Float64Array(n * D) };
  }

  // Energy and Euclidean gradient (into S.Gr). P = { ks, th0 (deg), rc, rs (deg), mu, f: [f0..f3], dim }.
  // Returns { E, parts: [spring, repulsion, area] }. Leaves the Gram matrix in S.g.
  function energyGrad(G, X, P, S) {
    const n = G.n, D = P.dim, A = G.A, C = G.C, deg = G.deg, W = G.W, up = G.up;
    const { g, tg, Y, Z, R, Pv, Gr } = S;
    const k = P.ks, t0 = P.th0 * D2R, rc = P.rc || 0, rs2 = 2 * ((P.rs || 30) * D2R) ** 2, mu = P.mu, f = P.f;
    const al0 = f[0], al1 = f[1], be0 = f[1] - f[0], be1 = f[2] - f[1], ga0 = f[2] - 2 * f[1] + f[0], ga1 = f[3] - 2 * f[2] + f[1];
    // Gram matrix
    for (let a = 0; a < n; a++) { g[a * n + a] = 1; const oa = D * a;
      for (let b = a + 1; b < n; b++) { let s = 0; const ob = D * b; for (let q = 0; q < D; q++) s += X[oa + q] * X[ob + q];
        s = s > 1 ? 1 : s < -1 ? -1 : s; g[a * n + b] = s; g[b * n + a] = s; } }
    // Y = A X, row sums R (of D) and Pv (of A o D), Z = (A o D) X
    Y.fill(0); Z.fill(0);
    for (let a = 0; a < n; a++) { let rs = 0, ps = 0; const ra = a * n, oa = D * a;
      for (let c = 0; c < n; c++) { if (c === a) continue; const d = 2 - 2 * g[ra + c]; rs += d;
        if (A[ra + c]) { ps += d; const oc = D * c; for (let q = 0; q < D; q++) { Y[oa + q] += X[oc + q]; Z[oa + q] += d * X[oc + q]; } } }
      R[a] = rs; Pv[a] = ps; }
    // triangles: tg_ab = sum over common neighbours c of (g_ac + g_bc), for edges a < b
    if (ga1 !== ga0) {
      tg.fill(0);
      for (let a = 0; a < n; a++) { const ua = a * W, ra = a * n;
        for (let wb = 0; wb < W; wb++) { let mb = up[ua + wb];
          while (mb) { const tb = mb & -mb, b = (wb << 5) + 31 - Math.clz32(tb); mb ^= tb;
            const ub = b * W, rb = b * n, gab = g[ra + b]; let acc = 0;
            for (let wc = b >>> 5; wc < W; wc++) { let mc = up[ua + wc] & up[ub + wc];
              while (mc) { const tc = mc & -mc, c = (wc << 5) + 31 - Math.clz32(tc); mc ^= tc;
                const gac = g[ra + c], gbc = g[rb + c]; acc += gac + gbc; tg[ra + c] += gab + gbc; tg[rb + c] += gab + gac; } }
            tg[ra + b] += acc; } } }
    }
    // pairs
    Gr.fill(0);
    let Es = 0, Er = 0, Ea = 0;
    for (let a = 0; a < n; a++) { const ra = a * n, oa = D * a, Ra = R[a], Pa = Pv[a], da = deg[a];
      for (let b = a + 1; b < n; b++) { const ob = D * b, gab = g[ra + b], dab = 2 - 2 * gab, e = A[ra + b], Cab = C[ra + b];
        let yab = 0, yba = 0; for (let q = 0; q < D; q++) { yab += Y[oa + q] * X[ob + q]; yba += Y[ob + q] * X[oa + q]; }
        const Ta = Ra + R[b] - n * dab, Tb = Pa + Pv[b] + 2 * da - 2 * yab + 2 * deg[b] - 2 * yba - dab * (da + deg[b]);
        let Sx;
        if (e) Sx = al1 * Ta + be1 * Tb - ga1 * dab * Cab + (ga1 - ga0) * (4 * Cab - 2 * tg[ra + b]);
        else Sx = al0 * Ta + be0 * Tb - ga0 * dab * Cab;
        Ea += dab * Sx;
        let psi = -(mu / (4 * n)) * Sx;   // dE/dg_ab
        if (e) { const th = Math.acos(gab), dl = th - t0, sn = Math.sqrt(Math.max(1 - gab * gab, 1e-12)); Es += 0.5 * k * dl * dl; psi -= k * dl / sn; }
        else if (rc) { const th = Math.acos(gab), w = rc * Math.exp(-th * th / rs2); if (w > 1e-14) { const sn = Math.sqrt(Math.max(1 - gab * gab, 1e-12)); Er += w; psi += w * 2 * th / rs2 / sn; } }
        for (let q = 0; q < D; q++) { Gr[oa + q] += psi * X[ob + q]; Gr[ob + q] += psi * X[oa + q]; } } }
    Ea *= mu / (16 * n);
    // the ga0 W part on all pairs
    if (ga0) { const cg = -(mu / (4 * n)) * ga0; let Ei = 0;
      for (let a = 0; a < n; a++) { const ra = a * n, oa = D * a; let ex = 0;
        for (let c = 0; c < n; c++) { if (!A[ra + c]) continue; const d = 2 - 2 * g[ra + c], oc = D * c; let xy = 0;
          for (let q = 0; q < D; q++) { xy += X[oa + q] * Y[oc + q]; Gr[oa + q] += cg * (d * Y[oc + q] + Z[oc + q]); }
          ex += d * (2 * deg[c] - 2 * xy); }
        for (let q = 0; q < D; q++) Gr[oa + q] -= cg * 2 * Pv[a] * X[oa + q];   // remove b = a: W_aa = 2 P_a
        Ei += ex; }
      // dE/dx_a = sum_b (dE/dg_ab) x_b, dE/dg = -2 dE/dd: this block adds -(mu/4n) ga0 sum_{b != a} W_ab x_b, with
      // sum_b W_ab x_b = sum_c A_ac (d_ac Y_c + Z_c); its energy is (mu/32n) ga0 sum_{a,b} d_ab W_ab = (mu/16n) ga0 sum_{a,c} A_ac d_ac (AD)_ca
      Ea += (mu / (32 * n)) * ga0 * 2 * Ei; }
    return { E: Es + Er + Ea, parts: [Es, Er, Ea] };
  }

  // One step. Rules: 'lab' = the Energy Lab's (each point moves eta |grad|, at most cap degrees);
  // 'max' = the recorded runs' (relax_user: the largest tangential gradient moves cap degrees, the rest in proportion).
  function step(G, X, P, S, rule, eta, cap) {
    const n = G.n, D = P.dim, out = energyGrad(G, X, P, S), Gr = S.Gr, cr = cap * D2R;
    let gm = 0;
    for (let i = 0; i < n; i++) { const o = D * i; let gd = 0; for (let q = 0; q < D; q++) gd += Gr[o + q] * X[o + q];
      let gn = 0; for (let q = 0; q < D; q++) { const t = Gr[o + q] - gd * X[o + q]; Gr[o + q] = t; gn += t * t; } gn = Math.sqrt(gn); if (gn > gm) gm = gn; }
    if (!isFinite(gm)) throw new Error('non-finite gradient');
    for (let i = 0; i < n; i++) { const o = D * i; let gn = 0; for (let q = 0; q < D; q++) gn += Gr[o + q] * Gr[o + q]; gn = Math.sqrt(gn); if (gn < 1e-12) continue;
      const mv = rule === 'max' ? cr * gn / gm : Math.min(eta * gn, cr);
      let r = 0; for (let q = 0; q < D; q++) { const v = X[o + q] - mv * Gr[o + q] / gn; X[o + q] = v; r += v * v; }
      r = Math.sqrt(r); for (let q = 0; q < D; q++) X[o + q] /= r; }
    return out;
  }

  // ------------------------------------------------------------------ read-outs (use the Gram matrix of X in S.g; call gram() first if X moved)
  function gram(G, X, D, S) {
    const n = G.n, g = S.g;
    for (let a = 0; a < n; a++) { g[a * n + a] = 1; for (let b = a + 1; b < n; b++) { let s = 0; for (let q = 0; q < D; q++) s += X[D * a + q] * X[D * b + q];
      s = s > 1 ? 1 : s < -1 ? -1 : s; g[a * n + b] = s; g[b * n + a] = s; } }
  }
  function meanAngle(G, S, set) {
    const n = G.n, g = S.g; let s = 0, m = 0;
    for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) { s += Math.acos(g[set[i] * n + set[j]]); m++; }
    return m ? s / m / D2R : NaN;
  }
  function meanAngleAll(G, S) {
    const n = G.n, g = S.g; let s = 0;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) s += Math.acos(g[a * n + b]);
    return s / (n * (n - 1) / 2) / D2R;
  }
  // pair z as on the proposal page (gather_quench.pairz_page): mean pairwise cosine of the marked set against random k-sets;
  // negative = the marked vertices sit closer together than random sets.
  function pairZ(X, D, set, randomSets) {
    const k = set.length, f = I => { const s = new Float64Array(D); for (const i of I) for (let q = 0; q < D; q++) s[q] += X[D * i + q];
      let t = 0; for (let q = 0; q < D; q++) t += s[q] * s[q]; return (t - k) / (k * (k - 1)); };
    const v = randomSets.map(f), m = v.reduce((x, y) => x + y, 0) / v.length;
    const sd = Math.sqrt(v.reduce((x, y) => x + (y - m) ** 2, 0) / (v.length - 1));
    return -(f(set) - m) / Math.max(sd, 1e-18);
  }
  function randomSets(n, k, count, seed) {
    const rnd = mulberry32(seed), out = [];
    for (let t = 0; t < count; t++) { const idx = Array.from({ length: n }, (_, i) => i);
      for (let i = 0; i < k; i++) { const j = i + Math.floor(rnd() * (n - i)); [idx[i], idx[j]] = [idx[j], idx[i]]; } out.push(idx.slice(0, k)); }
    return out;
  }
  // Rank of the first marked triangle when the graph's triangles are ordered tightest first
  // (score = the largest of the three pairwise angles, K475). Random order puts it near T / (P + 1).
  function triangleRank(G, S) {
    const n = G.n, W = G.W, up = G.up, g = S.g, mk = G.marked, A = G.A;
    let best = -2;   // tightness as the smallest pairwise cosine; larger = tighter
    for (let i = 0; i < mk.length; i++) for (let j = i + 1; j < mk.length; j++) { const a = mk[i], b = mk[j]; if (!A[a * n + b]) continue;
      for (let l = j + 1; l < mk.length; l++) { const c = mk[l]; if (!A[a * n + c] || !A[b * n + c]) continue;
        const s = Math.min(g[a * n + b], g[a * n + c], g[b * n + c]); if (s > best) best = s; } }
    if (best === -2) return { R: null, T: G.T, P: G.P };
    let above = 0;
    for (let a = 0; a < n; a++) { const ua = a * W, ra = a * n;
      for (let wb = 0; wb < W; wb++) { let mb = up[ua + wb];
        while (mb) { const tb = mb & -mb, b = (wb << 5) + 31 - Math.clz32(tb); mb ^= tb; const gab = g[ra + b]; if (gab <= best) continue;
          const ub = b * W, rb = b * n;
          for (let wc = b >>> 5; wc < W; wc++) { let mc = up[ua + wc] & up[ub + wc];
            while (mc) { const tc = mc & -mc, c = (wc << 5) + 31 - Math.clz32(tc); mc ^= tc;
              if (g[ra + c] > best && g[rb + c] > best) above++; } } } } }
    return { R: above + 1, T: G.T, P: G.P, angle: Math.acos(best) / D2R };
  }

  // The K tightest triangles of G, tightest first, as [{ tri, s }] with s the cosine of the largest pairwise angle. Uses no labels.
  // Warm start: the K triangles of the previous call (prev, any order) bound the K-th best from below, so only edges tighter than
  // that bound are scanned.
  function tightestTriangles(G, S, K, prev) {
    const n = G.n, W = G.W, up = G.up, g = S.g, val = new Float64Array(K), tri = new Int32Array(3 * K);
    let thr = -2, cnt = 0, wi = 0;
    if (prev && prev.length >= K) { const v = prev.map(([a, b, c]) => Math.min(g[a * n + b], g[a * n + c], g[b * n + c])).sort((x, y) => y - x); thr = v[K - 1] - 1e-12; }
    let bound = thr;
    for (let a = 0; a < n; a++) { const ua = a * W, ra = a * n;
      for (let wb = 0; wb < W; wb++) { let mb = up[ua + wb];
        while (mb) { const tb = mb & -mb, b = (wb << 5) + 31 - Math.clz32(tb); mb ^= tb; const gab = g[ra + b]; if (gab <= bound) continue;
          const ub = b * W, rb = b * n;
          for (let wc = b >>> 5; wc < W; wc++) { let mc = up[ua + wc] & up[ub + wc];
            while (mc) { const tc = mc & -mc, c = (wc << 5) + 31 - Math.clz32(tc); mc ^= tc;
              const s = Math.min(gab, g[ra + c], g[rb + c]); if (s <= bound) continue;
              const i = cnt < K ? cnt++ : wi; val[i] = s; tri[3 * i] = a; tri[3 * i + 1] = b; tri[3 * i + 2] = c;
              if (cnt === K) { wi = 0; for (let j = 1; j < K; j++) if (val[j] < val[wi]) wi = j; bound = Math.max(thr, val[wi]); } } } } } }
    const out = []; for (let i = 0; i < cnt; i++) out.push({ tri: [tri[3 * i], tri[3 * i + 1], tri[3 * i + 2]], s: val[i] });
    return out.sort((x, y) => y.s - x.s);
  }

  // Of the candidate triangles, the one whose centre (mean direction of its three points) is nearest the mean direction of the
  // vertex set 'set'. Returns { tri, rank (1 = tightest), angle (degrees) }. The previous pick is kept unless another is nearer by
  // more than marginDeg.
  function nearestTriangle(X, D, cands, set, prev, marginDeg) {
    const m = new Float64Array(D); for (const v of set) for (let q = 0; q < D; q++) m[q] += X[D * v + q];
    const mn = Math.hypot(...m) || 1; let best = null, keep = null;
    cands.forEach((cd, i) => { const c = new Float64Array(D); for (const v of cd.tri) for (let q = 0; q < D; q++) c[q] += X[D * v + q];
      let dot = 0; for (let q = 0; q < D; q++) dot += c[q] * m[q]; const ang = Math.acos(Math.max(-1, Math.min(1, dot / ((Math.hypot(...c) || 1) * mn)))) / D2R;
      const r = { tri: cd.tri, rank: i + 1, angle: ang }; if (!best || ang < best.angle) best = r;
      if (prev && cd.tri.join() === prev.tri.join()) keep = r; });
    return keep && best && keep.angle <= best.angle + (marginDeg || 0) ? keep : best;
  }

  const core = { D2R, mulberry32, plainGraph, matchedGraph, makeGraph, prepare, randomStart, workspace, energyGrad, step, gram, meanAngle, meanAngleAll, pairZ, randomSets, triangleRank, tightestTriangles, nearestTriangle };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  root.LabCore = core;
})(typeof globalThis !== 'undefined' ? globalThis : this);
