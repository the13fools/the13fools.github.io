(()=>{
const $=id=>document.getElementById(id),tau=2*Math.PI;
const gold='#ffd07b',jade='#67e4ca',pale='#d6e4ed',thin='#375965',red='#ff826a';
let mode=0,raf=0;
function panel(id,fn){
 const canvas=$(id),g=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 }
 const tall=h>w,W=tall?w:w/2,H=tall?h/2:h,R=Math.min(W,H)*.34;
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 function curve(f,col,lw=1,n=100){
   g.beginPath();
   for(let i=0;i<=n;i++)g.lineTo(...f(i/n));
   g.strokeStyle=col;g.lineWidth=lw;g.stroke();
 }
 const ring=(x,y,a,b,col,lw=1)=>curve(u=>[x+a*Math.cos(u*tau),y+b*Math.sin(u*tau)],col,lw);
 function dot([x,y],color){g.fillStyle=color;g.beginPath();g.arc(x,y,4.5,0,tau);g.fill()}
 function label(s,y,col=pale){g.fillStyle=col;g.font='500 13px system-ui';g.textAlign='center';g.fillText(s,0,y,W-8)}
 for(let i=0;i<2;i++){
   g.save();g.translate(W*(tall?.5:i+.5),H*(tall?i+.5:.5));
   fn({i,R,curve,ring,dot,label,Y:H/2-18});g.restore();
 }
}
const torus=reebStudy();
function leaves(){
 const u=+$('radius').value/1000,book=mode===2;
 const radius=v=>book?v:Math.sqrt(Math.log1p(6*tau*v)/(1+Math.log1p(6*tau*v)));
 const r=radius(u);
 torus(mode,r,6*tau*u);
 $('measure').textContent='r = '+r.toFixed(3)+(book?'':' · '+(6*u).toFixed(2)+' turns');
 panel('leaf',({i,R,curve,ring,dot,label,Y})=>{
   if(!i){
     label(book?'One angle per page':'One radius direction held fixed',-Y);
     function point(v,a=0){
       const t=a-.7+Number($('phase').value)*tau/360+(book?0:6*tau*v),l=R*(.26+.74*radius(v));
       return [l*Math.cos(t),l*Math.sin(t)];
     }
     for(let j=0;j<12;j++)curve(v=>point(v,j*tau/12),thin,1,600);
     ring(0,0,R,R,jade,2);ring(0,0,R*.26,R*.26,pale);
     curve(v=>point(v),pale,1,720);curve(v=>point(v*u),gold,2.6,720);dot(point(u),gold);
     label('core',4);
     label(book?'Outer edge · shared binding':'Outer edge · compact leaf',Y+5,jade);
   }else{
     label(mode?'A sphere inside the ball':'A circle inside the disk',-Y);
     function shell(a,col){
       ring(0,0,a,a,col,2);
       if(mode){
         for(let n=-3;n<=3;n++){
           const z=n/4,b=a*Math.sqrt(1-z*z);
           ring(0,-a*z*.96,b,b*.21,col);
         }
         for(let b of [.32,.72])ring(0,0,a*b,a,col);
       }
     }
     shell(R,thin);shell(R*r,gold);dot([R*r,0],gold);
     label(mode?'S² of directions at radius r':'S¹ of directions at radius r',Y+5,gold);
   }
 });
}
function stop(){cancelAnimationFrame(raf);raf=0;$('play').textContent='Travel'}
$('play').onclick=()=>{
 if(raf)return stop();
 const slider=$('radius'),from=+slider.value===1000?0:+slider.value,start=performance.now();
 $('play').textContent='Pause';
 function advance(now){
   slider.value=Math.min(1000,from+(now-start)/(mode===2?6:19));leaves();
   if(+slider.value<1000)raf=requestAnimationFrame(advance);else stop();
 }
 advance(start);
};
$('radius').oninput=()=>{stop();leaves()};
const buttons=[...$('modes').children];
buttons.forEach((b,i)=>b.onclick=()=>{
 stop();mode=i;
 buttons.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 $('lesson').textContent=[
 'A point at the core grows into circles. Together they trace an open disk winding toward a torus. The last visible turn is only the sixth.',
 'Keep the spiral. Replace each circle by a sphere. Together they trace an open 3-ball winding toward S² × S¹. This fills only one piece of S⁴.',
 'Stop the winding. The ball now reaches its boundary at r = 1. All angles there represent the same page edge. This diagram uses the entire page, including the part inside the cap.'
 ][i];leaves();
});
function cap(){
 const n=+$('level').value,c=n/300,top=Math.min(1,n/100);
 $('value').textContent='c = '+(Math.abs(n)===100?(n<0?'−⅓':'⅓'):c.toFixed(3));
 $('topology').textContent=n===-100?'One point at the south pole. Increase the level to see a small S³ appear.':
 n<100?'S³. The disk circle shrinks to zero at the upper tip. The hidden longitude circle closes at the bottom.':
 n===100?'Pinch at the north pole. Both circles collapse there together. The tip is singular.':
 n<300?'S² × S¹. The disk circle now has positive radius all the way from pole to pole.':
 'The wall S² × S¹. Here the cap meets the spiraling piece.';
 [...$('levels').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(n===[-100,0,100,175,300][i])));
 panel('cap',({i,R,curve,ring,dot,label,Y})=>{
   label(i?'Disk circles stacked by height':'Height z versus disk radius',-Y);
   const rad=z=>Math.sqrt(Math.max(0,(c-z/3)/(1-z/3)));
   const point=(z,a=0,r=rad(z))=>i?[R*r*Math.cos(a),-R*(z*.86+.19*r*Math.sin(a))]:[R*(2*r-1),-R*z];
   const height=t=>top-(top+1)*t*t;
   if(i){
     for(let j=0;j<=14;j++){
       const z=j/7-1;
       curve(t=>point(z,t*tau,1),thin);
     }
     for(let j=0;j<=20;j++)curve(t=>point(height(j/20),t*tau),gold,1.3);
     for(let j=0;j<12;j++)curve(t=>point(height(t),j*tau/12),'#ffd07b88');
   }else{
     for(let j=0;j<=10;j++){
       curve(t=>point(2*t-1,0,j/10),j===10?jade:thin);
       curve(t=>point(j/5-1,0,t),thin);
     }
     curve(t=>point(height(t)),gold,3);
   }
   for(const z of [-1,1])dot(point(z,0,0),red);
   label(i?'One longitude suppressed':'Left · center      Right · wall',Y+5);
 });
}
[...$('levels').children].forEach((b,i)=>b.onclick=()=>{$('level').value=[-100,0,100,175,300][i];cap()});
$('level').oninput=cap;
$('phase').addEventListener('input',()=>{if($('match').getAttribute('aria-pressed')!=='true')leaves()});
buttons[0].click();cap();
addEventListener('resize',()=>{leaves();cap()});
})();
