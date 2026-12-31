// Print the 24 fps short. From the site root, with @napi-rs/canvas,
// ffmpeg, and Futura/Avenir Next installed, use
// node tools/print-across.cjs frames DIR 4 8 10
// node tools/print-across.cjs movie DIR SCORE.wav
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const src=['hemispheres','fold-geometry','across-cues'].map(f=>
  fs.readFileSync(path.join(__dirname,'../play/spheres/course',f+'.js'),'utf8')).join('\n');
const {H,G,C}=vm.runInNewContext(src+';({H:Hemispheres,G:FoldGeometry,C:AcrossCues})');
const [mode,out,...args]=process.argv.slice(2);
const W=1600,D=900,RATE=24;
const film=createCanvas(W,D),g=film.getContext('2d');
const {PI,sin,cos,sqrt,exp,abs,max,min,round,floor}=Math;
const tau=PI*2,{ease,clamp}=C;
const black='#0c1017',cream='#ffedc9',orange='#ff603e',cyan='#42d5ce',yellow='#ffd037';
const sides=[-1,1],inks=[cyan,orange];
const mix=(x,y,k)=>x+(y-x)*k;
const between=(p,q,k)=>p.map((x,i)=>mix(x,q[i],k));
const run=(fn,start=0,end=tau,n=144)=>Array.from({length:n+1},(_,i)=>fn(mix(start,end,i/n)));
let t=0,trip,f;
const move=(a,b)=>ease((t-a)/(b-a));
const range=(a,b,c,d)=>move(a,b)*(1-move(c,d));
function draw(alpha,fn){
  if(alpha<.002)return;
  g.save();g.globalAlpha*=min(1,alpha);fn();g.restore();
}
function circle([x,y],r,fill,stroke=null,w=1){
  if(r<=0)return;
  g.beginPath();g.arc(x,y,r,0,tau);
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
}
function line(points,col,w,dash=[]){
  g.beginPath();g.moveTo(...points[0].slice(0,2));
  for(const p of points)g.lineTo(p[0],p[1]);
  g.lineWidth=w;g.strokeStyle=col;g.setLineDash(dash);g.stroke();g.setLineDash([]);
}
function wire(pts,col,w,back=null){
  let i=0;
  for(let j=1;j<pts.length;j++){
    if(j===pts.length-1||(pts[i][2]<0)!==(pts[j][2]<0)){
      if(pts[i][2]>=0)line(pts.slice(i,j+1),col,w);
      else if(back)line(pts.slice(i,j+1),back,w*.72,[4,9]);
      i=j;
    }
  }
}
function type(s,x,y,size,col=cream,align='center',font='500 Futura'){
  g.textBaseline='alphabetic';g.fillStyle=col;g.textAlign=align;
  g.font=font.replace(' ', ' '+size+'px ');g.fillText(s,x,y);
}
function letters(s,x,y,size,col,spacing){
  g.font='700 '+size+'px Avenir Next';
  for(const c of s){type(c,x,y,size,col,'left','700 Avenir Next');x+=g.measureText(c).width+spacing}
}
function dot(p,r=16,col=yellow){
  circle(p,r+10,col+'15');circle(p,r+5,black);circle(p,r,col);
}
function pulse(pt,at,r=16,col=yellow){
  let u=(t-at)/.54;
  if(u<0||u>=1)return;
  draw((1-u)**1.4,()=>circle(pt,(1.5+2.8*ease(u))*r,null,col,5-3*u));
}
function place(cx,cy,r,turn){
  return p=>{
    const [a,b,c]=turn(p);return [cx+r*a,cy-r*b,c];
  };
}
// A soft-edged exposed print. The grain is fixed in the emulsion plate.
// Keep the frame-to-frame fluctuations small so fine curves stay legible.
let seed=37531;
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const backing=createCanvas(W,D),bg=backing.getContext('2d');
const plate=bg.createImageData(W,D);
for(let y=0;y<D;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,a=(x-840)/805,b=(y-432)/545;
  const e=exp(-1.4*(a*a+b*b)),m=(rnd()+rnd()-1)*5;
  plate.data[i]=9+3*e+m;plate.data[i+1]=12+8*e+m;
  plate.data[i+2]=18+11*e+m;plate.data[i+3]=255;
}
bg.putImageData(plate,0,0);
const surface=createCanvas(880,880),buffer=surface.getContext('2d');
const raster=buffer.createImageData(880,880);
const pixels=[];
for(let j=0;j<880;j++)for(let i=0;i<880;i++){
  const x=(i-439.5)/440,y=(439.5-j)/440,z=sqrt(1-x*x-y*y);
  if(!z)continue;
  const lit=max(0,-.44*x+.69*y+.62*z);
  const shine=max(0,-.287*x+.395*y+.873*z)**23;
  const rim=(1-z)**2;
  const belt=.5+.5*cos(26*y-7*x+z*5);
  const bounce=max(0,.53*x-.72*y-.32*z)**3;
  const intensity=.21+.75*lit+.24*rim+.19*bounce+.025*belt;
  const gleam=13*lit**4+55*shine+62*rim+38*bounce+(rnd()+rnd()-1)*20;
  const rgb=(a,b,c)=>[a,b,c].map((u,k)=>min(255,u*intensity+gleam+[0,3,10][k]));
  pixels.push((j*880+i)*4,x,y,z,...rgb(24,205,193),...rgb(255,75,41));
}
const facets=Float32Array.from(pixels);pixels.length=0;
let baked='';
function lightSphere(turn){
  const [a,b,c]=turn([1,0,0]),key=[a,b,c].join(',');
  if(key===baked)return;
  const d=raster.data;
  for(let j=0;j<facets.length;j+=10){
    const i=facets[j],start=j+(facets[j+1]*a+facets[j+2]*b+facets[j+3]*c<0?4:7);
    d[i]=facets[start];d[i+1]=facets[start+1];d[i+2]=facets[start+2];d[i+3]=255;
  }
  buffer.putImageData(raster,0,0);baked=key;
}
function globe(x,y,r,yaw,pitch,grid=1){
  const turn=H.camera(yaw,pitch),pos=place(x,y,r,turn);
  lightSphere(turn);
  g.drawImage(surface,x-r,y-r,r*2,r*2);
  circle([x,y],r,null,'#ffefc683',1.65);
  draw(grid,()=>{
    for(let i=1;i<8;i++){
      const a=i*PI/8;
      wire(run(u=>pos([sin(a)*sin(u),cos(u),cos(a)*sin(u)])),'#fff6c581',1.3);
      wire(run(u=>pos([sin(u)*sin(a),cos(a),cos(u)*sin(a)])),'#fff6c57d',1.3);
    }
  });
  const seam=run(a=>pos([0,cos(a),sin(a)]),0,tau,256);
  wire(seam,'#19132199',7);wire(seam,cream,3.2,'#ffe8be85');
  return pos;
}
function ball(x,y,r,i){
  const col=inks[i],R=r*f.r;
  const at=place(x,y,r,H.camera(.19,.23));
  const pos=p=>at(p.map(a=>a*f.r));
  const haze=g.createRadialGradient(x-R*.38,y-R*.52,0,x,y,R);
  haze.addColorStop(0,col+'7d');haze.addColorStop(.46,col+'27');haze.addColorStop(.78,col+'18');
  haze.addColorStop(.94,col+'45');haze.addColorStop(1,col+'92');
  circle([x,y],R,haze,col,3.6);
  for(let j=0;j<6;j++){
    const a=j*PI/6;
    wire(run(t=>pos([sin(t)*cos(a),cos(t),sin(t)*sin(a)])),col+'a8',1.8,col+'6f');
  }
  for(let j=1;j<6;j++){
    const a=j*PI/6;
    wire(run(t=>pos([cos(t)*sin(a),cos(a),sin(t)*sin(a)])),col+'a8',1.8,col+'70');
  }
  line(run(t=>pos([sin(t),cos(t),0])),col+'95',2);
  return at;
}
function orbitInk(pos,phase,weight=1){
  const route=run(a=>pos(trip.point(a)),0,360,240);
  wire(route,'#0d101cb5',10*weight);
  wire(route,yellow,4.6*weight,'#ffcb57bd');
  // Exposures along the same great circle, with a bright solid leader.
  for(let j=10;j>0;j--){
    const pt=pos(trip.point(phase-j*3.2));
    draw(.74-j*.06,()=>circle(pt,(10-j*.63)*weight,yellow));
  }
  line(run(a=>pos(trip.point(a)),phase-12,phase,18),yellow,8*weight);
}
function crossSection(pos,alpha=1){
  const curves=sides.map(side=>run(a=>pos(f.cut(side,a)),0,PI,96));
  draw(alpha,()=>{
    for(const arc of curves){wire(arc,'#1b1414a8',9);wire(arc,cream,4.8,'#fff2cbc8')}
  });
  return curves;
}
function dots(at,phase,amount=1){
  const p=at(trip.point(phase));
  dot(p,amount*17);
  for(const beat of [9.45,28.5,34.25,39])pulse(p,beat,17*amount);
}
function caption(str,alpha=1){
  draw(alpha,()=>{
    if(!str.includes('⁴'))return type(str,800,818,49);
    const words=str.split('⁴')[0];
    g.font='500 49px Futura';
    const end=800+g.measureText(words).width/2-15;
    type(words,end,818,49,cream,'right');
    type('4',end+1,795,30,cream,'left');
    type('.',end+19,818,49,cream,'left');
  });
}

// Hand-lettered title. Each piece is exposed on a different attack.
const glyphs={
  a:'M 82 0 L 82 96 M 82 48 A 34 34 0 1 0 14 48 A 34 34 0 1 0 82 48',
  c:'M 74 25 A 34 34 0 1 0 74 71',
  r:'M 14 0 L 14 96 M 14 56 Q 14 12 60 14',
  o:'M 82 48 A 34 34 0 1 0 14 48 A 34 34 0 1 0 82 48',
  s:'M 63 25 C 47 8 18 10 17 27 C 15 49 61 43 60 66 C 59 85 29 90 9 69',
  u:'M 14 0 L 14 52 Q 14 83 46 83 Q 78 83 78 52 L 78 0',
  p:'M 14 0 L 14 136 M 14 48 A 34 34 0 1 0 82 48 A 34 34 0 1 0 14 48',
  '&':'M 121 87 C 78 151 14 139 14 99 C 14 61 84 59 84 29 C 84 2 36 4 36 31 C 36 54 92 102 119 135'
};
function word(str,x,y,k,spacing,atts,col){
  draw(1,()=>{
    g.translate(x,y);g.scale(k,k);g.lineCap='butt';g.lineJoin='round';
    [...str].forEach((c,j)=>{
      const u=move(atts[j],atts[j]+.12);
      draw(u,()=>{
        g.translate(0,(1-u)*17);
        g.lineWidth=c==='s'?25:c==='&'?24:27;g.strokeStyle=col;
        g.stroke(new Path2D(glyphs[c]));
      });
      g.translate(spacing[j],0);
    });
  });
}
function title(){
  const u=move(4.97,6.5);
  const x=mix(1190,800,u),y=mix(443,395,u),r=318+18*u;
  const pos=globe(x,y,r,...C.at(t).camera);
  draw(range(2,2.6,4.96,5.59),()=>{
    for(let i=0;i<5;i++){
      const outline=run(a=>[x+(r+24+15*i)*cos(a),y+(r+24+15*i)*sin(a)],
        -1.95+.36*i+t*.12,1.24+.4*i+t*.12);
      line(outline,i===2?cream+'c8':cyan+'94',i===2?3:1.6,i%2?[2,10]:[]);
    }
  });
  const phase=C.at(t).phase;
  orbitInk(pos,phase);dots(pos,phase);
  draw(1-move(5,5.49),()=>{
    word('across',101,225,1.36,[107,94,70,107,84,90],[2,2.08,2.16,2.25,2.33,2.42],cream);
    word('&',102,393,1.28,[0],[3],cyan);
    word('up',311,401,1.75,[106,0],[3.58,3.79],yellow);
    draw(move(3.93,4.13),()=>letters('A TRIP ON THE FOUR-SPHERE',107,705,24,cream,4.4));
  });
}
function leader(){
  // First three dry taps, then a hop into the opening frame.
  const pts=[[460,522],[800,522],[800,287]];
  for(let j=0;j<3;j++){
    if(t<j*.5)break;
    const pt=pts[j];
    if(j){
      const m=pts[j-1];
      for(let i=1;i<11;i++)circle(between(m,pt,i/11),2.8+i*.43,cream);
    }
    pulse(pt,j*.5,26,inks[j%2]);
    circle(pt,28,j===2?yellow:inks[j]);
  }
  if(t>=1.25){
    const a=move(1.25,2);
    for(let j=0;j<12;j++){
      const b=clamp(a-.04*(11-j));
      circle([800+b*390,287+156*b-211*sin(PI*b)],4+j*1.65,yellow);
    }
    circle([1190,443],a**5*318,cream);
  }
}
function first(){
  const cue=C.at(t);
  const pos=globe(800,395,336,...cue.camera);
  const ring=move(7.6,9.2);
  orbitInk(pos,cue.phase);crossSection(pos,ring);
  // Stroboscopic record of the descent and rewind.
  draw(range(9.95,10.4,11.9,12.56),()=>{
    for(let j=1;j<=6;j++){
      const p=pos(trip.point(90+j*8));
      if(cue.phase>90+j*8)circle(p,4+j*.8,yellow+'b4',black,1.7);
    }
  });
  dots(pos,cue.phase);
  if(t<9.7)caption('A great circle on a globe inside S⁴.',range(6.05,6.55,9.16,9.67));
  else if(t<13)caption('Here we cross the seam and start down.',range(9.7,10,12.46,12.95));
  else if(t<17)caption('What if we cross farther down?',range(13,13.33,16.25,16.81));
  else caption('Cut a ring at the bead’s height.',range(17,17.24,21.67,22.03));
  // Two groups of four exposures in time with the woodblocks.
  if(t>=18)for(let i=0;i<8;i++){
    const beat=18+i*.5,a=PI/8+PI/4*floor(i/2),side=i%2;
    if(t<beat)break;
    const p=pos(f.cut(sides[side],a));
    circle(p,11,inks[side],cream,3);pulse(p,beat,11,inks[side]);
  }
}
// Both semicircles project from x²+v²=1−u² onto an interval in v.
// During the transfer their copies bow out, then the endpoints stay
// pinned while the arcs flatten. Only the endpoints of the movie of
// this projection are literal slice coordinates.
function passage(){
  const cue=C.at(t),into=move(22,24.07),close=move(43.58,44.52);
  const x=mix(mix(800,296,into),800,close),y=mix(395,419,into);
  const r=mix(mix(336,244,into),285,close);
  const pos=globe(x,y,r,...cue.camera);
  orbitInk(pos,cue.phase,.91);
  crossSection(pos,1-close);
  for(let i=0;i<2;i++){
    const cx=800+500*i;
    draw(move(23.87-i*.48,24.85-i*.38)*(1-move(43.25,43.72)),()=>{
      const at=ball(cx,y,225,i);
      // Short, evenly spaced afterimages of the rising chord.
      draw(range(30.16,30.74,34.4,35.48),()=>{
        g.beginPath();g.arc(cx,y,225*f.r,0,tau);g.clip();
        for(let j=0;j<6;j++){
          const p=trip.frame(90+8*j);
          if(cue.phase<94+8*j)continue;
          line(sides.map(s=>at([s*p.span,p.ball[1],0])),inks[i]+'80',1.6);
        }
      });
      const end=sides.map(s=>at([s*f.span,f.ball[1],0]));
      line(end,black,10);line(end,cream,5);
      for(const p of end)circle(p,7.5,cream,black,2);
      if(t>=25.7&&(!f.side||sides[i]===f.side)){
        dot(at(f.ball),16);
        for(const when of [28.5,34.25,39])pulse(at(f.ball),when,16);
      }
    });
  }
  if(t<26)for(let i=0;i<2;i++){
    const at=place(800+500*i,y,225,H.camera(.19,.23));
    const step=move(22.13+.09*i,24.7+.09*i);
    const lifted=(1-move(24.75,25.75))*step;
    const coords=a=>{
      const p=f.cut(sides[i],a);
      const q=between(pos(p),at(trip.lift(p).slice(1,4)),step);
      q[1]+=sin(a)*f.span*139*lifted+sin(step*PI)*113*sides[i];
      return q;
    };
    const pts=run(coords,0,PI);
    draw(1-move(25.7,25.99),()=>{
      line(pts,black,11);line(pts,inks[i],6);
      for(let j=0;j<4;j++)circle(coords(PI/8+PI*j/4),11,inks[i],cream,3);
      for(const p of [pts[0],pts.at(-1)])circle(p,7,cream);
      if(sides[i]===f.side)dot(coords(Math.atan2(abs(f.p[0]),f.p[2])),15);
    });
  }
  dots(pos,cue.phase,.96);
  if(t<26)caption('Each half maps to a line in its own ball.',range(22.13,22.66,25.56,26));
  else if(t<28.5)caption('Two balls show one slice of S⁴.',range(26,26.32,28.13,28.5));
  else if(t<30.5)caption('One bead. Both maps.',range(28.5,28.7,30.15,30.5));
  else if(t<34.25)caption('Across the seam … and still climbing.',range(30.5,30.86,33.91,34.25));
  else if(t<36.92)caption('Only now do we turn.',range(34.26,34.51,36.38,36.9));
  else if(t<39.9)caption('Back across.',range(36.92,37.38,39.5,39.86));
  else caption('Along the seam, both dots travel together.',range(39.93,40.38,43.52,43.92));
  // Let the crossing latitude linger as the new slice climbs past it.
  draw(range(30.52,31.16,35.48,36.04),()=>{
    const start=trip.frame(90);
    for(const side of sides){
      const old=run(a=>pos(start.cut(side,a)),0,PI,96);
      wire(old,cream+'99',2,cream+'68');
    }
  });
}
function paint(index){
  t=index/RATE;
  const {start,heading,phase}=C.at(t);
  trip=G.globe(start,heading);f=trip.frame(phase);
  g.drawImage(backing,0,0);g.lineCap=g.lineJoin='round';
  if(t<2)leader();
  else if(t<6.5)title();
  else if(t<22)first();
  else if(t<44.5){
    passage();
    if(t>=43.95){
      const size=1000*(1-move(43.95,44.5))+23;
      g.save();g.beginPath();g.rect(0,0,W,D);g.arc(800,425,size,0,tau,true);
      g.clip('evenodd');g.drawImage(backing,0,0);g.restore();
    }
  }else{
    circle([800,425],21,yellow);pulse([800,425],44.5,21);
    draw(range(44.93,45.08,47.21,47.86),()=>letters('S P H E R E S    &    K N O T S',568,558,23,cream,2));
    if(t>45){
      const k=move(45,46.2);
      circle([800,425],22,black);
      circle([800,425-182*k],21*(1-move(46.19,47.1)),yellow);
    }
  }
}
async function main(){
  if(mode==='frames'){
    const thumb=createCanvas(800,450),p=thumb.getContext('2d');
    for(const time of args){
      paint(round(+time*RATE));p.drawImage(film,0,0,800,450);
      fs.writeFileSync(path.join(out,'frame-'+time+'.jpg'),thumb.toBuffer('image/jpeg',94));
    }
    return;
  }
  if(mode!=='movie'||!args[0])throw new Error('Expected movie DIR SCORE.wav or frames DIR TIME ...');
  const enc=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1600x900','-r','24','-i','-',
    '-i',args[0],'-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-preset','medium','-threads','5',
    '-c:a','aac','-b:a','192k','-movflags','+faststart',path.join(out,'across-up.mp4')],{stdio:['pipe','ignore','inherit']});
  const end=once(enc,'close');
  for(let i=0;i<RATE*48;i++){
    paint(i);
    if(i===117)fs.writeFileSync(path.join(out,'across-up.jpg'),film.toBuffer('image/jpeg',95));
    if(!enc.stdin.write(Buffer.from(film.data())))await once(enc.stdin,'drain');
    if(i%192===0)console.log('Frame',i);
  }
  enc.stdin.end();
  const [code]=await end;if(code)throw new Error('Encoder failed');
}
main().catch(e=>{console.error(e);process.exitCode=1});
