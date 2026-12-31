// The vertical coordinate on the graph is the extra coordinate of a
// point in the 4-ball movie. The small frames are five actual sections
// of the same model, with a shared camera, scale and bending angle.
const SliceMovie=(()=>{
  'use strict';
  const {PI,sin,cos,abs,round,min,max}=Math;
  const {camera,pen,colors,ink,orbitHeight}=Hemispheres;
  const $=id=>document.getElementById(id);
  const text=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
  const number=n=>abs(n)<.005?'0.00':(n<0?'−':'+')+abs(n).toFixed(2);
  const frames=Array.from(document.querySelectorAll('[data-level]'),button=>{
    const el=button.querySelector('canvas'),ctx=el.getContext('2d');
    return {el,ctx,button,h:+button.dataset.level,p:pen(ctx)};
  });
  const orbit=Array.from({length:181},(_,i)=>FoldGeometry.orbit(2*i,true,undefined,true));
  let curve=[],lastFold=-1,frameKey='';
  function graph(el,ctx,p,g,phase,beadH,f,crossings){
    const w=el.clientWidth,b=el.clientHeight;
    if(!w||!b)return;
    if(f!==lastFold){
      curve=orbit.map(q=>g.carry(q)[4]);lastFold=f;
    }
    const x=t=>32+(w-45)*t/360,y=h=>b/2-(b/2-12)*h;
    ctx.clearRect(0,0,w,b);
    ctx.textBaseline='middle';ctx.textAlign='right';ctx.font='500 10px ui-monospace,monospace';
    for(const height of [-1,0,1]){
      const v=y(height);
      ctx.fillStyle='#566f74';ctx.fillText(height>0?'+1':height<0?'−1':'0',23,v);
      p.line([[x(0),v],[x(360),v]],height?'#dce4dd':'#bdcfc6',1);
    }
    const pts=curve.map((h,i)=>[x(i*2),y(h)]);
    for(const [start,end,fill] of [[0,45,'#33af9130'],[45,135,'#9265dc2b'],[135,180,'#33af9130']]){
      ctx.beginPath();ctx.moveTo(x(2*start),y(0));
      for(const pt of pts.slice(start,end+1))ctx.lineTo(...pt);
      ctx.lineTo(x(2*end),y(0));ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    }
    const row=y(g.height);
    p.line([[x(0),row],[x(360),row]],'#61c7ac42',7);
    p.line([[x(0),row],[x(360),row]],'#137464',1.7);
    p.line(pts,'#92541b',2.25);
    const col=phase>90&&phase<270?'#654aa1':'#196f63';
    p.line([[x(phase),y(1)],[x(phase),y(-1)]],col+'aa',1,[2,3]);
    for(const [t,h,n] of [[90,orbitHeight,'1'],[270,-orbitHeight,'2']]){
      const pin=[x(t),y(h)],label=[x(t),y(h)+(h>0?-16:16)];
      p.disc(pin,3,n==='1'?'#bcf9e6':'#ffb4c9',ink,1.4);
      p.line([pin,label],ink,1.2);p.disc(label,7.4,ink);p.label(label,n,'#fff',10.5);
    }
    if(abs(beadH-g.height)>.07)p.disc([x(phase),row],3,'#137464','#fff',1.1);
    for(const q of crossings)p.disc([x((q.degrees+360)%360),row],4,'#fff1a8',ink,1.6);
    p.bead([x(phase),y(beadH)],6);
  }
  const ring=fn=>Array.from({length:65},(_,i)=>fn(i*PI/32));
  const arrow=$('beadScale').firstElementChild;
  function thumbnails(f,yaw,pitch,film,beadH,phase){
    const w=frames[0].el.clientWidth,b=frames[0].el.clientHeight;
    if(!w||!b)return;
    // Interpolate between the central three buttons. The outer two
    // heights are beyond this orbit, even while the caps are open.
    const step=frames[3].button.offsetLeft-frames[2].button.offsetLeft;
    arrow.style.left='calc(50% + '+(step*beadH/orbitHeight)+'px)';
    // Repaint only when geometry changes or the bead actually meets
    // a section. Match the film's two copies at an open crossing.
    const hit=frames.find(row=>abs(row.h-beadH)<1e-6);
    const key=[f,yaw,pitch,w,b,film,hit?phase:''].join('/');
    if(key===frameKey)return;
    frameKey=key;
    const basis=camera(yaw,pitch),dpr=min(2,max(1.4,devicePixelRatio||1));
    for(const item of frames){
      const {el,ctx,p,h}=item;
      const W=round(w*dpr),H=round(b*dpr);
      if(!item.image||el.width!==W||el.height!==H){
        el.width=W;el.height=H;
        item.image=ctx.createImageData(W,H);
        ctx.lineJoin=ctx.lineCap='round';
      }
      const g=FoldGeometry.shape(f,h);
      const {cut,project}=FoldGeometry.projection(g,basis,true);
      const scale=min((W/2-3)/(1+g.C),(H/2-3)/(1+g.C*abs(basis([1,0,0])[1])));
      const pos=q=>{
        const [x,y,z]=project(q);
        return [W/2+x*scale,H/2-y*scale,z];
      };
      FoldGeometry.shade(item.image,g,0,cut,scale,W/2,H/2);
      if(film)GapCues.tint(item.image,0);
      ctx.putImageData(item.image,0,0);
      const r=g.radius;
      for(const side of f===1?[1]:[-1,1]){
        const color=f===1?'#ffe2a5':film&&side>0?'#ff8058':colors[(side+1)/2];
        for(const k of [-.6,.6])p.line(ring(t=>pos(g.circle(side,t,k*r))),color+'76',.75*dpr);
        for(let i=0;i<4;i++){
          const a=PI*i/4;
          p.line(ring(t=>pos(g.lift(side,r*cos(t)*cos(a),r*cos(t)*sin(a),r*sin(t)))),color+'7a',.65*dpr);
        }
        p.line(ring(t=>pos(g.circle(side,t))),color,1.2*dpr);
      }
      if(item===hit){
        const bead=FoldGeometry.orbit(phase,true,undefined,true);
        const sides=f<1&&abs(h)===orbitHeight?[-1,1]:[bead.side];
        for(const side of sides)p.disc(pos(g.carry({...bead,side})),min(4.5,w*.05)*dpr,'#ffd037',ink,dpr);
      }
    }
  }
  function draw(el,ctx,p,g,phase,beadH,f,yaw,pitch,mode,off,crossings,film){
    graph(el,ctx,p,g,phase,beadH,f,crossings);
    thumbnails(f,yaw,pitch,film,beadH,phase);
    for(const {h,button} of frames)button.setAttribute('aria-pressed',mode==='holdLevel'&&abs(h-g.height)<1e-6);
    const h=number(g.height),at1=abs(phase-90)<.00001,at2=abs(phase-270)<.00001;
    $('level').value=g.height;
    text('levelRead','h = '+h);
    text('levelTag','Slice '+h+'   ·   Bead '+number(beadH));
    text('levelHint',mode==='ride'?'The green line follows the bead. Hold the slice to see the bead leave it.':
      mode==='sweepLevel'?'The green line sweeps between the poles. A hollow bead is outside the slice.':
      abs(g.height)>orbitHeight?'This slice is beyond the bead’s reach. Its height ranges from −0.72 to +0.72.':
      crossings.length?'The rings mark where the path meets this slice. Watch them flash as the bead passes.':
      'The green line marks the held slice. The gold dot keeps moving through other heights.');
    let caption;
    if(!g.radius)caption=f===1?'At this pole the whole slice is one point.':'Each 4-ball ends in a point here. The two points meet at full closure.';
    else if(off)caption='The hollow bead is '+(beadH>g.height?'above':'below')+' this slice. Choose Follow to bring the slice to it.';
    else if((at1||at2)&&f!==1)caption='Two copies of the same crossing. Drag Fold until the two gold dots meet.';
    else if(f===1)caption='One continuous path. The changing size shows the bead moving through different heights.';
    else if(abs(phase-90)<20||abs(phase-270)<20)caption='Crossing '+(phase<180?'1 at +0.72':'2 at −0.72')+'. The two copies of this point meet when the fold closes.';
    else caption=$('fourRoute').checked?'The solid bead is in this slice. The dotted trail shows its path through other heights.':
      'Each colored disk is a cut through the middle of a solid ball.';
    text('foldCaption',caption);
  }
  return {draw};
})();
