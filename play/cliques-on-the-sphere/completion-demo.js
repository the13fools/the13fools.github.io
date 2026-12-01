// Completion demo (Wren, 2026-12-01): why one triangle inside the clique is enough.
// A small planted-clique graph; pick a triangle, keep only the vertices adjacent to all three corners (the conditioning step of
// Alon, Krivelevich and Sudakov), then peel the lowest-degree vertex until what is left is a clique. A clique triangle recovers the
// planted clique; a random triangle finds only a small accidental clique, so a method moves on to the next triangle in its ranking.
(function () {
  'use strict';
  const el = document.getElementById('completion-demo'); if (!el) return;
  const $ = s => el.querySelector(s);
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const N = 90, K = 12;
  let seed = 4, A, C, rnd, tri = null, stage = 0, cand = [], peeled = [], timer = null, result = null;

  function makeGraph() {
    rnd = mulberry32(seed); A = new Uint8Array(N * N); C = new Uint8Array(N);
    const order = [...Array(N).keys()]; for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let i = 0; i < K; i++) C[order[i]] = 1;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const e = (C[i] && C[j]) || rnd() < 0.5 ? 1 : 0; A[i * N + j] = A[j * N + i] = e; }
    tri = null; stage = 0; cand = []; peeled = []; result = null;
  }
  const adj = (i, j) => A[i * N + j] === 1;
  function pickTriangle(inClique) {
    const pool = [...Array(N).keys()].filter(v => inClique ? C[v] : true);
    for (let tries = 0; tries < 5000; tries++) {
      const a = pool[Math.floor(rnd() * pool.length)], b = pool[Math.floor(rnd() * pool.length)], c = pool[Math.floor(rnd() * pool.length)];
      if (a === b || b === c || a === c || !adj(a, b) || !adj(b, c) || !adj(a, c)) continue;
      if (!inClique && C[a] && C[b] && C[c]) continue;
      return [a, b, c];
    }
    return null;
  }
  function commonNeighbours(t) { return [...Array(N).keys()].filter(v => !t.includes(v) && t.every(u => adj(u, v))); }
  function isClique(S) { for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if (!adj(S[i], S[j])) return false; return true; }
  function peelOne() {   // remove the vertex with the fewest neighbours inside the candidate set
    let worst = -1, wd = Infinity;
    for (const v of cand) { let d = 0; for (const u of cand) if (u !== v && adj(u, v)) d++; if (d < wd || (d === wd && rnd() < 0.5)) { wd = d; worst = v; } }
    cand = cand.filter(v => v !== worst); peeled.push(worst);
  }

  function start(inClique) {
    stop(); stage = 1; tri = pickTriangle(inClique); cand = []; peeled = []; result = null; render();
  }
  function advance() {
    if (!tri) return false;
    if (stage === 1) { cand = commonNeighbours(tri); stage = 2; }
    else if (stage === 2 || stage === 3) {
      if (!isClique(cand)) { peelOne(); stage = 3; }
      else {   // what is left is a clique; grow it by any vertex joined to every member
        const found = tri.concat(cand); let grew = true;
        while (grew) { grew = false; for (let v = 0; v < N; v++) if (!found.includes(v) && found.every(u => adj(u, v))) { found.push(v); cand.push(v); grew = true; break; } }
        const hit = found.filter(v => C[v]).length; result = { size: found.length, hit, exact: hit === K && found.length === K }; stage = 4; }
    } else return false;
    render(); return true;
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function runAll() { stop(); if (!tri) start(true); timer = setInterval(() => { if (!advance()) stop(); }, 380); }

  function sizeCanvas(c) { const r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2); c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return [ctx, r.width, r.height]; }
  function render() {
    const cv = $('#cdCanvas'), [ctx, w, h] = sizeCanvas(cv), R = Math.min(w, h) * 0.43, cx = w / 2, cy = h / 2;
    const P = []; for (let i = 0; i < N; i++) { const t = 2 * Math.PI * i / N - Math.PI / 2; P.push([cx + R * Math.cos(t), cy + R * Math.sin(t)]); }
    ctx.clearRect(0, 0, w, h);
    const live = stage >= 2 ? new Set(tri.concat(cand)) : null, showC = $('#cdShow').checked;
    // edges: faint everywhere at the start; afterwards only among the surviving vertices
    ctx.lineWidth = 0.6;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      if (!adj(i, j)) continue;
      if (live) { if (!(live.has(i) && live.has(j))) continue; ctx.strokeStyle = stage === 4 ? '#e05a1c99' : '#5c5d7055'; }
      else ctx.strokeStyle = '#9aa0b414';
      ctx.beginPath(); ctx.moveTo(...P[i]); ctx.lineTo(...P[j]); ctx.stroke();
    }
    if (tri) { ctx.strokeStyle = '#22242f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...P[tri[0]]); ctx.lineTo(...P[tri[1]]); ctx.lineTo(...P[tri[2]]); ctx.closePath(); ctx.stroke(); }
    for (let i = 0; i < N; i++) {
      const inT = tri && tri.includes(i), on = !live || live.has(i), r = inT ? 6 : 4.2;
      ctx.globalAlpha = on ? 1 : 0.22;
      ctx.beginPath(); ctx.arc(...P[i], r, 0, 2 * Math.PI);
      ctx.fillStyle = inT ? '#22242f' : stage === 4 && on ? '#e05a1c' : on && live ? '#5c5d70' : '#c3c6d2'; ctx.fill();
      if (showC && C[i]) { ctx.lineWidth = 1.8; ctx.strokeStyle = '#e05a1c'; ctx.beginPath(); ctx.arc(...P[i], r + 2.6, 0, 2 * Math.PI); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    // text
    const rest = K - (tri ? tri.filter(v => C[v]).length : 0), cl = cand.filter(v => C[v]).length;
    const msg = {
      0: `A random graph on ${N} vertices with a hidden clique of ${K} (ringed). Pick a triangle to start.`,
      1: tri && tri.every(v => C[v]) ? 'A triangle inside the clique.' : 'A triangle that is not inside the clique.',
      2: `Keep the vertices joined to all three corners: <b>${cand.length}</b> of ${N - 3}. That keeps <b>${cl} of the ${rest}</b> other clique vertices, against about one in eight of the rest.`,
      3: `Peel: remove the vertex with the fewest neighbours among those left, until the rest is a clique. <b>${cand.length}</b> left, ${cl} of them in the clique.`,
      4: !result ? '' : result.exact ? `Done: with the triangle, and after adding back any vertex joined to all of them, this is a clique of ${result.size}, the planted clique exactly.`
        : result.hit >= K - 2 && tri.every(v => C[v]) ? `A clique of ${result.size} with ${result.hit} of the ${K} planted vertices. On a graph this small the greedy peel can drop a clique vertex; at scale Alon, Krivelevich and Sudakov finish spectrally.`
        : `Only a clique of ${result.size}, ${result.hit} of them planted: an accidental clique, as random triangles give. A method moves on to the next triangle in its ranking.`,
    }[stage];
    $('#cdText').innerHTML = msg;
    $('#cdNext').disabled = !tri || stage === 4;
  }
  el.querySelector('.cd-controls').innerHTML =
    '<button type="button" class="btn" id="cdIn">Clique triangle</button><button type="button" class="btn" id="cdRand">Random triangle</button>' +
    '<button type="button" class="btn primary" id="cdNext" disabled>Next step</button><button type="button" class="btn" id="cdAll">Run</button>' +
    '<button type="button" class="btn" id="cdNew">New graph</button><label class="cd-show"><input type="checkbox" id="cdShow" checked> ring the clique</label>';
  $('#cdIn').addEventListener('click', () => start(true));
  $('#cdRand').addEventListener('click', () => start(false));
  $('#cdNext').addEventListener('click', () => { stop(); advance(); });
  $('#cdAll').addEventListener('click', runAll);
  $('#cdNew').addEventListener('click', () => { stop(); seed++; makeGraph(); render(); });
  $('#cdShow').addEventListener('change', render);
  window.addEventListener('resize', render);
  makeGraph(); render();
})();
