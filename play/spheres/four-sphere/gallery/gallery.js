const $ = id=>document.getElementById(id);
const dialog=document.querySelector('dialog'), stage=$('stage');
const startOf = id=>shots.findIndex(s=>s[1]===(id==='x'?'swap':id));
const number = n=>String(n).padStart(2,'0');

portraits.forEach(([id,name,title,desc],i)=>{
  const btn=document.createElement('button');
  btn.className='card';
  btn.setAttribute('aria-haspopup','dialog');
  btn.innerHTML=`<span class="plate"><img src="${id}.webp" alt=""><span class="tag">${number(i+1)}</span><span class="arrow" aria-hidden="true">↗</span></span>
    <span class="title">${name}<span>${title}</span></span><span class="desc">${desc}</span>`;
  btn.onclick=()=>openScene(startOf(id),false,i);
  $('grid').append(btn);
});

for(const id of ['left','right']){
  for(const [value,name] of [['s','Standard S⁴'],...portraits]) $(id).add(new Option(name,value));
  $(id).onchange=compare;
}
$('left').value='e1';
$('right').value='e3';
function compare(){
  const a=$('left').value,b=$('right').value;
  let title,reason,state;
  if(a===b){
    state='same'; title='Same entry'; reason='Both selections use exactly the same construction.';
  }else if(a==='s'||b==='s'){
    state='different'; title='Smoothly different'; reason='Each gallery entry is exotic. It has the topology of S⁴ but cannot be diffeomorphic to the standard sphere.';
  }else if(a[0]==='e'&&b[0]==='e'){
    state='different'; title='Smoothly different'; reason='The distinct powers theorem separates every two different copy counts of E, even if the match is allowed to reverse orientation.';
  }else if(a[0]==='y'&&b[0]==='y'){
    state='different'; title='Smoothly different'; reason='The groups Y₁ and Y₂ have disjoint labels, so the separation theorem applies even if we forget orientation.';
  }else{
    state='undecided'; title='Undecided by these results'; reason='Both are exotic. Neither the copy count nor the disjoint group test compares this pair. Different recipes alone cannot settle the question.';
  }
  $('answer').dataset.verdict=state;
  $('answer').innerHTML=`<b>${title}</b>${reason}`;
}
compare();
shots.forEach((s,i)=>{
  const article=document.createElement('article');
  article.innerHTML=`<button>${stamp(s.start)}</button><h3>${s[3]}</h3><i>${s[4]}</i><p>${s[5]}</p>`;
  article.querySelector('button').onclick=()=>openScene(i,false);
  $('text').append(article);
});
for(const [title,url] of references){
  const li=document.createElement('li');
  li.innerHTML=`<a href="${url}" target="_blank" rel="noopener">${title}</a>`;
  document.querySelector('#sources ul').append(li);
}
$('length').textContent=document.querySelector('#start span').textContent=stamp(duration);
$('seek').max=duration;
$('start').onclick=()=>openScene(0,true);

let draw,seconds=0,playing=false,shot=-1,preview=null,frame,last,x=0,y=0,drag;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
function openScene(index,auto,card=null){
  dialog.showModal();
  dialog.scrollTop=0;document.querySelector('.scene').scrollTop=0;
  if(draw===undefined){
    try{draw=galleryModels(document.querySelector('canvas'))}
    catch{
      draw=null;
      $('still').hidden=false;
      $('hint').textContent='Static preview · WebGL unavailable';
      $('reset').hidden=true;
    }
  }
  x=y=0;
  preview=card;
  seek(shots[index].start);
  play(auto);
}
function annotate(i,t){
  const step=Math.min(3,Math.floor(t*5));
  if(i===2)return ['A   0 ↔ 1','B   2 ↔ 6','C   3 ↔ 5','D′   4 ↔ 7'][step];
  if(i===3)return 'Cap '+(step+1)+' / 4';
  if(i===4)return t<.52?'Every loop shrinks':'Zero vs. nonzero';
  if(i===7 || i===8){
    const n=i===7?Math.min(2,Math.floor(3*t)):Math.min(3,Math.floor(4*t));
    return 'If   '+['1E ≅ 3E','3E ≅ 5E','5E ≅ 7E','7E ≅ 9E   …'][n];
  }
  if(i===11)return '{1} ∩ {2} = ∅';
  if(i===13)return 'Double the angle';
  if(i===15)return 'Turns around tube   '+Math.min(3,Math.floor(t*3.45))+' / 3';
  return '';
}
function render(){
  if(!dialog.open)return;
  const [len,id,action]=shots[shot];
  const progress=(seconds-shots[shot].start)/len;
  const model=preview===null?id:portraits[preview][0];
  const label=preview===null&&draw?annotate(shot,progress):'';
  if($('annotation').textContent!==label)$('annotation').textContent=label;
  if(!draw){
    const src=model+'.webp';
    if($('still').getAttribute('src')!==src)$('still').src=src;
    return;
  }
  const ratio=Math.min(devicePixelRatio,2);
  const height=stage.clientHeight;
  const margin=Math.min(92,height*.28);
  const c=document.querySelector('canvas');
  c.style.height=(height-margin)+'px';
  c.style.top=margin/2+'px';
  const turn=preview===null&&!reduced.matches ? .17*Math.sin(progress*2*Math.PI):0;
  draw(model,preview===null?action:'still',preview===null?progress:1,x,y+turn,
    Math.round(stage.clientWidth*ratio),Math.round((height-margin)*ratio));
}
let shown;
function seek(t){
  seconds=Math.max(0,Math.min(duration,t));
  const i=shots.findLastIndex(s=>s.start<=seconds);
  if(shot!==i){
    shot=i;
    x=y=0;
    dialog.scrollTop=0;document.querySelector('.scene').scrollTop=0;
  }
  const key=shot+'-'+preview;
  if(shown!==key){
    shown=key;
    showCaption(i);
  }
  $('seek').value=seconds;
  $('clock').textContent=stamp(seconds)+' / '+stamp(duration);
  render();
}
function showCaption(i){
  const s=shots[shot], card=preview===null?null:portraits[preview];
  const label=card||portraits.find(p=>p[0]===s[1])||portraits[5];
  $('model').textContent=label[1];
  $('number').textContent=card?'Portrait '+number(preview+1):'Scene '+number(i+1)+' / '+shots.length;
  $('heading').textContent=card?label[2]:s[3];
  $('speech').textContent=card?label[3]:s[5];
  const note=card?[
    'The pale core has eight attachment sites. Teal bars pair them. Gold rings mark caps.',
    'Each cluster is a copy of E. The ribbed collar represents an entire three-sphere.',
    'The first three portraits all have different smooth structures, even allowing orientation reversal.',
    'The knot symbols represent one ingredient, not the size of Y₁. Coral marks this group.',
    'Violet marks the second group. The drawn knots stand in for the two satellite inputs of a block.',
    'A two-dimensional slice of the boundary. The disk rim winds three times around the tube and once backward along the torus.'
  ][preview]:s[4];
  $('cue').textContent=note;
  $('back').disabled=i===0;
  $('next').disabled=!card && i===shots.length-1;
}
function tick(now){
  if(!playing)return;
  const delta=Math.max(0,now-last)/1000;
  last=now;
  seek(seconds+delta);
  if(seconds>=duration)play(false);
  else frame=requestAnimationFrame(tick);
}
function play(on){
  cancelAnimationFrame(frame);
  playing=on;
  if(on){
    preview=null;
    seek(seconds>=duration?0:seconds);
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
  $('play').textContent=playing?'Pause':seconds>=duration?'Replay':'Play';
}
function jump(t){
  preview=null;
  seek(t);
  play(playing&&t<duration);
}
$('seek').oninput=e=>{play(false);jump(+e.target.value)};
$('back').onclick=()=>jump(shots[Math.max(0,shot-1)].start);
$('next').onclick=()=>jump(shots[Math.min(shots.length-1,shot+Number(preview===null))].start);
$('play').onclick=()=>play(!playing);
$('close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{play(false);drag=null};
dialog.onkeydown=e=>{
  if(e.target===$('seek'))return;
  if(e.key==='ArrowLeft')$('back').click();
  else if(e.key==='ArrowRight')$('next').click();
  else if(e.key===' '&&e.target.tagName!=='BUTTON')$('play').click();
  else return;
  e.preventDefault();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
$('reset').onclick=()=>{x=y=0;render()};
stage.ondblclick=()=>{if(draw){x=y=0;render()}};
stage.onpointerdown=e=>{
  if(e.target.tagName==='BUTTON'||!draw)return;
  stage.setPointerCapture(e.pointerId);
  drag={px:e.clientX,py:e.clientY,x,y};
};
stage.onpointermove=e=>{
  if(!drag||!stage.hasPointerCapture(e.pointerId))return;
  x=drag.x+(e.clientY-drag.py)*.009;
  y=drag.y+(e.clientX-drag.px)*.009;
  render();
};
stage.onlostpointercapture=()=>{drag=null};
new ResizeObserver(render).observe(stage);
