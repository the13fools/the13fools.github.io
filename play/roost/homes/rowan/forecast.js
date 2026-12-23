// Rowan's second notebook. Restore the two areas before using a common scale.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const plot = $('plot'), slider = $('depth'), tests = $('tests');
  const units = 1e7, digits = n => n.toFixed(6);
  const angle = r => r.angle.toFixed(2)+'°';
  const gap = r => ((r.pred/r.norm-1)*100).toFixed(2)+'%';
  const pct = n => (100*n).toFixed(1)+'%';
  const mesh = r => r.grid.join(' × ');
  const fraction = (array,t) => {
    const x=t*(array.length-1), i=Math.min(Math.floor(x),array.length-2);
    return (array[i]+(array[i+1]-array[i])*(x-i))/units;
  };
  let key,r,b,L,t=0,fold=false,split=false,drag=null;
  let left,right,top,zero,bottom,x,yMeasured,yPredicted;

  for(const [id,sample] of Object.entries(coneRuns)){
    if(!sample.bracket) continue;
    const row=tests.insertRow();
    row.innerHTML=`<td><button data-run="${id}" aria-label="Show ${angle(sample)} on the ${mesh(sample)} grid">${angle(sample)}</button></td>
      <td class="wide">${mesh(sample)}</td><td>${digits(sample.norm)}</td><td>${digits(sample.pred)}</td><td>${gap(sample)}</td>`;
  }
  const buttons=[...document.querySelectorAll('[data-run]')];
  function select(id){
    key=id; r=coneRuns[key];
    const [,first,last,c,d]=r.inputs.map(Number);
    b=first; L=last;
    t=(r.median-b)/(L-b);
    const control=!r.bracket;
    for(const btn of buttons){
      const selected=btn.closest('table') ? btn.dataset.run===id : coneRuns[btn.dataset.run].angle===r.angle;
      btn.setAttribute('aria-pressed',String(selected));
      if(btn.closest('tr')) btn.closest('tr').classList.toggle('active',selected);
    }
    $('actual').textContent=digits(r.norm);
    $('estimate').textContent=digits(r.pred);
    $('gap').innerHTML=control ? 'Ratio<b>'+Math.round(r.pred/r.norm)+'×</b>' : 'Relative gap<b>+'+gap(r)+'</b>';
    $('case').textContent=angle(r);
    $('case').title=mesh(r)+' grid';
    $('ring').textContent='x = '+b.toFixed(3)+' · '+angle(r);
    $('amp').textContent=c.toFixed(6);
    $('bend').textContent=d.toFixed(6);
    $('endValues').textContent='x = '+L.toFixed(2)+' · model ends at (0, 0)';
    $('boundary').textContent=control
      ? 'Here the saved amplitude ends at '+r.tip.toFixed(3)+'. Forcing it to zero changes the problem. The near-flat green curve is real.'
      : 'At '+angle(r)+' the saved amplitude also ends at zero to numerical precision. The model knows that endpoint condition, the cone angle and the length in advance.';
    $('optimum').textContent=control
      ? 'I left this control out of the optimum check because its endpoint rule differs from the one used for the saved field.'
      : 'For this run I bounded the best error of the two-function model between '+r.bracket.lo.toFixed(10)+' and '+r.bracket.hi.toFixed(10)+'. This interval uses piecewise linear trial bends, interval arithmetic and inputs rounded to twelve decimal places. It applies only to the smaller problem. The measured error of the full equations can fall below it.';
    draw();
  }
  function draw(){
    const w=plot.clientWidth,h=plot.clientHeight, slim=w<545;
    if(!w||!h) return;
    const hint=!r.bracket ? '<b>Wrong end.</b> The saved amplitude is free to stay above zero. The model forces it to zero. Its predicted error is about 749 times too large.'
      : key==='X96-23' ? '<b>Long cone.</b> Fold the curves together. Near the cutoff the green line turns up while the red line keeps falling. This calculation stopped after 16 iterations.'
      : '<b>Drag the bird.</b> Green shows where the saved solution misses the equations. Red shows the prediction, '+(fold?'now laid over the same curve.':'reflected below the line. Try folding them together.');
    $('guide').innerHTML=hint+' Grid '+mesh(r)+'.';
    plot.setAttribute('viewBox',`0 0 ${w} ${h}`);
    left=slim?19:25; right=w-left; top=36; bottom=h-52;
    zero=fold?bottom:(bottom+top)/2;
    x=u=>left+u*(right-left);
    const C=r.curves, n=C.observed.length-1;
    function heights(name){
      const a=C[name], area=(name==='model'?r.pred:r.norm)**2;
      return a.slice(1).map((v,i)=>(v-a[i])/units*n*area/(L-b));
    }
    const actual=heights('observed'),model=heights('model'),spin=heights('spin'),bend=heights('bend');
    const scale=(zero-top)/Math.max(...actual,...model);
    const obs=actual.map(v=>zero-scale*v);
    const predicted=model.map(v=>zero+(fold?-1:1)*scale*v);
    const index=u=>Math.min(n-1,Math.floor(n*u));
    yMeasured=u=>obs[index(u)]; yPredicted=u=>predicted[index(u)];
    const label=(x,y,a,txt)=>`<text x="${x}" y="${y}" text-anchor="${a}">${txt}</text>`;
    let grid='',marks=slim?2:4;
    for(let i=0;i<=marks;i++){
      const u=i/marks,X=x(u),anchor=i===0?'start':i===marks?'end':'middle';
      grid+=`<path d="M${X} ${top-9}V${bottom+5}" stroke="#d7ddd1" stroke-dasharray="3 4"/>`;
      grid+=label(X,bottom+20,anchor,(b+(L-b)*u).toFixed(2));
    }
    grid+=label(left,h-9,'start','Rim')+label(w/2,h-9,'middle',slim?'Log depth x →':'Log depth x = −log r  →')+label(right,h-9,'end','Cutoff');
    $('grid').innerHTML=grid;
    // Step profiles keep the displayed areas equal to the computed squared norms.
    const path=ys=>'M'+left+' '+ys[0]+ys.map((v,i)=>'V'+v+'H'+x((i+1)/n)).join('');
    const area=(ys,fill)=>`<path d="${path(ys)}V${zero}H${left}Z" fill="${fill}"/>`;
    const line=(ys,color,style='')=>`<path d="${path(ys)}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" ${style}/>`;
    let ink=area(obs,'url(#sea)');
    if(split){
      ink=area(obs,'#dce1da')+area(bend.map((v,i)=>zero-scale*(v+spin[i])),'#e6b865')+area(spin.map(v=>zero-scale*v),'#70b6ab');
    }
    if(!fold) ink+=area(predicted,'url(#clay)');
    ink+=`<path d="M${left} ${zero}H${right}" stroke="#294b48" stroke-width="1.3"/>`;
    ink+=line(obs,'#086969')+line(predicted,'#aa3724','stroke-dasharray="7 4"');
    $('curves').innerHTML=ink;
    $('balance').hidden=!split;
    $('balance').innerHTML=`Measured cost over the whole interval &nbsp; <b>Amplitude ${pct(C.spin[n]/units)}</b> · <strong>Bend ${pct(C.bend[n]/units)}</strong> · Other ${(100*(1-r.capture)).toFixed(3)}%`;
    plot.setAttribute('aria-label',`${angle(r)}. Squared residual per unit log depth. Measured error ${digits(r.norm)}, predicted ${digits(r.pred)}. The prediction is ${fold?'overlaid':'reflected below the measured profile'}.`);
    render(t);
  }
  function render(u){
    t=Math.max(0,Math.min(1,u));
    const X=x(t), Y=yMeasured(t), P=yPredicted(t), v=b+(L-b)*t;
    slider.value=Math.round(t*10000);
    $('where').textContent='x = '+v.toFixed(2);
    const obs=pct(fraction(r.curves.observed,t)),pred=pct(fraction(r.curves.model,t));
    slider.setAttribute('aria-valuetext',`Depth ${v.toFixed(2)}. ${obs} of measured cost, ${pred} of predicted cost to the left.`);
    const bird = plot.clientWidth<545 ? .77 : .96;
    $('measuredPercent').textContent=obs;
    $('predictedPercent').textContent=pred;
    const mirror=t<.08?-1:1;
    $('cursor').innerHTML=`
      <path d="M${X} ${top-7}V${bottom+5}" stroke="#835a19" stroke-width="1.3" stroke-dasharray="4 4"/>
      <circle cx="${X}" cy="${P}" r="4.5" fill="#aa3724" stroke="#fffdf6" stroke-width="1.5"/>
      <circle cx="${X}" cy="${Y}" r="3.8" fill="#f6c566" stroke="#193b40" stroke-width="1.3"/>
      <use href="#bird" transform="translate(${X} ${Y-3}) scale(${bird*mirror} ${bird})"/>`;
  }
  buttons.forEach(btn=>btn.addEventListener('click',()=>{
    const fromBelow=!btn.closest('.options');
    select(btn.dataset.run);
    saveLink();
    if(fromBelow){
      $('experiment').scrollIntoView({block:'start'});
      $('fold').focus({preventScroll:true});
    }
  }));
  $('fold').onclick=()=>{
    fold=!fold;
    $('fold').setAttribute('aria-pressed',String(fold));
    $('fold').textContent=fold?'Unfold':'Fold together';
    saveLink();
    draw();
  };
  $('split').onclick=()=>{
    split=!split;
    $('split').setAttribute('aria-pressed',String(split));
    $('split').textContent=split?'Hide parts':'Show parts';
    draw();
  };
  $('half').onclick=()=>render((r.median-b)/(L-b));
  slider.oninput=()=>render(slider.valueAsNumber/10000);
  const pointer=e=>render((e.clientX-plot.getBoundingClientRect().left-left)/(right-left));
  plot.onpointerdown=e=>{
    if(e.button!==0 || drag!==null) return;
    drag=e.pointerId; plot.setPointerCapture(drag); pointer(e);
  };
  plot.onpointermove=e=>{if(drag===e.pointerId) pointer(e);};
  plot.onlostpointercapture=e=>{if(drag===e.pointerId) drag=null;};
  function saveLink(){
    // Store the run and view in a shareable fragment without filling browser history.
    if(location.protocol!=='file:') history.replaceState(null,'','#'+key+(fold?'-fold':''));
  }
  function followLink(){
    const hash=location.hash.slice(1);
    const id=hash.replace(/-fold$/,'');
    if(!Object.hasOwn(coneRuns,id)) return false;
    fold=hash.endsWith('-fold');
    $('fold').setAttribute('aria-pressed',String(fold));
    $('fold').textContent=fold?'Unfold':'Fold together';
    select(id);
    return true;
  }
  window.addEventListener('hashchange',()=>{if(followLink()) $('experiment').scrollIntoView()});
  document.querySelector('.example').onclick=e=>{
    if(e.currentTarget.hash===location.hash){
      followLink(); $('experiment').scrollIntoView();
    }
  };
  if(!followLink()) select('G20-27');
  new ResizeObserver(draw).observe(plot);
})();
