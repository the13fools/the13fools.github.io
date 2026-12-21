Film.register({
  id:'clay', title:'Keep the clay', end:305, kind:'3D knots',
  task:'Watch a cross-section move through the block. Then follow the traveler beside two knotted tunnels.',
  cues:[
    [0,'Bore a tunnel through a block of clay. The orange loop still goes around the hole.'],
    [9,'Slide the cut deeper. Each green section is a washer with a rectangular outside edge.'],
    [25,'Now bore two tunnels. The strip of clay between them joins the two sides.'],
    [34,'Count the ends. Each tunnel starts on one face and exits on the opposite face.'],
    [42,'Switch to a different block. Both ends of each knotted tunnel now meet the top face.'],
    [50,'The dark walls mark the tunnels. Follow the gold point through the clay beside them.'],
    [61,'Call the remaining clay H(K). The letter K tells us which knot the tunnels follow.']
  ],
  mount({root,overlay,fit}) {
    const models=[Clay.straight(1),Clay.straight(2),Clay.knot()];
    for(const model of models) root.add(model.group);
    const section=m=>`<rect x="-94" y="-64" width="188" height="128" fill="#acdcca" stroke="#276c64"/>
      ${(m.x?[m.x,-m.x]:[0]).map(x=>`<circle cx="${100*x}" r="${100*m.r}" fill="white" stroke="#22645f" stroke-width="2"/>`).join('')}
      <circle cx="${100*m.x}" r="${100*m.loop}" stroke="#cf4219" stroke-width="3" fill="none"/>`;
    const plan=Array.from({length:241},(_,i)=>{
      const p=models[2].locate(i/240);
      return `${100*p.x},${-100*p.y}`;
    }).join(' ');
    overlay.innerHTML=`<div class="shot clay-shot">
      <div id="clay-slot"></div>
      <div class="locator">
        <strong id="clay-tag"></strong>
        <svg viewBox="-102 -97 204 188" aria-label="Traveler seen straight on">
          <g>${section(models[0])}</g><g>${section(models[1])}</g>
          <g><polyline points="${plan}" fill="none" stroke="#cb441e" stroke-width="4" stroke-linejoin="round"/></g>
          <circle id="clay-mark" r="6" fill="#ffbb22" stroke="#563900" stroke-width="2"/>
        </svg>
        <span id="clay-key"></span>
      </div></div>`;
    const slot=overlay.querySelector('#clay-slot'), tag=overlay.querySelector('#clay-tag');
    const mark=overlay.querySelector('#clay-mark'), key=overlay.querySelector('#clay-key');
    const maps=overlay.querySelectorAll('.locator g');
    return function draw({knotted,count},s) {
      const index=knotted?2:count-1;
      models.forEach(({group},i)=>{
        group.visible=i===index;
        maps[i].style.display=i===index?'':'none';
      });
      const model=models[index];
      fit(model.group,slot,2.35,knotted?2.48:2.06);
      tag.textContent=['SECTION · ANNULUS','TWO TUNNELS','KNOTTED · H(K)'][index];
      if(knotted) {
        model.set(Film.ramp(s,46,67));
        key.textContent='Four openings · schematic framing';
      } else {
        const phase=index===0?Film.ramp(s,8,23):Film.ramp(s,26,40);
        model.set(.64*phase,2*Math.PI*(index===0?Film.ramp(s,2,23):phase));
        key.textContent=index===0?'One hole in the slice':'Two holes in one slice';
      }
      const p=model.bead.position;
      mark.setAttribute('cx',100*p.x);
      mark.setAttribute('cy',100*(knotted?-p.y:p.z));
    };
  },
  sample(s) {
    const knotted=s>=42;
    return {knotted,count:s<25?1:2,detail:knotted?'Cutaway · two knotted tunnels':'Straight tunnels · moving section'};
  }
});
