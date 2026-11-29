/* Simplex Lift Lab: compute core (Wren, 2026-11-29). No DOM. Works in the browser (window.SLC) and in node (module.exports).
   Energies follow Tern's puncture-lab LOG entry "Regular-simplex embeddings and planted puncture stability" (2026-11-29):
     continuous: gate g(t) = ((t - theta)_+ / (1 - theta))^4 on each pair dot product t;
       edge -g, nonedge P(2g - g^2), each complete triangle w = g_ij g_jk g_ki weighted (-R + Area^2).
     discrete corner scores: 'pt' block reward = e - P h + R T  (edges, missing edges, complete triangles)
                             'pc' block reward = [e - lambda h]_+^p  (Tern's tuned pair-count reward)
       energy = - sum of block rewards. At a hard corner embedding with inactive cross gates, continuous = discrete 'pt'. */
(function (root) {
  'use strict';

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* Graphs: bulk G(n, 1/2) on 0..n-1, inserted block n..n+k-1 with Bernoulli-1/2 cross edges.
     The two insertions share the bulk and the cross edges; 'planted' is complete inside, 'random' is Bernoulli-1/2 inside. */
  function makePair(n, k, seed) {
    const N = n + k, r = rng(seed * 7919 + 17), rIn = rng(seed * 104729 + 3);
    const base = new Uint8Array(N * N);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      if (i >= n && j >= n) continue;
      if (r() < 0.5) { base[i * N + j] = 1; base[j * N + i] = 1; }
    }
    const planted = base.slice(), random = base.slice();
    for (let i = n; i < N; i++) for (let j = i + 1; j < N; j++) {
      planted[i * N + j] = planted[j * N + i] = 1;
      if (rIn() < 0.5) { random[i * N + j] = random[j * N + i] = 1; }
    }
    return { n, k, N, planted: graph(planted, N, n), random: graph(random, N, n) };
  }
  function graph(A, N, n) {
    const nb = [];
    for (let i = 0; i < N; i++) { const l = []; for (let j = 0; j < N; j++) if (A[i * N + j]) l.push(j); nb.push(l); }
    const tri = [];
    for (let i = 0; i < N; i++) for (const j of nb[i]) if (j > i) for (const k of nb[j]) if (k > j && A[i * N + k]) tri.push(i, j, k);
    const ins = []; for (let i = n; i < N; i++) ins.push(i);
    return { A, N, n, nb, tri: Int32Array.from(tri), inserted: ins };
  }

  function degreeCase(k, baseBits, matchedBits) {
    const N = 11, n = N - k;
    const decode = bits => {
      const A = new Uint8Array(N * N);
      let ix = 0;
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        A[i * N + j] = A[j * N + i] = Number(bits[ix++]);
      }
      return A;
    };
    const base = graph(decode(baseBits), N, n);
    const A = base.A.slice();
    for (let i = n; i < N; i++) for (let j = i + 1; j < N; j++) A[i * N + j] = A[j * N + i] = 1;
    return { base, ordinary: graph(A, N, n), matched: graph(decode(matchedBits), N, n) };
  }

  function graphChanges(G, base) {
    let degreeChange = 0, crossEdges = 0;
    for (let i = 0; i < G.N; i++) {
      degreeChange = Math.max(degreeChange, Math.abs(G.nb[i].length - base.nb[i].length));
      if (i < G.n) for (const j of G.nb[i]) if (j >= G.n) crossEdges++;
    }
    return { degreeChange, crossEdges, possibleCrossEdges: G.n * (G.N - G.n) };
  }

  /* ---------- discrete corner energy ---------- */
  function reward(s, e, T, p) {
    const h = s * (s - 1) / 2 - e;
    if (p.score === 'pc') { const x = e - p.lambda * h; return x > 0 ? Math.pow(x, p.power) : 0; }
    return e - p.P * h + p.R * T;
  }
  function stats(G, assign, M) {
    const s = new Float64Array(M), e = new Float64Array(M), T = new Float64Array(M), N = G.N, A = G.A;
    for (let i = 0; i < N; i++) if (assign[i] >= 0) s[assign[i]]++;
    for (let i = 0; i < N; i++) { const a = assign[i]; if (a < 0) continue; for (const j of G.nb[i]) if (j > i && assign[j] === a) e[a]++; }
    const t = G.tri;
    for (let q = 0; q < t.length; q += 3) { const a = assign[t[q]]; if (a >= 0 && a === assign[t[q + 1]] && a === assign[t[q + 2]]) T[a]++; }
    return { s, e, T };
  }
  function energyOf(st, p) { let E = 0; for (let c = 0; c < st.s.length; c++) E -= reward(st.s[c], st.e[c], st.T[c], p); return E; }
  function degIn(G, assign, v, c, excl) { let d = 0; for (const j of G.nb[v]) if (assign[j] === c && j !== excl && j !== v) d++; return d; }
  function triIn(G, assign, v, c, excl) {
    const l = []; for (const j of G.nb[v]) if (assign[j] === c && j !== excl && j !== v) l.push(j);
    let t = 0; const A = G.A, N = G.N;
    for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) if (A[l[x] * N + l[y]]) t++;
    return t;
  }
  function moveDelta(G, assign, st, v, c, p) {
    const a = assign[v];
    const r0 = reward(st.s[a], st.e[a], st.T[a], p) + reward(st.s[c], st.e[c], st.T[c], p);
    const r1 = reward(st.s[a] - 1, st.e[a] - degIn(G, assign, v, a, -1), st.T[a] - triIn(G, assign, v, a, -1), p)
             + reward(st.s[c] + 1, st.e[c] + degIn(G, assign, v, c, -1), st.T[c] + triIn(G, assign, v, c, -1), p);
    return -(r1 - r0);
  }
  function swapDelta(G, assign, st, u, v, p) {
    const a = assign[u], c = assign[v], uv = G.A[u * G.N + v];
    const r0 = reward(st.s[a], st.e[a], st.T[a], p) + reward(st.s[c], st.e[c], st.T[c], p);
    const ea = st.e[a] - degIn(G, assign, u, a, -1) + degIn(G, assign, v, a, u);
    const Ta = st.T[a] - triIn(G, assign, u, a, -1) + triIn(G, assign, v, a, u);
    const ec = st.e[c] - degIn(G, assign, v, c, -1) + degIn(G, assign, u, c, v);
    const Tc = st.T[c] - triIn(G, assign, v, c, -1) + triIn(G, assign, u, c, v);
    void uv;
    return -(reward(st.s[a], ea, Ta, p) + reward(st.s[c], ec, Tc, p) - r0);
  }
  /* best improving single move or swap among `verts`, over corners 0..M-1 */
  function bestStep(G, assign, M, verts, p, swaps) {
    const st = stats(G, assign, M); let best = -1e-9, mv = null;
    for (const v of verts) for (let c = 0; c < M; c++) if (c !== assign[v]) {
      const d = moveDelta(G, assign, st, v, c, p); if (d < best) { best = d; mv = [v, c]; }
    }
    if (swaps) for (let x = 0; x < verts.length; x++) for (let y = x + 1; y < verts.length; y++) {
      const u = verts[x], v = verts[y]; if (assign[u] === assign[v]) continue;
      const d = swapDelta(G, assign, st, u, v, p); if (d < best) { best = d; mv = [u, v, 'swap']; }
    }
    return { delta: mv ? best : 0, mv };
  }
  function descend(G, assign, M, verts, p, maxIter) {
    let it = 0;
    for (; it < (maxIter || 5000); it++) {
      const b = bestStep(G, assign, M, verts, p, true); if (!b.mv) break;
      if (b.mv[2] === 'swap') { const u = b.mv[0], v = b.mv[1], t = assign[u]; assign[u] = assign[v]; assign[v] = t; }
      else assign[b.mv[0]] = b.mv[1];
    }
    return it;
  }
  function balanced(verts, M, r) { const o = shuffle(verts.slice(), r), out = new Map(); o.forEach((v, i) => out.set(v, i % M)); return out; }
  /* Bulk minimum: balanced random starts over m corners, descent, keep the lowest energy (bulk vertices only). */
  function bulkMinimum(G, m, p, restarts, seed) {
    const r = rng(seed * 31 + 5), bulk = []; for (let i = 0; i < G.n; i++) bulk.push(i);
    let best = null, bestE = Infinity;
    for (let t = 0; t < restarts; t++) {
      const assign = new Int32Array(G.N).fill(-1); balanced(bulk, m, r).forEach((c, v) => { assign[v] = c; });
      descend(G, assign, m, bulk, p);
      const E = energyOf(stats(G, assign, m), p); if (E < bestE - 1e-9) { bestE = E; best = assign.slice(); }
    }
    return { assign: best, E: bestE };
  }
  /* Subset dynamic programming for the saved 11-vertex exact comparisons. */
  function subsetRewards(G, count, p) {
    const size = new Uint8Array(1 << count), edges = size.slice(), triangles = size.slice();
    const masks = G.nb.slice(0, count).map(neighbors =>
      neighbors.reduce((mask, v) => v < count ? mask | (1 << v) : mask, 0));
    const scores = new Float64Array(size.length);
    for (let subset = 1; subset < size.length; subset++) {
      const bit = subset & -subset, rest = subset ^ bit;
      const neighbors = rest & masks[31 - Math.clz32(bit)];
      size[subset] = size[rest] + 1;
      edges[subset] = edges[rest] + size[neighbors];
      triangles[subset] = triangles[rest] + edges[neighbors];
      scores[subset] = reward(size[subset], edges[subset], triangles[subset], p);
    }
    return scores;
  }
  function exactMinimum(G, M, count, p, tieGraph = null) {
    if (count > 11) throw new RangeError('Exact corner search is limited to eleven vertices.');
    const scores = subsetRewards(G, count, p);
    const tieScores = tieGraph ? subsetRewards(tieGraph, count, p) : new Float64Array(scores.length);
    const blocks = new Int32Array(Math.min(M, count));
    let bestScore = -Infinity, bestTie = -Infinity, winner, examined = 0;
    function visit(v, used) {
      if (v === count) {
        examined++;
        let score = 0, tie = 0;
        for (let j = 0; j < used; j++) {
          score += scores[blocks[j]];
          tie += tieScores[blocks[j]];
        }
        if (score > bestScore + 1e-9 || (Math.abs(score - bestScore) <= 1e-9 && tie > bestTie + 1e-9)) {
          bestScore = score;
          bestTie = tie;
          winner = blocks.slice();
        }
        return;
      }
      const bit = 1 << v;
      for (let j = 0; j < used; j++) {
        blocks[j] |= bit;
        visit(v + 1, used);
        blocks[j] ^= bit;
      }
      if (used < blocks.length) {
        blocks[used] = bit;
        visit(v + 1, used + 1);
        blocks[used] = 0;
      }
    }
    visit(0, 0);
    const assign = new Int32Array(G.N).fill(-1);
    for (let i = 0; i < count; i++) assign[i] = winner.findIndex(mask => mask & (1 << i));
    return { assign, E: -bestScore, examined };
  }
  function lift(G, bulkAssign, m) { const a = bulkAssign.slice(); for (const v of G.inserted) a[v] = m; return a; }
  function isExactBlock(G, assign) {
    const c = assign[G.inserted[0]]; if (!G.inserted.every(v => assign[v] === c)) return false;
    for (let i = 0; i < G.n; i++) if (assign[i] === c) return false; return true;
  }
  function discreteLiftReport(G, bulkAssign, m, p, reachStarts, seed) {
    const M = m + 1, all = []; for (let i = 0; i < G.N; i++) all.push(i);
    const bulkE = energyOf(stats(G, bulkAssign, m), p);
    const la = lift(G, bulkAssign, m), liftE = energyOf(stats(G, la, M), p);
    const step = bestStep(G, la, M, all, p, true);
    const after = la.slice(); descend(G, after, M, all, p);
    const r = rng(seed * 97 + 11); let reach = 0;
    for (let t = 0; t < reachStarts; t++) {
      const a = new Int32Array(G.N); balanced(all, M, r).forEach((c, v) => { a[v] = c; });
      descend(G, a, M, all, p); if (isExactBlock(G, a)) reach++;
    }
    return { bulkE, liftE, dE: liftE - bulkE, localMin: !step.mv, bestDelta: step.delta, survives: isExactBlock(G, after),
             descentE: energyOf(stats(G, after, M), p), reach, reachStarts };
  }
  function blocksConnected(G, assign, M) {
    let bad = 0;
    for (let c = 0; c < M; c++) {
      const ids = []; for (let i = 0; i < G.N; i++) if (assign[i] === c) ids.push(i);
      if (ids.length < 2) continue;
      const seen = new Set([ids[0]]), q = [ids[0]];
      while (q.length) { const v = q.pop(); for (const j of G.nb[v]) if (assign[j] === c && !seen.has(j)) { seen.add(j); q.push(j); } }
      if (seen.size < ids.length) bad++;
    }
    return bad;
  }

  /* ---------- continuous embedding on the sphere ---------- */
  function simplexRows(s) { const f = Math.sqrt(s / (s - 1)), R = []; for (let i = 0; i < s; i++) { const r = []; for (let j = 0; j < s; j++) r.push(((i === j ? 1 : 0) - 1 / s) * f); R.push(r); } return R; }
  /* corners in R^D, D = m + 1 + extra. 'orthogonal': bulk corners = regular m-simplex, new corner = e_m (keeps every bulk chord);
     'regular': all m + 1 corners form one regular simplex. */
  function corners(m, mode, extra) {
    const D = m + 1 + extra, C = [];
    if (mode === 'regular') { const S = simplexRows(m + 1); for (let i = 0; i <= m; i++) { const v = new Float64Array(D); for (let j = 0; j <= m; j++) v[j] = S[i][j]; C.push(v); } }
    else { const S = simplexRows(m); for (let i = 0; i < m; i++) { const v = new Float64Array(D); for (let j = 0; j < m; j++) v[j] = S[i][j]; C.push(v); } const e = new Float64Array(D); e[m] = 1; C.push(e); }
    return { C, D };
  }
  function embed(assign, cs, N, D) { const X = new Float64Array(N * D); for (let i = 0; i < N; i++) if (assign[i] >= 0) X.set(cs.C[assign[i]], i * D); return X; }

  function contEnergy(G, X, D, p, active, grad) {
    const N = G.N, A = G.A, th = p.theta, den = Math.pow(1 - th, 4);
    const T = new Float64Array(N * N), gt = new Float64Array(N * N), gp = new Float64Array(N * N);
    if (grad) grad.fill(0);
    let E = 0;
    for (let i = 0; i < N; i++) { if (!active[i]) continue; const xi = i * D;
      for (let j = i + 1; j < N; j++) { if (!active[j]) continue; const xj = j * D;
        let t = 0; for (let d = 0; d < D; d++) t += X[xi + d] * X[xj + d];
        t = Math.max(-1, Math.min(1, t)); T[i * N + j] = T[j * N + i] = t;
        if (t <= th) continue;
        const u = t - th, g = u * u * u * u / den, g1 = 4 * u * u * u / den;
        gt[i * N + j] = gt[j * N + i] = g; gp[i * N + j] = gp[j * N + i] = g1;
        let dEdt;
        if (A[i * N + j]) { E -= g; dEdt = -g1; } else { E += p.P * (2 * g - g * g); dEdt = p.P * (2 - 2 * g) * g1; }
        if (grad) for (let d = 0; d < D; d++) { grad[xi + d] += dEdt * X[xj + d]; grad[xj + d] += dEdt * X[xi + d]; }
      } }
    const tr = G.tri;
    for (let q = 0; q < tr.length; q += 3) {
      const i = tr[q], j = tr[q + 1], k = tr[q + 2]; if (!active[i] || !active[j] || !active[k]) continue;
      const g1 = gt[i * N + j], g2 = gt[i * N + k], g3 = gt[j * N + k]; if (g1 === 0 || g2 === 0 || g3 === 0) continue;
      const a = T[i * N + j], b = T[i * N + k], c = T[j * N + k], w = g1 * g2 * g3;
      const m1 = 1 - a - b + c, A2 = p.area ? ((2 - 2 * a) * (2 - 2 * b) - m1 * m1) / 4 : 0, coef = -p.R + A2;
      E += w * coef;
      if (!grad) continue;
      const da = coef * gp[i * N + j] * g2 * g3 + (p.area ? w * (-2 * (2 - 2 * b) + 2 * m1) / 4 : 0);
      const db = coef * g1 * gp[i * N + k] * g3 + (p.area ? w * (-2 * (2 - 2 * a) + 2 * m1) / 4 : 0);
      const dc = coef * g1 * g2 * gp[j * N + k] + (p.area ? w * (-2 * m1) / 4 : 0);
      const xi = i * D, xj = j * D, xk = k * D;
      for (let d = 0; d < D; d++) {
        grad[xi + d] += da * X[xj + d] + db * X[xk + d];
        grad[xj + d] += da * X[xi + d] + dc * X[xk + d];
        grad[xk + d] += db * X[xi + d] + dc * X[xj + d];
      }
    }
    return E;
  }
  function tangentNorm(X, grad, N, D, active) {
    let s = 0;
    for (let i = 0; i < N; i++) { if (!active[i]) continue; const o = i * D; let gx = 0; for (let d = 0; d < D; d++) gx += grad[o + d] * X[o + d];
      for (let d = 0; d < D; d++) { const v = grad[o + d] - gx * X[o + d]; s += v * v; } }
    return Math.sqrt(s);
  }
  /* one projected gradient step with a per-point angular cap, optional Langevin noise */
  function step(G, X, D, p, active, grad, r) {
    const N = G.N, E = contEnergy(G, X, D, p, active, grad);
    for (let i = 0; i < N; i++) { if (!active[i]) continue; const o = i * D;
      let gx = 0; for (let d = 0; d < D; d++) gx += grad[o + d] * X[o + d];
      let nrm = 0; const v = new Float64Array(D);
      for (let d = 0; d < D; d++) { v[d] = -(grad[o + d] - gx * X[o + d]) * p.eta; nrm += v[d] * v[d]; }
      nrm = Math.sqrt(nrm); if (nrm > p.cap) for (let d = 0; d < D; d++) v[d] *= p.cap / nrm;
      if (p.temp > 0) { const s = Math.sqrt(2 * p.eta * p.temp); for (let d = 0; d < D; d++) v[d] += s * gauss(r); }
      let n2 = 0; for (let d = 0; d < D; d++) { X[o + d] += v[d]; n2 += X[o + d] * X[o + d]; }
      n2 = Math.sqrt(n2); for (let d = 0; d < D; d++) X[o + d] /= n2; }
    return E;
  }
  function perturb(X, N, D, eps, r, active) {
    for (let i = 0; i < N; i++) { if (!active[i]) continue; const o = i * D; let n2 = 0;
      for (let d = 0; d < D; d++) { X[o + d] += eps * gauss(r); n2 += X[o + d] * X[o + d]; }
      n2 = Math.sqrt(n2); for (let d = 0; d < D; d++) X[o + d] /= n2; }
  }
  function kickAtAngle(X, N, D, angle, r, active) {
    if (angle === 0) return;
    const c = Math.cos(angle), s = Math.sin(angle), tangent = new Float64Array(D);
    for (let i = 0; i < N; i++) {
      if (!active[i]) continue;
      const o = i * D;
      let norm;
      do {
        let radial = 0;
        for (let d = 0; d < D; d++) {
          tangent[d] = gauss(r);
          radial += tangent[d] * X[o + d];
        }
        norm = 0;
        for (let d = 0; d < D; d++) {
          tangent[d] -= radial * X[o + d];
          norm += tangent[d] * tangent[d];
        }
      } while (norm < 1e-20);
      const scale = s / Math.sqrt(norm);
      for (let d = 0; d < D; d++) X[o + d] = c * X[o + d] + scale * tangent[d];
    }
  }
  /* clusters of (nearly) coincident points: dot >= thr, union-find */
  function clusters(X, N, D, thr, active) {
    const par = Array.from({ length: N }, (_, i) => i); const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (let i = 0; i < N; i++) { if (!active[i]) continue; for (let j = i + 1; j < N; j++) { if (!active[j]) continue;
      let t = 0; for (let d = 0; d < D; d++) t += X[i * D + d] * X[j * D + d]; if (t >= thr) par[f(i)] = f(j); } }
    const lab = new Int32Array(N).fill(-1); for (let i = 0; i < N; i++) if (active[i]) lab[i] = f(i); return lab;
  }
  function releaseReport(G, X, X0, D, bulkAssign, m) {
    const N = G.N, act = new Uint8Array(N).fill(1), lab = clusters(X, N, D, 0.98, act), ins = G.inserted;
    const L = lab[ins[0]]; let escapees = 0, intruders = 0;
    for (const v of ins) if (lab[v] !== L) escapees++;
    for (let i = 0; i < G.n; i++) if (lab[i] === L) intruders++;
    let spread = 0;
    for (let x = 0; x < ins.length; x++) for (let y = x + 1; y < ins.length; y++) { let t = 0; for (let d = 0; d < D; d++) t += X[ins[x] * D + d] * X[ins[y] * D + d];
      spread = Math.max(spread, Math.acos(Math.max(-1, Math.min(1, t))) * 180 / Math.PI); }
    let moved = 0;
    for (let i = 0; i < N; i++) { let t = 0; for (let d = 0; d < D; d++) t += X[i * D + d] * X0[i * D + d]; moved = Math.max(moved, Math.acos(Math.max(-1, Math.min(1, t))) * 180 / Math.PI); }
    let bulkSplit = 0;   /* bulk corners whose block is no longer one cluster, or merged with another */
    for (let c = 0; c < m; c++) { const ids = []; for (let i = 0; i < G.n; i++) if (bulkAssign[i] === c) ids.push(i);
      if (!ids.length) continue; const l0 = lab[ids[0]]; let ok = ids.every(i => lab[i] === l0);
      for (let i = 0; i < N && ok; i++) if (lab[i] === l0 && !(i < G.n && bulkAssign[i] === c)) ok = false;
      if (!ok) bulkSplit++; }
    const nclu = new Set(Array.from(lab).filter(x => x >= 0)).size;
    return { intact: escapees === 0 && intruders === 0, escapees, intruders, spread, moved, bulkSplit, clusters: nclu };
  }

  const api = { rng, makePair, degreeCase, graphChanges, stats, energyOf, bestStep, descend, bulkMinimum, exactMinimum, lift, discreteLiftReport, blocksConnected, isExactBlock,
                corners, embed, contEnergy, tangentNorm, step, perturb, kickAtAngle, clusters, releaseReport, simplexRows };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SLC = api;
})(typeof window !== 'undefined' ? window : globalThis);
