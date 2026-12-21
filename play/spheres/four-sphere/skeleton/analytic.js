(()=>{
'use strict';
const $=id=>document.getElementById(id),tau=2*Math.PI,{sin,cos}=Math;
const mint='#5ae3c6',rust='#ff9163',gold='#ffcf72',ice='#edf8f5',dim='#436271';
const buttons=id=>[...$(id).children];
const choose=(id,i)=>buttons(id).forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
function panel(id){
 const cv=$(id),w=cv.clientWidth,h=cv.clientHeight,g=cv.getContext('2d');
 if(cv.width!==2*w||cv.height!==2*h){cv.width=w*2;cv.height=h*2}
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);g.lineCap='round';g.lineJoin='round';
 function path(points,col,width=1,fill=null){
   g.beginPath();for(const p of points)g.lineTo(p[0],p[1]);
   if(fill){g.closePath();g.fillStyle=fill;g.fill()}
   g.lineWidth=width;g.strokeStyle=col;g.stroke();
 }
 function dot(p,r,col){g.beginPath();g.arc(...p.slice(0,2),r,0,tau);g.fillStyle=col;g.fill();g.strokeStyle='#092031';g.lineWidth=1.6;g.stroke()}
 function label(s,x,y,col=ice,size=14){g.fillStyle=col;g.font='600 '+size+'px system-ui';g.textAlign='center';g.fillText(s,x,y+size*.32)}
 return {g,w,h,path,dot,label};
}
const timers={};
function stop(id){
 const item=timers[id];if(!item)return;
 cancelAnimationFrame(item.raf);$(id).textContent=item.text;delete timers[id];
}
function play(id,slider,duration,draw){
 const input=$(slider);
 $(id).onclick=()=>{
   if(timers[id]){stop(id);return}
   const max=+input.max;if(!max)return;
   const item=timers[id]={text:$(id).textContent};
   $(id).textContent='Pause';
   const start=performance.now(),from=+input.value===max?0:+input.value;
   function tick(now){
     const v=Math.min(max,from+max*(now-start)/duration);
     input.value=Math.round(v);draw();
     if(+input.value===max)stop(id);else item.raf=requestAnimationFrame(tick);
   }
   tick(start);
 };
 input.oninput=()=>{stop(id);draw()};
}
let s=Math.SQRT2,yaw=.44,angle=.68;
const wrap=x=>x-Math.floor(x);
function trace(){
 const t=+$('travel').value/200;
 const xy=v=>[wrap(.79-s*v),wrap(.14+v)];
 const {w,h,g,path,dot,label}=panel('square');
 const d=Math.min(h-52,w-64),x=(w-d)/2,y=(h-d)/2;
 const Q=([a,b])=>[x+a*d,y+(1-b)*d];
 g.save();g.beginPath();g.rect(x,y,d,d);g.clip();
 for(let i=-3;i<28;i++){
   const b=.79+i/10;
   path([Q([b,0]),Q([b-s,1])],dim,1.1);
 }
 g.setLineDash([4,5]);path([Q([0,0]),Q([1,1])],'#c8dfe0a0',1.4);g.setLineDash([]);
 // Cut at actual integer crossings so the pen never bridges the square.
 const cuts=[0,t];
 for(let j=0;j<11;j++)for(const u of [(j+.79)/s,j+.86])if(u>0&&u<t)cuts.push(u);
 cuts.sort((a,b)=>a-b);
 for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i],m=(a+b)/2,[u,v]=xy(m);
   const at=l=>Q([u-s*(l-m),v+(l-m)]);
   path([at(a),at(b)],gold,2.7);
 }
 g.restore();
 for(const a of [0,1]){
   path([Q([0,a]),Q([1,a])],mint,3);path([Q([a,0]),Q([a,1])],rust,3);
   label('a →',w/2,a?y-13:y+d+14,mint);label('b ↑',a?x+d+18:x-18,h/2,rust);
 }
 dot(Q(xy(0)),5,ice);dot(Q(xy(t)),6.5,gold);
 const map=panel('donut'),scale=Math.min(map.w/5.92,map.h/(3.44*Math.abs(sin(angle))+2.48));
 function P(u,v){
   const l=tau*u+yaw,z=sin(tau*v),r=1.72+cos(tau*v),a=r*sin(l);
   return [map.w/2+r*cos(l)*scale,map.h/2-(a*sin(angle)+z*cos(angle))*scale,a*cos(angle)-z*sin(angle)];
 }
 const bars=[];
 function curve(f,n,color,width){
   let a=f(0);for(let i=1;i<=n;i++){const b=f(i/n);bars.push([a,b,color,width]);a=b}
 }
 for(let i=0;i<20;i++)curve(v=>P(i/20,v),52,i?dim:rust,i?.95:3);
 for(let i=0;i<10;i++)curve(u=>P(u,i/10),88,i?dim:mint,i?.95:3);
 const trail=v=>P(...xy(v));
 curve(u=>trail(u*t),Math.max(2,Math.ceil(t*160)),gold,3.5);
 strands(map.g,map.w,map.h,scale,bars);
 map.dot(trail(0),5,ice);map.dot(trail(t),6.5,gold);
 $('laps').textContent=t.toFixed(2)+' vertical turns';
 $('report').textContent=s===.5?'White marks the start. Two trips up take you one square left. At 2, 4 and 6 turns, gold returns to white.':'White marks the start. Each trip up shifts the dot left by √2. No positive integer number of turns lands exactly on white.';
}
buttons('slopes').forEach((b,i)=>b.onclick=()=>{stop('run');s=i?Math.SQRT2:.5;choose('slopes',i);$('travel').value=0;trace()});
let mx,my;
$('donut').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);mx=e.clientX;my=e.clientY};
$('donut').onpointermove=e=>{
 if(!e.target.hasPointerCapture(e.pointerId))return;
 yaw+=(e.clientX-mx)*.012;angle+=(e.clientY-my)*.011;mx=e.clientX;my=e.clientY;trace();
};
$('reset').onclick=()=>{yaw=.44;angle=.68;trace()};
play('run','travel',18000,trace);
let n=2,exploded=false;
function scaleView(){
 const t=+$('amount').value/1000,f=Math.min(1,t/.55),k=1+(n-1)*f,r=Math.max(0,(t-.55)/.45);
 const {w,h,path,dot,label,g}=panel('prism');
 const size=Math.min(w*.29,h*.39),a=k/n;
 function face(s,y){return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[w*.48+s*size*(x-.52*z),h*y+s*size*(.16*x+.21*z)])}
 const top=face(a,.28),bottom=face(1/n,.76);
 const drawTri=(vs,c,alpha)=>path(vs,c,1.6,c+alpha);
 for(const j of [0,1,2,3])path([bottom[j],top[j]],'#9dc4ce',1.5);
 for(const [points,color] of [[bottom,rust],[top,mint]]){
   drawTri([points[0],points[1],points[2]],color,'24');
   drawTri([points[0],points[3],points[2]],color,'42');
 }
 if(exploded){
   g.setLineDash([4,4]);
   for(const [i,j] of [[0,1],[0,3],[1,2],[3,2],[0,2]])path([top[i],bottom[j]],gold,1.7);
   g.setLineDash([]);
 }
 for(const p of [...top,...bottom])dot(p,3.6,ice);
 label(f===1?'σ'+(n===2?'₂':'₃'):f===0?'σ':'stretch',w*.48+size*a*.50,h*.28,mint,15);
 label('−σ',w*.48,h*.76+size*.37/n+16,rust,15);
 label('D'+(n===2?'₂':'₃'),w*.48+size*1.33,h*.515,ice,14);
 $('prismText').textContent=exploded?'Five added diagonals · six tetrahedra':'Same two translations, read at a new scale';
 const tiles=panel('tiles'),d=Math.min(tiles.w-40,tiles.h-52)/n,W=tiles.w/2,H=tiles.h/2;
 const lo=W-k*d/2,y=H-k*d/2;
 tiles.path([[lo,y],[lo+k*d,y],[lo+k*d,y+k*d],[lo,y+k*d]],mint,2,'#164450');
 if(f===1){
   for(let i=1;i<n;i++){
     tiles.path([[lo+i*d,y],[lo+i*d,y+r*n*d]],mint,1.6);
     tiles.path([[lo,y+i*d],[lo+r*n*d,y+i*d]],mint,1.6);
   }
   if(r>.75)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const x=lo+i*d,z=y+j*d;
     tiles.path([[x,z+d],[x+d,z]],'#5c9d9b',1);
     if(i===0&&j===n-1){
       tiles.path([[x+7,z+7],[x+d-7,z+d-7]],rust,3);
       tiles.path([[x+7,z+d-7],[x+d-7,z+7]],rust,3);
     }else tiles.label('σ',x+d*.32,z+d*.32,ice,Math.min(23,d*.32));
   }
 }
 tiles.label((f===1?n:f===0?'1':'…')+' steps per side',W,y-14,mint);
 const done=r>.75;
 $('copies').textContent=done?n*n+' − 1 = '+(n*n-1):f<1?'Stretch':'Subdivide';
 $('tileText').textContent=done?'Cross out the original copy from below':'The square counts translations in two directions';
 $('relation').textContent='∂F'+(n===2?'₂':'₃')+' = ('+n+'² − 1)σ = '+(n*n-1)+'σ';
}
buttons('factors').forEach((b,i)=>b.onclick=()=>{stop('grow');choose('factors',i);n=i+2;$('amount').value=1000;scaleView()});
$('decompose').onclick=()=>{exploded=!exploded;$('decompose').setAttribute('aria-pressed',exploded);$('decompose').textContent=exploded?'Hide diagonals':'Show tetrahedra';scaleView()};
play('grow','amount',4200,scaleView);
const algebra=affineFilling();
let data,idx=0;
const counts=()=>[+$('eight').value,+$('three').value];
function count(){
 const [u,v]=counts(),a=8*u,b=3*v,k=+$('pairs').value;
 const {g,w,h,label,path}=panel('count'),d=Math.min(42,(w-12)/Math.max(a,b,1)),x=w/2-d*Math.max(a,b)/2;
 for(const [m,j,col,sign] of [[a,0,mint,'+'],[b,1,rust,'−']]){
   const y=38+j*82;
   label(j?'Reversed copies':'Positive copies',w/2,y-20,col);
   for(let i=0;i<m;i++){
     const l=x+i*d+1,r=l+d-3;
     g.globalAlpha=i<k?.2:1;
     path([[l,y],[r,y],[r,y+32],[l,y+32]],col,1.3,col+'30');
     label(sign,l+(r-l)/2,y+16,col,Math.min(d*.86,20));
     g.globalAlpha=1;
   }
 }
 for(let i=0;i<k;i++)path([[x+(i+.5)*d,66],[x+(i+.5)*d,84]],'#88a5a540',1);
 $('removed').textContent=k+' / '+Math.min(a,b)+' pairs';
 $('sum').textContent=u+' × 8 − '+v+' × 3 = '+(a-b);
 $('answer').textContent=k<Math.min(a,b)?'Still visible · '+(a-k)+' positive and '+(b-k)+' reversed. Match opposite signs in each column.':
 a-b===1?'One positive square survives. Its two triangles are the original torus cycle.':
 a===b?'Nothing remains. Try the paper’s choice.':Math.abs(a-b)+' '+(a>b?'positive':'reversed')+' copies remain. Can you leave exactly one positive copy?';
}
const move=([m,p,q])=>{
 const t=[p?(p===1?'':p)+'a':'',q?(q===1?'':q)+'b':''].filter(Boolean).join('+');
 return m===1?t:t?'('+t+')·D'+m:'D'+m;
};
const face=f=>(f.k===1?'+':'−')+'['+move(f.u)+' | '+move(f.v)+']';
function inspect(id){
 if(!data.cells.length)return;
 idx=id;
 const f=data.faces[id],cell=data.cells[f.id];
 $('cell').value=f.id;
 $('faces').replaceChildren();
 for(let i=0;i<4;i++){
   const b=document.createElement('button'),index=4*f.id+i;
   b.textContent=face(data.faces[index]);b.setAttribute('aria-pressed',index===id);b.onclick=()=>inspect(index);
   $('faces').append(b);
 }
 $('pair').textContent=(cell.sign>0?'+':'−')+'['+[cell.x,cell.y,cell.z].map(move).join(' | ')+']\n'+face(f)+(f.mate?' cancels with '+face(f.mate)+' on tetrahedron '+(f.mate.id+1)+'.':' survives in the boundary.');
 $('mate').hidden=!f.mate;
}
function update(){
 stop('pairOff');
 const [i,j]=counts(),max=Math.min(8*i,3*j);
 $('pairs').max=max;$('pairs').value=0;$('pairOff').disabled=$('pairs').disabled=!max;
 count();data=algebra.combine(i,j);
 const {cells,faces,left}=data;
 $('verified').textContent=algebra.verify()?'Verified · Both bridge and grid identities, and Proposition 5.3':'Verification failed';
 $('tally').textContent='Your choice gives '+cells.length+' tetrahedra and '+faces.length+' faces. '+(faces.length-left.length)/2+' pairs cancel. '+left.length+' faces remain'+(left.length===2?' · '+left.map(face).join(' '):'.');
 $('cell').replaceChildren();
 cells.forEach((_,i)=>$('cell').add(new Option(i+1,i)));
 $('inspect').hidden=$('cell').disabled=!cells.length;
 $('leftover').disabled=!left.length;
 inspect(0);
}
$('cell').onchange=()=>inspect(4*Number($('cell').value));
$('mate').onclick=()=>{const m=data.faces[idx].mate;inspect(4*m.id+m.i)};
$('leftover').onclick=()=>{const f=data.left.find(f=>f.id*4+f.i>idx)||data.left[0];inspect(4*f.id+f.i)};
for(const [id,n] of [['eight',3],['three',8]]){
 for(let i=0;i<=n;i++)$(id).add(new Option(i,i));
 $(id).onchange=update;
}
$('solve').onclick=()=>{$('eight').value=2;$('three').value=5;update()};
play('pairOff','pairs',3400,count);
choose('slopes',1);choose('factors',0);$('solve').click();
new ResizeObserver(()=>{trace();scaleView();count()}).observe(document.querySelector('main'));
})();
