'use strict';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
let slicing=false,phase=.89,running=true,previous=0;
let r=0,w=0,curves=[];
const period=14;

// Screen-space ray intersections for a unit reference sphere, the moving
// surface and a plane through the center. All inputs use the same scale.
const frag=`
varying vec2 p;
uniform float radius,side,activeShell;
uniform bool cut,grid,slice;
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
  float longitudes=wire(atan(m.x,m.z)*8./3.14159265)*smoothstep(.07,.24,length(m.xz));
  return max(wire(m.y*5.),longitudes);
}
void main(){
  float rho=length(p),px=fwidth(p.x);
  float theta=atan(p.y,p.x);
  vec3 ink=vec3(.09,.22,.22);
  vec3 paper=vec3(.98,.976,.96);
  vec3 col=paper;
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
    cap+=.048*fract(10.*s);
    float ring=line(abs(fract(rad*10.+.5)-.5)*.1/rate,.8);
    cap=mix(cap,vec3(.96,1.,.98),.72*ring);
    float edge=line((rad-R)/rate,1.35);
    cap=mix(cap,ink,.84*edge);
    float a=clamp(dot(p,rayDir.xy)/max(.00001,dot(rayDir.xy,rayDir.xy)),0.,R);
    float arrow=length(p-a*rayDir.xy)/px;
    float dots=min(rho,length(p-R*rayDir.xy))/px;
    cap=mix(cap,ink,max(line(arrow,1.05),line(dots,4.3)));
    cap=mix(cap,vec3(1.),line(dots,2.4));
    paint=cut?mix(outside,cap,face):outside;
    if(cut)mask*=keep;
    paint=mix(paint,ink,.65*rim);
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
    for(const [k,value] of Object.entries({radius:1,side:sign,activeShell:0,cut:true,grid:true,slice:false,
      normalCut:V(),rayDir:V(),axisX:V(),axisY:V(),axisZ:V()}))u[k]={value};
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],3));
    const screen=new THREE.Mesh(geo,new THREE.ShaderMaterial({
      uniforms:u,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 p;void main(){p=position.xy*1.09;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
      fragmentShader:frag
    }));
    screen.renderOrder=-10;this.root.add(screen);
    this.paths=new THREE.Group();this.beads=new THREE.Group();
    this.groups[0].add(this.paths,this.beads);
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
  setKnot(parts){
    dispose(this.paths);
    for(const {points,color} of parts){
      for(const part of segments(points,p=>lift(p).w*this.sign,p=>lift(p).xyz))
        tube(this.paths,part.pts,part.closed,.029,color);
    }
  }
  addBead(){
    const bead=new THREE.Group();
    for(const [size,color] of [[.052,[.1,.18,.17]],[.037,[1,.86,.19]]]){
      const mesh=new THREE.Mesh(new THREE.SphereGeometry(size,24,16),new THREE.ShaderMaterial({
        depthWrite:false,depthTest:false,transparent:true,
        vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'void main(){gl_FragColor=vec4('+color.join(',')+',1.);}'
      }));
      mesh.renderOrder=size>.04?3:4;bead.add(mesh);
    }
    this.beads.add(bead);return bead;
  }
  frame(hits){
    const u=this.u;
    u.radius.value=r;u.slice.value=slicing;
    u.activeShell.value=this.sign*w>=0?1:0;
    u.grid.value=$('grid').checked;u.cut.value=$('cut').checked;
    this.paths.visible=$('showLink').checked&&(slicing||r>.002);
    this.paths.scale.setScalar(slicing?1:r);
    const marks=this.sign*w>=0?hits:[];
    while(this.beads.children.length<marks.length)this.addBead();
    this.beads.children.forEach((b,i)=>{
      b.visible=i<marks.length;
      if(b.visible)b.position.copy(marks[i]);
    });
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
  for(const b of all){b.q.setFromEuler(new THREE.Euler(.37,.21,-.19));b.paint()}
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
  curves=s.loops.map((loop,i)=>{
    const points=sampleLoop(link,loop,160);
    return {points,heights:points.map(p=>lift(p).w),color:input===null?(i?'#00696e':'#aa2d1a'):palette[i]};
  });
  positive.setKnot(curves);negative.setKnot(curves);
  $('return').href='index.html?link='+$('link').value+(mirrored?'&mirror=1':'')+(input!==null?'&bits='+input:'');
  $('sphereTitle').textContent=(slicing?'Section at w':'Two hemispheres')+(input!==null?' · State '+(input||'∅'):mirrored?' · Mirror':'');
}
// Intersect each spatial polyline with the sphere whose inverse
// stereographic lift has the requested w. A half-open interval counts
// each shared sample once. Constant-height arcs are not isolated hits.
function intersections(w){
  const points=[];
  for(const {points:pts,heights:h} of curves)for(let i=0;i<pts.length;i++){
    const j=(i+1)%pts.length;
    if((h[i]<w)===(h[j]<w)||Math.abs(h[i]-h[j])<1e-10)continue;
    const p=pts[i].clone().lerp(pts[j],(w-h[i])/(h[j]-h[i]));
    points.push(p.setLength(Math.sqrt(Math.max(0,1-w*w))));
  }
  return points;
}
function draw(){
  // One full cycle goes from zero to the unit radius and back. In slice
  // mode the fourth coordinate traverses the unit sphere in both directions.
  w=slicing?-Math.cos(phase):0;
  if(Math.abs(w)<1e-12)w=0;
  r=slicing?Math.sqrt(Math.max(0,1-w*w)):Math.abs(Math.sin(phase/2));
  const x=slicing?w:r;
  $('scrub').value=x;
  $('scrub').style.setProperty('--fill',100*(slicing?(x+1)/2:x)+'%');
  $('radius').textContent=r.toFixed(3);
  $('w').textContent=(w<0?'−':'+')+Math.abs(w).toFixed(3);
  const hits=slicing&&$('showLink').checked?intersections(w):[];
  solid.frame([]);positive.frame(hits);negative.frame(hits);
  $('readout').classList.toggle('marked',slicing&&$('showLink').checked);
  $('readout').textContent=slicing&&$('showLink').checked?hits.length+' intersection'+(hits.length===1?'':'s'):'';
  $('volume').textContent=(100*r**3).toFixed(1)+'% of unit volume';
}
function setMode(slice){
  slicing=slice;
  $('grow').setAttribute('aria-pressed',!slice);$('slice').setAttribute('aria-pressed',slice);
  $('scrub').min=slice?-1:0;$('scrub').setAttribute('aria-label',slice?'Fourth coordinate w':'Radius');
  $('ticks').innerHTML=(slice?['−1','−0.5','0','+0.5','+1']:['0','0.25','0.5','0.75','1']).map(t=>'<span>'+t+'</span>').join('');
  $('height').hidden=!slice;
  $('ballTitle').textContent=slice?'Ball bounded by slice':'Growing ball';
  $('ballFormula').textContent=slice?'r = √(1 − w²)':'x² + y² + z² ≤ r²';
  $('ballText').textContent=slice?'The boundary of this ball is the 2-sphere at height w. It grows from a point to the equator, then shrinks to a point at the other pole.':'The 3-ball fills with nested 2-spheres as the radius grows. Rings on the cut face are 0.1 units apart. Drag any view to rotate all three together.';
  $('sphereFormula').textContent='x² + y² + z² + w² = '+(slice?'1':'r²');
  $('sphereText').textContent=slice?'The colored shell switches halves at w = 0. Gold dots mark intersections with the link. Drag the slider to pause and inspect a section.':'Each half of the 3-sphere projects to a solid ball. Their boundaries match point for point at w = 0. The link scales with the sphere. Dashed outlines mark radius 1.';
  phase=slice?1.24:1.74;previous=0;
  changeLink();draw();
}
function play(enabled){
  running=enabled;previous=0;
  $('playback').querySelector('span').textContent=running?'Pause':'Play';
  $('playback').querySelector('path').setAttribute('d',running?'M5 3h3v14H5zM12 3h3v14H12z':'M5 3L17 10 5 17z');
}
function tick(now){
  const dt=previous?Math.min(.1,(now-previous)/1000):0;previous=now;
  if(running)phase=(phase+dt*tau/period*Number($('speed').value))%tau;
  if($('spin').checked){
    for(const b of all)b.q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,dt*.42,0))).normalize();
  }
  if(running||$('spin').checked)draw();
  requestAnimationFrame(tick);
}
$('playback').onclick=()=>play(!running);
$('scrub').oninput=e=>{
  play(false);
  const v=+e.target.value;
  phase=slicing?Math.acos(-v):2*Math.asin(v);draw();
};
$('grow').onclick=()=>setMode(false);
$('slice').onclick=()=>setMode(true);
$('reset').onclick=reset;
$('showLink').onchange=()=>{$('link').disabled=!$('showLink').checked;draw()};
$('link').onchange=()=>{changeLink();draw()};
$('cut').onchange=$('grid').onchange=draw;
document.addEventListener('visibilitychange',()=>previous=0);
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&!e.target.closest('input,select,button,a')){
    e.preventDefault();play(!running);
  }
});
reset();setMode(query.get('mode')==='slice');play(true);requestAnimationFrame(tick);
