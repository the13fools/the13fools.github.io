// Coordinates within the seam are (w,y,z,h). Forgetting h gives two
// unit balls, one for each sign. They agree on the entire outer S².
const SeamView=(()=>{
  'use strict';
  const {abs,cos,sin,min,max,PI,hypot,sqrt,round}=Math;
  const {pen,camera,unit,ink,orbitHeight}=Hemispheres;
  const $=id=>document.getElementById(id),el=$('seamMaps');
  const ctx=el.getContext('2d'),map=pen(ctx);
  const text=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
  const number=n=>abs(n)<.005?'0.00':(n<0?'−':'+')+abs(n).toFixed(2);
  let direction=unit([-.46,.64,.61]),layout;
  function diamond(g,p,r){
    g.save();g.translate(p[0],p[1]);g.rotate(PI/4);
    g.fillStyle='#ff94be';g.strokeStyle='#52253b';g.lineWidth=1.8;
    g.setLineDash([]);g.fillRect(-r,-r,r*2,r*2);g.strokeRect(-r,-r,r*2,r*2);g.restore();
  }
  function shell(pos,r,col){
    for(let j=0;j<5;j++){
      const a=PI*j/5;
      map.wire(map.curve(t=>pos(r*sin(t)*cos(a),r*sin(t)*sin(a),r*cos(t)),64),col);
    }
    for(const z of [-.65,0,.65]){
      const b=r*sqrt(1-z*z);
      map.wire(map.curve(t=>pos(b*cos(t),b*sin(t),r*z),64),col);
    }
  }
  function atlas(g,basis,phase,off){
    const W=el.clientWidth,H=el.clientHeight;
    if(!W||!H)return;
    if(el.width!==2*W||el.height!==2*H){
      el.width=2*W;el.height=2*H;
      ctx.setTransform(2,0,0,2,0,0);ctx.lineJoin=ctx.lineCap='round';
    }
    ctx.clearRect(0,0,W,H);
    const r=min(W*.218,(H-37)/2),y=H/2-6;
    const R=g.radius,center=abs(g.height)<1e-7;
    for(const side of [-1,1]){
      const x=(2+side)*W/4,active=center||g.height*side>0;
      const pos=(w,v,u)=>{
        const [a,b,c]=basis([w,v,u]);
        return [x+r*a,y-r*b,c];
      };
      const col=active?'#965b22':'#61777a';
      map.disc([x,y],r,'#ecf2ec','#9bb4ad',1.4);
      shell(pos,1,'#89a69e');
      if(active){
        const t=r*R;
        const light=ctx.createRadialGradient(x-t*.36,y-t*.4,0,x,y,max(t,1));
        light.addColorStop(0,'#fff5c3ed');light.addColorStop(1,'#ffbf51b0');
        map.disc([x,y],max(2,t),light,'#985710',1.65);
        if(t>3)shell(pos,R,'#90521c');
        // The highlighted great circle is the central w=0 cut.
        map.line(map.curve(a=>pos(0,R*sin(a),R*cos(a))),'#77411bbd',1.5);
        const mark=pos(...direction.map(c=>c*R));
        map.line([[x,y],mark],'#933553a0',1.25,[2,3]);
        diamond(ctx,mark,3.8);
      }
      const dist=abs(phase-(side>0?90:270));
      const crossing=pos(0,0,side*sqrt(1-orbitHeight*orbitHeight));
      map.disc(crossing,6.4,ink,'#fff7da',1);
      map.label(crossing,side>0?'1':'2','#fff',9.5);
      if(!off&&dist<12){
        ctx.save();ctx.globalAlpha=1-dist/12;
        map.disc(crossing,10,null,'#b06316',1.7);ctx.restore();
        if(dist<1e-6)map.bead(crossing,6);
      }
      map.label([x,H-10],side<0?'h ≤ 0':'h ≥ 0',col,12);
    }
  }
  function draw({g,turn,phase,current,off,yaw,pitch,project,scale,origin,context}){
    const basis=camera(yaw,pitch),center=abs(g.height)<1e-7;
    atlas(g,basis,phase,off);
    const [w,v,u]=direction.map(c=>c*g.radius);
    const spot=project([0,v,u,w]);
    layout={origin,basis,radius:scale*g.radius,spot,turn};
    if(g.radius>0){
      context.save();
      context.beginPath();context.moveTo(...origin);context.lineTo(spot[0],spot[1]);
      context.setLineDash([2,4]);context.lineWidth=1.4;context.strokeStyle='#ffc5e3ad';context.stroke();
      context.restore();
      diamond(context,spot,5.4);
    }
    const onSeam=abs(current[0])<1e-7;
    $('halfA').classList.toggle('lit',onSeam||current[0]<0);
    $('halfB').classList.toggle('lit',onSeam||current[0]>0);
    const angle=round(Math.asin(min(1,abs(current[0])))*180/PI);
    $('landFirst').setAttribute('aria-pressed',abs(phase-90)<1e-6&&!off);
    $('landSecond').setAttribute('aria-pressed',abs(phase-270)<1e-6&&!off);
    text('levelTag',off?'Slice '+number(g.height)+'   ·   Bead '+number(current[4]):
      'h = '+number(g.height)+'   ·   '+(onSeam?'On seam':(current[0]<0?'South':'North')+' · '+(angle||'<1')+'° from seam'));
    $('level').value=g.height;
    text('levelRead','h = '+number(g.height));
    text('mapStatus',center?'Both maps show the same outer sphere. The pink marks are one point.':
      !g.radius?'At this pole the entire gold shell has shrunk to the center of one map.':
      'The gold shell lies in the '+(g.height<0?'negative':'positive')+' map. Its radius is '+g.radius.toFixed(2)+' of the whole ball.');
    text('levelHint',turn<1?'Choose Seam view to open the gold grid into a round sphere. Drag it to look around.':
      center?'Drag the pink diamond on the big sphere. Watch both maps change together.':
      'The diamond marks one point in both pictures. Use Center to see it on both outer rims.');
    let caption;
    if(!g.radius)caption='Only one seam point remains here. The hollow bead is in a different slice.';
    else if(center&&off)caption='Both maps light up here because their outer surfaces are the very same sphere.';
    else if(off)caption='The hollow bead is at height '+number(current[4])+'. Choose Follow to see it in the right layer.';
    else if(onSeam)caption='The bead is on the seam. Find it on the gold shell in the '+(g.height<0?'negative':'positive')+' map.';
    else if(turn<.999)caption='The fold stays closed. The camera turn reveals the gold sphere shared by both halves.';
    else caption='At this angle both sides overlap. The bead reaches the gold sphere when it changes sides.';
    text('foldCaption',caption);
  }
  function near(x,y){
    return layout&&layout.turn===1&&layout.radius>1&&hypot(x-layout.spot[0],y-layout.spot[1])<20;
  }
  function pick(x,y){
    if(!layout||layout.turn!==1||layout.radius<1)return false;
    const {origin,radius,basis}=layout;
    const a=(x-origin[0])/radius,b=(origin[1]-y)/radius;
    direction=unit(basis.undo([a,b,sqrt(max(0,1-a*a-b*b))]));
    return true;
  }
  function step(dx,dy){
    if(!layout||layout.turn!==1)return;
    direction=unit(layout.basis(direction).map((c,i)=>c+[dx,-dy,0][i]/80));
    direction=layout.basis.undo(direction);
  }
  return {draw,near,pick,step};
})();
