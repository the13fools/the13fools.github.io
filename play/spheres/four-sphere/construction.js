'use strict';
const teal='#007c76',red='#d95525';
const nodes=[[66,89],[348,89],[207,303],[207,31],[348,246],[66,246],[151,136],[263,136]];
let circuit=0,step=0,torusView,pairView,movers=[],pairMovers=[],cycleTimer,circuitTimer,platBuilt=false;
function setCircuit(n,s=0){circuit=n;step=s;updateAssembly()}
function stopCircuit(){
  clearInterval(circuitTimer);circuitTimer=null;
  const b=$('playCircuit');if(b)b.textContent='Play circuit';
}
function diagram(){
  const c=circuits[circuit],slot=step?c.jumps[step-1][3]:c.slots[0];
  let svg='';
  for(const [n,poly] of circuits.entries())for(const key of poly.slots){
    const [x,y]=nodes[key[0]],[a,b]=nodes[key[1]];
    const path=key==='23'?'M207 303 C470 373 470 -27 207 31':'M'+x+','+y+'L'+a+','+b;
    const color=key===slot?red:circuit===n?teal:'#b1bfb8';
    svg+='<g class="edgeHit" fill="none" role="button" tabindex="0" aria-label="Torus '+key+', circuit '+n+'" data-circuit="'+n+'" data-slot="'+key+'"><path d="'+path+'" stroke="'+color+'" stroke-width="'+(key===slot?6:n===circuit?4:2.4)+'"/><path d="'+path+'" stroke="transparent" stroke-width="18"/></g>';
  }
  nodes.forEach(([x,y],i)=>{
    const on=slot.includes(i);
    svg+='<g transform="translate('+x+' '+y+')" pointer-events="none"><circle r="21" fill="'+(on?'#feebde':'#faf9f5')+'" stroke="'+(on?red:'#284b45')+'" stroke-width="2"/>'+(i>=6?'<circle r="16" fill="none" stroke="#284b45"/>':'')+'<text text-anchor="middle" y="6" fill="#253d39">'+i+'</text></g>';
  });
  $('graph4').innerHTML=svg;
  for(const e of $('graph4').querySelectorAll('.edgeHit')){
    const n=+e.dataset.circuit,k=e.dataset.slot;
    e.onclick=()=>{stopCircuit();setCircuit(n,k===circuits[n].slots[0]?0:circuits[n].jumps.findIndex(a=>a[3]===k)+1)};
    e.onkeydown=ev=>{
      if(ev.key==='Enter'||ev.key===' '){
        ev.preventDefault();ev.stopPropagation();
        e.onclick();
        $('graph4').querySelector('.edgeHit[data-slot="'+k+'"]')?.focus();
      }
    };
  }
}
function torusPoint(u,v,minor,z=0,major=.68){
  const a=major+minor*Math.cos(v);
  return V(a*Math.cos(u),a*Math.sin(u),minor*Math.sin(v)+z);
}
function torus(root,minor,z,color,major=.68,grid=true){
  const pts=[],idx=[],m=120,n=40;
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){
    pts.push(...torusPoint(tau*i/m,tau*j/n,minor,z,major).toArray());
    const a=i*n+j,b=(i+1)%m*n+j,c=i*n+(j+1)%n,d=(i+1)%m*n+(j+1)%n;
    idx.push(a,b,c,c,b,d);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();
  const surface=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.07}));
  root.add(surface);
  if(grid){
    const gmat=new THREE.LineBasicMaterial({color:0x1b3330,transparent:true,opacity:.2});
    const rLine=minor+.0035;
    for(let k=0;k<8;k++){
      const u=tau*k/8;
      const ring=Array.from({length:48},(_,j)=>torusPoint(u,tau*j/48,rLine,z,major));
      root.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring),gmat));
    }
    for(let k=0;k<4;k++){
      const v=tau*k/4;
      const ring=Array.from({length:96},(_,i)=>torusPoint(tau*i/96,v,rLine,z,major));
      root.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring),gmat));
    }
  }
}
function newView(id,angle){
  const view=new View(id,false);
  view.groups=[new THREE.Group()];view.root.add(view.groups[0]);
  view.q.setFromEuler(new THREE.Euler(angle,0,-.21));
  return view;
}
function plotBasis([a,b,c,d]){
  if(!torusView)torusView=newView('torus',.81);
  const root=torusView.groups[0];
  dispose(root);movers=[];
  torus(root,.318,0,'#dbded5',.68,true);
  for(const [u,v,color,phase] of [[a,c,teal,.05],[b,d,red,.33]]){
    const at=t=>torusPoint(u*t+phase,v*t+.8,.343);
    tube(root,Array.from({length:200},(_,i)=>at(tau*i/200)),true,.026,color);
    const bead=new THREE.Mesh(new THREE.SphereGeometry(.059,24,16),new THREE.MeshStandardMaterial({color,roughness:.23}));
    root.add(bead);movers.push({bead,at});
  }
  torusView.resize();moveMarkers(performance.now());
  $('basis').innerHTML='<span><b style="background:'+teal+'"></b>('+a+', '+c+')</span><span><b style="background:'+red+'"></b>('+b+', '+d+')</span>';
}
function moveMarkers(now){
  for(const {bead,at} of movers)bead.position.copy(at(now*tau/5600));
  torusView?.paint();
}
function movePairMarkers(now){
  if(!pairMovers.length)return;
  for(const {bead,at,dir,phase} of pairMovers){
    bead.position.copy(at(dir*now*tau/4800+phase));
  }
  pairView?.paint();
}
function factorString(jumps,count){
  if(!count)return 'I';
  return jumps.slice(0,count).reverse().map(([,k,e])=>(e<0?'−':'')+'T('+k+')').join(' · ');
}
function updateAssembly(){
  const c=circuits[circuit],n=c.jumps.length;
  const allSlots=[c.slots[0],...c.jumps.map(a=>a[3])];
  for(const [i,b] of [...$('caps').children].entries())pressed(b,i===circuit);
  diagram();
  $('sequence').replaceChildren();
  allSlots.forEach((s,i)=>{
    const b=document.createElement('button');b.textContent=s[0]+'|'+s[1];
    b.title='Step '+i+' · interface '+s;
    pressed(b,step===i);b.onclick=()=>{stopCircuit();setCircuit(circuit,i)};
    $('sequence').append(b);
  });
  $('advance').textContent=step===n?'Start again':'Step '+(step+1)+' of '+n;
  $('prev').disabled=step===0;$('next').disabled=step===n;
  const jump=c.jumps[step-1];
  $('stepInfo').innerHTML=step?'<strong>'+jump[0]+'</strong>Apply '+(jump[2]<0?'−':'')+'T('+jump[1]+') to the current basis.':'<strong>Start at torus '+c.slots[0]+'</strong>Follow the two oriented basis curves.';
  const m=transport(c,step);
  $('matrix').innerHTML=m.map(x=>'<span>'+x+'</span>').join('');
  $('factors').textContent=factorString(c.jumps,step)+(step===n?' = I':'')+'   ·   det = +1';
  $('rimWord').innerHTML='Rim word <b>'+c.word+' = 1</b> · kills <b>'+c.cancels+'</b> (attach order '+c.order+' of 4: caps 1, 2, 3, 0)';
  $('interpret').textContent=step===n?'Both curves return to their starting classes. The cap fills the circuit with a disk while retaining the torus factor.':'T(k) sends (a, b) to (ka + b, −a). A minus sign reverses both coordinates. '+(circuit===1?'Tori 13 and 23 each need an extra basis change.':'');
  plotBasis(m);
}
circuits.forEach((c,n)=>{
  const b=document.createElement('button');b.textContent='Cap '+n;b.onclick=()=>{stopCircuit();setCircuit(n)};$('caps').append(b);
});
$('advance').onclick=()=>{stopCircuit();setCircuit(circuit,(step+1)%(circuits[circuit].jumps.length+1))};
$('prev').onclick=()=>{stopCircuit();setCircuit(circuit,step-1)};
$('next').onclick=()=>{stopCircuit();setCircuit(circuit,step+1)};
$('playCircuit').onclick=()=>{
  if(circuitTimer){stopCircuit();return}
  $('playCircuit').textContent='Pause';
  const tickStep=()=>setCircuit(circuit,(step+1)%(circuits[circuit].jumps.length+1));
  tickStep();
  circuitTimer=setInterval(tickStep,1450);
};

function showPairs(){
  if(!pairView)pairView=newView('family',-1.23);
  const root=pairView.groups[0],n=Number($('copies').value);
  dispose(root);pairMovers=[];
  $('j').textContent=n;
  $('spanCount').textContent='Through j = '+n+', their span has dimension '+(n+1)+'.';
  $('copiesTitle').textContent=n?2*n+' tori · '+n+' opposite '+(n===1?'pair':'pairs'):'Empty surface';
  $('diskDetail').textContent=n?'Each signed point gives one copy of T². Opposite bead directions mark opposite orientations.':'With no pairs, the empty surface represents the starting class F₀.';
  $('spanStrip').innerHTML=
    '<div><span class="badge">Standard S⁴ · independent surface classes</span><span class="pills"><i class="on">F₀</i></span><span class="dim">One</span></div>'+
    '<div><span class="badge accent">Selected X(K₀, K₁) · independent surface classes</span><span class="pills">'+
    Array.from({length:6},(_,k)=>'<i class="'+(k<=n?'on':'')+'">F<sub>'+k+'</sub></i>').join('')+
    '</span><span class="dim">≥ '+(n+1)+' (∞)</span></div>';

  let svg='<circle cx="175" cy="155" r="139" fill="#eff3ed" stroke="#91aca1" stroke-width="1.6"/><path d="M36 155H314 M175 16V294" stroke="#8ba499" stroke-dasharray="4 5"/><circle cx="175" cy="155" r="3" fill="#203e3a"/><text x="185" y="160">0</text>';
  // Project T² × {point} to a horizontal torus, separating the copies
  // along a normal coordinate. Shrink tube thickness to leave a gap.
  for(let i=0;i<2*n;i++){
    const ordinate=(i+.5-n)/n,positive=i%2===0;
    const color=positive?teal:red;
    const minor=Math.min(.165,.30/n),z=ordinate*.78;
    svg+='<g data-index="'+i+'" tabindex="0" role="button" aria-label="Torus '+(i+1)+' ('+(positive?'positive':'negative')+' orientation)" transform="translate(175 '+(155-ordinate*130)+')"><circle r="'+Math.min(16,53/n)+'" fill="'+color+'"/><text fill="white" text-anchor="middle" y="5">'+(positive?'+':'−')+'</text></g>';
    const obj=new THREE.Group();root.add(obj);
    torus(obj,minor,z,color,.66,true);
    for(const offset of [0,Math.PI]){
      const bead=new THREE.Mesh(new THREE.SphereGeometry(Math.min(.046,minor*.34),16,12),
        new THREE.MeshStandardMaterial({color:0xfff9e6,roughness:.25}));
      obj.add(bead);
      const at=t=>torusPoint(t,.35,minor+.016,z,.66);
      pairMovers.push({bead,at,dir:positive?1:-1,phase:offset+i*.4});
    }
  }
  $('normal').innerHTML=svg;
  const isolate=i=>{root.children.forEach((o,j)=>o.visible=i===null||i===j);pairView.paint()};
  for(const e of $('normal').querySelectorAll('g')){
    e.onpointerenter=e.onfocus=()=>isolate(+e.dataset.index);
    e.onpointerleave=e.onblur=()=>isolate(null);
    e.onclick=()=>isolate(+e.dataset.index);
  }
  $('family').classList.toggle('empty',!n);pairView.resize();
  movePairMarkers(performance.now());
}
function stopPairs(){
  clearInterval(cycleTimer);cycleTimer=null;$('cycle').textContent='Play pairs';
}
$('copies').oninput=()=>{stopPairs();showPairs()};
$('cycle').onclick=()=>{
  if(cycleTimer){stopPairs();return}
  $('cycle').textContent='Pause pairs';
  const advance=()=>{$('copies').value=(Number($('copies').value)+1)%6;showPairs()};
  advance();cycleTimer=setInterval(advance,1800);
};
$('pairReset').onclick=()=>{pairView.q.setFromEuler(new THREE.Euler(-1.23,0,-.21));showPairs()};

// Pattern of §3.1, numbered from left to right. At the crossing circle
// draw the rear half first, then the four-plat, then the front half.
function pattern(){
  if(platBuilt)return;
  platBuilt=true;
  const path=(d,color=teal,width=7,cls='')=>'<path class="'+cls+'" d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" fill="none"/>';
  let svg=path('M42 218 A77 22 0 0 1 196 218',red,6,'part-j');
  svg+=path('M89 218V65 A30 30 0 0 1 149 65 M209 65 A30 30 0 0 1 269 65 V216 A90 90 0 0 1 89 216',teal,7,'part-d');
  for(let n=0;n<4;n++){
    const y=65+32*n;
    const over='M209 '+y+' c0 13 -60 19 -60 32';
    svg+=path('M149 '+y+' c0 13 60 19 60 32',teal,7,'part-d')+path(over,teal,7,'part-d');
    svg+='<circle cx="179" cy="'+(y+16)+'" r="12" fill="#faf9f5"/>'+path(over,teal,7,'part-d');
  }
  svg+=path('M149 193 V236 A30 30 0 0 0 209 236 V193',teal,7,'part-d');
  const front='M42 218 A77 22 0 0 0 196 218';
  svg+='<circle cx="92" cy="239" r="10" fill="#faf9f5"/><circle cx="149" cy="238" r="10" fill="#faf9f5"/>'+path(front,red,6,'part-j');
  svg+='<text x="15" y="225" font-size="24" fill="'+red+'" font-family="Georgia" font-style="italic">J</text>';
  for(let i=0;i<4;i++)svg+='<text text-anchor="middle" x="'+([72,135,222,285][i])+'" y="71" fill="#193936" stroke="#faf9f5" stroke-width="8" paint-order="stroke" font-family="Menlo" font-size="15">'+(i+1)+'</text>';
  $('plat').innerHTML=svg;
}
const companions=[];
function spinKnots(dt){
  if(!$('knotSpin')?.checked||!companions.length)return;
  const turn=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,dt*.52,0));
  for(const view of companions){view.q.premultiply(turn).normalize();view.paint()}
}
function drawInputs(){
  pattern();
  for(let i=0;i<2;i++){
    const select=$('prime'+i);
    if(!companions[i]){
      for(const p of [5,7,11,13,17,19])select.add(new Option(p,p));
      select.value=i?'7':'5';select.onchange=drawInputs;
      const view=newView('knot'+i,.42);
      view.onDrag=()=>$('knotSpin').checked=false;
      companions.push(view);
    }
    const p=Number(select.value),view=companions[i],root=view.groups[0];
    $('name'+i).textContent='T(2, '+p+') · '+p+' crossings · genus '+((p-1)/2);
    dispose(root);
    const N=p*64;
    const pts=Array.from({length:N},(_,j)=>torusPoint(2*tau*j/N,-p*tau*j/N,.27));
    tube(root,pts,true,Math.min(.054,.65/p),i?red:teal,true);
    view.resize();
  }
  $('candidate').textContent='X(K('+$('prime0').value+'), K('+$('prime1').value+'))';
}
$('knotReset').onclick=()=>{
  $('knotSpin').checked=false;
  for(const view of companions){view.q.setFromEuler(new THREE.Euler(.42,0,-.21));view.paint()}
};

// Side-by-side animated 4-spheres comparison (#compare)
let cmpStd,cmpExotic,cmpPlaying=true,cmpStdBall,cmpStdPairs,cmpExPairs;
function wireOrb(radius,color,opacity){
  const g=new THREE.Group(),mat=new THREE.LineBasicMaterial({color,transparent:true,opacity});
  for(let k=-2;k<=2;k++){
    const lat=k*Math.PI/6,r=radius*Math.cos(lat),y=radius*Math.sin(lat);
    g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({length:72},(_,i)=>V(r*Math.cos(tau*i/72),y,r*Math.sin(tau*i/72)))),mat));
  }
  for(let k=0;k<6;k++){
    const lon=k*Math.PI/6;
    g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({length:72},(_,i)=>{const a=tau*i/72;return V(radius*Math.cos(a)*Math.cos(lon),radius*Math.sin(a),radius*Math.cos(a)*Math.sin(lon))})),mat));
  }
  return g;
}
function fillComparePairs(){
  const n=Number($('cmpPairs').value);
  $('cmpJ').textContent=n;
  $('cmpSummary').textContent=n
    ?`Both caps carry the same ${2*n} parallel tori (${n} opposite ${n===1?'pair':'pairs'}, F${n}). Standard S⁴ collapses every Fⱼ to c·F₀ inside one smooth 4-ball; selected X(K(p₁), K(p₂)) keeps 1, t, …, tʲ independent.`
    :'With 0 pairs, both start at the empty surface class F₀.';
  if(!cmpStdPairs||!cmpExPairs)return;
  dispose(cmpStdPairs);dispose(cmpExPairs);
  for(let i=0;i<2*n;i++){
    const pos=i%2===0,color=pos?teal:red,off=i-(2*n-1)/2;
    torus(cmpStdPairs,.058,off*Math.min(.14,.42/(2*n)),color,.26,false);
    torus(cmpExPairs,.026,off*Math.min(.06,.18/(2*n)),color,.11,false);
  }
  cmpStd.paint();cmpExotic.paint();
}
function initCompare(){
  if(cmpStd){fillComparePairs();cmpStd.resize();cmpExotic.resize();return}
  cmpStd=newView('cmp-std',.24);
  cmpExotic=newView('cmp-exotic',.24);
  const linkTurn=(a,b)=>{
    const orig=a.turn.bind(a);
    a.turn=(dx,dy)=>{orig(dx,dy);b.q.copy(a.q);b.paint()};
  };
  linkTurn(cmpStd,cmpExotic);linkTurn(cmpExotic,cmpStd);

  // Left: Standard smooth S⁴ with smooth 4-ball B⁴ enclosing the torus pairs
  const sRoot=cmpStd.groups[0];
  sRoot.add(wireOrb(.88,0x4b7b74,.44));
  const infPt=new THREE.Mesh(new THREE.SphereGeometry(.045,18,12),new THREE.MeshStandardMaterial({color:0x173431,roughness:.35}));
  infPt.position.set(0,.88,0);sRoot.add(infPt);
  cmpStdBall=new THREE.Mesh(new THREE.SphereGeometry(.66,36,24),
    new THREE.MeshStandardMaterial({color:0x7bc6ae,roughness:.35,transparent:true,opacity:.24,depthWrite:false}));
  cmpStdBall.position.set(0,-.06,0);
  cmpStdPairs=new THREE.Group();
  cmpStdPairs.position.set(0,-.06,0);cmpStdPairs.rotation.x=1.08;
  sRoot.add(cmpStdBall,cmpStdPairs);

  // Right: Selected knot-bar sphere X(K(p₁), K(p₂)) schematic assembly
  const eRoot=cmpExotic.groups[0];
  eRoot.add(wireOrb(.88,0x4b7b74,.44));
  eRoot.add(new THREE.Mesh(new THREE.SphereGeometry(.22,28,18),new THREE.MeshStandardMaterial({color:0xdfeae4,roughness:.58})));
  const knot=(p,q,r,w,col,ph)=>{
    const pts=Array.from({length:160},(_,i)=>{const t=tau*i/160,rad=r+.11*Math.cos(q*t+ph);return V(rad*Math.cos(p*t),rad*Math.sin(p*t),.11*Math.sin(q*t+ph))});
    tube(eRoot,pts,true,w,col,false);
  };
  const b0=new THREE.Group();b0.position.set(-.33,.03,.05);b0.rotation.set(.55,.45,.2);
  const b1=new THREE.Group();b1.position.set(.33,-.03,-.05);b1.rotation.set(-.48,-.4,-.25);
  const addKnot=(grp,p,q,r,w,col,ph)=>{
    const pts=Array.from({length:160},(_,i)=>{const t=tau*i/160,rad=r+.11*Math.cos(q*t+ph);return V(rad*Math.cos(p*t),rad*Math.sin(p*t),.11*Math.sin(q*t+ph))});
    tube(grp,pts,true,w,col,false);
  };
  addKnot(b0,2,5,.23,.030,teal,0);addKnot(b0,2,5,.23,.023,'#2f9b8f',.55);
  addKnot(b1,2,7,.24,.026,red,0);addKnot(b1,2,7,.24,.020,'#e87b4f',.48);
  eRoot.add(b0,b1);
  [[-.45,.47,.18],[.47,.44,-.14],[-.47,-.44,-.14],[.45,-.47,.16]].forEach(([x,y,z],i)=>{
    const cap=new THREE.Group();cap.position.set(x,y,z);cap.rotation.set(.95,.35*(i%2?1:-1),.25);
    torus(cap,.036,0,i===0?'#e5a928':'#cfa44e',.15,false);
    eRoot.add(cap);
  });
  cmpExPairs=new THREE.Group();cmpExPairs.position.set(-.45,.47,.18);cmpExPairs.rotation.set(.95,-.35,.25);
  eRoot.add(cmpExPairs);
  void knot;

  fillComparePairs();
  cmpStd.resize();cmpExotic.resize();
}
function animateCompare(dt,now){
  if(!cmpStd||!cmpPlaying)return;
  const turn=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,dt*.48,0));
  cmpStd.q.premultiply(turn).normalize();
  cmpExotic.q.copy(cmpStd.q);
  const s=now/1000;
  cmpStdBall.scale.setScalar(1+.045*Math.sin(s*1.5));
  cmpStdPairs.rotation.z=s*.6;
  cmpExPairs.rotation.z=s*.6;
  cmpStd.paint();cmpExotic.paint();
}
$('cmpPlay').onclick=()=>{
  cmpPlaying=!cmpPlaying;
  $('cmpPlay').textContent=cmpPlaying?'Pause animation':'Play animation';
};
$('cmpPairs').oninput=fillComparePairs;
$('cmpReset').onclick=()=>{
  if(!cmpStd)return;
  cmpStd.q.setFromEuler(new THREE.Euler(.24,0,-.21));
  cmpExotic.q.copy(cmpStd.q);
  cmpStd.paint();cmpExotic.paint();
};

function switchView(){
  const names=['round','assembly','detector','knots','compare'];
  tab=names.includes(location.hash.slice(1))?location.hash.slice(1):'round';
  stopPairs();stopCircuit();
  ['standard','exotic','pairs','inputs','comparison'].forEach((id,i)=>{
    $(id).hidden=tab!==names[i];pressed($(names[i]),tab===names[i]);
  });
  if(tab==='round'){pos.resize();neg.resize();draw()}
  else if(tab==='assembly')updateAssembly();
  else if(tab==='knots')drawInputs();
  else if(tab==='compare')initCompare();
  else showPairs();
  window.scrollTo(0,0);
}
for(const id of ['round','assembly','detector','knots','compare'])$(id).onclick=()=>location.hash=id;
window.addEventListener('hashchange',switchView);
switchView();
