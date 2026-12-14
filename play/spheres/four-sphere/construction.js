'use strict';
const teal='#007c76',red='#d95525';
const nodes=[[66,89],[348,89],[207,303],[207,31],[348,246],[66,246],[151,136],[263,136]];
let circuit=0,step=0,torusView,pairView,movers=[],cycleTimer;
function setCircuit(n,s=0){circuit=n;step=s;updateAssembly()}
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
    e.onclick=()=>setCircuit(n,k===circuits[n].slots[0]?0:circuits[n].jumps.findIndex(a=>a[3]===k)+1);
    e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();e.onclick()}};
  }
}
function torusPoint(u,v,minor,z=0,major=.68){
  const a=major+minor*Math.cos(v);
  return V(a*Math.cos(u),a*Math.sin(u),minor*Math.sin(v)+z);
}
function torus(root,minor,z,color,major=.68){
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
  torus(root,.318,0,'#dbded5');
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
function updateAssembly(){
  const c=circuits[circuit],n=c.jumps.length;
  const allSlots=[c.slots[0],...c.jumps.map(a=>a[3])];
  for(const [i,b] of [...$('caps').children].entries())pressed(b,i===circuit);
  diagram();
  $('sequence').replaceChildren();
  allSlots.forEach((s,i)=>{
    const b=document.createElement('button');b.textContent=s[0]+'|'+s[1];
    b.title='Step '+i+' · interface '+s;
    pressed(b,step===i);b.onclick=()=>setCircuit(circuit,i);
    $('sequence').append(b);
  });
  $('advance').textContent=step===n?'Start again':'Step '+(step+1)+' of '+n;
  $('prev').disabled=step===0;$('next').disabled=step===n;
  const jump=c.jumps[step-1];
  $('stepInfo').innerHTML=step?'<strong>'+jump[0]+'</strong>Apply '+(jump[2]<0?'−':'')+'T('+jump[1]+') to the current basis.':'<strong>Start at torus '+c.slots[0]+'</strong>Follow the two oriented basis curves.';
  const m=transport(c,step);
  $('matrix').innerHTML=m.map(x=>'<span>'+x+'</span>').join('');
  $('interpret').textContent=step===n?'Both curves return to their starting classes. The cap fills the circuit with a disk while retaining the torus factor.':'T(k) sends (a, b) to (ka + b, −a). A minus sign reverses both coordinates. '+(circuit===1?'Tori 13 and 23 each need an extra basis change.':'');
  plotBasis(m);
}
circuits.forEach((c,n)=>{
  const b=document.createElement('button');b.textContent='Cap '+n;b.onclick=()=>setCircuit(n);$('caps').append(b);
});
$('advance').onclick=()=>setCircuit(circuit,(step+1)%(circuits[circuit].jumps.length+1));
$('prev').onclick=()=>setCircuit(circuit,step-1);
$('next').onclick=()=>setCircuit(circuit,step+1);
function showPairs(){
  if(!pairView)pairView=newView('family',-1.23);
  const root=pairView.groups[0],n=Number($('copies').value);
  dispose(root);
  $('j').textContent=n;
  $('spanCount').textContent='Through j = '+n+', their span has dimension '+(n+1)+'.';
  $('copiesTitle').textContent=n?2*n+' tori · '+n+' opposite '+(n===1?'pair':'pairs'):'Empty surface';
  $('diskDetail').textContent=n?'Each signed point gives one copy of T². The center marks the core.':'With no pairs, the empty surface represents the starting class.';
  let svg='<circle cx="175" cy="155" r="139" fill="#eff3ed" stroke="#91aca1" stroke-width="1.6"/><path d="M36 155H314 M175 16V294" stroke="#8ba499" stroke-dasharray="4 5"/><circle cx="175" cy="155" r="3" fill="#203e3a"/><text x="185" y="160">0</text>';
  // Project T² × {point} to a horizontal torus, separating the copies
  // along a normal coordinate. Shrink tube thickness to leave a gap.
  for(let i=0;i<2*n;i++){
    const ordinate=(i+.5-n)/n,positive=i%2===0;
    const color=positive?teal:red;
    svg+='<g data-index="'+i+'" tabindex="0" role="button" aria-label="Torus '+(i+1)+'" transform="translate(175 '+(155-ordinate*130)+')"><circle r="'+Math.min(16,53/n)+'" fill="'+color+'"/><text fill="white" text-anchor="middle" y="5">'+(positive?'+':'−')+'</text></g>';
    const obj=new THREE.Group();root.add(obj);
    torus(obj,Math.min(.175,.32/n),ordinate*.78,color,.66);
  }
  $('normal').innerHTML=svg;
  const isolate=i=>{root.children.forEach((o,j)=>o.visible=i===null||i===j);pairView.paint()};
  for(const e of $('normal').querySelectorAll('g')){
    e.onpointerenter=e.onfocus=()=>isolate(+e.dataset.index);
    e.onpointerleave=e.onblur=()=>isolate(null);
    e.onclick=()=>isolate(+e.dataset.index);
  }
  $('family').classList.toggle('empty',!n);pairView.resize();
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
  const path=(d,color=teal,width=7)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" fill="none"/>';
  let svg=path('M42 218 A77 22 0 0 1 196 218',red,6);
  svg+=path('M89 218V65 A30 30 0 0 1 149 65 M209 65 A30 30 0 0 1 269 65 V216 A90 90 0 0 1 89 216');
  for(let n=0;n<4;n++){
    const y=65+32*n;
    const over='M209 '+y+' c0 13 -60 19 -60 32';
    svg+=path('M149 '+y+' c0 13 60 19 60 32')+path(over);
    svg+='<circle cx="179" cy="'+(y+16)+'" r="12" fill="#faf9f5"/>'+path(over);
  }
  svg+=path('M149 193 V236 A30 30 0 0 0 209 236 V193');
  const front='M42 218 A77 22 0 0 0 196 218';
  svg+='<circle cx="92" cy="239" r="10" fill="#faf9f5"/><circle cx="149" cy="238" r="10" fill="#faf9f5"/>'+path(front,red,6);
  svg+='<text x="15" y="225" font-size="24" fill="'+red+'" font-family="Georgia" font-style="italic">J</text>';
  for(let i=0;i<4;i++)svg+='<text text-anchor="middle" x="'+([72,135,222,285][i])+'" y="71" fill="#193936" stroke="#faf9f5" stroke-width="8" paint-order="stroke" font-family="Menlo" font-size="15">'+(i+1)+'</text>';
  $('plat').innerHTML=svg;
}
const companions=[];
function drawInputs(){
  pattern();
  for(let i=0;i<2;i++){
    const select=$('prime'+i);
    if(!companions[i]){
      for(const p of [5,7,11,13,17,19])select.add(new Option(p,p));
      select.value=i?'7':'5';select.onchange=drawInputs;
      companions.push(newView('knot'+i,.42));
    }
    const p=Number(select.value),view=companions[i],root=view.groups[0];
    $('name'+i).textContent='T(2, '+p+')';
    dispose(root);
    const N=p*64;
    const pts=Array.from({length:N},(_,j)=>torusPoint(2*tau*j/N,-p*tau*j/N,.27));
    tube(root,pts,true,Math.min(.054,.65/p),i?red:teal,true);
    view.resize();
  }
  $('candidate').textContent='X(K('+$('prime0').value+'), K('+$('prime1').value+'))';
}
function switchView(){
  const names=['round','assembly','detector','knots'];
  tab=names.includes(location.hash.slice(1))?location.hash.slice(1):'round';
  stopPairs();
  ['standard','exotic','pairs','inputs'].forEach((id,i)=>{
    $(id).hidden=tab!==names[i];pressed($(names[i]),tab===names[i]);
  });
  if(tab==='round'){pos.resize();neg.resize();draw()}
  else if(tab==='assembly')updateAssembly();
  else if(tab==='knots')drawInputs();
  else showPairs();
  window.scrollTo(0,0);
}
for(const id of ['round','assembly','detector','knots'])$(id).onclick=()=>location.hash=id;
window.addEventListener('hashchange',switchView);
switchView();
