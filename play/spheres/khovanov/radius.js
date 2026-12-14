'use strict';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
let slicing=false,whole=false,running=true,previous=0;
let phase=1.74,stereoScale=1,seam=[],stateLabel='';
const phases=[phase,1.18];
let r=0,w=0,curves=[];
const period=14;

// Screen-space ray intersections for a unit reference sphere, the moving
// surface and a plane through the center. All inputs use the same scale.
const frag=`
varying vec2 p;
uniform float radius,side,activeShell;
uniform bool cut,grid,slice,stereo;
uniform vec3 normalCut,rayDir,axisX,axisY,axisZ;
float line(float distance,float width){
  return 1.-smoothstep(width-.55,width+.55,abs(distance));
}
float wire(float x){
  float d=abs(fract(x+.5)-.5);
  return line(d/max(fwidth(x),.00001),.55);
}
float lattice(vec3 q){
  vec3 m=vec3(dot(q,axisX),dot(q,axisY),dot(q,axisZ));
  float longitude=atan(m.x,m.z)*8./3.14159265;
  // Differentiate a periodic function so atan's branch cut leaves no seam.
  float meridian=sin(longitude*3.14159265);
  float longitudes=line(meridian/max(.0001,fwidth(meridian)),.55)*smoothstep(.07,.24,length(m.xz));
  return max(wire(m.y*5.),longitudes);
}
void main(){
  float rho=length(p),px=fwidth(p.x);
  float theta=atan(p.y,p.x);
  vec3 ink=vec3(.09,.22,.22);
  vec3 paper=vec3(.98,.976,.96);
  vec3 col=paper;
  if(stereo){
    // The north pole is at infinity in this chart.
    if(slice){
      float d=(rho-radius)/px;
      vec3 n=vec3(p,sqrt(max(0.,radius*radius-rho*rho)))/max(radius,.001);
      float mesh=lattice(n)*smoothstep(.08,.32,radius);
      vec3 tint=side>0.?vec3(.92,.41,.16):vec3(.06,.49,.7);
      float fill=.16+.22*max(0.,dot(n,normalize(vec3(-.5,.6,.63))));
      if(grid)fill+=.18*mesh;
      float a=max(fill*clamp(.5-d,0.,1.),.88*line(d,1.1));
      col=mix(paper,tint,a*(1.-smoothstep(1.12,1.51,radius)));
    }
    gl_FragColor=vec4(col,1.);
    return;
  }
  float ref=line((rho-1.)/px,.73)*smoothstep(-.4,.05,cos(theta*96.));
  col=mix(col,vec3(.60,.67,.64),.68*ref);
  bool solid=side==0.;
  float R=solid||!slice?radius:1.;
  float Z=sqrt(max(0.,R*R-rho*rho));
  vec3 N=vec3(p,Z)/max(R,.0001);
  float light=clamp(.52+.48*dot(N,normalize(vec3(-.55,.72,.55))),0.,1.);
  float gridLines=lattice(N)*smoothstep(.065,.24,R);
  float rim=line((rho-R)/px,.9);
  vec3 tint=side>0.?vec3(.93,.35,.085):vec3(.015,.42,.69);
  vec3 paint;
  float mask=clamp(.5+(R-rho)/px,0.,1.);
  if(solid){
    vec3 outside=mix(vec3(.04,.36,.38),vec3(.52,.90,.82),light);
    outside+=.14*pow(light,9.);
    if(grid)outside=mix(outside,ink,.40*gridLines);
    float nz=normalCut.z;
    float gap=-dot(normalCut.xy,p);
    float depth=gap/((nz<0.?-1.:1.)*max(abs(nz),.0001));
    vec3 q=vec3(p,depth);
    float rad=length(q);
    float rate=max(fwidth(rad),px);
    float end=gap+abs(nz)*Z;
    float near=Z*nz-gap;
    float keep=clamp(.5+end/max(fwidth(end),px),0.,1.);
    float face=nz>0.?clamp(.5+near/max(fwidth(near),px),0.,1.):0.;
    // The cut uses fixed 0.1-unit intervals, independent of the current r.
    float s=clamp(rad,0.,1.);
    vec3 cap=mix(vec3(.975,.975,.78),vec3(.10,.69,.65),sqrt(s));
    cap+=.028*sin(62.83185*s);
    float ring=line(abs(fract(rad*10.+.5)-.5)*.1/rate,.8);
    cap=mix(cap,vec3(.96,1.,.98),.72*ring*(1.-smoothstep(.016,.05,rate)));
    float edge=line((rad-R)/rate,1.35);
    cap=mix(cap,ink,.84*edge);
    float a=clamp(dot(p,rayDir.xy)/max(.00001,dot(rayDir.xy,rayDir.xy)),0.,R);
    float arrow=length(p-a*rayDir.xy)/px;
    float dots=min(rho,length(p-R*rayDir.xy))/px;
    cap=mix(cap,ink,max(line(arrow,1.05),line(dots,4.3)));
    cap=mix(cap,vec3(1.),line(dots,2.4));
    paint=cut?mix(outside,cap,face):outside;
    if(cut && slice){
      // Keep the removed boundary faintly visible under the slice markers.
      vec3 guide=mix(paper,vec3(.40,.82,.77),.22);
      if(grid)guide=mix(guide,ink,.20*gridLines);
      paint=mix(guide,paint,keep);
    }else if(cut)mask*=keep;
    paint=mix(paint,ink,(cut&&slice?.34+.31*keep:.65)*rim);
  }else{
    float strength=slice?.19:.56;
    vec3 shell=mix(tint*.60,min(vec3(1.),tint+.47),light);
    paint=mix(paper,shell,strength);
    if(grid)paint=mix(paint,tint*.48,(slice?.13:.27)*gridLines);
    paint=mix(paint,tint,.84*rim);
    float h=sqrt(max(0.,radius*radius-rho*rho));
    vec3 M=vec3(p,h)/max(radius,.00001);
    float net=lattice(M)*smoothstep(.06,.3,radius);
    if(slice && activeShell>.5){
      float glow=pow(max(0.,dot(M,normalize(vec3(-.43,.51,.76)))),4.);
      vec3 leaf=mix(tint*.85,vec3(1.),.22+.42*glow);
      if(grid)leaf=mix(leaf,vec3(1.),net*.72);
      float b=(rho-radius)/px;
      paint=mix(paint,leaf,clamp(.5-b,0.,1.));
      paint=mix(paint,tint*.43,line(b,1.8));
      paint=mix(paint,vec3(1.),line(b,.66));
    }
  }
  col=mix(col,paint,mask);
  if(radius<.025&&(solid||!slice||activeShell>.5))
    col=mix(col,solid?ink:tint,line(rho/px,3.));
  gl_FragColor=vec4(col,1.);
}`;

class Ball extends View{
  constructor(id,sign){
    super(id,false);
    this.sign=sign;
    this.groups=[new THREE.Group()];
    this.root.add(this.groups[0]);
    const u=this.u={};
    for(const [k,value] of Object.entries({radius:1,side:sign,activeShell:0,cut:true,grid:true,slice:false,stereo:false,
      normalCut:V(),rayDir:V(),axisX:V(),axisY:V(),axisZ:V()}))u[k]={value};
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],3));
    const screen=new THREE.Mesh(geo,new THREE.ShaderMaterial({
      uniforms:u,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 p;void main(){p=position.xy*1.56;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
      fragmentShader:frag
    }));
    screen.renderOrder=-10;this.root.add(screen);
    this.paths=new THREE.Group();
    this.ghost=new THREE.Group();
    this.joins=new THREE.Group();
    this.beads=new THREE.Group();
    this.groups[0].add(this.paths,this.ghost,this.joins,this.beads);
    this.onDrag=()=>$('spin').checked=false;
    this.resize();
  }
  paint(){
    if(!this.u)return;
    const u=this.u;
    u.normalCut.value.set(.62,.26,.74).normalize().applyQuaternion(this.q);
    u.rayDir.value.set(.74,0,-.62).normalize().applyQuaternion(this.q);
    u.axisX.value.set(1,0,0).applyQuaternion(this.q);
    u.axisY.value.set(0,1,0).applyQuaternion(this.q);
    u.axisZ.value.set(0,0,1).applyQuaternion(this.q);
    super.paint();
  }
  setKnot(){
    dispose(this.paths);
    dispose(this.ghost);
    for(const curve of curves){
      if(whole){
        const points=curve.samples.map(p=>RadiusModel.project(p,stereoScale));
        tube(this.paths,points,true,.032,curve.color,true);
        continue;
      }
      for(const {points,sign,closed} of RadiusModel.split(curve)){
        if(sign===this.sign)tube(this.paths,points,closed,.028,curve.color);
        else tube(this.ghost,points,closed,.017,'#748885');
      }
    }
    // Draw the other chart as a faint guide behind the real strands.
    this.ghost.children.forEach(mesh=>{
      mesh.material.transparent=true;
      mesh.material.opacity=.49;
      mesh.material.depthWrite=false;
    });
  }
  markers(group,points,gold,scale=1){
    while(group.children.length<points.length){
      const bead=new THREE.Group();
      const sizes=gold?[.053,.037]:[.041,.026];
      const fill=gold?'1.,.86,.19':'1.,1.,.98';
      sizes.forEach((size,i)=>{
        const mesh=new THREE.Mesh(new THREE.SphereGeometry(size,18,12),new THREE.ShaderMaterial({
          depthWrite:false,depthTest:false,transparent:true,
          vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:'void main(){gl_FragColor=vec4('+(i?fill:'.1,.18,.17')+',1.);}'
        }));
        mesh.renderOrder=(gold?5:3)+i;
        bead.add(mesh);
      });
      group.add(bead);
    }
    group.scale.setScalar(scale);
    group.children.forEach((b,i)=>{
      b.visible=i<points.length;
      if(b.visible)b.position.copy(points[i]);
    });
  }
  frame(hits){
    const u=this.u,stereo=whole&&this.sign!==0;
    const active=this.sign*w>=0;
    u.stereo.value=stereo;
    u.radius.value=stereo?Math.min(2,stereoScale*RadiusModel.stereoRadius(w)):r;
    u.side.value=stereo&&w<0?-1:this.sign;
    u.slice.value=slicing;
    u.activeShell.value=active?1:0;
    u.grid.value=$('grid').checked;u.cut.value=$('cut').checked;
    const scale=slicing?1:r;
    const visible=$('showLink').checked&&scale>.002;
    this.paths.visible=visible;
    this.ghost.visible=visible&&!whole&&$('ghost').checked;
    this.paths.scale.setScalar(scale);
    this.ghost.scale.setScalar(scale);
    if(this.sign)this.markers(this.joins,visible&&!whole?seam:[],false,scale);
    const marks=stereo?hits.map(xyz=>RadiusModel.project({xyz,w},stereoScale)):active?hits:[];
    this.markers(this.beads,marks,true);
    this.paint();
  }
}
const solid=new Ball('solid',0),positive=new Ball('positive',1),negative=new Ball('negative',-1);
const all=[solid,positive,negative];
for(const ball of all){
  const turn=ball.turn.bind(ball);
  ball.turn=(a,b)=>{
    turn(a,b);
    for(const other of all)if(other!==ball){other.q.copy(ball.q);other.paint()}
  };
}
function reset(){
  for(const b of all){b.q.setFromEuler(new THREE.Euler(.30,.14,-.16));b.paint()}
  $('spin').checked=false;
}
for(const [key,value] of Object.entries(links))$('link').add(new Option(value.name,key));
if(Object.hasOwn(links,query.get('link')))$('link').value=query.get('link');
function changeLink(){
  const source=links[$('link').value];
  const mirrored=query.get('mirror')==='1';
  const link=mirrored?{...source,word:source.word.map(n=>-n)}:source;
  const bits=query.get('bits');
  const input=query.get('link')===$('link').value&&bits!==null&&bits.length===link.word.length&&/^[01]*$/.test(bits)?bits:null;
  const s=resolve(link,input);
  curves=s.loops.map((loop,i)=>RadiusModel.curve(sampleLoop(link,loop,160),
    input===null?(i?'#00696e':'#aa2d1a'):palette[i%palette.length]));
  seam=intersections(0);
  stereoScale=.94/RadiusModel.stereoRadius(Math.max(...curves.map(c=>c.max)));
  $('bands').replaceChildren(...curves.map(({min,max})=>{
    const span=document.createElement('span');
    span.style.left=50*(min+1)+'%';
    span.style.width=50*(max-min)+'%';
    return span;
  }));
  $('return').href='index.html?link='+$('link').value+(mirrored?'&mirror=1':'')+(input!==null?'&bits='+input:'');
  stateLabel=(mirrored?' · Mirror':'')+(input!==null?' · State '+(input||'∅'):'');
  setProjection(whole);
}
function intersections(w){return RadiusModel.section(curves,w)}
function setProjection(value){
  whole=value;
  $('negativePanel').hidden=whole;
  $('positiveLabel').hidden=whole;
  $('wholeLabel').hidden=!whole;
  $('positive').setAttribute('aria-label',whole?'Stereographic projection of the link':'Positive hemisphere');
  document.querySelector('.twins').classList.toggle('whole',whole);
  $('whole').setAttribute('aria-pressed',whole);
  $('halves').setAttribute('aria-pressed',!whole);
  positive.setKnot();
  if(!whole)negative.setKnot();
  positive.resize();negative.resize();
  describe();
  draw();
}
function describe(){
  const show=$('showLink').checked;
  $('link').disabled=!show;
  $('whole').disabled=!show;
  $('ghostLabel').hidden=whole||!show;
  $('rangeKey').hidden=$('bands').hidden=!slicing||!show;
  $('equator').hidden=!slicing;
  $('sphereTitle').textContent=(slicing?'Slice at w':'Radius r')+stateLabel;
  $('ballTitle').textContent=slicing?'Ball bounded by slice':'Growing ball';
  $('ballFormula').textContent=slicing?'r = √(1 − w²)':'x² + y² + z² ≤ r²';
  $('ballText').textContent=slicing?'The boundary of this ball is the 2-sphere at height w. It grows from a point to the equator, then shrinks to a point at the other pole.':'The 3-ball fills with nested 2-spheres as the radius grows. Rings on the cut face are 0.1 units apart.';
  $('ballText').textContent+=' Drag any view to rotate them together.';
  $('sphereFormula').textContent='x² + y² + z² + w² = '+(slicing?'1':'r²');
  const halves='The two balls share their boundary at w = 0. '+(slicing?'The slice changes halves there.':'Dashed outlines mark radius 1.');
  const stereo='Stereographic projection keeps each loop intact. '+(slicing?'The slice expands beyond the frame as w approaches +1.':'The link scales with the radius.');
  $('sphereText').textContent=(whole?stereo:halves)+(slicing&&show?' Gold dots mark where the slice meets the link. A slight rotation in 4D keeps circular strands from lying in a single slice.':'');
}
function draw(){
  // Sweep almost uniformly with a short ease near each pole. This keeps
  // dr/dt finite there without spending most of the movie outside the knot.
  const t=1-2*Math.abs(phase/PI-1);
  w=slicing?Math.sign(t)*(Math.abs(t)<.8?Math.abs(t)/.9:1-(1-Math.abs(t))**2/.36):0;
  if(Math.abs(w)<1e-12)w=0;
  r=slicing?Math.sqrt(Math.max(0,1-w*w)):Math.abs(Math.sin(phase/2));
  const x=slicing?w:r;
  $('scrub').value=x;
  $('scrub').style.setProperty('--fill',100*(slicing?(x+1)/2:x)+'%');
  $('radius').textContent=r.toFixed(3);
  $('w').textContent=(w<0?'−':'+')+Math.abs(w).toFixed(3);
  const marked=slicing&&$('showLink').checked;
  const hits=marked?intersections(w):[];
  solid.frame(hits);positive.frame(hits);if(!whole)negative.frame(hits);
  $('positiveLabel').classList.toggle('active',slicing&&w>=0);
  $('negativePanel').querySelector('.caption').classList.toggle('active',slicing&&w<=0);
  $('seamKey').hidden=whole||!$('showLink').checked||!seam.length;
  const atSeam=slicing&&w===0;
  if($('seamKey').classList.contains('gold')!==atSeam){
    $('seamKey').classList.toggle('gold',atSeam);
    $('seamKey').textContent=atSeam?'Gold dots join the two halves':'White dots join the two halves';
  }
  $('readout').classList.toggle('marked',marked);
  const count=marked?hits.length+' intersection'+(hits.length===1?'':'s'):'';
  if($('readout').textContent!==count)$('readout').textContent=count;
  $('volume').textContent=(100*r**3).toFixed(1)+'% of unit volume';
}
function setMode(slice){
  phases[+slicing]=phase;
  slicing=slice;phase=phases[+slice];previous=0;
  $('grow').setAttribute('aria-pressed',!slice);$('slice').setAttribute('aria-pressed',slice);
  $('scrub').min=slice?-1:0;$('scrub').setAttribute('aria-label',slice?'Fourth coordinate w':'Radius');
  $('ticks').innerHTML=(slice?['−1','−0.5','0','+0.5','+1']:['0','0.25','0.5','0.75','1']).map(t=>'<span>'+t+'</span>').join('');
  $('height').hidden=!slice;
  describe();draw();
}
function play(enabled){
  running=enabled;previous=0;
  $('playback').querySelector('span').textContent=running?'Pause':'Play';
  $('playback').querySelector('path').setAttribute('d',running?'M5 3h3v14H5zM12 3h3v14H12z':'M5 3L17 10 5 17z');
}
function tick(now){
  const dt=previous?Math.min(.1,(now-previous)/1000):0;previous=now;
  if(running){
    phase=(phase+dt*tau/period*Number($('speed').value))%tau;
    if($('spin').checked){
      const turn=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,dt*.42,0));
      for(const b of all)b.q.premultiply(turn).normalize();
    }
    draw();
  }
  requestAnimationFrame(tick);
}
function seek(v){
  play(false);
  // Invert the easing in draw, preserving the return direction.
  const t=Math.sign(v)*(Math.abs(v)<8/9 ? .9*Math.abs(v) : 1-.6*Math.sqrt(1-Math.abs(v)));
  const forward=slicing?(t+1)*PI/2:2*Math.asin(v);
  phase=phase>PI?tau-forward:forward;
  draw();
}
$('playback').onclick=()=>play(!running);
$('scrub').onpointerdown=()=>play(false);
$('scrub').oninput=e=>seek(+e.target.value);
$('equator').onclick=()=>seek(0);
$('grow').onclick=()=>setMode(false);
$('slice').onclick=()=>setMode(true);
$('halves').onclick=()=>{if(whole)setProjection(false)};
$('whole').onclick=()=>{if(!whole)setProjection(true)};
$('reset').onclick=reset;
$('showLink').onchange=()=>{
  if(whole&&!$('showLink').checked)setProjection(false);
  else {describe();draw()}
};
$('link').onchange=changeLink;
$('ghost').onchange=$('cut').onchange=$('grid').onchange=draw;
document.addEventListener('visibilitychange',()=>previous=0);
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&!e.target.closest('input:not([type=range]),select,button,a')){
    e.preventDefault();play(!running);
  }
});
reset();changeLink();setMode(query.get('mode')==='slice');play(true);requestAnimationFrame(tick);
