Film.register({
  id:'clock',title:'One more coordinate',end:375,kind:'3D → 4D',
  task:'Hold a clay point fixed while a clock makes a full turn. Then freeze the angle and move the point.',
  cues:[
    [0,'Keep the gold point where we left it. Give it a clock reading as a fourth coordinate.'],
    [12,'Move only the clock. Even with the clay point fixed, we are traveling in four dimensions.'],
    [28,'The compass measured a trip. This clock tells us where we are.'],
    [43,'At 360° we reach the same clock position as at 0°.'],
    [49,'Now hold the clock still. We can move through an entire copy of the clay at this angle.'],
    [61,'Take one copy at every angle. Together they make a knot bar, S¹ × H(K).']
  ],
  controls:[{key:'degrees',label:'Clock angle',min:0,max:360,step:1}],
  mount({root,overlay,fit}) {
    const model=Clay.knot();
    root.add(model.group);
    const ticks=Array.from({length:12},(_,i)=>
      `<path transform="rotate(${i*30})" d="M0 -68V${i%3?-62:-56}" stroke="#51716b" stroke-width="2"/>`
    ).join('');
    overlay.innerHTML=`<div class="shot clock-shot">
      <div class="coordinate"><strong>Clay point · H(K)</strong><div id="clock-slot"></div><span id="clay-note"></span></div>
      <span class="product">×</span>
      <div class="coordinate"><strong>Clock position · S¹</strong>
        <svg viewBox="-90 -90 180 180" role="img" aria-label="Independent circular coordinate">
          <circle r="69" fill="white" stroke="#1a4a43" stroke-width="2"/>${ticks}
          <path d="M0 -52V52M-52 0H52" stroke="#d6e6dd" stroke-dasharray="3 4"/>
          <g id="clock-hand"><path d="M0 0V-69" stroke="#006f65" stroke-width="3"/>
            <circle cy="-69" r="7" fill="#ffbb22" stroke="#173431" stroke-width="2"/></g>
          <circle r="4" fill="#173431"/>
        </svg>
        <span id="clock-xy"></span>
      </div></div>`;
    const hand=overlay.querySelector('#clock-hand'), slot=overlay.querySelector('#clock-slot');
    const note=overlay.querySelector('#clay-note'), xy=overlay.querySelector('#clock-xy');
    const fmt=v=>Math.abs(v)<1e-6?'0.00':v.toFixed(2);
    return function draw({radians},s) {
      fit(model.group,slot,2.35,2.48);
      const move=Film.ramp(s,49,67);
      model.set(1-.78*move);
      note.textContent=move===0?'Point held still':move===1?'New position':'Moving through the clay';
      hand.setAttribute('transform',`rotate(${radians*180/Math.PI})`);
      xy.textContent=`(${fmt(Math.cos(radians))}, ${fmt(Math.sin(radians))})`;
    };
  },
  sample(s,edits) {
    const degrees=edits.degrees??Math.round(360*Film.ramp(s,12,43));
    return {degrees,radians:(degrees%360)*Math.PI/180,detail:`S¹ × H(K) · ${degrees}°`,
      explanation:'Change just the clock coordinate. At 0° and 360° both coordinates agree.'};
  }
});
