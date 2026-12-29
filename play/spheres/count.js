// The five interactive scenes between the slice control and the transfer argument.
const Count=(()=>{
'use strict';
const {sin,cos,PI,exp,sqrt,tanh,log}=Math;
const ink='#0c2834',light='#fff9e8',mist='#bad6db',jade='#74efcf',gold='#ffcb6d',red='#ff9278',rule='#ffffff2b';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const signed=x=>x<0?'−'+(-x):'+'+x;
const decimal=x=>x.toFixed(2).replace('-','−');
const tau=2*PI;
let board,c,w,h,scale,refresh,scene,grid,example=1;
const point={x:0,y:0};
function text(str,x,y,size,color=light,font='system-ui',align='center',weight=500){
 c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
 c.font=weight+' '+Math.max(11,size*scale)+'px '+font;
 c.fillText(str,x,y);
}
function mono(str,x,y,color=mist,align='center',size=14){
 text(str,x,y,size,color,'ui-monospace, Menlo, monospace',align,600);
}
function line(x1,y1,x2,y2,color=rule,size=1){
 c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);
 c.lineWidth=size;c.strokeStyle=color;c.stroke();
}
function dot(x,y,r,fill,stroke=null,width=1){
 c.beginPath();c.arc(x,y,r,0,tau);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function glow(x,y,r,color){
 const a=c.createRadialGradient(x,y,0,x,y,r);
 a.addColorStop(0,color);a.addColorStop(1,'#00000000');
 c.fillStyle=a;c.fillRect(x-r,y-r,2*r,2*r);
}
function arrow(x,y,X,Y,color,width,tip){
 const a=Math.atan2(Y-y,X-x);
 line(x,y,X,Y,color,width);
 for(const side of [-1,1])line(X,Y,X-tip*cos(a+side*.55),Y-tip*sin(a+side*.55),color,width);
}
function balance(x,y,t){
 // §22.1, canonical connection fixed. Vary just the spinor by a scalar.
 const a=t===1?0:.7*sin(PI*t)**2;
 const lambda=1-a*exp(-x*x-y*y);
 return {f:tanh(x)/2,g:tanh(y)/2,length:sqrt(3)*lambda,rhs:lambda**2};
}
function field(t){
 const n=w<435?4:6,half=Math.min(.233*w,(n===4?.222:.239)*h),cx=.313*w,cy=.425*h,dx=half/n;
 grid={n,cx,cy,dx};
 const cut=.628*w,xt=.805*w;
 mono('FIELD',cx,.081*h);
 mono('SAMPLE',xt,.081*h);
 line(cut,.075*h,cut,.7*h);
 if(t>0&&t<1)glow(cx,cy,half*.93,'rgba(255,105,60,'+(.58*sin(PI*t)**2)+')');
 for(let i=-n;i<=n;i++){
  line(cx-half,cy+i*dx,cx+half,cy+i*dx,i?'#accdd216':'#accdd24d');
  line(cx+i*dx,cy-half,cx+i*dx,cy+half,i?'#accdd216':'#accdd24d');
 }
 for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
  const x=cx+i*dx,y=cy-j*dx,p=balance(i*2/n,j*2/n,t);
  const len=p.length/sqrt(3),size=dx*.183*len;
  if(i||j)arrow(x,y,x+p.f*dx*1.38,y-p.g*dx*1.38,jade,1.55*scale,dx*.21);
  dot(x,y,size,len<.91?red:gold);
 }
 const sample=balance(point.x,point.y,t);
 const x=cx+point.x*half/2,y=cy-point.y*half/2;
 dot(x,y,.4*dx,null,light,2);
 text('('+decimal(point.x)+', '+decimal(point.y)+')',xt,.177*h,16,light);
 for(const [i,label,number,color] of [[0,'f',sample.f,jade],[1,'g',sample.g,jade],[2,'|Φ|',sample.length,gold]]){
  const yy=(.313+i*.137)*h;
  text(label,.68*w,yy,23,color,'Georgia','left');
  mono(decimal(number),.94*w,yy,color,'right',21);
 }
 line(.06*w,.74*h,.94*w,.74*h);
 const exact=t===0||t===1;
 const rhs=sample.rhs>.995&&!exact?'< 1.00':decimal(sample.rhs);
 const atCenter=balance(0,0,t).rhs;
 text('Connection',w*.22,h*.805,15,mist);
 text('Spinor term',w*.78,h*.805,15,mist);
 mono('1.00',w*.22,h*.91,jade,'center',29);
 mono(rhs,w*.78,h*.91,exact?gold:red,'center',29);
 text(exact?'=':'≠',w*.5,h*.91,36,exact?light:red,'Georgia');
 const description='Sample at '+decimal(point.x)+', '+decimal(point.y)+'. Spinor length '+decimal(sample.length)+'. '+(exact?'Exact solution.':'Disturbed field. The spinor term at the center is '+decimal(atCenter)+'.');
 return {caption:'Tap a dot or use the arrow keys. Dot size gives spinor length. The bottom row compares both sides of one equation at that point.',counter:exact?'Exact':'Fails',description};
}
const {frames,Ns,Nt,s0,s1}=GUIDE_FIELDS;
const means=frames.map(frame=>Array.from({length:Ns},(_,i)=>{
 let sum=0;
 for(let j=0;j<Nt;j++)sum+=frame.values[i*Nt+j];
 return sum/(10000*Nt);
}));
function shade(v,lit=1){
 const u=clamp((v-1.2)/.56),rgb=u<.5?[76+64*u,167+119*u,247-68*u]:[108+299*(u-.5),226-40*(u-.5),213-296*(u-.5)];
 return 'rgb('+rgb.map(z=>Math.round(z*lit)).join(',')+')';
}
function sample(frame,i,j){
 // Linear interpolation only in space, periodic across the two identified edges.
 const a=Math.floor(i),u=i-a,b=Math.floor(j),v=j-b;
 const ring=r=>(frame.values[r*Nt+b%Nt]*(1-v)+frame.values[r*Nt+(b+1)%Nt]*v)/10000;
 return ring(a)*(1-u)+ring(Math.min(a+1,Ns-1))*u;
}
function surface(frame,v){
 const k=frame.angle/180,sa=k/2,ca=sqrt(1-sa*sa),elev=.42;
 const L=Math.min(.38*w,.55*h),R=L*sa,H=L*ca*cos(elev),E=R*sin(elev);
 const X=.242*w,Y=.437*h+H/2,limit=Math.acos(E/H);
 const pos=(r,a)=>[X+R*r*sin(a),Y+r*(-H+E*cos(a))];
 // At r=1/2 the inner cone ends. Intrinsic radius is proportional to r^k.
 const ring=r=>clamp((log(.5)+log(r)/k-s0)/(s1-s0))*(Ns-1);
 const width=48;
 c.beginPath();c.ellipse(X,Y-H,R,E,0,0,tau);
 c.fillStyle='#081f2d';c.fill();c.lineWidth=1.7;c.strokeStyle=shade(sample(frame,ring(1),0),.82);c.stroke();
 for(let j=0;j<width;j++){
  const angle=x=>limit*(2*x/width-1),a=angle(j),b=angle(j+1);
  const lit=.58+.39*cos(a+.46),theta=Nt*(.5+a/tau);
  const grad=c.createLinearGradient(X,Y,X,Y-H+E*cos(a));
  for(let i=0;i<=32;i++){
   const r=(i/32)**2;
   grad.addColorStop(r,shade(sample(frame,ring(Math.max(r,1e-10)),theta),lit));
  }
  c.beginPath();c.moveTo(X,Y);c.lineTo(...pos(1,a));c.lineTo(...pos(1,b));c.closePath();
  c.fillStyle=grad;c.fill();c.strokeStyle=grad;c.lineWidth=.85;c.stroke();
  if(j%4===0)line(X,Y,...pos(1,a),'#092c3944');
 }
 for(let i=1;i<=10;i++){
  c.beginPath();for(let j=0;j<=width;j++)c.lineTo(...pos(i/10,limit*(2*j/width-1)));
  c.strokeStyle=i===10?light:'#fff9eb6a';c.lineWidth=i===10?1.5:.8;c.stroke();
 }
 glow(X,Y,22*scale,shade(v));dot(X,Y,4.7*scale,shade(v),ink,1.5);
}
function cone(t){
 const index=Math.round(t*(frames.length-1)),frame=frames[index],values=means[index],value=values[0];
 mono('CONE  '+frame.angle+'°',w*.24,h*.091,light);
 mono('SPINOR LENGTH',w*.747,h*.091,light);
 surface(frame,value);
 const left=w*.56,right=w*.94,top=h*.214,bottom=h*.646;
 const X=i=>left+(right-left)*i/(Ns-1),Y=v=>bottom-(bottom-top)*(v-1.2)/.6;
 for(const v of [1.2,1.4,1.6,1.8]){
  line(left,Y(v),right,Y(v));mono(v.toFixed(1),left-7,Y(v),mist,'right',13);
 }
 line(left,bottom,left,top,mist);
 line(left,bottom,right,bottom,mist);
 c.setLineDash([4,4]);line(left,Y(sqrt(3)),right,Y(sqrt(3)),mist);c.setLineDash([]);
 for(let i=1;i<Ns;i++)line(X(i-1),Y(values[i-1]),X(i),Y(values[i]),shade(values[i]),3.6*scale);
 dot(left,Y(value),5.5*scale,shade(value),ink,1.7);
 text('Near tip',left,h*.713,15,mist,'system-ui','left');
 text('Far',right,h*.713,15,mist,'system-ui','right');
 line(.06*w,.79*h,.94*w,.79*h);
 text('Near tip',.085*w,.89*h,16,mist,'system-ui','left');
 mono(value.toFixed(3),.416*w,.89*h,shade(value),'center',22);
 text('Far',.608*w,.89*h,16,mist);
 mono(values.at(-1).toFixed(3),.92*w,.89*h,shade(values.at(-1)),'right',22);
 const note='At '+frame.angle+'° the solver reported a root mean square residual of '+frame.rms.toPrecision(3)+'. This measures the fit to the discrete equations. It gives no rigorous bound on the error or on how many solutions exist.';
 const out=document.getElementById('gridReading');if(out.textContent!==note)out.textContent=note;
 return {caption:'Color shows spinor length. The graph gives its average on each ring, with distance from the tip on a log scale. Six saved numerical fields.',counter:frame.angle+'°',description:'Cone angle '+frame.angle+' degrees. Average near the tip '+value.toFixed(3)+', far away '+values.at(-1).toFixed(3)+'.'};
}
function roots(s){
 if(s<0)return [-1];
 if(s===0)return [-1,1];
 return [-1,1-sqrt(s),1+sqrt(s)];
}
function pairs(t){
 const s=1.4*(t-.5),points=roots(s);
 const X=x=>w*(.1+.8*(x+1.48)/3.68),Y=y=>h*(.562-y*.094);
 const F=x=>(x+1)*((x-1)**2-s);
 mono('TOY EQUATION',.075*w,.085*h,mist,'left');
 mono('s = '+decimal(s),.925*w,.085*h,light,'right',16);
 c.save();c.beginPath();c.rect(.055*w,.155*h,.88*w,.623*h);c.clip();
 for(let x=-1;x<=2;x++)line(X(x),.154*h,X(x),.78*h);
 for(let y=-2;y<=4;y++)line(.055*w,Y(y),.94*w,Y(y));
 line(.055*w,Y(0),.94*w,Y(0),mist,1.8);
 c.beginPath();
 for(let i=0;i<=300;i++){const x=-1.8+4.3*i/300;c.lineTo(X(x),Y(F(x)))}
 c.strokeStyle=jade;c.lineWidth=3.7*scale;c.stroke();
 for(const [i,x] of points.entries()){
  const color=i===0?gold:s===0?red:light;
  glow(X(x),Y(0),29*scale,color+'99');
  dot(X(x),Y(0),8*scale,color,ink,2);
  if(i===1&&s===0)dot(X(x),Y(0),14*scale,null,red,2);
 }
 c.restore();
 text('0',.034*w,Y(0),15,mist);
 const count=s<0?'1 solution':s===0?'1 simple + 1 double root':'3 solutions';
 const status=s===0?'Touching':(s<0?'Odd':'Still odd');
 if(s===0)text(count,w*.5,h*.895,24,red,'Georgia');
 else {
  text(count,w*.29,h*.892,27,light,'Georgia');
  text('·',w*.5,h*.89,23,mist);
  text(status,w*.71,h*.892,27,gold,'Georgia');
 }
 return {counter:Math.round(t*100)+'%',caption:'Gold marks the solution that stays. Watch the dip on the right. At exactly 50% it touches zero, and then two new crossings appear.',description:'Parameter '+decimal(s)+'. '+count+'. '+status+'.'};
}
// Lemma 23.6. Player runs from the solvable model (tau=1) to the surgery model.
function twists(t){
 const a=t/6;
 return [[a,a],[a,-.5],[-.5,(3-t)/12],[-.5,-.5]];
}
function dial(x,y,r,v){
 // Normalized SU(2) entry exp(pi (v-1/2) j), in the complex plane spanned by 1 and j.
 const a=PI*(.5-v),color=v===-.5?red:gold;
 dot(x,y,r,ink,'#a4c8c966',1.2);
 line(x-r,y,x+r,y,'#ffffff20');line(x,y-r,x,y+r,'#ffffff20');
 c.beginPath();c.arc(x,y,r,0,a);c.strokeStyle=color;c.lineWidth=1.6;c.stroke();
 const X=x+.9*r*cos(a),Y=y+.9*r*sin(a);
 line(x,y,X,Y,color,2.2);
 dot(X,Y,2.6*scale,color);dot(x,y,1.9*scale,light);
}
function odd(t){
 const angle=Math.round(180-60*t),size=w<405?14:16;
 text('Mirror pairs',.065*w,.087*h,size,mist,'system-ui','left');
 const y=.087*h;
 dot(.44*w,y,7*scale,jade);dot(.595*w,y,7*scale,jade);
 arrow(.47*w,y,.565*w,y,jade,1.4,5);arrow(.565*w,y,.47*w,y,jade,1.4,5);
 text('even total',.93*w,y,size,jade,'system-ui','right',650);
 line(.06*w,.172*h,.94*w,.172*h);
 for(const [x,title] of [[.105,'Type'],[.26,'180°'],[.5,'Twists'],[.86,'120°']])mono(title,x*w,.244*h,mist);
 const r=Math.min(.046*h,.052*w);
 const order=['00','01','10','11'];
 for(const [i,values] of twists(t).entries()){
  const y=h*(.365+i*.133),color=i?jade:gold;
  const chosen=typeof Spin!=='undefined'&&Spin.selected()===order[i];
  if(chosen){
   c.fillStyle='#ffffff10';c.fillRect(.045*w,y-.059*h,.91*w,.118*h);
   line(.046*w,y-.052*h,.046*w,y+.052*h,color,2.5);
  }
  mono(order[i],w*.105,y,light,'center',17);
  mono(i?'0':'1',w*.26,y,color,'center',22);
  dial(.431*w,y,r,values[0]);dial(.569*w,y,r,values[1]);
  arrow(w*.657,y,w*.746,y,'#90adb3',1.6,5*scale);
  const p=w*(.657+.089*t);
  line(w*.657,y,p,y,color,2.7);dot(p,y,3.8*scale,color,ink,1);
  text(i?'even':'odd',w*.86,y,19,color,'system-ui','center',650);
 }
 line(.06*w,.848*h,.94*w,.848*h);
 text('odd + even + even + even = odd',.5*w,.926*h,21,gold,'Georgia');
 return {counter:angle+'°',caption:'The dots trace the paths back from 180°. The left column counts solutions. The right column records only whether the count is odd or even.',description:angle+' degrees. At the start the four counts are 1, 0, 0, 0. The first type stays odd and the other three stay even.'};
}
function signs(sum){
 return sum===1?[1,-1,1]:Array(3).fill(Math.sign(sum));
}
function twice(t){
 const row=signs(example),r=clamp(w*.043,12,23);
 const a=w*.211,b=w*.787,top=h*.206,gap=h*.131;
 const progress=row.map((_,i)=>clamp((t*3.35-i)/1.08)),complete=progress.at(-1)===1;
 text('First half',a,h*.079,17,light);
 text('Partners',b,h*.079,17,light);
 for(let i=0;i<3;i++){
  const y=top+i*gap,p=progress[i],s=row[i],color=s<0?red:jade;
  const u=p*p*(3-2*p),x=a+(b-a)*u;
  arrow(a+r+10,y,b-r-10,y,'#779ba6',1.4,6);
  dot(b,y,r,null,'#8ca5ab',1.5);
  const token=x=>{dot(x,y,r,color);mono(signed(s),x,y,ink,'center',17)};
  token(a);
  if(p>0){
   if(x>a+2*r+10)line(a+r+10,y,x-r,y,color,2);
   token(x);
  }
 }
 line(.096*w,h*.562,.90*w,h*.562);
 const other=progress.filter(x=>x===1).reduce((sum,_,i)=>sum+row[i],0);
 for(const [x,label,color] of [[a,String(example).replace('-','−'),gold],[w*.358,'+',mist],[w*.50,complete?(other<0?'('+signed(other)+')':String(other)):'…',complete?gold:mist],[w*.64,'=',mist],[b,complete?signed(2*example):'?',light]]){
  mono(label,x,h*.642,color,'center',26);
 }
 const equation=complete?signed(2*example)+' = 4 × ('+String((2*example-2)/4).replace('-','−')+') + 2':'Choose an odd sum';
 text(equation,w*.5,h*.777,20,complete?gold:mist,'Georgia');
 return {counter:progress.filter(x=>x===1).length+'/3',caption:'Illustrative signs. Pick an odd sum and play. Every sign travels unchanged to the other half. The actual signed sum need only be odd.',description:'Example first half '+signed(example)+'. '+(complete?'Total '+signed(example*2)+', remainder two modulo four.':progress.filter(x=>x===1).length+' of three signs copied.')};
}
const scenes={proof:field,cone,pairs,odd,twice};
function draw(name,t){
 scene=name;
 const d=Math.min(devicePixelRatio||1,2);
 w=board.clientWidth;h=board.clientHeight;
 const W=Math.round(w*d),H=Math.round(h*d);
 if(board.width!==W||board.height!==H){board.width=W;board.height=H}
 scale=clamp(Math.min(w/518,h/355),.77,1.15);
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
 c.lineCap='round';c.lineJoin='round';
 const state=scenes[name](t);
 board.setAttribute('aria-label',state.description);
 return state;
}
function init(render){
 board=document.getElementById('countBoard');
 c=board.getContext('2d');refresh=render;
 const choose=(i,j)=>{
  point.x=2*clamp(i,-grid.n,grid.n)/grid.n;
  point.y=2*clamp(j,-grid.n,grid.n)/grid.n;
  refresh();
 };
 function pick(event){
  if(scene!=='proof')return;
  const {n,cx,cy,dx}=grid;
  const i=Math.round((event.offsetX-cx)/dx),j=Math.round((cy-event.offsetY)/dx);
  if(Math.abs(i)<=n&&Math.abs(j)<=n)choose(i,j);
 }
 board.addEventListener('pointerdown',pick);
 board.addEventListener('pointermove',e=>{if(e.buttons===1)pick(e)});
 board.addEventListener('keydown',e=>{
  if(scene!=='proof')return;
  const dir={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1],Home:[0,0]}[e.key];
  if(!dir)return;
  e.preventDefault();
  if(e.key==='Home')choose(0,0);
  else choose(Math.round(point.x*grid.n/2)+dir[0],Math.round(point.y*grid.n/2)+dir[1]);
 });
 const buttons=document.querySelectorAll('#examples button');
 for(const button of buttons)button.onclick=()=>{
  example=Number(button.dataset.sum);
  for(const b of buttons)b.setAttribute('aria-pressed',b===button);
  refresh();
 };
}
return {draw,init,balance,roots,twists,signs,means};
})();
