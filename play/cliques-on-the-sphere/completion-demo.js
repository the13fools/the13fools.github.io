// Completion demo (Wren, 2026-12-01; v2): why one triangle inside the clique is enough.
// A small planted-clique graph; pick a triangle, keep only the vertices adjacent to all three corners (the conditioning step of
// Alon, Krivelevich and Sudakov), then peel the lowest-degree vertex until what is left is a clique, and grow it by any vertex joined
// to all of it. v2: the kept vertices move to an inner ring so the candidate set is visible; a step list and two composition bars
// (whole graph vs kept set) show why the step helps: the clique's share jumps from k/n to about (k-3)/((k-3) + (n-k)/8).
(function () {
  'use strict';
  const el = document.getElementById('completion-demo'); if (!el) return;
  const $ = s => el.querySelector(s);
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const N = 90, K = 12, ORANGE = '#e05a1c', INK = '#22242f', GREY = '#9aa0b4';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seed = 4, A, C, rnd, tri = null, stage = 0, cand = [], peeled = [], timer = null, result = null;
  let pos = null, from = null, to = null, t0 = 0, anim = null;   // per-vertex [x, y] in unit coordinates, animated between layouts

  function makeGraph() {
    rnd = mulberry32(seed); A = new Uint8Array(N * N); C = new Uint8Array(N);
    const order = [...Array(N).keys()]; for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let i = 0; i < K; i++) C[order[i]] = 1;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const e = (C[i] && C[j]) || rnd() < 0.5 ? 1 : 0; A[i * N + j] = A[j * N + i] = e; }
    tri = null; stage = 0; cand = []; peeled = []; result = null; pos = layout(); from = to = null;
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

  // Layout: everyone on the outer circle; once a triangle is chosen its corners sit in the middle, and the kept set on an inner ring.
  function layout() {
    const P = []; for (let i = 0; i < N; i++) { const t = 2 * Math.PI * i / N - Math.PI / 2; P.push([Math.cos(t), Math.sin(t)]); }
    if (stage >= 1 && tri) tri.forEach((v, q) => { const t = 2 * Math.PI * q / 3 - Math.PI / 2; P[v] = [0.12 * Math.cos(t), 0.12 * Math.sin(t)]; });
    if (stage >= 2) { const ring = cand.slice().sort((a, b) => a - b), m = ring.length;
      ring.forEach((v, q) => { const t = 2 * Math.PI * q / Math.max(m, 1) - Math.PI / 2; P[v] = [0.5 * Math.cos(t), 0.5 * Math.sin(t)]; }); }
    return P;
  }
  function relayout() {
    const target = layout();
    if (reduceMotion || !pos) { pos = target; render(); return; }
    from = pos.map(p => p.slice()); to = target; t0 = performance.now();
    if (!anim) anim = requestAnimationFrame(tick);
  }
  function tick(now) {
    const u = Math.min(1, (now - t0) / 450), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2;
    pos = from.map((p, i) => [p[0] + (to[i][0] - p[0]) * e, p[1] + (to[i][1] - p[1]) * e]);
    render(); anim = u < 1 ? requestAnimationFrame(tick) : null;
  }

  function start(inClique) { stop(); stage = 1; tri = pickTriangle(inClique); cand = []; peeled = []; result = null; relayout(); }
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
    relayout(); return true;
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function runAll() { stop(); if (!tri || stage === 4) start(true); timer = setInterval(() => { if (!advance()) stop(); }, 650); }

  function sizeCanvas(c) { const r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2); c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return [ctx, r.width, r.height]; }
  function render() {
    const cv = $('#cdCanvas'), [ctx, w, h] = sizeCanvas(cv), R = Math.min(w, h) * 0.44, cx = w / 2, cy = h / 2;
    const P = pos.map(([x, y]) => [cx + R * x, cy + R * y]);
    ctx.clearRect(0, 0, w, h);
    const live = stage >= 2 ? new Set(tri.concat(cand)) : null, showC = $('#cdShow').checked;
    if (stage >= 2) { ctx.beginPath(); ctx.arc(cx, cy, R * 0.5, 0, 2 * Math.PI); ctx.fillStyle = '#f6f5f9'; ctx.fill();
      ctx.fillStyle = '#5c5d70'; ctx.font = '11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(stage === 4 ? 'the clique found' : 'kept: joined to all three corners', cx, cy + R * 0.5 + 14); }
    ctx.lineWidth = 0.6;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      if (!adj(i, j)) continue;
      if (live) { if (!(live.has(i) && live.has(j))) continue; ctx.strokeStyle = stage === 4 ? ORANGE + '99' : '#5c5d7066'; }
      else ctx.strokeStyle = '#9aa0b412';
      ctx.beginPath(); ctx.moveTo(...P[i]); ctx.lineTo(...P[j]); ctx.stroke();
    }
    if (tri) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...P[tri[0]]); ctx.lineTo(...P[tri[1]]); ctx.lineTo(...P[tri[2]]); ctx.closePath(); ctx.stroke(); }
    for (let i = 0; i < N; i++) {
      const inT = tri && tri.includes(i), on = !live || live.has(i), r = inT ? 6 : 4.2;
      ctx.globalAlpha = on ? 1 : 0.2;
      ctx.beginPath(); ctx.arc(...P[i], r, 0, 2 * Math.PI);
      ctx.fillStyle = inT ? INK : stage === 4 && on ? ORANGE : on && live ? '#5c5d70' : '#c3c6d2'; ctx.fill();
      if (showC && C[i]) { ctx.lineWidth = 1.8; ctx.strokeStyle = ORANGE; ctx.beginPath(); ctx.arc(...P[i], r + 2.6, 0, 2 * Math.PI); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    // step list
    $('#cdSteps').querySelectorAll('li').forEach((li, q) => { li.className = q + 1 === Math.min(stage, 4) || (stage === 3 && q === 2) ? 'on' : q + 1 < stage ? 'done' : ''; });
    // composition bars: share of the clique in the whole graph and in the kept set
    const rest = K - (tri ? tri.filter(v => C[v]).length : 0), cl = cand.filter(v => C[v]).length;
    const bar = (label, a, b) => { const f = b ? a / b : 0; return `<div class="cd-bar"><span>${label}</span><div class="cd-track"><i style="width:${(100 * f).toFixed(1)}%"></i></div><b>${a} of ${b} (${Math.round(100 * f)}%)</b></div>`; };
    $('#cdBars').innerHTML = bar('whole graph', K, N) + (stage >= 2 ? bar(stage === 4 ? 'found' : 'kept set', stage === 4 ? result.hit : cl, stage === 4 ? result.size : cand.length) : '');
    const msg = {
      0: `A random graph on ${N} vertices with a hidden clique of ${K} (ringed). Only ${Math.round(100 * K / N)}% of the vertices are in the clique. Pick a triangle to start.`,
      1: tri && tri.every(v => C[v]) ? 'A triangle inside the clique, moved to the centre.' : 'A triangle that is <b>not</b> inside the clique, moved to the centre.',
      2: `Keep only the vertices joined to all three corners. Every other clique vertex survives (${cl} of ${rest}), but each other vertex survives with probability only ⅛, so the clique's share jumps.`,
      3: `Peel: drop the kept vertex with the fewest neighbours among the kept set, until the rest is a clique. <b>${cand.length}</b> left, ${cl} of them in the clique.`,
      4: !result ? '' : result.exact ? `Done: the triangle plus the kept set, grown by any vertex joined to all of them, is the planted clique of ${K}, exactly.`
        : result.hit >= K - 2 && tri.every(v => C[v]) ? `A clique of ${result.size} with ${result.hit} of the ${K} planted vertices. On a graph this small the greedy peel can drop a clique vertex; at scale the finish is spectral or message passing.`
        : `Only a clique of ${result.size}, ${result.hit} of them planted: an accidental clique, as random triangles give. A method moves on to the next triangle in its ranking.`,
    }[stage];
    $('#cdText').innerHTML = msg;
    $('#cdNext').disabled = !tri || stage === 4;
  }
  // right-hand column: step list, text, bars
  const txt = $('#cdText'), side = document.createElement('div'); side.className = 'cd-side'; txt.replaceWith(side);
  side.innerHTML = '<ol class="cd-steps" id="cdSteps"><li>Pick a triangle</li><li>Keep its common neighbours</li><li>Peel to a clique</li><li>Grow and check</li></ol><div id="cdBars" class="cd-bars"></div>';
  side.insertBefore(txt, side.querySelector('#cdBars'));
  const css = document.createElement('style');
  css.textContent = `.cd-side{display:flex;flex-direction:column;gap:10px}.cd-steps{margin:0;padding-left:1.4em;font-size:.88rem;color:var(--muted)}.cd-steps li{padding:1px 0}.cd-steps li.on{color:var(--ink);font-weight:700}.cd-steps li.done{color:var(--ink)}
.cd-bars{display:flex;flex-direction:column;gap:6px;font-size:.8rem}.cd-bar{display:grid;grid-template-columns:6.5em 1fr auto;gap:8px;align-items:center}.cd-bar span{color:var(--muted)}.cd-track{height:10px;background:#e9e8ef;border-radius:5px;overflow:hidden}.cd-track i{display:block;height:100%;background:${ORANGE};border-radius:5px;transition:width .4s}.cd-bar b{font-weight:600;font-variant-numeric:tabular-nums}`;
  document.head.appendChild(css);
  el.querySelector('.cd-controls').innerHTML =
    '<button type="button" class="btn" id="cdIn">Clique triangle</button><button type="button" class="btn" id="cdRand">Random triangle</button>' +
    '<button type="button" class="btn primary" id="cdNext" disabled>Next step</button><button type="button" class="btn" id="cdAll">Run all steps</button>' +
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
