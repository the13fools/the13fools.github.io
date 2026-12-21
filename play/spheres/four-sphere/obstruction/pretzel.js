(()=>{
'use strict';
if(document.documentElement.classList.contains('inline'))return;
const $=id=>document.getElementById(id),canvas=$('knot3d');
const steps=[...$('ksteps').children];
let m=3,step=0,row=12,before=false;
const subs=n=>String(n).split('').map(i=>'₀₁₂₃₄₅₆₇₈₉'[i]).join('');
for(let i=1;i<=12;i++)$('rowK').add(new Option(i===12?'Leaf':('f'+subs(i)),i));
$('rowK').value=12;
function inspect(){
 const diagram=$('plumbing').querySelector('svg');
 $('rowLabel').hidden=before;$('entries').hidden=before;
 $('blowK').textContent=before?'Blow down −1 →':'Before blow-down';
 $('blowK').setAttribute('aria-pressed',before);
 if(before){
  diagram.setAttribute('aria-label','Before blow-down, the central vertex has weight minus three and the short arm has weights minus one and minus '+(m+1));
  diagram.setAttribute('viewBox','0 0 484 154');
  const node=(x,y,n,c)=>`<circle cx="${x}" cy="${y}" r="18" stroke="#578982" fill="${c}"/><text x="${x}" y="${y+5}" font-size="15" fill="#153536" text-anchor="middle">${n}</text>`;
  diagram.innerHTML='<path d="M26 117H466M202 117V24" stroke="#6c938e" stroke-width="3"/>'+
    Array.from({length:11},(_,i)=>node(26+i*44,117,i===4?-3:-2,i===4?'#ffe4bb':'#c9eae1')).join('')+node(202,70,-1,'#ffcb74')+node(202,24,-m-1,'#f9b699');
  $('armNote').textContent=`5 and 7 give arms of 4 and 6 spheres. The −${m} twist gives the vertical arm. Blow down −1 to turn −3 into −2 and −${m+1} into −${m}.`;
  return;
 }
 diagram.setAttribute('aria-label','Chain of eleven vertices of weight minus two with leaf of weight minus '+m+' at the fifth vertex');
 diagram.setAttribute('viewBox','0 0 484 132');
 $('armNote').textContent=row===12?'The leaf meets f₅ once. Its weight comes from the middle twist.':row===5?'Only f₅ meets three neighbors. The extra +1 forces the jump in the next step.':row<5?'This arm comes from the five half-twists on the left.':'This arm comes from the seven half-twists on the right.';
 const edges=Array.from({length:10},(_,i)=>[i+1,i+2]).concat([[5,12]]);
 const xy=i=>i===12?[202,26]:[26+(i-1)*44,93];
 const q=i=>i===row?(i===12?-m:-2):edges.some(e=>e.includes(i)&&e.includes(row))?1:0;
 let svg=edges.map(([a,b])=>`<path d="M${xy(a)}L${xy(b)}" fill="none" stroke="${a===row||b===row?'#00776d':'#98b7b3'}" stroke-width="3"/>`).join('');
 let cells='';
 for(let i=1;i<=12;i++){
  const [x,y]=xy(i),weight=i===12?-m:-2;
  const color=i===row?'#ffcb74':q(i)?'#99ddcc':'#eff5ef';
  svg+=`<g transform="translate(${x} ${y})" data-row="${i}" style="cursor:pointer"><circle r="19" fill="${color}" stroke="#578982"/><text y="5" font-size="15" text-anchor="middle" fill="#123735">${weight}</text><text x="${i===12?45:0}" y="${i===12?5:35}" font-size="13" text-anchor="middle" fill="#355853">${i===12?'leaf':'f'+subs(i)}</text></g>`;
  cells+=`<span class="${q(i)<0?'self':q(i)?'neighbor':''}">${q(i)}</span>`;
 }
 $('plumbing').querySelector('svg').innerHTML=svg;
 $('entries').innerHTML=cells;$('rowK').value=row;
}
$('plumbing').onclick=e=>{const node=e.target.closest('[data-row]');if(node){row=+node.dataset.row;inspect()}};
$('blowK').onclick=()=>{before=!before;inspect()};
$('rowK').onchange=e=>{row=+e.target.value;inspect()};
function test(){
 const a=+$('lambdaK').value,n=5*a*a+7*(a+1)**2;
 $('lambdaOut').value=a;
 $('coeff').innerHTML=Array.from({length:12},(_,i)=>`<span>${i<5?a:a+1}</span>`).join('');
 $('normK').innerHTML=`5(${a})² + 7(${a+1})² = <b>${n}</b>. ${n===m?'Match. This vector has the required square.':'We need '+m+'. This vector misses.'}`;
}
function explain(){
 const d=12*m-35;
 const outcome={
  3:'For λ ≤ −1 the first term is at least 5. For λ ≥ 0 the second is at least 7. <b>No integer gives 3.</b> The knot bounds a locally flat disk by Freedman’s theorem, but no smooth disk.',
  5:'Try λ = −1. The test passes. A separate ribbon construction using the opposite twists 5 and −5 gives a <b>smooth slice disk</b>.',
  13:'The determinant is 121 = 11². But λ = −1 and 0 give 5 and 7. Every other integer gives at least 27. <b>No smooth disk exists.</b>',
  27:'Try λ = −2. The lattice embeds. Yet Greene and Jabuka rule out a smooth disk using Heegaard Floer correction terms. <b>This test alone is inconclusive.</b>'
 }[m];
 const [title,body]=[
 ['One knot, two kinds of disk',`The gold curve is the boundary of two disks joined by bands with 5, −${m} and 7 signed half-twists. Trace the curve to see that it has one component.</p><p>The surface has one handle. Could the same knot in S³ bound a disk inside B⁴? We allow a locally flat topological disk first, then demand a smooth one.</p><p>${m===3?'Here the Alexander polynomial is 1. Freedman gives a topological disk. <b>Assume there is a smooth one.</b>':'The determinant is '+d+' = '+Math.sqrt(d)+'². This passes the square test. What does the full intersection form say?'}`],
 ['Two fillings of one boundary','Branch a double cover of B⁴ over the proposed smooth disk. It gives a smooth rational homology ball. The same boundary also bounds a plumbing of disk bundles over spheres.</p><p>After blow-down, choose a vertex to read its matrix row. The weight is its self-intersection. Neighbors meet once. The leaf comes last.'],
 ['Fit the chain into ℤ¹²',`Glue the two fillings with opposite orientations. Donaldson’s theorem forces the plumbing into the negative diagonal lattice. The eleven chain vectors must be eᵢ − eᵢ₊₁ after a signed permutation.</p><p>The leaf pairs once with f₅ and zero with every other chain vector. Since its pairing with fᵢ is xᵢ₊₁ − xᵢ, its coordinates jump by one after position five. Try an integer λ for the first five entries.`],
 ['Can the leaf have square −'+m+'?',`The first five coordinates are λ, the last seven λ + 1. Negating the square gives <b>5λ² + 7(λ + 1)² = ${m}</b>.</p><p>${outcome}`]
 ][step];
 $('kname').textContent='P(5, −'+m+', 7)';
 $('kstory').innerHTML=`<h3>${title}</h3><p>${body}</p>`;
 $('plumbing').hidden=step!==1;$('experiment').hidden=step<2;
 steps.forEach((b,i)=>b.setAttribute('aria-pressed',step===i));
 $('backK').disabled=!step;
 $('nextK').textContent=['Take the double cover →','Fit the lattice →','Check all integers →','Start again ↺'][step];
 inspect();test();
}
steps.forEach((b,i)=>b.onclick=()=>{step=i;explain()});
$('backK').onclick=()=>{step=Math.max(0,step-1);explain()};
$('nextK').onclick=()=>{step=(step+1)%4;explain()};
$('lambdaK').oninput=test;
let rebuild=()=>{};
$('twists').onchange=e=>{m=+e.target.value;explain();rebuild()};
explain();
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true})}
catch{
 canvas.replaceWith(Object.assign(document.createElement('p'),{textContent:'WebGL is unavailable. You can still inspect the plumbing and test the vectors.'}));
 document.querySelector('.kbar').hidden=true;return;
}
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,24);
const root=new THREE.Group(),surface=new THREE.Group();
const sun=new THREE.DirectionalLight(0xfff2d0,2.4);
sun.position.set(-3,5,6);camera.position.z=8;
scene.add(new THREE.HemisphereLight(0xffffff,0xadc1cd,1.75),sun,root);
const v=(x,y,z=0)=>new THREE.Vector3(x,y,z);
let line,curve,dot,drag,raf=0;
function draw(){renderer.render(scene,camera)}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h,false);
 const scale=1.65*Math.max(1,h/w);
 Object.assign(camera,{top:scale,bottom:-scale,left:-scale*w/h,right:scale*w/h});
 camera.updateProjectionMatrix();draw();
}
function stop(){
 cancelAnimationFrame(raf);raf=0;
 if(dot)dot.visible=false;
 $('traceK').textContent='Trace knot';draw();
}
function build(){
 stop();
 for(const child of [...surface.children,line,dot])if(child){
  child.parent.remove(child);child.geometry.dispose();child.material.dispose();
 }
 const a=.285,L=.98,centers=[-.94,0,.94],R=centers[2]+a;
 // Parametric strips. Reverse the middle twist. Each band has odd parity.
 function strip(n,point,color){
  const p=[],idx=[];
  for(let i=0;i<=n;i++){
   for(const side of [-1,1]){const r=point(i/n,side);p.push(r.x,r.y,r.z)}
   const j=2*i;if(i)idx.push(j-2,j-1,j,j,j-1,j+1);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  surface.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,side:2,roughness:.54})));
 }
 const bands=[5,-m,7].map((tw,i)=>{
  const f=(t,s)=>v(centers[i]+a*s*Math.cos(tw*Math.PI*t),L*(1-2*t),a*s*Math.sin(tw*Math.PI*t));
  strip(32*Math.abs(tw),f,i===1?0xd86442:0x129c95);return f;
 });
 // Two planar disks, with rounded ends. Their free rims join the outer strands.
 const rim=(t,s)=>v(R*Math.cos(Math.PI*t),s*(L+.37*Math.sin(Math.PI*t)));
 for(const s of [-1,1])strip(120,(t,edge)=>edge===1?rim(t,s):v(R*Math.cos(Math.PI*t),s*L),0x249b90);
 const points=[];
 function append(n,f){for(let i=0;i<n;i++)points.push(f(i/n))}
 // Trace each of the six sides exactly once, joining consecutive endpoints.
 for(let i=0;i<6;i++){
  const band=i%3,sign=i%2===0?1:-1;
  append(32*[5,m,7][band],t=>bands[band](sign===1?t:1-t,-sign));
  if(band===2)append(120,t=>rim(t,-sign));
  else append(22,t=>v(centers[band]+a+t*(.94-2*a),-sign*L));
 }
 curve=new THREE.CatmullRomCurve3(points,true);curve.arcLengthDivisions=points.length*2;
 line=new THREE.Mesh(new THREE.TubeGeometry(curve,points.length,10/(320+18*m),10,true),new THREE.MeshStandardMaterial({color:0xffc04e,roughness:.32}));
 dot=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:32},(_,i)=>v(.047*Math.cos(Math.PI*i/16),.047*Math.sin(Math.PI*i/16))),true),40,.044,12,true),new THREE.MeshStandardMaterial({color:0xffffff}));
 dot.visible=false;root.add(surface,line,dot);draw();
}
rebuild=build;
$('bands').onclick=()=>{surface.visible=!surface.visible;$('bands').setAttribute('aria-pressed',surface.visible);draw()};
$('traceK').onclick=()=>{
 if(raf)return stop();
 const start=performance.now();dot.visible=true;$('traceK').textContent='Stop trace';
 function tick(time){
  const t=(time-start)/(9000+300*m);
  if(t>=1)return stop();
  dot.position.copy(curve.getPointAt(t));draw();raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
};
$('flatK').onclick=()=>{root.rotation.set(0,0,0);draw()};
canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)};
canvas.onlostpointercapture=()=>drag=null;
canvas.onpointermove=e=>{
 if(!drag)return;
 root.rotation.y+=(e.clientX-drag.clientX)*.012;root.rotation.x+=(e.clientY-drag.clientY)*.012;
 drag=e;draw();
};
canvas.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();root.rotation.x+=.12*((e.key==='ArrowDown')-(e.key==='ArrowUp'));
 root.rotation.y+=.12*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));draw();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
root.rotation.set(.19,-.24,-.06);
new ResizeObserver(resize).observe(canvas);resize();build();
})();
