// Two transverse disks. For X the two points come from the same quotient fiber.
function diskLesson(){
 const fill=document.getElementById('shrink'),turn=document.getElementById('turn');
 const orbit=(r,t)=>[100+r*Math.cos(t),88+r*Math.sin(t)];
 function point(p,color){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="6" fill="'+color+'"/>'}
 function circle(x,r,color,fill='none'){return '<circle cx="'+x+'" cy="88" r="'+r+'" fill="'+fill+'" stroke="'+color+'" stroke-width="3"/>'}
 function update(){
  const s=fill.value/100,t=turn.value*Math.PI/180;
  document.getElementById('capDemo').innerHTML=circle(100,65,'#78b9b8')+
    '<path d="M97 88h6" stroke="#fff"/> <text x="100" y="180">open rim</text><text x="210" y="95">→</text>'+
    circle(320,65,'#78b9b8','#216064')+circle(320,65*s,'#ffbe51')+
    point([320+65*s,88],'#ffbe51')+'<text x="320" y="180">'+(s?'loop on the disk':'one point')+'</text>';
  document.getElementById('foldDemo').innerHTML=circle(100,65,'#78b9b8','#19404a')+
    circle(320,65,'#78b9b8','#19404a')+
    point(orbit(52,t),'#ffbe51')+point(orbit(52,t+Math.PI),'#ff8967')+
    point([320+41.6*Math.cos(2*t),88+41.6*Math.sin(2*t)],'#fff')+
    '<text x="210" y="95">→</text><text x="100" y="180">two points</text><text x="320" y="180">one image</text>';
  document.getElementById('shrinkValue').textContent=fill.value+'%';
  document.getElementById('turnValue').textContent=turn.value+'° → '+turn.value*2+'°';
 }
 fill.oninput=turn.oninput=update;update();
 document.getElementById('watchE').onclick=()=>openScene(startOf('e1'),true);
 document.getElementById('watchX').onclick=()=>openScene(startOf('x'),true);
}
diskLesson();
