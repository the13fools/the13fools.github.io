'use strict';
const $=id=>document.getElementById(id);
const signed=x=>(x<-.0005?'−':'+')+Math.abs(x).toFixed(3);
const pressed=(el,on)=>el.setAttribute('aria-pressed',on);
let frame=section(-.43,.55),phase=Math.asin(frame.v),running=true,previous=0,tab='round';
let massMode='solid',cutFlip=false;
const mode=()=>$('mode').value;
const orbitKey=()=>$('orbit').value;
const cutBase=V(.66,.23,.715).normalize();

// Ray cast the projected 3-ball and its central cut. The selected 2-sphere
// is drawn over the cut so its whole silhouette remains visible.
const shader=`
varying vec2 p;
uniform float R,r,side,cutSign;
uniform bool cut,grid,mass,layers,leaf;
uniform vec3 ax,ay,az,cutBase;
float band(float d,float width){return 1.-smoothstep(width-.55,width+.55,abs(d));}
float line(float x){return band(abs(fract(x+.5)-.5)/max(fwidth(x),.00001),.55);}
float mesh(vec3 n){
 vec3 m=vec3(dot(n,ax),dot(n,ay),dot(n,az));
 // Differentiate a periodic function so atan's branch cut leaves no seam.
 float mer=sin(atan(m.x,m.z)*8.);
 float lons=band(mer/max(.0001,fwidth(mer)),.55)*smoothstep(.08,.24,length(m.xz));
 return max(line(5.*m.y),lons);
}
void main(){
 float d=length(p),px=fwidth(p.x),q=(R-d)/px;
 vec3 dark=vec3(.08,.17,.18),paper=vec3(.98,.976,.96);
 vec3 tint=side>0.?vec3(.97,.32,.08):vec3(.005,.46,.69);
 float dashed=smoothstep(-.4,.05,cos(atan(p.y,p.x)*84.));
 vec3 c=mix(paper,vec3(.62,.69,.65),.68*band((d-1.)/px,.68)*dashed);
 c=mix(c,tint,.48*band(q,.75)*dashed);
 float z=sqrt(max(0.,R*R-d*d));
 vec3 n=vec3(p,z)/max(.000001,R);
 vec3 sun=normalize(vec3(-.46,.74,.62));
 float light=.5+.5*dot(n,sun);
 vec3 coat=mix(tint*.42,mix(tint,vec3(1.),.74),light);
 if(grid)coat=mix(coat,dark,mesh(n)*.32);
 vec3 N=cutSign*(cutBase.x*ax+cutBase.y*ay+cutBase.z*az);
 float gap=-dot(p,N.xy),h=gap/((N.z<0.?-1.:1.)*max(.0001,abs(N.z)));
 float end=gap+abs(N.z)*z,near=z*N.z-gap;
 float visible=cut?clamp(.5+end/max(fwidth(end),px),0.,1.):1.;
 float face=cut&&N.z>0.?clamp(.5+near/max(fwidth(near),px),0.,1.):0.;
 float s=length(vec3(p,h)),ds=max(px,fwidth(s));
 float height=sqrt(max(0.,R*R-s*s));
 vec3 cap=mix(mix(tint,vec3(1.),.68),tint*.62,height/max(R,.00001));
 cap=mix(cap,vec3(1.),.49*line(height*10.));
 cap=mix(cap,dark,.74*band((s-R)/ds,1.15));
 if(leaf){
   float k=(s-r)/ds;
   cap=mix(cap,dark,band(k,2.1));
   cap=mix(cap,vec3(1.),band(k,1.));
 }
 if(mass){
   vec3 body=coat;
   if(layers){
     body=mix(paper,coat,.24);
     for(int i=0;i<12;i++){
       float idx=i<6?float(6-i):float(i-5);
       float rr=R*idx/6.;
       float hh=sqrt(max(0.,rr*rr-d*d));
       float zz=i<6?-hh:hh;
       float keep=cut?step(zz*N.z,gap+.00001):1.;
       float mask=clamp(.5+(rr-d)/px,0.,1.);
       float edge=band((rr-d)/px,.85);
       float wNorm=sqrt(max(0.,1.-(idx/6.)*(idx/6.)));
       vec3 shade=mix(mix(tint,vec3(1.),.58),tint*.55,wNorm);
       float alpha=.11+.20*pow(1.-hh/max(rr,.0001),3.);
       body=mix(body,shade,keep*mask*alpha);
       body=mix(body,dark,.26*keep*edge);
     }
     if(grid)body=mix(body,dark,.18*mesh(n)*(cut?step(z*N.z,gap+.00001):1.));
   }
   body=mix(body,cap,face*(layers?.55:1.));
   c=mix(c,body,visible*clamp(q+.5,0.,1.));
 }
 float f=(r-d)/px;
 vec3 m=vec3(p,sqrt(max(0.,r*r-d*d)))/max(.000001,r);
 float wire=mesh(m)*smoothstep(.03,.25,r);
 if(leaf&&r>.0001){
   float l=clamp(.5+.5*dot(m,sun),0.,1.);
   vec3 ball=mix(tint*.46,min(vec3(1.),tint+.28),l);
   vec3 inside=mass?mix(c,ball,.40):ball;
   inside+=pow(l,13.)*.2;
   if(grid)inside=mix(inside,vec3(1.),.76*wire);
   c=mix(c,inside,clamp(.5+f,0.,1.));
   c=mix(c,dark,band(f,1.9));c=mix(c,vec3(1.),band(f,.95));
 }
 if((leaf&&r<.016)||R<.016)c=mix(c,dark,band(d/px,3.4));
 gl_FragColor=vec4(c,1.);
}`;

class Half extends View{
  constructor(id,sign){
    super(id,false);this.sign=sign;
    this.trace=document.createElement('canvas');
    this.trace.className='trace';
    this.trace.setAttribute('aria-hidden','true');
    this.el.append(this.trace);
    this.tctx=this.trace.getContext('2d');
    const u=this.u={};
    for(const [key,value] of Object.entries({R:1,r:1,side:sign,cutSign:1,cut:true,grid:true,mass:true,layers:false,leaf:true,
      ax:V(),ay:V(),az:V(),cutBase:cutBase.clone()}))u[key]={value};
    const plane=new THREE.BufferGeometry();
    plane.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],3));
    this.root.add(new THREE.Mesh(plane,new THREE.ShaderMaterial({uniforms:u,
      vertexShader:'varying vec2 p;void main(){p=position.xy*1.1;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}',
      fragmentShader:shader})));
    this.groups=[];this.onDrag=()=>$('spin').checked=false;
    this.resize();
  }
  turn(a,b){
    super.turn(a,b);
    const other=this===pos?neg:pos;
    other.q.copy(this.q);other.paint();
  }
  drawOrbit(){
    const c=this.tctx,cw=this.el.clientWidth,ch=this.el.clientHeight;
    if(!c||!cw||!ch)return;
    const dpr=Math.min(2,devicePixelRatio||1);
    const bw=Math.round(cw*dpr),bh=Math.round(ch*dpr);
    if(this.trace.width!==bw||this.trace.height!==bh){this.trace.width=bw;this.trace.height=bh}
    c.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,cw,ch);
    if(mode()!=='orbit')return;

    const scale=ch/(2*this.camera.top),cx=cw/2,cy=ch/2;
    const toPx=v=>[cx+v.x*scale,cy-v.y*scale];
    const preset=orbits[orbitKey()],A=preset.A,B=preset.B;
    const a3=V(A[0],A[1],A[2]).applyQuaternion(this.q);
    const b3=V(B[0],B[1],B[2]).applyQuaternion(this.q);
    const cutOn=$('cut').checked&&massMode!=='off';
    const N=cutBase.clone().multiplyScalar(cutFlip?-1:1).applyQuaternion(this.q);
    const inRemoved=v=>cutOn&&v.dot(N)>1e-7;
    const onSeam=Math.hypot(A[3],B[3])<1e-9;

    const splitSpan=(from,to)=>{
      const cuts=[from,to];
      const addRoots=(pA,pB)=>{
        const amp=Math.hypot(pA,pB);
        if(amp<1e-12)return;
        const base=Math.atan2(pB,pA),off=Math.PI/2;
        for(const root of [base-off,base+off]){
          const t=root+tau*Math.ceil((from-root)/tau);
          if(t>from+1e-9&&t<to-1e-9)cuts.push(t);
        }
      };
      if(!onSeam)addRoots(A[3],B[3]);
      if(cutOn)addRoots(a3.dot(N),b3.dot(N));
      cuts.sort((x,y)=>x-y);
      return cuts;
    };

    const drawSpan=(from,to,trail)=>{
      const cuts=splitSpan(from,to);
      c.save();c.lineCap='round';c.lineJoin='round';
      for(let j=1;j<cuts.length;j++){
        const t0=cuts[j-1],t1=cuts[j],tm=(t0+t1)/2;
        if(t1-t0<1e-9)continue;
        if(!onSeam&&(A[3]*Math.cos(tm)+B[3]*Math.sin(tm))*this.sign<-1e-9)continue;
        const midV=a3.clone().multiplyScalar(Math.cos(tm)).addScaledVector(b3,Math.sin(tm));
        const hidden=inRemoved(midV);
        const steps=Math.max(4,Math.ceil((t1-t0)*40));
        let x0,y0,x,y;
        c.beginPath();
        for(let k=0;k<=steps;k++){
          const t=t0+(t1-t0)*k/steps,co=Math.cos(t),si=Math.sin(t);
          x=cx+(a3.x*co+b3.x*si)*scale;
          y=cy-(a3.y*co+b3.y*si)*scale;
          if(k===0){x0=x;y0=y;c.moveTo(x,y)}else c.lineTo(x,y);
        }
        c.globalAlpha=hidden?.42:1;
        c.setLineDash(hidden&&!trail?[3,4]:[]);
        if(trail){
          const grad=(hex,alpha)=>{
            const f=t=>hex+Math.round(alpha*(t-from)/(to-from)).toString(16).padStart(2,'0');
            if(Math.hypot(x-x0,y-y0)<1)return f(t1);
            const g=c.createLinearGradient(x0,y0,x,y);
            g.addColorStop(0,f(t0));g.addColorStop(1,f(t1));return g;
          };
          c.strokeStyle=grad('#162121',225);c.lineWidth=4.6;c.stroke();
          c.strokeStyle=grad('#ffca28',245);c.lineWidth=2.6;c.stroke();
        }else{
          c.strokeStyle='#192826a8';c.lineWidth=2.5;c.stroke();
          c.strokeStyle='#f5c438e0';c.lineWidth=1.3;c.stroke();
        }
      }
      c.restore();
    };

    drawSpan(0,tau,false);
    drawSpan(phase-1.25,phase,true);

    // Mark the exact w = 0 seam crossings where the orbit transfers between balls.
    if(!onSeam){
      const base=Math.atan2(B[3],A[3]);
      for(const root of [base-Math.PI/2,base+Math.PI/2]){
        const v=a3.clone().multiplyScalar(Math.cos(root)).addScaledVector(b3,Math.sin(root));
        const [sx,sy]=toPx(v);
        c.save();
        if(inRemoved(v))c.globalAlpha=.55;
        c.beginPath();c.arc(sx,sy,4.2,0,tau);
        c.fillStyle='#ffffff';c.fill();
        c.strokeStyle='#182a29';c.lineWidth=1.7;c.stroke();
        c.restore();
      }
    }

    // Draw the live gold particle in whichever ball holds w (both on the seam).
    if(frame.xyz&&(onSeam||this.sign*frame.w>=-1e-9)){
      const pv=V(...frame.xyz).applyQuaternion(this.q);
      const [px,py]=toPx(pv);
      const hidden=inRemoved(pv);
      c.save();
      if(hidden)c.globalAlpha=.78;
      c.beginPath();c.arc(px,py,6.6,0,tau);
      if(hidden){
        c.strokeStyle='#152121';c.lineWidth=4.8;c.stroke();
        c.strokeStyle='#ffcf2f';c.lineWidth=2.6;c.stroke();
      }else{
        c.fillStyle='#ffcf2f';c.fill();
        c.strokeStyle='#152121';c.lineWidth=2;c.stroke();
        c.beginPath();c.arc(px,py,8.2,0,tau);
        c.strokeStyle='#ffffffd8';c.lineWidth=1.5;c.stroke();
      }
      c.restore();
    }
  }
  paint(){
    if(!this.u)return;
    const u=this.u;
    u.R.value=frame.R;u.r.value=frame.r;
    u.mass.value=massMode!=='off';
    u.layers.value=massMode==='layers';
    u.cut.value=$('cut').checked;
    u.cutSign.value=cutFlip?-1:1;
    u.grid.value=$('grid').checked;
    u.leaf.value=$('leaf').checked&&this.sign*frame.w>=0;
    u.ax.value.set(1,0,0).applyQuaternion(this.q);
    u.ay.value.set(0,1,0).applyQuaternion(this.q);
    u.az.value.set(0,0,1).applyQuaternion(this.q);
    super.paint();
    this.drawOrbit();
  }
}

for(const [key,preset] of Object.entries(orbits))$('orbit').add(new Option(preset.name,key));
const pos=new Half('positive',1),neg=new Half('negative',-1);
const map=$('map'),g=map.getContext('2d');
function bounds(){
  const x=map.clientWidth/2,y=map.clientHeight/2;
  return {x,y,d:Math.min(x,y)*.83};
}
function plot(){
  const {x,y,d}=bounds(),scale=Math.min(2,devicePixelRatio||1);
  if(!x||!y)return;
  if(map.width!==Math.round(2*x*scale)||map.height!==Math.round(2*y*scale)){
    map.width=Math.round(2*x*scale);map.height=Math.round(2*y*scale);
  }
  g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,2*x,2*y);
  const circle=(a,b,r,fill,stroke,width=1)=>{
    g.beginPath();g.arc(a,b,r,0,tau);g.lineWidth=width;
    if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.stroke()}
  };
  const line=(a,b,c,e,color,width=1)=>{
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(a,b);g.lineTo(c,e);g.stroke()
  };
  const bg=g.createLinearGradient(0,y-d,0,y+d);
  bg.addColorStop(0,'#ffb379');bg.addColorStop(.49,'#fff2dd');bg.addColorStop(.51,'#e6f6ef');bg.addColorStop(1,'#81c7e3');
  circle(x,y,d,bg,'#718c88',1.3);
  for(let i=1;i<=9;i++)circle(x,y,Math.sqrt(1-i*i/100)*d,null,'#284e4a30');
  line(x-d,y,x+d,y,'#556f6a');line(x,y-d,x,y+d,'#556f6a');
  for(const k of [-.75,-.5,-.25,.25,.5,.75]){
    line(x+k*d,y-3,x+k*d,y+3,'#556f6a');line(x-3,y+k*d,x+3,y+k*d,'#556f6a');
  }
  g.textAlign='center';g.textBaseline='middle';
  if(d>76){
    g.fillStyle='#4b6864';g.font='11px -apple-system,sans-serif';
    g.fillText('South B⁴',x-d*.82,y-d*.96);g.fillText('North B⁴',x+d*.82,y-d*.96);
    g.font='10px Menlo,monospace';g.fillStyle='#345450b8';
    for(const [rVal,ang] of [[.8,2.42],[.6,2.14]]){
      const rr=Math.sqrt(1-rVal*rVal)*d;
      g.fillText('r='+rVal,x+rr*Math.cos(ang),y+rr*Math.sin(ang));
    }
  }
  g.fillStyle='#263f3e';g.font='italic 16px Georgia';
  for(const [txt,a,b] of [['v',x+d+14,y],['w',x,y-d-14]])g.fillText(txt,a,b);
  g.font='11px Menlo,monospace';g.fillStyle='#556f6a';
  for(const [txt,a,b] of [['−1',x-d-14,y],['−1',x,y+d+13]])g.fillText(txt,a,b);

  if(mode()==='orbit'){
    const preset=orbits[orbitKey()];
    g.save();
    g.beginPath();
    for(let i=0;i<=120;i++){
      const th=tau*i/120,co=Math.cos(th),si=Math.sin(th);
      const px=x+d*(preset.A[4]*co+preset.B[4]*si);
      const py=y-d*(preset.A[3]*co+preset.B[3]*si);
      if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
    }
    g.setLineDash([4,4]);g.strokeStyle='#7a550c';g.lineWidth=1.7;g.stroke();
    g.setLineDash([]);
    g.beginPath();
    for(let i=0;i<=32;i++){
      const th=phase-1.25+1.25*i/32,co=Math.cos(th),si=Math.sin(th);
      const px=x+d*(preset.A[4]*co+preset.B[4]*si);
      const py=y-d*(preset.A[3]*co+preset.B[3]*si);
      if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
    }
    g.strokeStyle='#d68a00';g.lineWidth=2.6;g.stroke();
    g.restore();
  }
  const a=x+d*frame.v,b=y-d*frame.w,h=d*frame.R;
  line(a,y-h,a,y+h,'#25433e',2.1);
  circle(a,y-h,4,'#e65c2b','#fff',1.3);circle(a,y+h,4,'#1683ad','#fff',1.3);
  line(a,y,a,b,'#007b6c',3.5);
  circle(a,b,8,'white','#213734',2);circle(a,b,5.7,frame.xyz?'#ffcf2f':'#00786f');
}

function draw(){
  for(const id of ['v','w','R','r'])$(id).textContent=id==='v'||id==='w'?signed(frame[id]):frame[id].toFixed(3);
  $('time').value=mode()==='orbit'?((phase/tau%1+1)%1):mode()==='outer'?frame.v:frame.t;
  const bar=$('coords5d');
  if(frame.q&&mode()==='orbit'){
    bar.hidden=false;
    bar.textContent='(x, y, z, w, v) = ('+frame.q.map(n=>signed(n)).join(', ')+')   ·   ‖q‖ = 1.000';
  }else{
    bar.hidden=true;
  }
  pos.paint();neg.paint();plot();
}
function motion(){
  if(mode()==='orbit')frame=orbitAt(orbitKey(),phase);
  else if(mode()==='outer')frame=section(Math.sin(phase),frame.t);
  else frame=section(frame.v,Math.sin(phase));
  draw();
}
function pause(stop){
  running=!stop;previous=0;
  $('play').textContent=running?'Ⅱ  Pause':'▶  Play';
}
function updateMode(){
  const orbit=mode()==='orbit',outer=mode()==='outer';
  $('orbit').hidden=!orbit;
  $('time').min=orbit?'0':'-1';
  $('time').setAttribute('aria-label',orbit?'Great-circle phase':outer?'Fifth coordinate v':'Relative height w divided by R');
  $('ticks').innerHTML=(orbit?['0°','90°','180°','270°','360°']:['−1','−0.5',outer?'v = 0':'w/R = 0','+0.5','+1']).map(t=>'<span>'+t+'</span>').join('');
  $('hint').textContent=orbit
    ?'The gold point follows a great circle in ℝ⁵ on S⁴. White dots mark w = 0 transfers between the two 3-balls; faded arcs lie behind the cutaway.'
    :outer?'Drag the height map to set v and w. Playback sweeps v with w/R held fixed. Drag either ball to rotate both.'
    :'Playback holds v fixed and sweeps w through the selected 3-sphere. The leaf changes sides at the shared boundary.';
}
$('mode').onchange=()=>{
  if(mode()==='inner'&&frame.R<1e-8)frame=section(0,frame.t);
  phase=mode()==='orbit'?0:Math.asin(mode()==='outer'?frame.v:frame.t);
  updateMode();motion();pause(false);
};
$('orbit').onchange=()=>{motion()};
function choose(v,t){
  pause(true);
  if(mode()==='orbit'){$('mode').value='outer';updateMode()}
  frame=section(v,t);phase=Math.asin(mode()==='outer'?v:t);draw();
}
function pick(e){
  const box=map.getBoundingClientRect(),{x,y,d}=bounds();
  const v=Math.max(-1,Math.min(1,(e.clientX-box.x-x)/d)),R=Math.sqrt(1-v*v);
  const t=R?Math.max(-1,Math.min(1,(y-e.clientY+box.y)/(d*R))):frame.t;
  choose(v,t);
}
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);pick(e)};
map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))pick(e)};
$('time').oninput=e=>{
  pause(true);phase=mode()==='orbit'?tau*Number(e.target.value):Math.asin(+e.target.value);
  motion();if(phase===tau)$('time').value=1;
};
for(const [key,v] of [['south',-1],['north',1],['equator',0]])$(key).onclick=()=>{
  $('mode').value='outer';updateMode();choose(v,frame.t)
};
$('play').onclick=()=>pause(running);
function home(){
  $('spin').checked=false;cutFlip=false;
  for(const half of [pos,neg])half.q.setFromEuler(new THREE.Euler(.28,.16,-.22));
  draw();
}
$('reset').onclick=home;
function updateCutButtons(){
  const cutActive=massMode!=='off'&&$('cut').checked;
  $('cut').disabled=massMode==='off';
  $('flipCut').disabled=$('faceCut').disabled=!cutActive;
}
for(const k of ['solid','layers','off']){
  $('mass-'+k).onclick=()=>{
    massMode=k;
    for(const id of ['solid','layers','off'])pressed($('mass-'+id),id===k);
    updateCutButtons();draw();
  };
}
$('flipCut').onclick=()=>{cutFlip=!cutFlip;draw()};
$('faceCut').onclick=()=>{
  const n=cutBase.clone().multiplyScalar(cutFlip?-1:1).applyQuaternion(pos.q);
  const turn=new THREE.Quaternion().setFromUnitVectors(n,V(0,0,1));
  pos.q.premultiply(turn).normalize();neg.q.copy(pos.q);draw();
};
for(const key of ['cut','leaf','grid'])$(key).onchange=()=>{updateCutButtons();draw()};
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.target.closest('a,input,select,summary,button,[role="button"]'))return;
  if(tab==='round'&&e.code==='Space'&&!e.repeat){e.preventDefault();pause(running)}
  else if(tab==='assembly'){
    if(e.code==='Space'&&!e.repeat){e.preventDefault();$('playCircuit').click()}
    else if(e.key==='ArrowRight'){e.preventDefault();if(!$('next').disabled)$('next').click()}
    else if(e.key==='ArrowLeft'){e.preventDefault();if(!$('prev').disabled)$('prev').click()}
  }else if(tab==='detector'){
    if(e.code==='Space'&&!e.repeat){e.preventDefault();$('cycle').click()}
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      const el=$('copies'),next=Math.max(0,Math.min(5,Number(el.value)+(e.key==='ArrowRight'?1:-1)));
      if(next!==Number(el.value)){el.value=next;el.oninput()}
    }
  }else if(tab==='compare'&&e.code==='Space'&&!e.repeat){
    e.preventDefault();$('cmpPlay').click();
  }
});
function tick(now){
  const dt=previous?Math.min(.1,(now-previous)/1000):0;previous=now;
  if(tab==='round'){
    if($('spin').checked){
      pos.q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,dt*.45,0))).normalize();neg.q.copy(pos.q);
    }
    if(running){phase+=dt*tau/20*Number($('speed').value);motion()}
    else if($('spin').checked)draw();
  }else if(tab==='assembly'){
    moveMarkers(now);
  }else if(tab==='detector'){
    movePairMarkers(now);
  }else if(tab==='knots'){
    spinKnots(dt);
  }else if(tab==='compare'){
    animateCompare(dt,now);
  }
  requestAnimationFrame(tick);
}
new ResizeObserver(plot).observe(map);
updateMode();updateCutButtons();pause(false);home();requestAnimationFrame(tick);
