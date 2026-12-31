// Render at 24 fps with @napi-rs/canvas, ffmpeg and the film lettering.
// node tools/print-gap.cjs frames DIR 4 10 18 24 36 49
// node tools/print-gap.cjs movie DIR SCORE.wav
'use strict';
const {PI,cos,sin,abs,min,max,sqrt,hypot}=Math;
const {H,G,Gap,W,RATE,g,createCanvas,tau,black,cream,orange,cyan,yellow,sides,inks,mix,run,
  move,range,draw,circle,line,wire,type,letters,dot,pulse,place,backing,caption,word,printFilm}=require('./film-stock.cjs');
let t,cue;
const rose='#ff9cb5';
const arc=(x,y,r,a,b)=>run(u=>[x+r*cos(u),y+r*sin(u)],a,b,108);
const textBeat=(s,a,b)=>caption(s,range(a,a+.25,b-.31,b));
function intro(){
  const k=move(4.85,6);
  const x=mix(1178,800,k),y=mix(427,395,k),r=mix(161,302,k);
  const rotation=(1-move(.18,2.22))*.45*PI;
  const centers=sides.map(s=>[x+s*r*cos(rotation),y+s*r*sin(rotation)]);
  for(const i of [0,1]){
    const [cx,cy]=centers[i];
    const color=inks[i],v=move(i*.16,.27+i*.16);
    circle([cx,cy],r*v,color);
    draw((1-k)*v,()=>{
      for(let j=1;j<9;j++){
        const a=(i?0:PI)+j*.075+(i?-1:1)*t*.48;
        line(arc(cx,cy,r*(1-j*.105),a,a+1.66*PI),black,3.4);
      }
      for(let j=0;j<5;j++){
        const a=i?-1.22:1.92;
        line(arc(cx,cy,r+16+13*j,a,a+2.45),color+'c7',j===0?4:2,j%2?[3,10]:[]);
      }
    });
    if(t>=.22){
      const end=[cx+sides[i]*r,cy];
      dot(end,19);
      pulse(end,[2.75,3.25][i],19);
    }
  }
  draw(1-move(4.75,5.22),()=>{
    word('mind',96,202,1.48,[151,45,109,0],[.37,.53,.68,.81],cream);
    word('the',99,443,.77,[80,107,0],[1.52,1.69,1.86],cyan);
    word('gap',357,408,1.15,[107,107,0],[2.15,2.49,2.74],yellow);
    draw(move(3.38,3.63),()=>letters('A FOLD IN THREE ACTS',103,692,25,cream,5));
  });
}
// The app ray-casts the actual caps. Reuse its inverse projection and
// recolor the two pigments for the short. No front/back triangle sort.
const sheet=createCanvas(W,780),surface=sheet.getContext('2d');
const pixels=surface.createImageData(W,780);
const small=createCanvas(240,170),plate=small.getContext('2d'),mini=plate.createImageData(240,170);
const {tint}=Gap;
let lastImage='';
function colorCaps(model,cut,x,y,r){
  if(!cut)return;
  const key=[cue.f,cue.stage,cue.yaw,cue.pitch,model.height,x,y,r].join('/');
  if(key!==lastImage){
    G.shade(pixels,model,0,cut,r,x,y);
    tint(pixels,1);
    surface.putImageData(pixels,0,0);lastImage=key;
  }
  g.drawImage(sheet,0,0);
}
function geometry(model,turn,x,y,r,balls){
  const {project,cut,sight}=G.projection(model,turn,balls);
  const pos=place(x,y,r,project);
  const face=p=>{
    const q=pos(p);
    q[2]=model.occluded(p,sight)?-1:1;
    return q;
  };
  const shell=(s,u,v,w)=>pos(model.lift(s,model.radius*u,model.radius*v,model.radius*w));
  return {project,cut,pos,face,shell};
}
// A growing family of circles fills out the extra direction w. The
// cross product of the screen rows identifies the rear half of each grid.
function skin(model,cam,s,color,amount,width){
  const {C,S}=model,{shell,project}=cam;
  const a=project([-s*C,0,S]),b=project([0,1,0]),c=project([0,0,0,1]);
  const normal=H.cross([a[0],b[0],c[0]],[a[1],b[1],c[1]]);
  const point=(u,v,w)=>{
    const pt=shell(s,u,v,w);
    pt[2]=-s*(u*normal[0]+v*normal[1]+w*normal[2]);return pt;
  };
  for(const j of [-3,-2,-1,1,2,3]){
    const h=j*PI/7*amount;
    wire(run(q=>point(cos(q)*cos(h),sin(q)*cos(h),sin(h)),0,tau,90),color+'b7',width,color+'7e');
  }
  for(let j=0;j<6;j++){
    const l=j*PI/6,bound=PI/2*amount;
    for(const d of [-1,1]){
      wire(run(q=>point(d*cos(q)*cos(l),d*cos(q)*sin(l),sin(q)),-bound,bound,54),color+'a9',width,color+'55');
    }
  }
  // Silhouette of the sphere after applying the orthogonal camera.
  if(amount>.999&&hypot(...normal)>.00001){
    const eye=H.unit(normal),i=H.unit([a[0],b[0],c[0]]),j=H.cross(eye,i);
    const contour=run(t=>point(...i.map((e,k)=>e*cos(t)+j[k]*sin(t))));
    line(contour,color+'d7',width*1.45);
    g.fillStyle=color+'18';g.fill();
  }
}
function rims(model,cam,balls,amount,width=3.6){
  const blend=min(1,model.C*22);
  sides.forEach((s,i)=>{
    const color=blend<.1?cream:inks[i];
    draw(i?1:blend,()=>{
      if(balls)draw(amount,()=>skin(model,cam,s,color,amount,width*.59));
      const rim=run(u=>cam.face(model.circle(s,u)),0,tau,200);
      wire(rim,black,width+3);
      wire(rim,color,width,color+'b3');
    });
  });
}
function mesh(model,cam,opacity){
  draw(opacity,()=>{
    for(const s of sides){
      for(let j=1;j<5;j++){
        wire(run(q=>cam.face(model.grid(s,q,j/5))),cream+'80',1.45);
      }
      for(let j=0;j<14;j++){
        wire(run(v=>cam.face(model.grid(s,j*tau/14,v)),0,1,44),cream+'69',1.35);
      }
    }
  });
}
function beadRoute(model,cam,carry){
  const {stage,phase,f}=cue;
  const four=stage===4;
  const pos=q=>four?cam.pos(carry(q)):cam.face(carry(q));
  const pin=G.orbit(phase,stage>=3,undefined,four);
  const arcs=sides.map(side=>run(a=>G.orbit(a,stage>=3,side,four),90*side,90*side+180,108));
  const age=a=>(phase-a+720)%360;
  for(const arc of arcs){
    const pts=arc.map(pos);
    const tail=arc.filter(q=>age(q.degrees)<39).map(pos);
    if(arc[0].side===pin.side)tail.push(pos(pin));
    draw(four?.72:1,()=>{
      if(four){line(pts,black,6,[3,11]);line(pts,yellow,3,[3,11])}
      else{wire(pts,black+'cf',9);wire(pts,yellow,4.2,yellow+'a3')}
      if(tail.length>1)line(tail,yellow,7,four?[4,11]:[]);
    });
  }
  const near=phase===90,far=phase===270;
  const tips=sides.map(s=>pos(G.orbit(270,stage>=3,s,four)));
  const match=far||near&&four;
  const pair=match&&f<1?sides.map(s=>pos(G.orbit(phase,stage>=3,s,four))):[pos(pin)];
  draw(range(6.6,8.7,13.75,14.25),()=>{
    for(const pt of tips){
      circle(pt,13,rose,black,3);
      pulse(pt,9.3,20);pulse(pt,10,19,rose);
    }
  });
  if(t>9.6&&t<14){
    draw(range(9.6,10,13.65,14),()=>{
      for(const [x,y] of tips){
        const s=x<800?-1:1;
        line([[x,y+16],[x,y+62],[x+s*24,y+62]],cream,2.5);
        type('A',x+s*47,y+77,43);
      }
    });
  }
  for(const pt of pair){
    dot(pt,18);
    for(const a of [9.35,14,22.65,28.9,43.6,47.5,51.8,56])pulse(pt,a);
  }
}
// Two copies of a mark have the same intrinsic coordinates on each rim.
// Light the matching pair at once. Let their distance go to zero.
function twins(model,cam){
  const balls=cue.stage===3;
  const extent=balls?range(33.25,34,42.75,43.5):range(14,14.12,23,24.3);
  if(!extent)return;
  draw(extent,()=>{
    for(const {angle,w,time:start,color:col,focus} of Gap.pairs(cue.stage)){
      if(t<start)continue;
      const ps=sides.map(s=>cam.pos(model.circle(s,angle,w)));
      const r=balls?8:12;
      const glow=focus?(balls?range(36,36.7,41.7,42.4):range(18.2,18.75,22.38,22.8)):0;
      draw(glow,()=>{
        line(ps,black+'bc',5,[4,11]);line(ps,cream,2.5,[4,11]);
        for(const pt of ps)circle(pt,r+9,null,cream,3);
      });
      for(const pt of ps){
        circle(pt,r,col,black,3);
        if(!balls)pulse(pt,start,11,col);
      }
    }
  });
}
function filmstrip(turn){
  const amount=range(44,45.7,56.4,58.8);
  draw(amount,()=>{
    const h=G.shape(cue.f).carry(G.orbit(cue.phase,true,undefined,true))[4];
    for(let j=0;j<5;j++){
      const z=[-.92,-.72,0,.72,.92][j];
      const x=800+258*(j-2),y=642;
      const model=G.shape(cue.f,z);
      const cam=geometry(model,turn,x,y,56,true);
      G.shade(mini,model,0,cam.cut,56,120,85);tint(mini,0);
      plate.putImageData(mini,0,0);g.drawImage(small,x-120,y-85);
      rims(model,cam,true,1,2.65);
      if(abs(h-z)<.00001){
        const pin=G.orbit(cue.phase,true,undefined,true);
        const twins=Math.abs(h)===.72&&cue.f<1;
        for(const s of twins?sides:[pin.side]){
          circle(cam.pos(model.carry({...pin,side:s})),7,yellow,black,2);
        }
      }
    }
    line([[240,738],[1360,738]],cream+'7a',2);
    for(let i=0;i<5;i++){
      const x=800+258*(i-2);line([[x,731],[x,745]],cream,2);
    }
    const idx=h<0?-1:1,slice=abs(h)<.72?h/.72:idx*(1+(abs(h)-.72)/.2);
    const mark=800+258*slice;
    line([[mark-9,721],[mark,708],[mark+9,721]],yellow,5);
    line([[mark,708],[mark,743]],yellow,4);
    type('low',216,746,26,cream,'right');type('high',1384,746,26,cream,'left');
  });
}
function filmScene(){
  const {stage,f,phase,yaw,pitch}=cue,balls=stage>2,four=stage===4;
  const whole=G.shape(f);
  const carry=q=>balls&&!four?G.inSection(whole.carry(q),G.inclination):whole.carry(q);
  const height=four?carry(G.orbit(phase,true,undefined,true))[4]:0;
  const g0=G.shape(f,height),turn=H.camera(yaw,pitch);
  const strip=range(44,45.7,56.4,58.8);
  const r=mix(302+19*g0.S,229,strip),y=mix(395,295,strip);
  const cam=geometry(g0,turn,800,y,r,balls);
  const shell=move(30.85,33.2);
  colorCaps(g0,cam.cut,800,y,r);
  mesh(g0,cam,1-shell*.44);
  rims(g0,cam,balls,shell);
  twins(g0,cam);beadRoute(g0,cam,carry);
  if(four)filmstrip(turn);
}
function story(){
  textBeat('Follow the yellow dot.',6,9);
  textBeat('Did it jump?',9.12,11.93);
  textBeat('Both A’s mark the same place.',12,15.05);
  textBeat('Match every point around the rims.',15.05,19.55);
  textBeat('Bring each pair together.',19.55,23.45);
  textBeat('Two disks. One sphere.',23.45,26.05);
  textBeat('The dot never had to jump.',26.05,29.85);
  textBeat('Give each disk some depth.',30,33.54);
  textBeat('Now match the whole surface of each ball.',33.54,37.5);
  textBeat('The colored disks show one cut through the balls.',37.5,40.65);
  textBeat('Two solid balls make a 3-sphere.',40.65,44);
  textBeat('One dimension up, follow the dot’s height.',44.1,47.65);
  textBeat('Each slice cuts a solid ball from each 4-ball.',47.65,51.5);
  textBeat('Fold every height at once.',51.5,55.1);
  textBeat('All the slices together make the 4-sphere.',55.1,58.6);
}
function paint(i){
  t=i/RATE;cue=Gap.at(t);
  g.drawImage(backing,0,0);g.lineCap=g.lineJoin='round';
  if(t<6){
    intro();
    draw(move(5.67,6),()=>{g.drawImage(backing,0,0);filmScene()});
  }else if(t<60.5){
    filmScene();story();
    draw(move(59.02,60.3),()=>g.drawImage(backing,0,0));
  }
  if(t>=59){
    const u=move(59,60.7);
    for(const s of sides){
      const pt=[800+s*175*(1-u),425];
      draw(move(59.45,60.1),()=>{dot(pt,18);pulse(pt,60.72)});
    }
    draw(range(60.73,61,63,64),()=>letters('S P H E R E S    &    K N O T S',568,558,23,cream,2));
    draw(move(62,63.9),()=>g.drawImage(backing,0,0));
  }
}
printFilm('mind-the-gap',64,105,paint).catch(e=>{console.error(e);process.exitCode=1});
