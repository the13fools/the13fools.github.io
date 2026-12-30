// §§22.1–23.2. Three complex projections of a spinor, in a fixed disk frame.
const Spin=(()=>{
'use strict';
const {PI,sin,cos,hypot,atan2,abs}=Math,D=PI/180,T=2*PI;
const {rings,seed}=SPINOR_RINGS;
const {weights}=SpinBasis;
const $=id=>document.getElementById(id);
const hasLaps=name=>['spinor','spin','twists'].includes(name);
const tunable=name=>name==='target'||name==='modes';
const has=name=>hasLaps(name)||tunable(name)||['tip','gap','weights','open'].includes(name);
const ink='#092531',white='#fff9e8',mist='#c0dcdc',gold='#ffcc6c',jade='#75efd0',coral='#ff9680',rule='#9ccbd34c';
const colors=[jade,gold,coral];
let canvas,c,w,h,size,pair='00',trial=60,ring=4,matched=false,laps=1;
let probe=2,hold=false,progress=0;
let manual=null;
let axial=false,solo=-1;
function resetTuning(){const was=manual!==null;manual=null;return was}
let animation=0,blend=0;
function unmatch(){cancelAnimationFrame(animation);blend=0;matched=false}
function seamMotion(refresh){
 cancelAnimationFrame(animation);
 const start=performance.now();
 // Animate only the change of coordinates, holding the endpoint fixed.
 const ms=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:860;
 function frame(now){
  const p=ms?Math.min(1,Math.max(0,(now-start)/ms)):1;
  blend=p*p*(3-2*p);
  refresh();
  if(p<1)animation=requestAnimationFrame(frame);
 }
 frame(start);
}
const digits=x=>Math.round(x).toString().replace('-','−')+'°';
const polar=(x,y,r,a)=>[x+r*cos(a*D),y-r*sin(a*D)];
const mix=(a,b,t)=>a+(b-a)*t;
const same=(a,b)=>abs(a-b)<1e-7;
// Input: positive angular distance on the chosen SU(2) conjugacy interval.
// Each entry is exp(-j alpha). The cube must be -1, i.e. an odd half-turn.
const accepted=angle=>(angle*3)%360===180;
const angles=type=>Array.from(type,digit=>digit==='0'?60:180);
function phaseSteps(type){
 const [first,second]=angles(type);
 // With phi=arg(u), theta=3phi/2, change frame and remove the pole:
 // exp(-I_2 phi/4) exp(-theta y). See Lemma 22.3 and §23.1.
 return weights.map(([a,b])=>-30+a*(90-first)+b*(90-second));
}
function projection(i,l){
 const samples=rings[i].values;
 // These three projections are even under the lifted half-turn. Interpolate
 // in cylinder coordinates *before* rotating to the u-frame.
 const q=(l%1)*samples.length,j=Math.floor(q),a=samples[j],b=samples[(j+1)%samples.length];
 return a.map(([x,y],k)=>{
  const X=mix(x,b[k][0],q-j),Y=mix(y,b[k][1],q-j);
  return {length:hypot(X,Y),phase:atan2(Y,X)/D};
 });
}
function arrows(type,l,i=null,compare=false){
 const start=i===null?seed.map(length=>({length,phase:0})):projection(i,l);
 const steps=phaseSteps(type);
 // The end-to-start action on weight (a,b) is -60 + a*alpha1 + b*alpha2.
 // It cancels the phase step modulo a full turn, not necessarily as a real angle.
 const [first,second]=angles(type);
 return start.map(({length,phase},j)=>{
  const [a,b]=weights[j];
  const correction=-60+a*first+b*second;
  const raw=phase+steps[j]*l;
  const final=raw+correction*l;
  return {length,raw,phase:compare?final-360*Math.round(final/360):raw};
 });
}
function text(str,x,y,fontSize=16,color=white,mono=false,align='center'){
 c.font=(mono?'600 ':'550 ')+Math.max(10.6,fontSize*size)+'px '+(mono?'ui-monospace, Menlo, monospace':'system-ui');
 c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(str,x,y);
}
function path(pts,col,width=1,fill=null){
 c.beginPath();c.moveTo(...pts[0]);
 for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
 if(fill){c.fillStyle=fill;c.fill()}
 if(col){c.lineWidth=width;c.strokeStyle=col;c.stroke()}
}
function dot([x,y],r,fill,stroke=null,lw=1.5){
 c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
}
function arc(fn,u=0,v=1,n=92){
 return Array.from({length:n+1},(_,i)=>fn(mix(u,v,i/n)));
}
function hand(x,y,r,phase,color){
 const q=polar(x,y,r,phase);
 if(r>7*size){
  const head=Math.min(8*size,r*.33);
  path([[x,y],q],color,3*size);
  path([polar(...q,head,phase+146),q,polar(...q,head,phase-146)],color,3*size);
 }else{
  path([[x,y],q],color,2*size);dot(q,2.2*size,color);
 }
}
function dial(x,y,r,angle,fill,amplitude=1,ghost=null){
 dot([x,y],r,ink,rule,1.4);
 for(let i=0;i<12;i++)path([polar(x,y,r*.9,i*30),polar(x,y,r,i*30)],rule,1.4);
 path([[x-r*.88,y],[x+r*.88,y]],rule);
 path([[x,y-r*.88],[x,y+r*.88]],rule);
 if(ghost!==null)hand(x,y,.83*r*amplitude,ghost,'#d7e6e768');
 if(abs(angle)>.1){
  path(arc(a=>polar(x,y,r*.96,a),0,Math.sign(angle)*Math.min(abs(angle),360)),fill,2*size);
  if(abs(angle)>360)path(arc(a=>polar(x,y,r*.87,a),0,angle-Math.sign(angle)*360),fill,2*size);
 }
 hand(x,y,.83*r*amplitude,angle,fill);
 dot([x,y],2.5*size,fill);
}
function components(samples,measured){
 const r=Math.min(.13*h,.106*w);
 const y=h*.756;
 for(const [i,{phase,length,raw}] of samples.entries()){
  const x=w*(i+.5)/3;
  text('PQR'[i],x,y-r-16*size,16,colors[i],true);
  const start=raw-360*Math.round(raw/360);
  const shown=matched?mix(start,phase,blend):phase;
  dial(x,y,r,shown,colors[i],length/1.225,matched?start:null);
  text(digits(shown),x,y+r+16*size,17,colors[i],true);
  if(measured)text(length.toFixed(3),x,y+r+34*size,14,mist,true);
 }
}
function mapDisk(x,y,r,rho,l){
 const P=(a,d=1)=>polar(x,y,d*r,30+120*a);
 dot([x,y],r,'#16434d',rule);
 for(let j=0;j<3;j++){
  path([[x,y],...arc(a=>P(a),j,j+1),[x,y]],null,0,j===0?'#916c35':j===1?'#1d6063':'#226f72');
  path([[x,y],P(j)],coral,2*size);
 }
 for(const part of [.25,.5,.75,1])path(arc(a=>P(a,part),0,3),rule,1.1);
 path(arc(a=>P(a,rho),0,3),ink,4*size);
 path(arc(a=>P(a,rho),0,l),white,2.4*size);
 for(let j=0;j<3;j++){
  const p=P(j,1+11*size/r);
  text('ABC'[j],p[0],p[1],14,j===0?gold:mist,true);
 }
 dot([x,y],2.9*size,ink);
 dot(P(l,rho),5.9*size,white,ink);
}
function cone(x,y,L,rho,l,angle=120){
 // The rim length of the sector is also the circumference of the cone.
 const R=L*angle/360,H=Math.sqrt(L*L-R*R)*cos(.48),E=R*sin(.48);
 const point=(a,u=1)=>[x+R*u*sin(T*a),y+H*.54+u*(-H+E*cos(T*a))];
 const tip=point(0,0),spread=Math.acos(E/H)/T;
 const g=c.createLinearGradient(x-R,y,x+R,y);
 g.addColorStop(0,'#235962');g.addColorStop(.32,'#52998d');g.addColorStop(1,'#154250');
 path([tip,...arc(a=>point(a),-spread,spread),tip],rule,1.5,g);
 path(arc(a=>point(a)),mist,1.2,'#102f3c');
 for(const part of [.25,.50,.75])path(arc(a=>point(a,part),-spread,spread),rule,1.1);
 for(let i=-2;i<=2;i++)path([tip,point(i/13)],rule);
 path([tip,point(0)],coral,2*size);
 dot(tip,3.2*size,gold,ink);
 if(rho===null)return;
 const fraction=l===0?0:(l%1||1);
 const track=(a,b,hidden)=>{
  c.save();
  if(hidden)c.setLineDash([3*size,3.2*size]);
  path(arc(f=>point(f,rho),a,b),ink,4*size);
  if(a<fraction)path(arc(f=>point(f,rho),a,Math.min(b,fraction)),white,2*size);
  c.restore();
 };
 track(spread,1-spread,true);track(0,spread,false);track(1-spread,1,false);
 dot(point(l,rho),5.9*size,white,ink);
}
function measured(){
 const r=Math.min(w*.17,h*.168),sample=rings[ring],rho=(sample.r/rings.at(-1).r)**(2/3);
 text('Flat disk',w*.26,h*.049,16);
 text('120° cone',w*.74,h*.049,16);
 mapDisk(w*.26,h*.286,r,rho,laps);
 cone(w*.74,h*.297,2.13*r,rho,laps);
 path([[w*.5,h*.11],[w*.5,h*.478]],rule);
 path([[w*.055,h*.51],[w*.945,h*.51]],rule);
 const values=arrows('00',laps,ring,matched);
 components(values,true);
 const ringInfo='The selected ring has coordinate radius |ζ| = '+sample.r.toFixed(4)+' and lies at '+Math.round(rho*100)+'% of the outer ring’s distance from the tip. The displayed lengths are projections. Their squared lengths need not sum to the squared length of the full field.';
 if($('spinSample').textContent!==ringInfo)$('spinSample').textContent=ringInfo;
 return values;
}
function trialScene(){
 const xs=[.158,.488,.818],r=Math.min(w*.118,h*.19,(w*.33-39*size-7)/2);
 const labels=['Disk','Spin lift','Trial twist'];
 const angles=[120*laps,-60*laps,-trial*laps];
 for(let i=0;i<3;i++){
  const x=w*xs[i],y=h*.344;
  text(labels[i],x,h*.065,16,white);
  dial(x,y,r,angles[i],colors[i]);
  text(digits(angles[i]),x,h*.624,19,colors[i],true);
  if(i>0){
   const inset=w<425;
   text('−1',x-r-(inset?3:4)*size,y-(inset?23*size:0),12,mist,true,inset?'center':'right');
   text('+1',x+r+(inset?3:4)*size,y-(inset?23*size:0),12,mist,true,inset?'center':'left');
  }
 }
 path([[.055*w,.71*h],[.945*w,.71*h]],rule);
 const ok=accepted(trial);
 text('3 × '+trial+'° = '+(trial*3)+'°',.5*w,.802*h,20,white,true);
 text(ok?'Ends at −1 after three laps':'Misses −1 after three laps',.5*w,.931*h,17,ok?jade:coral);
 return 'A '+trial+' degree step '+(ok?'passes':'fails')+' the three-lap test.';
}
function model(){
 const [a,b]=angles(pair);
 const r=Math.min(w*.07,h*.112);
 for(const [i,angle] of [a,b].entries()){
  const x=w*(i===0?.25:.75),col=angle===60?gold:coral;
  text((i?'Second':'First')+' twist',x,h*.064,15,mist);
  dial(x,h*.24,r,-angle*laps,col);
  text(angle+'° per lap',x,h*.418,15,col,true);
 }
 path([[w*.5,h*.085],[w*.5,h*.418]],rule);
 path([[w*.055,h*.50],[w*.945,h*.50]],rule);
 const values=arrows(pair,laps,null,matched);
 components(values,false);
 return values;
}
// In one disk frame the three representatives are separated by 120°.
// For each boundary harmonic, use a smooth polynomial extension, normalized
// at the starting circle. A negative degree uses the complex conjugate coordinate.
function harmonic(m,rho,phi,fixed=false){
 return {phase:m*phi,length:fixed?1:rho**abs(m)};
}
function tipScene(t){
 const rho=1-t,m=phaseSteps(pair)[probe]/120,letter='PQR'[probe],col=colors[probe];
 const moving=m!==0,conflict=hold&&moving;
 const rays=[0,120,240].map(phi=>harmonic(m,rho,phi,hold));
 const x=.297*w,y=.504*h,r=Math.min(.221*w,.309*h),X=.784*w,R=Math.min(.139*w,r*.72);
 const pos=(a,d)=>polar(x,y,r*d,30+a);
 text('Disk · '+letter,x,.065*h,17,col);
 text('Arrows overlaid',X,.065*h,16,white);
 path([[.584*w,.09*h],[.584*w,.91*h]],rule);
 // Show the neighborhood even when all three probes reach the center.
 for(let i=0;i<3;i++){
  const a=i*120;
  path([[x,y],...arc(f=>pos(f,1),a,a+120),[x,y]],rule,1.1,['#584e36','#154c53','#1f5a5c'][i]);
  const label=pos(a,1+12*size/r);
  text('ABC'[i],...label,15,white,true);
 }
 for(const d of [.25,.5,.75,1])path(arc(a=>pos(a,d),0,360),rule,1);
 c.save();
 c.globalAlpha=.44;
 for(let j=0;j<3;j++){
  const d=.31+.27*j,n=6*(j+1);
  for(let k=0;k<n;k++){
   const a=(k+.5)*360/n,{phase,length}=harmonic(m,d/.72,a,hold);
   const p=pos(a,d),len=r*.19*length;
   const end=polar(...p,len/2,phase);
   path([polar(...p,-len/2,phase),end],col,1.35*size);
   if(len>4)path([polar(...end,len*.33,phase+140),end,polar(...end,len*.33,phase-140)],col,1.4*size);
  }
 }
 c.restore();
 const points=rays.map((_,j)=>pos(120*j,rho*.72));
 if(rho>0)path(arc(a=>pos(a,rho*.72),0,360),white,1.3*size);
 dot([x,y],3*size,conflict?coral:mist,ink);
 for(const [i,v] of rays.entries()){
  const p=points[i];
  if(v.length>0){
   path([p,polar(...p,.32*r*v.length,v.phase)],ink,5.5*size);
   hand(...p,.32*r*v.length,v.phase,col);
  }
 }
 for(const p of points)dot(p,4.5*size,white,ink);
 dot([X,y],R,ink,rule);
 for(const v of rays){
  if(moving)hand(X,y,.81*R,v.phase,'#ffffff28');
  if(v.length>0)hand(X,y,.81*R*v.length,v.phase,col);
 }
 dot([X,y],3.8*size,rho===0&&moving&&!hold?col:white,ink);
 if(moving)for(const [i,v] of rays.entries()){
  text('ABC'[i],...polar(X,y,R+11*size,v.phase),13,mist,true);
 }
 const state=conflict?(rho===0?'No unique limit':'Length held'):moving?(rho===0?'All zero':'3 directions'):'All agree';
 text(state,X,y+R+30*size,16,conflict?coral:white);
 const magnitude=rays[0].length;
 const shown=magnitude>0&&magnitude<.005?'< 0.01':magnitude.toFixed(2);
 text('Length '+shown,x,.937*h,15,col,true);
 let caption;
 if(!moving)caption=letter+' points the same way at A, B and C. A nonzero value is allowed at the center. Try another component or another type.';
 else if(conflict)caption=letter+' would reach the same point with three different directions. Turn off Hold length to let all three arrows shrink to zero.';
 else if(rho===0)caption=letter+' has length zero. The faint arrows show the three old directions. Turn on Hold length to see why they cannot survive here.';
 else caption='Type '+pair+' · Smooth example. Follow the three white dots inward. The right dial puts the tails of their '+letter+' arrows together.';
 return {caption,counter:rho===0?'Tip':Math.floor(t*100)+'%',
  description:'Type '+pair+'. '+letter+'. Radius '+rho.toFixed(3)+'. Length '+(magnitude>0&&magnitude<.0005?'below 0.001':magnitude.toFixed(3))+'. '+state+'. '+(moving?'Must vanish at the tip.':'Can stay nonzero.')};
}
// Use the same complex coordinates on both sides of the change of basis.
const signedAngle=a=>(Math.round(a)>0?'+':'')+digits(a);
function modeRow(modes,y,r,labels,focus=null){
 for(const [n,v] of modes.entries()){
  const x=(n+.5)*w/3,color=colors[n];
  c.save();
  if(focus!==null&&focus>=0&&focus!==n)c.globalAlpha=.32;
  text('PQR'[n]+' · '+labels[n],x,y-r-16*size,15,color,true);
  dial(x,y,r,v.phase,color,focus===null?1:v.length/seed[0]);
  text(signedAngle(v.phase),x,y+r+17*size,16,color,true);
  c.restore();
 }
}
// Orthographic drawing of the action on a single imaginary quaternion.
// The halfway point is q*i. The endpoint is q*i*q^-1.
function axle(x,y,r,B){
 const tilt=axial?1:.56,roll=axial?0:-.49;
 const plane=(a,u=1)=>[x+u*r*cos(a*D+roll),y-tilt*u*r*sin(a*D+roll)];
 const disk=arc(a=>plane(a),0,360,120);
 const g=c.createLinearGradient(x-r,y-r,x+r,y+r);
 g.addColorStop(0,'#386971');g.addColorStop(1,'#143740');
 if(!axial)path([[x,y],[x,y+.79*r]],'#6dafa5',2*size);
 path(disk,rule,1.5,g);
 for(const u of [.35,.66])path(arc(a=>plane(a,u),0,360),rule);
 for(let a=0;a<360;a+=15)path([plane(a,a%90===0?0:.92),plane(a)],a%90===0?mist:rule,1);
 const [X,,Z]=SpinBasis.rotation(B)[0],turn=atan2(Z,X)/D;
 const direction=plane(turn);
 if(B>0){
  path([[x,y],...arc(a=>plane(a),0,B),[x,y]],null,0,'#fef2bf20');
  path([[x,y],...arc(a=>plane(a),B,2*B),[x,y]],null,0,'#ffd16c29');
  path(arc(a=>plane(a),0,B),white,3.6*size);
  path(arc(a=>plane(a),B,2*B),gold,3.6*size);
  c.save();c.setLineDash([3*size,4*size]);path([[x,y],plane(B)],white,1.5*size);c.restore();
  dot(plane(B),4*size,white,ink);
 }
 if(!axial){
  hand(x,y,r*.77,90,jade);
  text('Y',x,y-r*.77-10*size,14,jade,true);
 }else if(abs(Z)>.001){
  const mirrored=plane(-turn);
  c.save();c.setLineDash([3*size,3*size]);
  path([direction,mirrored],white,1.5*size);c.restore();
  path([[x,y],mirrored],ink,5*size);
  hand(x,y,r,-turn,coral);
 }
 const label=(a,str)=>{
  const [u,v]=plane(a),angle=atan2(y-v,u-x)/D;
  text(str,...polar(u,v,12*size,angle),14,white,true);
 };
 label(0,'X');label(90,'Z');
 const [dx,dy]=[direction[0]-x,y-direction[1]];
 path([[x,y],direction],ink,6*size);
 hand(x,y,hypot(dx,dy),atan2(dy,dx)/D,gold);
 dot([x,y],5*size,jade,ink);
}
function weightScene(t){
 const B=Math.round(t*180),r=Math.min(.124*w,.149*h);
 for(const b of buttons('[data-weight]'))b.setAttribute('aria-pressed',+b.dataset.weight===B);
 $('axial').setAttribute('aria-pressed',axial);
 $('axial').textContent=axial?'Tilt view':'Along Y';
 text('Hand B',.217*w,.058*h,17,white);
 dial(.217*w,.276*h,r,-B,gold);
 text(digits(B),.217*w,.5*h,17,gold,true);
 path([[.423*w,.045*h],[.423*w,.50*h]],rule);
 text(axial?'View along Y':'Vector in 3D',.711*w,.058*h,17,white);
 axle(.711*w,.282*h,Math.min(w*.214,h*(axial?.142:.184)),B);
 text(digits(B)+' + '+digits(B)+' = '+digits(2*B),.711*w,.5*h,w<405?14:16,gold,true);
 path([[.05*w,.562*h],[.95*w,.562*h]],rule);
 const modes=SpinBasis.read(0,B).modes;
 modeRow(modes,h*.785,Math.min(.106*w,.124*h),['Y','X+iZ','X−iZ']);
 const caption=axial?(B%90===0?'Gold and coral coincide on the horizontal axis. Nudge B to separate them.':'Read the same vector two ways. Gold uses Z, coral uses −Z. Their tips have the same X coordinate.'):
  'The quaternion acts on both sides of the vector. On the axis the two turns cancel. In the plane they add, as the white and gold arcs show.';
 return {counter:digits(B),caption,description:'Hand B '+digits(B)+'. Vector turns '+digits(2*B)+'. P fixed. Q '+signedAngle(2*B)+'. R '+signedAngle(-2*B)+'. '+(axial?'Along Y.':'Tilted view.')};
}
function modeScene(t){
 const [A,B]=manual||[Math.round(90*Math.max(0,2*t-1)),Math.round(90*Math.min(1,2*t))];
 tune(A,B);
 for(const b of buttons('[data-mode]'))b.setAttribute('aria-pressed',+b.dataset.mode===solo);
 const {all,parts,modes}=SpinBasis.read(A,B),v=solo<0?all:parts[solo];
 const r=Math.min(.085*w,.092*h);
 const cols=[.165,.375,.585,.835],rows=[.211,.427];
 const norm=['3','3/2','3/4','3/4'][solo+1];
 const formula=['P + Q + R','P','Q','R'][solo+1]+'   ·   squared length '+norm;
 if($('fitEquation').textContent!==formula)$('fitEquation').textContent=formula;
 path([[.71*w,.025*h],[.71*w,.523*h]],rule);
 for(const [j,label] of ['X','Y','Z','Extra'].entries()){
  const x=cols[j]*w;
  const fixed=j===1||j===3;
  text(label,x,.054*h,15,fixed?jade:mist,true);
  for(const [row,k] of rows.entries()){
   const y=k*h,n=j===3?6+row:3*row+j;
   const [u,z]=SpinBasis.chart(v[n],n),len=hypot(u,z);
   const active=solo<0||(solo===0)===fixed;
   const color=fixed?jade:solo===2?coral:solo===1?gold:white;
   c.save();
   if(!active)c.globalAlpha=.23;
   dot([x,y],r,ink,rule);
   path([[x-r*.9,y],[x+r*.9,y]],rule);
   path([[x,y-r*.9],[x,y+r*.9]],rule);
   if(len>1e-8)hand(x,y,.87*r*len,atan2(z,u)/D,color);
   dot([x,y],(len>1e-8?2.4:3.4)*size,len>1e-8?color:mist);
   c.restore();
  }
 }
 for(const [row,k] of rows.entries())text(String(row+1),.045*w,k*h,14,mist,true);
 path([[.05*w,.562*h],[.95*w,.562*h]],rule);
 modeRow(modes,.78*h,Math.min(.105*w,.114*h),['+A','−A+2B','−A−2B'],solo);
 const caption=[
  A===0&&B===0?'At zero angles, Q and R cancel in the Z slot of row 1. Switch between Q only and R only to see the two opposite arrows.':
   'The white arrows add the X and Z contributions from Q and R. Try moving B with A fixed. Watch Q and R turn in opposite directions.',
  'P keeps the two green columns. Move B as much as you like. Only A can turn these arrows.',
  'Q contributes to X and Z in both rows. For every degree of B these arrows turn two degrees counterclockwise.',
  'R also contributes to X and Z. It turns clockwise with B. At zero angles compare its first-row Z arrow with Q’s.'
 ][solo+1];
 const description=(solo<0?'All modes':'PQR'[solo]+' only')+'. Hand A '+digits(A)+'. Hand B '+digits(B)+'. '+modes.map((p,i)=>'PQR'[i]+' '+signedAngle(p.phase)).join('. ')+'. '+formula;
 return {counter:solo<0?'All three':'PQR'[solo]+' only',caption,description};
}
// §§22.1–22.2. Trace one root mode on the cylinder s = -log r.
// Only one part of Definition 22.2 is being tested, for 90 <= alpha <= 180.
function gapMode(alpha){
 const d=(180-alpha)/90;
 return {d,passes:d===0||d>=.5,amplitude:s=>Math.exp(d*s)};
}
function gapScene(t){
 const alpha=180-Math.round(t*90),mode=gapMode(alpha),{d,passes}=mode;
 const color=d===0?coral:passes?jade:gold;
 const x=.232*w,y=.243*h,r=Math.min(.16*w,.198*h);
 const pt=(a,f=1)=>polar(x,y,r*f,-a);
 text('Trial hand',x,.076*h,17,white);
 text(digits(alpha),x,.17*h,21,color,true);
 path(arc(a=>pt(a),0,180),rule,1.5,ink);
 path([pt(0),pt(180)],rule,1.4);
 path(arc(a=>pt(a),45,135),jade,3.5*size);
 path(arc(a=>pt(a),135,180),'#ff968061',3*size);
 for(const a of [90,135,171])path([pt(a,.9),pt(a,1.08)],white,1.2);
 dot(pt(180),5*size,coral,ink);
 hand(x,y,.94*r,-alpha,color);dot([x,y],3*size,white);
 path([[.447*w,.047*h],[.447*w,.515*h]],rule);
 // Growth factors on a linear vertical scale with a fixed log-radius axis.
 const left=.505*w,right=.93*w,top=.172*h,base=.425*h;
 const xy=(s,v)=>[mix(left,right,s/6),mix(base,top,(v-1)/1.2)];
 text('Growth near the tip',.72*w,.076*h,16,white);
 path([[left,top],[left,base],[right,base]],rule,1.5);
 const bound=s=>xy(s,Math.exp(.1*s));
 path([[left,base],...arc(bound,0,6),[right,base]],null,0,'#75efd018');
 c.save();c.setLineDash([4*size,4*size]);
 path(arc(bound,0,6),white,2*size);
 c.restore();
 const end=d===0?6:Math.min(6,Math.log(2.2)/d);
 path(arc(s=>xy(s,mode.amplitude(s)),0,end),color,d===.1?4*size:2.8*size);
 if(d===.1){
  c.save();c.setLineDash([4*size,4*size]);path(arc(bound,0,6),ink,1.7*size);c.restore();
 }
 if(end===6)dot(xy(end,mode.amplitude(end)),4*size,color,ink);
 else{
  const [X,Y]=xy(end,2.2);
  path([[X-4*size,Y+5*size],[X,Y-2*size],[X+4*size,Y+5*size]],color,2.5*size);
 }
 text('1×',left-5*size,base,13,mist,true,'right');
 text('2×',left-5*size,xy(0,2)[1],13,mist,true,'right');
 text('Closer to tip →',(left+right)/2,.502*h,14,mist);
 path([[.055*w,.56*h],[.945*w,.56*h]],rule);
 const bar=.779*h,X=a=>w*(.09+.82*(180-a)/90),b=9*size;
 text('Gap',X(157.5),.674*h,16,coral);
 text('Passes this test',X(112.5),.674*h,16,jade);
 c.save();
 c.beginPath();c.rect(X(180),bar-b,X(135)-X(180),2*b);c.clip();
 c.fillStyle='#ff96802a';c.fillRect(0,bar-b,w,2*b);
 for(let i=X(180);i<=X(135)+2*b;i+=7*size)path([[i,bar-b],[i-1.4*b,bar+b]],'#ff96809e',1.6*size);
 c.restore();
 c.fillStyle='#75efd069';c.fillRect(X(135),bar-b,X(90)-X(135),2*b);
 path([[X(171),bar-b-4],[X(171),bar+b+4]],white,1.5);
 dot([X(180),bar],b,coral,ink);
 for(const a of [180,171,135,90]){
  const shift=Math.max(0,34-(X(171)-X(180)))/2;
  text(digits(a),X(a)+(a===180?-shift:a===171?shift:0),.909*h,w<390?12:14,a===alpha?white:mist,true);
 }
 dot([X(alpha),bar],b+1,ink,white,2*size);
 dot([X(alpha),bar],b*.56,color);
 let caption;
 if(d===0)caption='The red dot sits alone. The red curve stays at 1×. Turn the hand toward 171° and watch it approach the dashed growth limit.';
 else if(d<.1)caption='The pattern still fits below the limit. This angle is already inside the safety margin that the proof leaves around the change.';
 else if(d===.1)caption='At 171° the two curves coincide. One more degree and this growing pattern falls outside the permitted space of fields.';
 else if(!passes)caption='The pattern now grows faster than the limit. The striped region keeps the count away from the change at 171°.';
 else caption='This angle passes the test with the fast-growing pattern excluded. Getting here from 180° still required crossing the gap.';
 const status=passes?'Passes this growth test.':'In the gap.';
 return {caption,counter:digits(alpha),description:digits(alpha)+' trial twist. '+status+' Growth exponent '+d.toFixed(3)+'. Limit 0.1. '+caption};
}
// At the 180 degree endpoint use the double cover. These are seam phases
// in the fixed seed frame, not samples of a new solution for the trial twists.
function targetPhases(A,B){
 return weights.map(([a,b])=>{
  const turn=-90+a*A+b*B;
  return {turn,aligned:turn%360===0};
 });
}
function tune(A,B){
 for(const [el,v] of [[$('tuneA'),A],[$('tuneB'),B]]){
  el.value=v;
  el.setAttribute('aria-valuetext',v+' degrees');
  el.nextElementSibling.value=digits(v);
 }
}
function targetScene(t){
 const [A,B]=manual||[180-Math.round(90*Math.min(1,2*t)),180-Math.round(90*Math.max(0,2*t-1))];
 tune(A,B);
 const phases=targetPhases(A,B);
 const matches=phases.filter(v=>v.aligned).length;
 const equation=matches===3?'R = −90° − 90° − 2 × 90° = −360°':
  A===90?'Q = −90° − 90° + 2 × '+digits(B)+' = '+digits(phases[1].turn):
  'P = −90° + '+digits(A)+' = '+digits(phases[0].turn);
 if($('fitEquation').textContent!==equation)$('fitEquation').textContent=equation;
 const r=Math.min(.107*w,.12*h),top=.231*h,bottom=.736*h;
 const titles=['Spin lift','First hand','Second hand'];
 for(const [i,a] of [90,A,B].entries()){
  const x=w*(i+.5)/3,shade=i===0?mist:gold;
  text(titles[i],x,.044*h,15,white);
  dial(x,top,r,-a,shade);
  text((i?'':'−')+digits(a),x,.417*h,16,shade,true);
  const {aligned,turn}=phases[i],col=aligned?jade:coral;
  text('PQR'[i],x,.55*h,16,colors[i],true);
  dot([x,bottom],r,ink,aligned?jade:rule,aligned?2.3*size:1.4);
  path([[x-r,bottom],[x+r,bottom]],rule);
  path([[x,bottom-r],[x,bottom+r]],rule);
  const dest=[x+.81*r,bottom];
  dot(dest,5.8*size,ink,white,1.7*size);
  hand(x,bottom,.81*r,turn,col);
  dot([x,bottom],2.8*size,col);
  text(aligned?'Match':digits(turn%360),x,.929*h,16,col,true);
 }
 path([[.045*w,.482*h],[.955*w,.482*h]],rule);
 const caption=matches===3?'P and Q have zero net turn. R makes one full clockwise turn. All three reach their white circles.':
 A!==90?'P needs to point right, into the white circle. The spin lift contributes −90°. Only the first hand can undo that turn for P.':
 'P matches. Q has −90° from spin and −90° from the first hand. The second hand contributes twice its angle. Can it supply +180°?';
 const description='First hand '+digits(A)+'. Second hand '+digits(B)+'. '+phases.map(({turn,aligned},i)=>'PQR'[i]+' '+digits(turn)+(aligned?' matches':' misses')).join('. ')+'.';
 return {counter:matches+' / 3 match',caption,description};
}
// Count.twists travels in the opposite direction, from known counts to parity.
function opening(type,t){
 const values=Count.twists(1-t)[parseInt(type,2)];
 const turns=values.map(y=>180*(.5-y));
 const reaches=turns.map(a=>same(a,90));
 return {angle:120+60*t,turns,reaches,count:t===1?Number(reaches.every(Boolean)):null};
}
function openingScene(t){
 const {angle,turns,reaches,count}=opening(pair,t);
 const L=Math.min(.195*w,.283*h),x=.268*w,y=.234*h+.5*L;
 const rim=(a,d=1)=>polar(x,y,d*L,90+a*angle/2);
 path([[x,y],...arc(a=>rim(a),-1,1),[x,y]],rule,1.4,'#24626a');
 for(const d of [.33,.66])path(arc(a=>rim(a,d),-1,1),rule);
 for(const a of [-1,1])path([[x,y],rim(a)],coral,2.5*size);
 path(arc(a=>rim(a,.37),-1,1),gold,2*size);
 dot([x,y],3.5*size,gold,ink);
 text(digits(angle),x,y-.64*L,19,white,true);
 cone(.736*w,.232*h,1.2*L,null,0,angle);
 path([[w*.055,h*.445],[w*.945,h*.445]],rule);
 const r=Math.min(.151*w,.205*h),Y=h*.64;
 for(const [i,a] of turns.entries()){
  const X=w*(i?.744:.256),stuck=same(a,180);
  const color=stuck?coral:reaches[i]?jade:gold;
  text((i?'Second':'First')+' twist',X,h*.508,15,mist);
  text(digits(a)+(stuck?' fixed':''),X,h*.574,16,color,true);
  const pt=(b,d=1)=>polar(X,Y,r*d,-b);
  path(arc(b=>pt(b),0,180),rule,1.5,ink);
  path([pt(180),pt(0)],rule,1.5);
  text('−1',X-r-5*size,Y,13,mist,true,'right');
  text('+1',X+r+5*size,Y,13,mist,true,'left');
  // A gap separates the isolated central element from the allowed interval.
  path(arc(b=>pt(b),45,135),'#89cfc4a1',3.5*size);
  for(const b of [0,45,90,135,180])path([pt(b,.93),pt(b,1.06)],mist,1.4);
  path([[X,Y],pt(90)],jade,1.5*size);
  dot(pt(90),6.3*size,ink,jade,2*size);
  // The real part of the normalized twist survives a change of gauge.
  const shadow=[pt(a)[0],Y];
  if(!stuck){
   path(arc(b=>pt(b,.83),60,a),gold,2*size);
   dot(pt(60,.83),2.8*size,gold);
   c.save();c.setLineDash([2*size,4*size]);
   path([shadow,pt(a)],mist,1.5*size);c.restore();
  }
  hand(X,Y,r*.96,-a,color);
  dot([X,Y],3*size,white,ink);
  dot(shadow,4.8*size,color,ink);
  if(reaches[i])dot(pt(a),4*size,color);
 }
 const result=count===null?'Target at the end · both at 90°':count?'Both match · 1 solution':'Target missed · 0 solutions';
 text(result,.5*w,.933*h,18,count===null?mist:count?jade:coral);
 let caption;
 if(count!==null)caption=count?'Only type 00 reaches both targets. The field from the first scene gives one solution up to a change of frame.':'One fixed red hand is enough to rule out the reference field. There are no solutions here at 180°. Switch to 00 to compare.';
 else if(pair==='00')caption='Each gold dot tracks its hand’s horizontal position. To match the reference field at the end, both dots must reach the middle.';
 else caption='The red dot is isolated at −1. The pale arc shows the interval where a hand can move. A red hand cannot cross the gap.';
 return {caption,counter:digits(angle),description:'Type '+pair+'. Cone '+digits(angle)+'. Twists '+turns.map(digits).join(' and ')+'. '+result+'.'};
}
function select(name){
 unmatch();
 resetTuning();
 $('spinView').dataset.scene=name;
 $('weightStops').hidden=name!=='weights';
 $('modeChoice').hidden=name!=='modes';
 if(name==='modes')solo=-1;
 if(name==='weights')axial=false;
 $('tipControls').hidden=name!=='tip';
 $('gapStops').hidden=name!=='gap';
 $('tuning').hidden=!tunable(name);
 $('tuneA').parentNode.firstChild.textContent=name==='modes'?'Hand A ':'First ';
 $('tuneB').parentNode.firstChild.textContent=name==='modes'?'Hand B ':'Second ';
 if(name==='tip'){
  hold=false;
  probe=phaseSteps(pair)[2]===0?0:2;
 }
 $('rings').hidden=name!=='spinor';
 $('trial').hidden=name!=='spin';
 $('typeGrid').hidden=!['tip','open','twists'].includes(name);
 $('lapStops').hidden=name!=='spinor'&&name!=='twists';
}
const buttons=query=>document.querySelectorAll('#spinView '+query);
function init(refresh,seek){
 canvas=$('spinBoard');c=canvas.getContext('2d');
 $('ringRadius').oninput=e=>{ring=+e.target.value;refresh()};
 $('trialAngle').oninput=e=>{trial=+e.target.value;refresh()};
 for(const b of buttons('[data-trial]'))b.onclick=()=>{
  trial=+b.dataset.trial;$('trialAngle').value=trial;seek(1);
 };
 for(const b of buttons('[data-pair]'))b.onclick=()=>{
  pair=b.dataset.pair;unmatch();seek(progress);
 };
 for(const b of buttons('[data-probe]'))b.onclick=()=>{probe=+b.dataset.probe;refresh()};
 for(const b of buttons('[data-gap]'))b.onclick=()=>seek((180-Number(b.dataset.gap))/90);
 for(const b of buttons('[data-weight]'))b.onclick=()=>seek(+b.dataset.weight/180);
 $('axial').onclick=()=>{axial=!axial;refresh()};
 for(const b of buttons('[data-mode]'))b.onclick=()=>{solo=+b.dataset.mode;refresh()};
 for(const el of [$('tuneA'),$('tuneB')])el.oninput=()=>{
  manual=[+$('tuneA').value,+$('tuneB').value];
  seek(0);
 };
 $('holdLength').onclick=()=>{hold=!hold;refresh()};
 for(const b of buttons('[data-lap]'))b.onclick=()=>{
  unmatch();seek(+b.dataset.lap/3);
 };
 $('matchSeam').onclick=()=>{
  if(matched){unmatch();refresh();return}
  matched=true;blend=0;
  seek(Math.max(1,Math.round(laps))/3);
  seamMotion(refresh);
 };
}
function draw(name,t){
 progress=t;
 laps=3*t;
 w=canvas.clientWidth;h=canvas.clientHeight;
 size=Math.min(1.14,Math.max(.75,Math.min(w/485,h/356)));
 const ratio=Math.min(2,window.devicePixelRatio||1);
 const W=Math.round(w*ratio),H=Math.round(h*ratio);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
 c.lineJoin='round';c.lineCap='round';
 for(const b of buttons('[data-pair]'))b.setAttribute('aria-pressed',b.dataset.pair===pair);
 if(!hasLaps(name)){
  if(name==='tip'){
   for(const b of buttons('[data-probe]'))b.setAttribute('aria-pressed',+b.dataset.probe===probe);
   $('holdLength').setAttribute('aria-pressed',hold);
  }
  if(name==='gap')for(const b of buttons('[data-gap]'))b.setAttribute('aria-pressed',+b.dataset.gap===180-Math.round(90*t));
  const result={weights:weightScene,modes:modeScene,tip:tipScene,gap:gapScene,target:targetScene,open:openingScene}[name](t);
  canvas.setAttribute('aria-label',result.description);
  return result;
 }
 const lapText=+laps.toFixed(2),counter=lapText+' / 3';
 let caption,description;
 if(name==='spin'){
  description=trialScene();
  $('trialReading').textContent=trial+'°';
  $('trialAngle').setAttribute('aria-valuetext',trial+' degrees');
  for(const b of buttons('[data-trial]'))b.setAttribute('aria-pressed',+b.dataset.trial===trial);
  caption='Start at +1 on the right. Drag the twist slider. After three laps the spin lift and the trial twist must both point left.';
 }else{
  const real=name==='spinor',type=real?'00':pair;
  const v=real?measured():model();
  for(const b of buttons('[data-lap]'))b.setAttribute('aria-pressed',same(+b.dataset.lap,laps));
  $('ringRadius').setAttribute('aria-valuetext',Math.round(100*(rings[ring].r/rings.at(-1).r)**(2/3))+' percent of outer radius');
  $('matchSeam').setAttribute('aria-pressed',matched);
  $('matchSeam').textContent=matched?'Disk frame':'Match frames';
  description='Type '+type+'. '+(matched?'Matched to the starting frame. ':'Disk frame. ')+v.map(({phase,length},i)=>'PQR'[i]+' '+digits(phase)+', length '+length.toFixed(3)).join('. ')+'.';
  if(matched){
   const k=[2,1,0].find(j=>!same(v[j].raw%360,0));
   if(k===undefined)caption='After three laps, the endpoint is already in the starting frame. The seam rule makes no further change.';
   else{
    const raw=v[k].raw,delta=360*Math.round(raw/360)-raw;
    caption='The pale hand is the old reading. For '+'PQR'[k]+', '+digits(raw)+(delta>0?' + ':' − ')+digits(abs(delta))+' = '+digits(raw+delta)+'. All arrows now point as they did at the start.';
   }
  }
  else if(same(laps,3))caption='Three trips around the cone make one full trip around the disk. Every arrow is back at its starting direction.';
  else if(real)caption='Type 00 · Numerical field. Each arrow shows a phase and the number below it gives its length. The dotted track goes behind the cone.';
  else{
   const notes={
    '00':'P and Q hold still. R turns clockwise, as in the numerical field.',
    '01':'Only P holds still. Q and R end together after a lap, having turned in opposite directions.',
    '10':'Only R holds still. P and Q now turn in opposite directions.',
    '11':'All three arrows turn. R takes the longer way around to meet P and Q.'
   };
   caption='Type '+pair+' · Boundary model. '+notes[pair];
  }
 }
 canvas.setAttribute('aria-label',lapText+(lapText===1?' lap. ':' laps. ')+description);
 return {counter,caption,description:canvas.getAttribute('aria-label')};
}
return {init,has,hasLaps,tunable,select,draw,unmatch,resetTuning,accepted,angles,phaseSteps,projection,arrows,harmonic,gapMode,targetPhases,opening,selected:()=>pair};
})();
