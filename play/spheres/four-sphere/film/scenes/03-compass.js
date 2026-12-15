// 3D proof example: washer, compass, score graph (1, z, z², z³), and Kauffman smoothings.
// Never feed this dial into scene 09.
Film.register({
  id: 'compass', title: 'The winding test', end: 235, kind: '3D proof',
  task: 'Run a compass around the washer. Compare two loops with four empty collections, then insert the plug.',
  cues: [
    [0, 'Set the compass to turn 90° for each lap. Watch the gold point and the needle together.'],
    [15, 'As the point completes one lap, the needle makes one quarter turn.'],
    [26, 'Retrace the same path. The needle unwinds to its starting direction.'],
    [42, 'Now score a full lap. A turn of θ gives one loop the score z = −2 cos θ.'],
    [51, 'The empty collection scores 1. Each loop multiplies the score by z, so two loops score z².'],
    [60, 'Two loops score 4 at 0°. Watch the gold dot on the graph as the turn increases.'],
    [75, 'At 90° the pair scores zero. Four empty collections still score 4, so the two cannot be equivalent.'],
    [80, 'At a crossing, the scores of these three reconnections must add to zero. Here the two strands each wind once.'],
    [90, 'Insert the plug. Every trip contracts, so the compass must return unchanged. Only 0° remains.']
  ],
  controls: [
    {key:'angle', label:'Turn in degrees', min:0, max:180, step:1},
    {key:'copies', label:'Loops', min:0, max:3, step:1},
    {key:'filled', label:'Insert plug', type:'checkbox'}
  ],
  mount({ overlay }) {
    const cx = 104, cy = 105, dialX = 300, dialY = 105, dialR = 44;
    const loopRadii = [36, 46, 56];
    const gx0 = 406, gx1 = 564, gy0 = 38, gy1 = 166;
    const mapX = deg => gx0 + (deg / 180) * (gx1 - gx0);
    const mapY = val => gy0 + ((8.5 - val) / 17) * (gy1 - gy0); // [-8.5, +8.5]
    const curvePath = k => Array.from({length: 61}, (_, i) => {
      const deg = i * 3, z = -2 * Math.cos(deg * Math.PI / 180);
      const v = z ** k;
      return (i ? 'L' : 'M') + mapX(deg).toFixed(1) + ' ' + mapY(v).toFixed(1);
    }).join('');

    const ticks = Array.from({length: 12}, (_, i) => {
      const a = i * Math.PI / 6, major = i % 3 === 0;
      const r0 = dialR - (major ? 7 : 4);
      const x1 = dialX + r0 * Math.sin(a), y1 = dialY - r0 * Math.cos(a);
      const x2 = dialX + dialR * Math.sin(a), y2 = dialY - dialR * Math.cos(a);
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${major ? '#586c68' : '#b8cac3'}" stroke-width="${major ? 1.8 : 1.2}"/>`;
    }).join('');
    const loopsMarkup = loopRadii.map((r, i) =>
      `<circle id="loop-${i}" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#c8471c" stroke-width="3.2"/>`
    ).join('');

    overlay.innerHTML =
      `<div class="shot compass-shot"><div id="dial-pair"><div class="dial-head"><strong>Washer</strong><strong>Compass</strong></div>
      <svg viewBox="28 31 354 148" role="img" aria-label="A lap around the washer turns the compass">` +
      `<circle cx="${cx}" cy="${cy}" r="66" fill="#cdeae0" stroke="#3b8273" stroke-width="2"/>` +
      `<circle id="hole" cx="${cx}" cy="${cy}" r="24" fill="#ffffff" stroke="#2b6e61" stroke-width="2"/>` +
      `<circle id="plug" cx="${cx}" cy="${cy}" r="24" fill="#8fd2bc" stroke="#2b6e61" stroke-width="2" stroke-dasharray="4 4"/>` +
      `<circle id="guide" cx="${cx}" cy="${cy}" r="${loopRadii[0]}" fill="none" stroke="#7ea498" stroke-width="1.4" stroke-dasharray="3 4"/>` +
      loopsMarkup +
      `<path id="lap-arc" fill="none" stroke="#d99a16" stroke-width="2.2" stroke-linecap="round"/>` +
      `<circle cx="${cx + loopRadii[0]}" cy="${cy}" r="2.6" fill="#173431" opacity="0.45"/>` +
      `<circle id="traveler" cx="${cx + loopRadii[0]}" cy="${cy}" r="5.5" fill="#ffbb22" stroke="#442908" stroke-width="1.6"/>` +
      `<path d="M186 ${cy}H236m-6-5 6 5-6 5" fill="none" stroke="#8ea9a0" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<circle cx="${dialX}" cy="${dialY}" r="${dialR}" fill="#ffffff" stroke="#006f65" stroke-width="2.2"/>` +
      ticks +
      `<text x="${dialX}" y="${dialY - dialR - 8}" text-anchor="middle" font-size="13" fill="#586c68">0°</text>` +
      `<text x="${dialX + dialR + 17}" y="${dialY + 4}" text-anchor="middle" font-size="13" fill="#586c68">90°</text>` +
      `<text x="${dialX}" y="${dialY + dialR + 16}" text-anchor="middle" font-size="13" fill="#586c68">180°</text>` +
      `<path id="sweep" fill="rgba(171,64,28,0.14)" stroke="rgba(171,64,28,0.45)" stroke-width="1"/>` +
      `<line id="requested" x1="${dialX}" y1="${dialY}" x2="${dialX}" y2="${dialY - 37}" stroke="#7b928a" stroke-width="1.8" stroke-dasharray="3 3"/>` +
      `<g id="needle" transform="rotate(0 ${dialX} ${dialY})">` +
        `<path d="M${dialX} ${dialY - 37}L${dialX + 4.5} ${dialY}L${dialX} ${dialY + 9}L${dialX - 4.5} ${dialY}Z" fill="#ab401c"/>` +
      `</g>` +
      `<circle cx="${dialX}" cy="${dialY}" r="3.5" fill="#173431"/>` +
      `</svg><div class="dial-head"><span id="washer-note"></span><span id="compass-note"></span></div></div>
      <div id="plot-panel"><strong>Score · zⁿ</strong>
      <svg viewBox="376 31 211 158" role="img" aria-label="Loop score versus angle, from minus eight to eight">` +
      `<rect x="${gx0}" y="${gy0}" width="${gx1 - gx0}" height="${gy1 - gy0}" rx="8" fill="#ffffff" stroke="#cedad4" stroke-width="1.3"/>` +
      `<rect id="graph-blocked" x="${gx0 + 3}" y="${gy0 + 1}" width="${gx1 - gx0 - 4}" height="${gy1 - gy0 - 2}" rx="6" fill="rgba(23,52,49,0.06)"/>` +
      `<line x1="${gx0}" y1="${mapY(0).toFixed(1)}" x2="${gx1}" y2="${mapY(0).toFixed(1)}" stroke="#b8c9c2" stroke-width="1.1"/>` +
      `<line x1="${mapX(90).toFixed(1)}" y1="${gy0}" x2="${mapX(90).toFixed(1)}" y2="${gy1}" stroke="#dfe7e3" stroke-dasharray="3 3"/>` +
      `<path id="curve-0" d="${curvePath(0)}" fill="none" stroke="#607872" stroke-width="1.6"/>` +
      `<path id="curve-1" d="${curvePath(1)}" fill="none" stroke="#006f65" stroke-width="1.8"/>` +
      `<path id="curve-2" d="${curvePath(2)}" fill="none" stroke="#c8471c" stroke-width="2"/>` +
      `<path id="curve-3" d="${curvePath(3)}" fill="none" stroke="#7d4aa3" stroke-width="1.6" stroke-dasharray="4 3"/>` +
      `<line id="graph-v" x1="${gx0}" y1="${gy0}" x2="${gx0}" y2="${gy1}" stroke="#173431" stroke-dasharray="3 3" opacity="0.45"/>` +
      `<circle id="graph-dot" cx="${gx0}" cy="${mapY(1)}" r="4.8" fill="#ffbb22" stroke="#173431" stroke-width="1.6"/>` +
      `<text x="${gx0 - 5}" y="${(mapY(8)+4).toFixed(1)}" text-anchor="end" font-size="14" fill="#586c68">8</text>` +
      `<text x="${gx0 - 5}" y="${(mapY(0) + 4).toFixed(1)}" text-anchor="end" font-size="14" fill="#586c68">0</text>` +
      `<text x="${gx0 - 5}" y="${(mapY(-8) + 3).toFixed(1)}" text-anchor="end" font-size="14" fill="#586c68">−8</text>` +
      `<text x="${gx0}" y="${gy1 + 14}" text-anchor="middle" font-size="14" fill="#586c68">0°</text>` +
      `<text x="${mapX(90).toFixed(1)}" y="${gy1 + 14}" text-anchor="middle" font-size="14" fill="#586c68">90°</text>` +
      `<text x="${gx1}" y="${gy1 + 14}" text-anchor="middle" font-size="14" fill="#586c68">180°</text>` +
      `</svg></div>
        <div id="smoothings">
        <svg viewBox="9 22 165 40" role="img" aria-label="Crossing plus the two smoothings equals zero">` +
        // Crossing icon
        `<g transform="translate(28 42)">` +
          `<circle r="15" fill="#f4f8f5" stroke="#b8cac3" stroke-width="1"/>` +
          `<path d="M-9 -9L9 9" stroke="#c8471c" stroke-width="2.5" stroke-linecap="round"/>` +
          `<path d="M-9 9L-2.5 2.5 M2.5 -2.5L9 -9" stroke="#c8471c" stroke-width="2.5" stroke-linecap="round"/>` +
        `</g>` +
        `<text x="53" y="46" text-anchor="middle" font-size="14" font-weight="600" fill="#173431">+</text>` +
        // 0-smoothing icon
        `<g transform="translate(76 42)">` +
          `<circle r="15" fill="#f4f8f5" stroke="#b8cac3" stroke-width="1"/>` +
          `<path d="M-9 -9Q0 -1 9 -9 M-9 9Q0 1 9 9" fill="none" stroke="#006f65" stroke-width="2.4" stroke-linecap="round"/>` +
        `</g>` +
        `<text x="101" y="46" text-anchor="middle" font-size="14" font-weight="600" fill="#173431">+</text>` +
        // 1-smoothing icon
        `<g transform="translate(124 42)">` +
          `<circle r="15" fill="#f4f8f5" stroke="#b8cac3" stroke-width="1"/>` +
          `<path d="M-9 -9Q-1 0 -9 9 M9 -9Q1 0 9 9" fill="none" stroke="#006f65" stroke-width="2.4" stroke-linecap="round"/>` +
        `</g>` +
        `<text x="155" y="46" text-anchor="middle" font-size="14" font-weight="600" fill="#173431">= 0</text>` +
        `</svg><div>z² − 2 cos(2θ) − 2<br><span id="cos-check"></span></div></div></div>`;

    const shot=overlay.querySelector('.compass-shot');
    const plot=overlay.querySelector('#plot-panel');
    const rule=overlay.querySelector('#smoothings');
    const plug = overlay.querySelector('#plug');
    const guide = overlay.querySelector('#guide');
    const loops = loopRadii.map((_, i) => overlay.querySelector('#loop-' + i));
    const lapArc = overlay.querySelector('#lap-arc');
    const traveler = overlay.querySelector('#traveler');
    const sweep = overlay.querySelector('#sweep');
    const requested = overlay.querySelector('#requested');
    const needle = overlay.querySelector('#needle');
    const washerNote = overlay.querySelector('#washer-note');
    const compassNote = overlay.querySelector('#compass-note');
    const curves = [0, 1, 2, 3].map(k => overlay.querySelector('#curve-' + k));
    const graphV = overlay.querySelector('#graph-v');
    const graphDot = overlay.querySelector('#graph-dot');
    const graphBlocked = overlay.querySelector('#graph-blocked');
    const cosCheck = overlay.querySelector('#cos-check');

    return function draw(state, s) {
      const lap = state.lap;
      plot.hidden=!state.scoring;
      rule.hidden=s<80 || s>=90;
      shot.classList.toggle('with-plot',!plot.hidden);
      shot.classList.toggle('with-rule',!rule.hidden);
      const turn = +(state.actual * lap).toFixed(2);
      const r0 = loopRadii[0];
      const theta = 2 * Math.PI * lap;
      const tx = cx + r0 * Math.cos(theta);
      const ty = cy - r0 * Math.sin(theta);

      plug.style.display = state.filled ? '' : 'none';
      guide.style.display = state.copies === 0 ? '' : 'none';
      loops.forEach((el, i) => { el.style.display = i < state.copies ? '' : 'none'; });

      if (lap > 0.001 && lap < 0.999) {
        const largeArc = lap > 0.5 ? 1 : 0;
        lapArc.setAttribute('d', `M${cx + r0} ${cy}A${r0} ${r0} 0 ${largeArc} 0 ${tx.toFixed(2)} ${ty.toFixed(2)}`);
      } else {
        lapArc.setAttribute('d', '');
      }
      traveler.setAttribute('cx', tx.toFixed(2));
      traveler.setAttribute('cy', ty.toFixed(2));

      needle.setAttribute('transform', `rotate(${turn} ${dialX} ${dialY})`);
      if (turn > 0.2) {
        const rad = turn * Math.PI / 180;
        const sx = dialX + 36 * Math.sin(rad), sy = dialY - 36 * Math.cos(rad);
        sweep.setAttribute('d', `M${dialX} ${dialY}L${dialX} ${dialY - 36}A36 36 0 0 1 ${sx.toFixed(2)} ${sy.toFixed(2)}Z`);
      } else {
        sweep.setAttribute('d', '');
      }

      const showRequested = (state.filled && state.angle > 0) || (!state.filled && lap < 0.999 && state.actual > 0);
      requested.style.display = showRequested ? '' : 'none';
      if (showRequested) {
        const rrad = state.angle * Math.PI / 180;
        requested.setAttribute('x2', (dialX + 37 * Math.sin(rrad)).toFixed(2));
        requested.setAttribute('y2', (dialY - 37 * Math.cos(rrad)).toFixed(2));
      }

      // Update score graph curves and live marker
      curves.forEach((el, k) => {
        const active = k === state.copies;
        el.setAttribute('opacity', active ? '1' : k === 3 ? '0.2' : '0.32');
        el.setAttribute('stroke-width', active ? '2.8' : '1.4');
      });
      graphBlocked.style.display = state.filled ? '' : 'none';
      const gx = mapX(state.actual), gy = mapY(state.score);
      graphV.setAttribute('x1', gx.toFixed(1));
      graphV.setAttribute('x2', gx.toFixed(1));
      graphDot.setAttribute('cx', gx.toFixed(1));
      graphDot.setAttribute('cy', gy.toFixed(1));

      // Validate f(1)^2 + f(2) + f(0) = 0 at current allowed angle
      const radA = state.actual * Math.PI / 180;
      const f1 = -2 * Math.cos(radA), f2 = -2 * Math.cos(2 * radA), f0 = -2;
      const sum = f1 * f1 + f2 + f0;
      const fmtN = v => Math.abs(v) < 1e-9 ? '0' : String(+v.toFixed(2));
      cosCheck.textContent = `${fmtN(f1 * f1)} + (${fmtN(f2)}) − 2 = ${fmtN(sum)}`;

      const loopText = state.copies === 1 ? '1 loop' : `${state.copies} loops`;
      washerNote.textContent = `${loopText} · ${state.filled ? 'plugged' : 'hole open'}`;
      compassNote.textContent = state.filled ? '0° · fixed' : Math.round(turn)+'° turn';
    };
  },
  sample(s, edits) {
    const filled = edits.filled ?? (s >= 90);
    const angle = edits.angle ?? (s<42?90:Math.round(90*Film.ramp(s,60,75)));
    const scoring = s>=42 || Object.keys(edits).length>0;
    const lap = scoring?1:Film.ramp(s,4,25)-Film.ramp(s,26,41);
    const copies = edits.copies ?? (s < 51 ? 1 : 2);
    const actual = filled ? 0 : angle;
    const z = actual === 90 ? 0 : -2*Math.cos(actual*Math.PI/180);
    const score = z**copies;
    return { filled, angle, copies, actual, score, scoring, lap,
      explanation:filled?'Every trip contracts. The plug forces the turn to zero whatever angle you request.':
        'One loop scores −2 cos θ. Raise that number to the number of loops. The empty collection scores 1.',
      detail: scoring ? `${actual}° per trip · ${copies} ${copies===1?'loop':'loops'} · score ${+score.toFixed(3)}` :
        s<26?'One lap · quarter turn':'Reverse lap · undo the turn' };
  }
});
