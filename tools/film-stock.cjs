// Common drawing tools and encoder for the Spheres & Knots shorts.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const src=['hemispheres','fold-geometry','across-cues','gap-cues'].map(f=>
  fs.readFileSync(path.join(__dirname,'../play/spheres/course',f+'.js'),'utf8')).join('\n');
const {H,G,C,Gap}=vm.runInNewContext(src+';({H:Hemispheres,G:FoldGeometry,C:AcrossCues,Gap:GapCues})',{Math});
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
let t=0;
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
  m:'M14 0 L14 96 M14 41 Q14 13 41 13 Q68 13 68 41 L68 96 M68 41 Q68 13 95 13 Q122 13 122 41 L122 96',
  i:'M14 0 L14 96 M14 -43 L14 -16',
  n:'M14 0 L14 96 M14 45 Q14 13 46 13 Q78 13 78 45 L78 96',
  d:'M82 -40 L82 96 M82 48 A34 34 0 1 0 14 48 A34 34 0 1 0 82 48',
  t:'M32 -31 L32 56 Q32 84 67 82 M0 15 H66',
  h:'M14 -40 L14 96 M14 45 Q14 13 46 13 Q78 13 78 45 L78 96',
  e:'M 17 45 L 80 45 C 80 24 64 13 47 13 A 35 35 0 0 0 47 83 Q 67 83 77 71',
  g:'M82 0 L82 89 Q82 127 44 127 Q25 127 11 114 M82 48 A34 34 0 1 0 14 48 A34 34 0 1 0 82 48',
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
      g.lineWidth=c==='s'?25:c==='&'?24:c==='e'?22:27;g.strokeStyle=col;
        g.stroke(new Path2D(glyphs[c]));
      });
      g.translate(spacing[j],0);
    });
  });
}

async function printFilm(name,seconds,posterFrame,paint){
  const frame=i=>{t=i/RATE;paint(i)};
  if(mode==='frames'){
    const thumb=createCanvas(800,450),p=thumb.getContext('2d');
    for(const time of args){
      frame(round(+time*RATE));p.drawImage(film,0,0,800,450);
      fs.writeFileSync(path.join(out,'frame-'+time+'.jpg'),thumb.toBuffer('image/jpeg',94));
    }
    return;
  }
  if(mode!=='movie'||!args[0])throw new Error('Expected movie DIR SCORE.wav or frames DIR TIME ...');
  const enc=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1600x900','-r','24','-i','-',
    '-i',args[0],'-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-preset','medium','-threads','5',
    '-c:a','aac','-b:a','192k','-movflags','+faststart',path.join(out,name+'.mp4')],{stdio:['pipe','ignore','inherit']});
  const end=once(enc,'close');
  for(let i=0;i<RATE*seconds;i++){
    frame(i);
    if(i===posterFrame)fs.writeFileSync(path.join(out,name+'.jpg'),film.toBuffer('image/jpeg',95));
    if(!enc.stdin.write(Buffer.from(film.data())))await once(enc.stdin,'drain');
    if(i%192===0)console.log('Frame',i);
  }
  enc.stdin.end();
  const [code]=await end;if(code)throw new Error('Encoder failed');
}
module.exports={H,G,C,Gap,W,D,RATE,g,createCanvas,tau,ease,clamp,black,cream,orange,cyan,yellow,sides,inks,mix,between,run,move,range,draw,circle,line,wire,type,letters,dot,pulse,place,backing,rnd,caption,word,printFilm};
