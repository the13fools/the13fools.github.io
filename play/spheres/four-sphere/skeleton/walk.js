(() => {
'use strict';
const $=id=>document.getElementById(id),canvas=$('view'),g=canvas.getContext('2d');
const {sin,cos,PI,hypot,acos}=Math,Q=PI/2;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const add=(a,b,t=1)=>a.map((x,i)=>x+t*b[i]);
const mult=(a,t)=>a.map(x=>x*t);
const mix=(a,b,t)=>add(mult(a,cos(t)),b,sin(t));
const H=[0,0,1],X=[1,0,0],Y=[0,1,0];
const radial=t=>[cos(t),sin(t),0],gold='#ffcb5a',chalk='#f8f8e9';
let width=Q,progress=0,feet=false,prediction=-1,raf=0,visited=false,W,L,r,cx,cy;
const buttons=[...$('pred').children];
// Rotate the ambient two-plane of a great-circle arc and fix its complement.
function carry(v,a,b,t){
 return add(add(v,add(mix(a,b,t),a,-1),dot(v,a)),add(mix(b,a,-t),b,-1),dot(v,b));
}
function frame(p,w){
 const B=radial(w),arcs=[[H,X,Q],[X,Y,w],[B,H,Q]];
 let point=H,right=X,front=Y;
 for(let i=0;i<3;i++){
   const [a,b,length]=arcs[i],t=length*Math.min(1,Math.max(0,p-i));
   if(t){point=carry(point,a,b,t);right=carry(right,a,b,t);front=carry(front,a,b,t)}
 }
 return [right,front,point];
}
function position(p){
 if(p<=1)return mix(H,X,p*Q);
 if(p<=2)return radial((p-1)*width);
 return mix(radial(width),H,(p-2)*Q);
}
function line(points,color,size,dash=[]){
 if(!points.length)return;
 g.beginPath();g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=size;
 points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.setLineDash([]);
}
function disc([x,y],size,col){
 g.beginPath();g.arc(x,y,size,0,2*PI);g.fillStyle=col;g.fill();
}
function text(t,x,y,col=chalk,size=14){
 g.fillStyle=col;g.textAlign='center';g.font='600 '+size+'px system-ui';g.fillText(t,x,y);
}
function arrow(a,b,col,size){
 const t=Math.atan2(b[1]-a[1],b[0]-a[0]),tip=11+size;
 const head=[add(b,[cos(t-.49),sin(t-.49)],-tip),b,add(b,[cos(t+.49),sin(t+.49)],-tip)];
 for(const [c,s] of [['#0b3139',size+3],[col,size]]){
   line([a,b],c,s);line(head,c,s);
 }
}
function draw(){
 const [right,front,point]=frame(progress,width);
 const center=radial(width/2);
 const basis=feet?[right,front,point]:[radial(width/2-Q),mix(center,H,-.77),mix(H,center,.77)];
 const scale=feet?1.16:1;
 function project(v){
   const z=Math.min(1,Math.max(-1,dot(v,basis[2]))),a=acos(z);
   if((feet&&a>scale+.05)||(!feet&&z<-.0001))return null;
   const k=feet&&a>1e-7?r*a/(scale*sin(a)):feet?r/scale:r;
   return [cx+dot(v,basis[0])*k,cy-dot(v,basis[1])*k];
 }
 function curve(f,c,size,start,end,n=140,dash=[]){
   if(end-start<.00001)return;
   let seg=[];
   for(let i=0;i<=n;i++){
     const q=project(f(start+(end-start)*i/n));
     if(q)seg.push(q);else if(seg.length){line(seg,c,size,dash);seg=[]}
   }
   line(seg,c,size,dash);
 }
 g.clearRect(0,0,W,L);g.lineJoin='round';g.lineCap='round';
 const halo=g.createRadialGradient(cx,cy,r*.7,cx,cy,r*1.16);
 halo.addColorStop(0,'#42c5a952');halo.addColorStop(1,'#42c5a900');disc([cx,cy],r*1.16,halo);
 const bg=g.createRadialGradient(cx-.31*r,cy-.33*r,r*.06,cx,cy,r);
 bg.addColorStop(0,'#266659');bg.addColorStop(.8,'#144c49');bg.addColorStop(1,feet?'#123d41':'#0a2f38');
 disc([cx,cy],r,bg);
 g.save();g.clip();
 // A net of meridians and parallels painted on the ground.
 for(let i=0;i<24;i++){
   const a=i*PI/12;
   curve(t=>mix(H,radial(a),t),'#c5eee844',1,0,PI);
 }
 for(let i=1;i<12;i++)curve(t=>mix(H,radial(t),i*PI/12),i===6?'#c6efe495':'#b3f2e244',i===6?1.6:1,0,2*PI,240);
 // Tiles filling the sector help the eye follow the ground during a turn.
 for(let i=0;i<20;i++)for(let j=0;j<24;j++){
   const v=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,t])=>project(mix(H,radial(width*u/20),Q*t/24)));
   if(v.every(Boolean)){
     g.beginPath();v.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fillStyle='#88efd427';g.fill();
   }
 }
 curve(position,'#eef6e3b8',2.3,progress,3,220,[4,6]);
 curve(position,'#83ead2',3.6,0,progress,220);
 for(const [i,v] of [H,X,radial(width)].entries()){
   const q=project(v);if(!q)continue;
   disc(q,7,'#082b32');disc(q,4,chalk);
   const label=['Home','A','B'][i];
   const dx=feet?-22:i===0?0:i===1?19:-19;
   const dy=feet?-17:i===0?26:-15;
   text(label,Math.min(cx+r-29,Math.max(cx-r+29,q[0]+dx)),q[1]+dy);
 }
 const fixed=project(H),tip=project(mix(H,X,feet?.4:.46));
 if(fixed&&tip)arrow(fixed,tip,chalk,3);
 const base=project(point);
 // The endpoint is plotted along a short geodesic, so the arrow shows the
 // projected direction even when the traveler is near the limb.
 const to=project(mix(point,right,feet?.28:.32));
 if(base&&to){
   arrow(base,to,gold,5);
   disc(base,9,'#0b3237');disc(base,6,gold);
 }
 g.restore();
 g.beginPath();g.arc(cx,cy,r,0,2*PI);g.strokeStyle='#90dccc99';g.lineWidth=1.5;g.stroke();
 if(feet){
   text('Ahead',cx,cy-r+18,'#fff7d7',12);
   text('Right',cx+r-28,cy-9,gold,12);
 }
}
function resize(){
 W=canvas.clientWidth;L=canvas.clientHeight;
 const d=Math.min(2,devicePixelRatio||1);canvas.width=W*d;canvas.height=L*d;
 g.setTransform(d,0,0,d,0,0);cx=W/2;cy=L/2;r=Math.min(W,L)*.456;draw();
}
function pause(){cancelAnimationFrame(raf);raf=0}
function update(){
 const n=Math.min(3,Math.floor(progress));
 $('distance').value=Math.round(progress*1000);
 $('route').textContent=['Home → A','A → B','B → Home','Back at home'][n];
 $('prompt').textContent=['Step to your right','Step sideways','Keep your shoulders steady','Compare the two arrows'][n];
 $('explain').textContent=[
   'Start at the north pole. Point your right arm along the white arrow. Walk in that direction until you reach the equator at A.',
   'Follow the equator to B. At A your arm points south. Step toward B without swinging your arm to lead the way.',
   'At B, head back to the pole. Your arm points south. Keep it there as you walk north. Before arriving, picture the painted line.',
   'You are standing where you began. The white paint has stayed in place. Your arm has turned through '+Math.round(width*180/PI)+'° relative to it.'
 ][n];
 $('next').textContent=raf?'Pause':['Walk to A','Walk to B','Go home','Walk again'][n];
 $('back').disabled=progress===0;
 $('angleRow').hidden=!visited;
 $('ask').hidden=width!==Q||n===3;
 $('feedback').textContent=n===3?(width===Q?(prediction===1?'Your prediction matches. ':prediction>=0?'Try tracing the last leg backward. ':'')+'Your right arm now points where you originally faced.':'The separation matches the angle traveled along the equator.'):'';
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(prediction===i)));
 draw();
}
function walk(dest){
 pause();
 const start=progress,t0=performance.now(),duration=4100*Math.abs(dest-progress);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!duration){
   progress=dest;if(dest===3)visited=true;update();return;
 }
 function tick(now){
   const p=Math.max(0,Math.min(1,(now-t0)/duration));
   progress=start+(dest-start)*(.5-.5*cos(PI*p));
   if(p>=1){raf=0;progress=dest;if(dest===3)visited=true}
   else raf=requestAnimationFrame(tick);
   update();
 }
 raf=requestAnimationFrame(tick);update();
}
$('next').onclick=()=>{
 if(raf){pause();update();return}
 if(progress===3){progress=0;prediction=-1}
 walk(Math.floor(progress)+1);
};
$('back').onclick=()=>walk(Math.max(0,Math.ceil(progress)-1));
$('reset').onclick=()=>{pause();progress=0;prediction=-1;width=Q;$('width').value=90;$('degrees').textContent='90°';update()};
$('distance').oninput=e=>{pause();progress=+e.target.value/1000;if(progress===3)visited=true;update()};
$('width').oninput=e=>{pause();width=e.target.value*PI/180;$('degrees').textContent=e.target.value+'°';update()};
for(const mode of ['globe','feet'])$(mode).onclick=()=>{
 feet=mode==='feet';$('globe').setAttribute('aria-pressed',String(!feet));$('feet').setAttribute('aria-pressed',String(feet));update();
};
buttons.forEach((b,i)=>b.onclick=()=>{prediction=i;update()});
addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();update()}});
resize();update();
// The labels are signed tangent basis vectors at the common basepoint.
const labels=['','Right','Ahead','Up','Fourth'],negative=['','Left','Behind','Down','−Fourth'];
function direction(v){return v>0?labels[v]:negative[-v]}
function quarter(v,[a,b]){
 const i=Math.abs(v);
 return Math.sign(v)*(i===a?b:i===b?-a:i);
}
const dims=[...$('dims').children],arrows=[...$('selectArrow').querySelectorAll('button')];
let dim=3,tracked=1,stage=0,animation=0;
function compass(canvas,pairs,t){
 const c=canvas.getContext('2d');
 c.clearRect(0,0,960,408);
 c.lineCap='round';c.lineJoin='round';
 let arrow=tracked;
 pairs.forEach(([a,b],j)=>{
   const x=240+480*j,y=192,active=t>=j;
   const f=Math.min(1,Math.max(0,t-j)),theta=Q*(.5-.5*cos(PI*f));
   const unit=v=>v===a?0:v===b?Q:v===-a?PI:v===-b?3*Q:null;
   const origin=unit(arrow);
   c.globalAlpha=active?1:.64;
   function stroke(u,v,color,lw){
     c.beginPath();c.moveTo(...u);c.lineTo(...v);c.strokeStyle=color;c.lineWidth=lw;c.stroke();
   }
   function disk(cx,cy,size,color){
     c.beginPath();c.arc(cx,cy,size,0,2*PI);c.fillStyle=color;c.fill();
   }
   disk(x,y,113,active?'#124247':'#c7d7cf');
   stroke([x-102,y],[x+102,y],'#91b3aa',2);stroke([x,y-102],[x,y+102],'#91b3aa',2);
   const pt=(v,d)=>[x+d*cos(v),y-d*sin(v)];
   for(const i of [a,b,-a,-b]){
     const [X,Y]=pt(unit(i),i===a||i===-a?173:144);
     c.fillStyle='#173936';c.textAlign='center';c.font='600 28px system-ui';c.fillText(direction(i),X,Y+9);
   }
   let caption='Waiting';
   if(active){
     if(origin===null){
       disk(x,y,19,'#ffd46e');disk(x,y,8,'#153536');caption=direction(arrow)+' stays fixed';
     }else{
       const angle=origin+theta;
       const end=pt(angle,87);
       stroke([x,y],pt(origin,87),'#f5f6e8',5);
       c.beginPath();c.arc(x,y,65,-angle,-origin);c.lineWidth=4;c.strokeStyle='#a1f2d0';c.stroke();
       stroke([x,y],end,'#ffd46e',10);
       for(const dir of [-1,1])stroke(end,add(end,[-cos(angle+dir*.5),sin(angle+dir*.5)],22),'#ffd46e',9);
       disk(x,y,9,'#ffd46e');
       caption=f>=1?direction(arrow)+' → '+direction(quarter(arrow,[a,b])):direction(arrow);
     }
   }
   c.font='600 28px system-ui';c.fillStyle='#175356';c.textAlign='center';c.fillText(caption,x,392);
   arrow=quarter(arrow,[a,b]);
 });
 c.globalAlpha=1;
}
function spinCompasses(){
 if(stage===2){stage=0;compare();return}
 const from=stage,t0=performance.now();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 $('both').disabled=true;
 function tick(now){
   const t=reduced?1:Math.min(1,Math.max(0,(now-t0)/1450));
   for(const canvas of document.querySelectorAll('.dials'))compass(canvas,canvas.pairs,from+t);
   if(t<1)animation=requestAnimationFrame(tick);
   else{stage++;compare()}
 }
 animation=requestAnimationFrame(tick);
}
function compare(){
 cancelAnimationFrame(animation);$('both').disabled=false;
 const a=[1,2],b=dim===3?[2,3]:[3,4];
 dims.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===dim-3)));
 arrows.forEach((el,j)=>{el.hidden=j>=dim;el.setAttribute('aria-pressed',String(tracked===j+1))});
 $('planes').textContent='Walk A carries right into ahead. Walk B carries '+(dim===3?'ahead into up. One direction belongs to both turns.':'up into the fourth direction. The walks use separate pairs of directions.');
 const target=$('loops');target.replaceChildren();
 const ends=[];
 for(const [u,v] of [[a,b],[b,a]]){
   const card=document.createElement('div');card.className='trip';
   const title=document.createElement('h3');title.textContent=u===a?'Walk A, then B':'Walk B, then A';card.append(title);
   const dial=document.createElement('canvas');dial.className='dials';dial.width=960;dial.height=408;dial.pairs=[u,v];
   dial.setAttribute('aria-label',title.textContent+' showing the turns of the '+labels[tracked].toLowerCase()+' arrow');
   card.append(dial);compass(dial,dial.pairs,stage);
   const details=document.createElement('details'),summary=document.createElement('summary');
   summary.textContent='Follow all directions';details.append(summary);
   const path=document.createElement('div');path.className='path';
   for(const t of ['Start',u===a?'After A':'After B',u===a?'After B':'After A']){
     const cell=document.createElement('span');cell.className='heading';cell.textContent=t;path.append(cell);
   }
   for(let i=1;i<=dim;i++){
     const mid=quarter(i,u),end=quarter(mid,v);
     if(i===tracked)ends.push(end);
     [i,mid,end].forEach((j,k)=>{
       const el=document.createElement('span');el.textContent=k<=stage?direction(j):'·';
       if(tracked===i)el.className='lit';
       path.append(el);
     });
   }
   details.append(path);card.append(details);target.append(card);
 }
 $('both').textContent=['Take the first walks','Take the second walks','Repeat'][stage];
 $('conclusion').textContent=stage===2?
   'First trip ends at '+direction(ends[0])+'. Second trip ends at '+direction(ends[1])+'. '+(dim===3?'The order of these walks matters.':'Every arrow comes back pointing the same way in the two trials.'):
   stage===1?'Pause here. Where will the gold arrow end after the other walk?':'Choose a direction to follow. Each column records what you would measure back at home.';
}
dims.forEach((el,j)=>el.onclick=()=>{dim=j+3;stage=0;if(tracked>dim)tracked=1;compare()});
arrows.forEach((el,j)=>el.onclick=()=>{tracked=j+1;compare()});
$('both').onclick=spinCompasses;
$('clear').onclick=()=>{stage=0;compare()};compare();
})();
