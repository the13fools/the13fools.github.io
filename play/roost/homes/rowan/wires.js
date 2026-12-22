// Rowan. Keep the depth in log coordinates even when 2^-n is too small to represent.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const plot = $('plot'), slide = $('progress');
  const fmt = n => n.toLocaleString('en-US');
  const actions = name => [...document.querySelectorAll('[data-'+name+']')];
  let gap=1, axis='n', n=60, limit=120, frame=0, drag=null;
  let left, right, y, x;
  const ratio = t => 2**(t/limit);
  const radius = t => 2**(-t);
  const line = (x,y,X,Y,style) => '<path d="M'+x+' '+y+' L'+X+' '+Y+'" '+style+'/>';
  const text = (x,y,t,style='') => '<text x="'+x+'" y="'+y+'" '+style+'>'+t+'</text>';
  const endpoint = (t,sign) => [x(t),y(ratio(sign*t))];
  function trajectory(sign){
    // Sample both the first ten steps and the distant logarithmic tail.
    const ts=new Set([0,limit]);
    for(let i=1;i<241;i++){ts.add(limit*i/240);ts.add(i/12);}
    const pts=[...ts].sort((a,b)=>a-b).map(t=>endpoint(t,sign).map(q=>q.toFixed(3)).join(' '));
    return '<path d="M'+pts.join(' L')+'" class="wire" stroke="'+(sign===1?'#b23e26':'#057677')+'"/>';
  }
  function layout(){
    const w=plot.clientWidth,h=plot.clientHeight;
    const slim=w<510;
    left=slim?34:52; right=w-(slim?92:131);
    y=q=>h-57-(q-.5)*(h-105)/1.5;
    x=t=>left+(right-left)*(axis==='n'?t/limit:1-radius(t));
    const grid='stroke="#68888a" stroke-opacity=".24"';
    let ink='<rect width="100%" height="100%" fill="url(#sky)"/>';
    ink+=text(left,23,'Signal');
    ink+=text(right+24,23,'Now');
    for(const q of [.5,1,1.5,2]){
      ink+=line(left,y(q),right,y(q),grid);
      ink+=text(left-6,y(q)+4,q,'text-anchor="end"');
    }
    const ticks=slim?2:4;
    for(let i=0;i<=ticks;i++){
      const pos=left+(right-left)*i/ticks;
      ink+=line(pos,y(.5),pos,y(2),grid);
      const label=axis==='n'?fmt(limit*i/ticks):i===ticks?'tip':(1-i/ticks);
      ink+=text(pos,h-34,label,'text-anchor="middle"');
    }
    ink+=text((left+right)/2,h-10,axis==='n'?'Halvings →':'Radius →','text-anchor="middle"');
    $('grid').innerHTML=ink;
    $('wires').innerHTML=trajectory(1)+trajectory(-1)+line(left,y(1),right,y(1),'stroke="#aa721c" stroke-width="2" stroke-dasharray="5 5"');
    slide.max=limit;
    for(const b of actions('axis'))b.setAttribute('aria-pressed',String(b.dataset.axis===axis));
    for(const b of actions('gap'))b.setAttribute('aria-pressed',String(+b.dataset.gap===gap));
    render(n);
  }
  function render(t){
    n=Math.max(0,Math.min(limit,Math.round(t)));
    slide.value=n;
    const X=x(n), u=ratio(n), d=1/u, pos=right+24;
    let marks=line(X,25,X,y(.5)+6,'stroke="#153f42" stroke-dasharray="3 4" stroke-opacity=".62"');
    marks+='<circle cx="'+X+'" cy="'+y(1)+'" r="4" fill="#aa721c" stroke="#fffdf6" stroke-width="1.5"/>';
    marks+='<use href="#bird" transform="translate('+X+' '+y(u)+')"/>';
    marks+='<circle cx="'+X+'" cy="'+y(d)+'" fill="#057677" stroke="white" stroke-width="2" r="5"/>';
    const decimals=Math.round(-Math.log10(gap));
    for(const [k,amp,channel,tick] of [[1,u,'hot',2],[0,1,'flat',1],[-1,d,'cool',.5]]){
      const angle=(240+k*gap).toFixed(decimals)+'°',labelY=y(tick)-(tick===1?8:1);
      marks+=text(pos,labelY,angle,'class="level '+channel+'"');
      marks+=text(pos,labelY+21,amp.toFixed(3),'class="level '+channel+'"');
    }
    $('marks').innerHTML=marks;
    const log=-n*Math.log10(2), exponent=Math.floor(log);
    const scale=n<10?String(radius(n)):(10**(log-exponent)).toFixed(2)+' × 10<sup>−'+fmt(-exponent)+'</sup>';
    $('radius').innerHTML=n===0?'r = 1':'r = 2<sup>−'+fmt(n)+'</sup>'+(n<10?' = ':' ≈ ')+scale;
    $('steps').textContent=fmt(n)+' halving'+(n===1?'':'s');
    $('one').disabled=$('end').disabled=n===limit;
    slide.setAttribute('aria-valuetext',fmt(n)+' halvings. Upper signal '+u.toFixed(4)+', middle 1, lower '+d.toFixed(4));
    const hint=axis==='r'
      ? 'The tip is on the right. After ten halvings less than one pixel remains. Switch to Halvings to spread out those last steps.'
      : n===limit?'Half below, double above. Switch to Radius to see how close you are to the tip.'
      : 'The bird rides the upper wire. The numbers on the right give the three signals at its position. Try “To half”.';
    if($('hint').textContent!==hint)$('hint').textContent=hint;
    if(!frame)$('fly').textContent=n===limit?'Replay':'Fly';
  }
  function pause(){
    cancelAnimationFrame(frame);frame=0;
    $('fly').textContent=n===limit?'Replay':'Fly';
  }
  function seek(t){pause();render(t);}
  $('fly').onclick=()=>{
    if(frame)return pause();
    if(n===limit)render(0);
    const start=n, when=performance.now();
    function fly(time){
      render(start+limit*(time-when)/10500);
      if(n===limit)pause();
      else frame=requestAnimationFrame(fly);
    }
    frame=requestAnimationFrame(fly);
    $('fly').textContent='Pause';
  };
  for(const b of actions('axis'))b.onclick=()=>{axis=b.dataset.axis;layout();};
  for(const b of actions('gap'))b.onclick=()=>{
    pause();gap=+b.dataset.gap;limit=Math.round(120/gap);layout();
  };
  slide.oninput=()=>seek(+slide.value);
  $('one').onclick=()=>seek(n+1);
  $('end').onclick=()=>seek(limit);
  function scrub(e){
    const t=Math.max(0,Math.min(1,(e.clientX-plot.getBoundingClientRect().left-left)/(right-left)));
    seek(axis==='n'?limit*t:t>=1?limit:-Math.log2(1-t));
  }
  plot.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag=e.pointerId;plot.setPointerCapture(drag);scrub(e);
  };
  plot.onpointermove=e=>{if(drag===e.pointerId)scrub(e);};
  plot.onlostpointercapture=()=>{drag=null;};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  layout();
  new ResizeObserver(layout).observe(plot);
})();
