(() => {
'use strict';
const $=id=>document.getElementById(id), ink='#173734',gray='#637977',gold='#f0ac31',colors=['#ac431f','#007469','#68509d'];
const {PI,sin,cos,abs,hypot}=Math,seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function panel(id,h){
 const c=$(id),g=c.getContext('2d'),w=900;
 c.width=w*2;c.height=h*2;g.scale(2,2);g.lineCap=g.lineJoin='round';
 const clear=()=>g.clearRect(0,0,w,h);
 const line=(ps,color=ink,width=2,dash=[],fill=null)=>{
   g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
   if(fill){g.fillStyle=fill;g.fill()}
   g.setLineDash(dash);g.lineWidth=width;g.strokeStyle=color;g.stroke();g.setLineDash([]);
 };
 const dot=([x,y],color,r=8)=>{g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=color;g.fill();g.strokeStyle=ink;g.lineWidth=1.8;g.stroke()};
 const text=(s,x,y,color=ink,size=23)=>{g.font='italic '+size+'px Georgia';g.textAlign='center';g.fillStyle=color;g.fillText(s,x,y)};
 return {g,clear,line,dot,text};
}
function switches(id,fn){
 const buttons=[...$(id).querySelectorAll('button')];
 const set=i=>{buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));fn(i)};
 buttons.forEach((b,i)=>b.onclick=()=>set(i));return set;
}
// I. Straighten the ray by reflecting the table across each wall.
const table=panel('bill',492),start=[.256,.57],target=[.615,.487];
const image=(i,t)=>i+(i%2?1-t:t),fold=x=>abs(((x+1)%2+2)%2-1);
let unfolded=false,dest=[1,-1],clock=0,targets=[];
function billiards(){
 const {g,clear,line,dot,text}=table;clear();targets=[];
 const n=unfolded?1:0,scale=unfolded?1:2.73;
 const P=([x,y])=>[450+scale*264*(x-.5),246+scale*146*(y-.5)];
 for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
   const [x,y]=P([i,j]);
   g.fillStyle=i||j?'#f5f5ed':'#deeee7';g.fillRect(x,y,264*scale,146*scale);
   line([[i,j],[i+1,j],[i+1,j+1],[i,j+1],[i,j]].map(P),gray,2);
   const p=P([image(i,target[0]),image(j,target[1])]);
   targets.push({p,i,j});
   dot(p,!n||i===dest[0]&&j===dest[1]?gold:'#fbe3ad',unfolded?10:14);
   if(i||j)dot(P([image(i,start[0]),image(j,start[1])]),'#849897',5);
 }
 const end=target.map((t,i)=>image(dest[i],t)),ticks=[];
 dest.forEach((j,i)=>{if(j)ticks.push(((j===1?1:0)-start[i])/(end[i]-start[i]))});
 ticks.sort((a,b)=>a-b);
 const at=t=>{const x=mix(start,end,t);return P(unfolded?x:x.map(fold))};
 const t=+$('path').value/1000;
 line([0,...ticks,1].map(at),colors[0],2.5,[8,7]);line([0,...ticks.filter(u=>u<t),t].map(at),colors[0],4);
 for(const a of ticks)dot(at(a),'white',5);
 dot(P(start),ink,10);dot(at(t),colors[1],9);
 text('A',...P(start).map((x,i)=>x+(i?27:-16)));
 text('B',...at(1).map((x,i)=>x+(i?-12:20)));
 $('shotNote').textContent=ticks.length+' wall crossing'+(ticks.length===1?'':'s')+'. '+(unfolded?'Select any gold target. The green ball goes straight through the grid.':'The white dots mark the bounces. Switch views at any point in the shot.');
}
switches('tableMode',i=>{unfolded=!!i;billiards()})(0);
$('bill').onclick=e=>{
 const b=$('bill').getBoundingClientRect(),x=(e.clientX-b.left)*900/b.width,y=(e.clientY-b.top)*492/b.height;
 if(!unfolded)return;
 const pick=targets.find(({p})=>hypot(p[0]-x,p[1]-y)<33);
 if(pick){dest=[pick.i,pick.j];$('path').value=0;stop();billiards()}
};
function stop(){cancelAnimationFrame(clock);clock=0;$('shoot').textContent='Shoot'}
$('path').oninput=()=>{stop();billiards()};
$('shoot').onclick=()=>{
 if(clock){stop();return}
 if(+$('path').value===1000)$('path').value=0;
 const t0=performance.now()-4*Number($('path').value);
 function tick(t){$('path').value=Math.min(1000,(t-t0)/4);billiards();if(+$('path').value<1000)clock=requestAnimationFrame(tick);else stop()}
 $('shoot').textContent='Pause';clock=requestAnimationFrame(tick);
};
// II. Unit cube centered at the origin, scaled to side two.
// A crease parallel to axis i lies on faces perpendicular to i+1.
const C=panel('cube',445);
let mode=0,axis=0,yaw=.64,pitch=.52;
function xyz(i,x,y,z){
 const v=[];v[i]=x;v[(i+1)%3]=y;v[(i+2)%3]=z;return v;
}
function cube(){
 const {line,dot,text,clear}=C;clear();
 const t=+$('trace').value/1000,solo=$('isolate').checked;
 const P=(p,x=mode===2?450:244,y=209,s=mode===2?99:111)=>{
   const [a,b,c]=p,u=a*cos(yaw)-b*sin(yaw),v=b*cos(yaw)+a*sin(yaw);
   return [x+s*u,y-s*(c*cos(pitch)+v*sin(pitch)),v*cos(pitch)-c*sin(pitch)];
 };
 const strokes=[];
 function rod(p,q,color,width){
   const a=P(p),b=P(q);
   strokes.push([a,b,color,width]);
 }
 for(let i=0;i<3;i++){
   if(mode!==2)for(const j of [-1,1])for(const k of [-1,1])rod(xyz(i,-1,j,k),xyz(i,1,j,k),'#7c908b',2.3);
   if(solo&&(mode===2?axis===i:axis!==i))continue;
   const l=mode===2?1.57:1,b=mode===2?.72:1;
   for(const s of [-1,1]){
     rod(xyz(i,-l,s*b,0),xyz(i,l,s*b,0),colors[i],axis===i?8:5);
     if(mode===2)rod(xyz(i,s*l,-b,0),xyz(i,s*l,b,0),colors[i],axis===i?8:5);
   }
 }
 for(const [p,q,col,w] of strokes)line([p,q],col,w);
 // Repaint the nearer strand just at a crossing.
 for(const [a,b,c,w] of strokes)for(const [p,q,,v] of strokes){
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=q[0]-p[0],ey=q[1]-p[1],det=dx*ey-dy*ex;
   if(abs(det)<.001)continue;
   const u=((p[0]-a[0])*ey-(p[1]-a[1])*ex)/det;
   const z=((p[0]-a[0])*dy-(p[1]-a[1])*dx)/det;
   if(u<.001||z<.001||u>.999||z>.999||mix(a,b,u)[2]>=mix(p,q,z)[2])continue;
   const d=(v+5)/hypot(dx,dy),seg=[mix(a,b,Math.max(0,u-d)),mix(a,b,Math.min(1,u+d))];
   line(seg,'#fffef9',w+5);
   const over=d+4/hypot(dx,dy);
   line([mix(a,b,Math.max(0,u-over)),mix(a,b,Math.min(1,u+over))],c,w);
 }
 if(mode!==2){
   for(const u of [-1,1])for(const v of [-1,1])dot(P(xyz(axis,u,v,0)),v>0?'white':colors[axis],7);
   text('The cube',244,427);
 }
 if(mode===0){
   // The selected component ends on this face. The other color is the hinge.
   const hinge=colors[(axis+2)%3],X=686,Y=205,D=123;
   const corner=(u,v)=>[X+u*D,Y+v*D];
   line([corner(-1,-1),corner(0,-1),corner(0,1),corner(-1,1),corner(-1,-1)],ink,2,[],'#e8f1eb');
   const flap=v=>[X+D*cos(PI*t),Y+v*D-47*sin(PI*t)];
   line([corner(0,-1),flap(-1),flap(1),corner(0,1)],colors[axis],2,[],'#efd9baaa');
   line([corner(0,-1),corner(0,1)],hinge,6);
   dot(corner(-1,0),colors[axis],10);dot(flap(0),t===1?gold:'white',8);
   text('Face '+ 'XYZ'[axis]+'+',X,385);text('Two ends meet',X,418,gray,21);
 }else if(mode===1){
   const side=t<.5?-1:1,along=t<.5?-1+4*t:3-4*t;
   dot(P(xyz(axis,along,side,0)),gold,12);
   const top=97,bot=322,left=555,right=823;
   line([[left,top],[right,top]],colors[axis],6);line([[right,bot],[left,bot]],colors[axis],6);
   for(const x of [left,right]){
     line([[x,top],[x,bot]],gray,2,[6,6]);dot([x,top],colors[axis],7);dot([x,bot],'white',7);
   }
   text('− face',left,68,gray,21);text('+ face',right,68,gray,21);
   text('Match vertically',688,216,gray,21);
   dot([left+(along+1)*(right-left)/2,side<0?top:bot],gold,12);
   text('One closed trip',691,427);
 }else text('Rectangular link model',450,430);
 $('visibility').textContent=mode===2?'Remove this ring':'Keep only this pair';
 $('traceLabel').textContent=mode===0?'Fold the face':'One trip';
 $('trace').parentElement.style.display=mode===2?'none':'flex';
 $('cubeNote').textContent=[
 'The two highlighted segments end on the same two faces. Fold one face. The filled and hollow dots meet. Drag the cube to inspect the other end.',
 'Follow the gold point. At halfway it changes representatives. The dashed pairings each mean one point in the quotient, so there is no extra length to travel.',
 'Turn the link. At a crossing the uninterrupted strand passes in front. Select a ring and remove it. The other two can now be separated.'
 ][mode];
}
switches('cubeModes',i=>{mode=i;$('isolate').checked=false;$('trace').value=i===0?0:210;cube()})(0);
switches('pick',i=>{axis=i;cube()})(0);
$('trace').oninput=$('isolate').onchange=cube;
let x0,y0;
$('cube').onpointerdown=e=>{$('cube').setPointerCapture(e.pointerId);x0=e.clientX;y0=e.clientY};
$('cube').onpointermove=e=>{
 if(!$('cube').hasPointerCapture(e.pointerId))return;
 yaw+=(e.clientX-x0)*.012;pitch+=(e.clientY-y0)*.012;x0=e.clientX;y0=e.clientY;cube();
};
// III. A common transverse width is partitioned at the switch.
const R=panel('roads',327);
let roadMode=0;
function road(){
 const {line,text,clear,dot}=R;clear();
 const a=+$('weight').value,chosen=+$('lane').value;
 const upper=colors[1],lower=colors[0];
 const center=(u,top)=>[54+780*u,165+(top?-91:91)*(1-cos(PI*Math.max(0,(u-.43)/.57)))/2];
 const points=(top,shift)=>seq(151,i=>{
   const u=i/150,p=center(u,top);return [p[0],p[1]+shift];
 });
 if(!roadMode){
   for(const top of [true,false])line(points(top,0),ink,4);
   dot(center(.43,true),gold,6);
 }else{
   for(const top of [true,false]){
     const first=top?0:a,last=top?a:10;
     if(first===last){line(points(top,top?-55:55),gray,1.7,[6,6]);continue}
     for(let j=first;j<last;j++)line(points(top,(j-4.5)*11),top?'#acd9c9':'#efc6ad',11);
     for(let j=first;j<=last;j++)line(points(top,(j-5)*11),top?upper:lower,j===first||j===last?2:1);
   }
   if(roadMode===2){
     const path=points(chosen<=a,(chosen-5.5)*11);
     line(path,ink,5);for(const j of [0,150])dot(path[j],gold,7);
   }
 }
 text('10',27,173);text(String(a),864,70,upper,27);text(String(10-a),864,271,lower,27);
 $('sum').textContent='10 = '+a+' + '+(10-a);
 $('laneRow').style.display=roadMode===2?'flex':'none';
 $('roadNote').textContent=[
 'Both branches leave the switch in the same direction. There is no abrupt turn between them.',
 'Change the upper width. The total stays fixed. At zero width only a dotted route remains.',
 'Lane '+chosen+' leaves by the '+(chosen<=a?'upper':'lower')+' branch. Move the dividing line by changing the upper width.'
 ][roadMode];
}
switches('trackModes',i=>{roadMode=i;road()})(0);
$('weight').oninput=$('lane').oninput=road;
})();
