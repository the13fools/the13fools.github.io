Film.register({
  id:'caps',title:'Four fillings',end:525,kind:'Topology',
  task:'Read the rim words, contract four trips, then combine simple connectivity with the Euler characteristic.',
  cues:[
    [0,'Read the rim we just filled. Bar 67 gave d and bar 03 gave a. In order, they spell da.'],
    [7,'Take the caps in a useful order. Cap 1 fills the reverse of b. A trip that bounds a disk shrinks to a point.'],
    [15,'Cap 2 fills the reverse of d. That will shorten our last word.'],
    [23,'Cap 3 takes care of c. The only remaining trip is a.'],
    [31,'Return to cap 0. Its word is da. Since d already shrinks, filling da takes care of a.'],
    [36,'Every loop is built from these four trips. All loops now contract, so the winding test goes silent.'],
    [41,'Separately, multiply the Euler characteristics of the base and fiber. The remaining pieces and seams contribute zero.'],
    [46,'Use both facts and Poincaré duality. The resulting space has the homology of a four-sphere.'],
    [50,'Freedman’s theorem gives a topological four-sphere. Can we also identify it smoothly?']
  ],
  mount({overlay}) {
    const bars=['03','12','45','67'];
    const trips=bars.map((bar,i)=>{
      const name='abcd'[i];
      return `<div class="bar-trip">Bar ${bar}<b>${name} <span id="tok-state-${name}"></span></b></div>`;
    }).join('');
    overlay.innerHTML=`<div class="shot caps-shot">
      <strong id="cap-heading"></strong>
      <div class="bar-trips">${trips}</div>
      <div id="cap-step">
        <svg viewBox="0 0 160 132" role="img" aria-label="The separate rim of the cap">
          <circle id="word-disk" cx="80" cy="66" r="51" stroke="#006f65" stroke-width="2"/>
          <path id="word-arc" d="M131 66A51 51 0 0 1 80 117M29 66A51 51 0 0 1 80 15" fill="none" stroke="#c5491c" stroke-width="5"/>
          <circle cx="80" cy="15" r="6" fill="#ffbb22" stroke="#442908"/>
          <text id="cap-word" x="80" y="74" font-size="28" font-family="Georgia" text-anchor="middle" fill="#173431"></text>
        </svg>
        <div><div id="word-math"></div><span id="word-text"></span></div>
      </div>
      <div id="topo-box">
        <div><b>π₁(X) = 1</b>Every loop contracts</div>
        <div id="euler"><b>χ(X) = 2</b>(−2) × (−1) = 2</div>
        <strong id="topo-result"></strong>
      </div>
    </div>`;
    const find=s=>overlay.querySelector(s);
    const tokens=overlay.querySelectorAll('.bar-trip');
    return function draw({attached},s) {
      const cap=attached.at(-1)??0;
      const circuit=circuits[cap];
      const last=attached.length===4, intro=!attached.length;
      tokens.forEach((token,i)=>{
        const name='abcd'[i];
        const closed=attached.some(k=>circuits[k].cancels===name);
        token.classList.toggle('contracted',closed);
        token.classList.toggle('current',s<36 && (intro?'da'.includes(name):circuit.cancels===name));
        token.querySelector('span').textContent=closed?'= 1':'';
      });
      find('#cap-step').hidden=s>=36;
      find('#topo-box').hidden=s<36;
      find('#cap-heading').textContent=s>=36?'What do the fillings tell us?':
        intro?'Read the rim of cap 0':`Filling ${attached.length} of 4 · cap ${cap}`;
      find('#word-arc').style.display=cap===0?'':'none';
      find('#word-disk').setAttribute('fill',intro?'white':'#c6e8d8');
      find('#cap-word').textContent=circuit.word;
      find('#word-math').textContent=intro?'67 → 03':last?'da = 1':circuit.word+' = 1';
      find('#word-text').textContent=intro?'First d, then a':last?'Since d = 1, a = 1.':
        `The reverse trip contracts, so ${circuit.cancels} does too.`;
      find('#euler').hidden=s<41;
      find('#topo-result').textContent=s<41?'The compass records a zero turn.':s<46?'χ(four-holed sphere) × χ(pair of pants)':
        s<50?'Duality gives the homology of S⁴.':'Freedman gives a homeomorphism to S⁴.';
    };
  },
  sample(s) {
    const order=[1,2,3,0], words=circuits.map(c=>c.word);
    const attached=order.slice(0,[7,15,23,31].filter(t=>s>=t).length);
    return {attached,words,detail:attached.length?'Filled rims · '+attached.map(n=>words[n]).join(', '):'Cap 0 · circuit 03 → 06 → 57 → 05 → 03'};
  }
});
