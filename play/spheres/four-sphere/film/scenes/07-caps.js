// Four rim-word cancellations in attachment order 1, 2, 3, 0 followed by the homology & Freedman step.
Film.register({
  id:'caps', title:'Four fillings', end:525, kind:'Topology',
  task:'Attach caps 1, 2, 3, 0. Cancel the corresponding trips. Follow with the homology and topological sphere argument.',
  cues:[
    [0,'Call the four basic trips a, b, c and d.'],
    [7,'The last three rim relations eliminate b, d and c.'],
    [31,'The first rim follows d, then a. Since d already contracts, a contracts too.'],
    [42,'The Euler characteristic and the remaining topology argument identify a topological four-sphere.']
  ],
  mount({ overlay }) {
    const tokens = [
      { sym: 'a', bar: 'Bar 03 (K₀)', killedBy: 0, x: 76 },
      { sym: 'b', bar: 'Bar 12 (K₁)', killedBy: 1, x: 202 },
      { sym: 'c', bar: 'Bar 45',      killedBy: 3, x: 328 },
      { sym: 'd', bar: 'Bar 67',      killedBy: 2, x: 454 }
    ];
    const capCards = [
      { id: 1, word: 'b⁻¹ = 1', result: 'b → 1', x: 76 },
      { id: 2, word: 'd⁻¹ = 1', result: 'd → 1', x: 202 },
      { id: 3, word: 'c⁻¹ = 1', result: 'c → 1', x: 328 },
      { id: 0, word: 'da = 1',  result: '1·a → 1', x: 454 }
    ];

    const tokenMarkup = tokens.map(t =>
      `<g id="tok-${t.sym}" transform="translate(${t.x} 46)">` +
        `<rect x="-54" y="-22" width="108" height="50" rx="10" fill="#ffffff" stroke="#006f65" stroke-width="1.8"/>` +
        `<text x="-31" y="8" text-anchor="middle" font-size="24" font-family="Georgia,serif" font-style="italic" fill="#173431">${t.sym}</text>` +
        `<text x="19" y="0" text-anchor="middle" font-size="10.5" fill="#586c68">${t.bar}</text>` +
        `<text id="tok-state-${t.sym}" x="19" y="16" text-anchor="middle" font-size="11.5" font-family="ui-monospace,monospace" fill="#ab401c">free</text>` +
        `<line id="tok-strike-${t.sym}" x1="-42" y1="0" x2="-20" y2="0" stroke="#006f65" stroke-width="2.6" stroke-linecap="round" style="display:none"/>` +
      `</g>`
    ).join('');

    const capMarkup = capCards.map((c, idx) =>
      `<g id="cap-${c.id}" transform="translate(${c.x} 132)">` +
        `<rect x="-54" y="-24" width="108" height="54" rx="10" fill="#f2f6f3" stroke="#cedad4" stroke-width="1.5"/>` +
        `<text x="0" y="-8" text-anchor="middle" font-size="10.5" font-weight="600" fill="#586c68">STEP ${idx + 1} · CAP ${c.id}</text>` +
        `<text x="0" y="10" text-anchor="middle" font-size="15" font-family="ui-monospace,monospace" font-weight="600" fill="#173431">${c.word}</text>` +
        `<text x="0" y="24" text-anchor="middle" font-size="11" fill="#006f65">${c.result}</text>` +
      `</g>`
    ).join('');

    overlay.innerHTML =
      `<svg viewBox="0 0 530 280" width="100%" height="100%" role="img" aria-label="Four cap cancellations and topological four-sphere deduction" font-family="system-ui,sans-serif">` +
      `<text x="265" y="18" text-anchor="middle" font-size="12.5" font-weight="600" fill="#006f65">FUNDAMENTAL GROUP GENERATORS (FROM §2 RIM WORDS)</text>` +
      tokenMarkup +
      `<text x="265" y="96" text-anchor="middle" font-size="12" font-weight="600" fill="#586c68">ATTACHMENT ORDER: CAP 1 → CAP 2 → CAP 3 → CAP 0</text>` +
      capMarkup +
      `<g id="topo-box" transform="translate(22 184)">` +
        `<rect x="0" y="0" width="486" height="56" rx="10" fill="#ffffff" stroke="#cedad4" stroke-width="1.6"/>` +
        `<text x="82" y="23" text-anchor="middle" font-size="13" font-weight="600" fill="#173431">π₁(X) = 1</text>` +
        `<text x="82" y="41" text-anchor="middle" font-size="10.5" fill="#586c68">simply connected</text>` +
        `<text x="150" y="30" text-anchor="middle" font-size="16" fill="#006f65">→</text>` +
        `<text x="244" y="23" text-anchor="middle" font-size="13" font-weight="600" fill="#173431">χ(X) = 2 &amp; duality</text>` +
        `<text x="244" y="41" text-anchor="middle" font-size="10.5" fill="#586c68">H*(X) ≅ H*(S⁴)</text>` +
        `<text x="338" y="30" text-anchor="middle" font-size="16" fill="#006f65">→</text>` +
        `<text x="415" y="23" text-anchor="middle" font-size="13" font-weight="600" fill="#006f65">X ≈ S⁴ (top.)</text>` +
        `<text x="415" y="41" text-anchor="middle" font-size="10.5" fill="#ab401c">Freedman · smooth?</text>` +
      `</g>` +
      `</svg>`;

    const tokEls = tokens.map(t => ({
      ...t,
      box: overlay.querySelector(`#tok-${t.sym} rect`),
      state: overlay.querySelector(`#tok-state-${t.sym}`),
      strike: overlay.querySelector(`#tok-strike-${t.sym}`)
    }));
    const capEls = capCards.map(c => ({
      ...c,
      box: overlay.querySelector(`#cap-${c.id} rect`),
      g: overlay.querySelector(`#cap-${c.id}`)
    }));
    const topoBox = overlay.querySelector('#topo-box');
    const topoRect = overlay.querySelector('#topo-box rect');

    return function draw(state, s) {
      const done = new Set(state.attached);
      for (const t of tokEls) {
        const killed = done.has(t.killedBy);
        t.box.setAttribute('fill', killed ? '#e4f2ed' : '#ffffff');
        t.box.setAttribute('stroke', killed ? '#006f65' : '#ab401c');
        t.state.textContent = killed ? '= 1' : 'free';
        t.state.setAttribute('fill', killed ? '#006f65' : '#ab401c');
        t.strike.style.display = killed ? '' : 'none';
      }
      for (const c of capEls) {
        const active = done.has(c.id);
        const latest = state.attached.at(-1) === c.id;
        c.g.setAttribute('opacity', active ? '1' : '0.38');
        c.box.setAttribute('fill', latest ? '#deeee8' : active ? '#ffffff' : '#f2f6f3');
        c.box.setAttribute('stroke', latest ? '#006f65' : active ? '#70a89b' : '#cedad4');
        c.box.setAttribute('stroke-width', latest ? '2.4' : '1.4');
      }
      const showTopo = s >= 42;
      topoBox.setAttribute('opacity', showTopo ? '1' : '0.28');
      topoRect.setAttribute('stroke', showTopo ? '#006f65' : '#cedad4');
      topoRect.setAttribute('stroke-width', showTopo ? '2.2' : '1.4');
    };
  },
  sample(s) {
    const order = [1,2,3,0], words = ['da','b⁻¹','d⁻¹','c⁻¹'];
    const attached = order.slice(0,[7,15,23,31].filter(t=>s>=t).length);
    const detail = attached.length ? 'Filled rims · '+attached.map(n=>words[n]).join(', ') : 'All rims open';
    return {attached,words,detail};
  }
});
