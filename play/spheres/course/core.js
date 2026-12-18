'use strict';
const $=id=>document.getElementById(id),tabs=[...document.querySelectorAll('.steps a')];
const cycle=['15','24','35','14','25','13','45','23'],all=[...cycle,'12','34'];
const gold='#ffd180',sea='#71ddcb',pink='#ff987a';
let pants=true,stage=0,chosen='15',phase=0,angle=35,near=70;
const txt=(x,y,s,c='white',size=17)=>`<text x="${x}" y="${y}" fill="${c}" style="font-size:${size}px">${s}</text>`;
const disk=(x,y,r,c,stroke='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="2"/>`;
const line=([x,y],[u,v],c,width=2)=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${width}"/>`;
const polar=(x,y,r,t)=>[x+r*Math.cos(t),y+r*Math.sin(t)];
const tag=([x,y],s,c)=>disk(x,y,20,c)+txt(x,y+6,s,'#0c2631',18);
const disjoint=(a,b)=>![...a].some(i=>b.includes(i));
function graph(){
 const edited=stage===4||stage===3&&phase===2;
 const labels=edited?cycle:all,edges=[];
 for(const a of labels)for(const b of labels)if(a<b&&disjoint(a,b)&&!(stage===3&&phase===1&&a==='12'&&b==='34'))edges.push([a,b]);
 if(edited)edges.push(['15','25'],['35','45']);
 const pos={12:[260,240],34:[260,114]};
 cycle.forEach((p,i)=>pos[p]=polar(260,177,145,(i-2.5)*Math.PI/4));
 const adj=edges.filter(e=>e.includes(chosen)).flat().filter(p=>p!==chosen);
 let svg='';
 for(const [a,b] of edges){
   const special=!disjoint(a,b),hot=stage===3?(special||!cycle.includes(a)||!cycle.includes(b)):a===chosen||b===chosen;
   svg+=line(pos[a],pos[b],hot?(special?pink:gold):'#57818b',hot?4:1.6);
 }
 if(stage===3&&phase===1)svg+=line(pos[12],[260,198],gold)+line(pos[34],[260,156],gold)+disk(260,177,21,'#173b46',sea)+txt(260,183,'E₀',sea);
 for(const p of labels){
  const c=stage===3?(!cycle.includes(p)?pink:sea):chosen===p?gold:adj.includes(p)?sea:'#9bbac1';
  svg+=tag(pos[p],p,c);
 }
 return [svg+txt(260,354,stage===4?'8 faces    ·    12 corner tori':stage===3?['Two curves meet','The exceptional curve separates them','Two new corners in coral'][phase]:'10 curves    ·    15 crossings',sea,16),adj];
}
function face(adj){
 // A disk with two holes is a sphere with three disks removed.
 let svg=`<g transform="translate(0 3)">
 <path fill="#28616b" stroke="${sea}" stroke-width="3" fill-rule="evenodd"
 d="M260 56a177 124 0 1 1 0 248a177 124 0 1 1 0-248
 M185 152a44 32 0 1 1 0 64a44 32 0 1 1 0-64
 M335 152a44 32 0 1 1 0 64a44 32 0 1 1 0-64"/>
 <path d="M104 129Q260 210 416 129M104 231Q260 150 416 231" fill="none" stroke="#a0f5ea" stroke-dasharray="3 7" opacity=".45"/>`;
 for(const [x,y] of [[260,180],[163,111],[211,257],[305,246],[353,115],[115,175],[404,175]]){
   svg+=`<ellipse cx="${x}" cy="${y-15}" rx="10" ry="22" fill="none" stroke="${gold}" stroke-width="2.5" transform="rotate(25 ${x} ${y})"/>`+disk(x,y,3,gold);
 }
 return svg+txt(185,190,adj[0],sea,21)+txt(335,190,adj[1],sea,21)+line([260,26],[260,56],sea)+txt(260,21,adj[2],sea,21)+txt(260,342,'Face '+chosen+'   ·   a circle over every point',gold,18)+'</g>';
}
function render(){
 let svg='',title='',body='',tip='';
 if(stage===0){
  title='Two dots are free';
  body='A change of coordinates on the sphere can put any three distinct marks at −1, +1 and ∞. Fix marks 3, 4 and 5 there. The other two, u and v, each move in a plane with two real coordinates. That gives 2 + 2 = 4.';
  tip='Move mark 1 around mark 2. They can circle each other but cannot coincide. Mathematicians call this space of configurations M₀,₅.';
  const p=polar(255,189,90,angle*Math.PI/180);
  svg=disk(255,181,158,'#244d58',sea)+disk(255,189,90,'none','#57818b')+line([113,189],[397,189],'#82a3a9')+
  tag([123,189],'3','#cfe0e3')+tag([387,189],'4','#cfe0e3')+tag([255,23],'5','#cfe0e3')+
  txt(123,233,'−1')+txt(387,233,'+1')+txt(298,29,'∞')+tag([255,189],'2',sea)+tag(p,'1',gold)+txt(255,297,'',sea)+txt(255,360,'Plane with a point at infinity',sea,16);
 }else if(stage===1){
  title='A pair gives one end';
  body='Choose any two of the five labels. There are 5 × 4 ÷ 2 = 10 choices. Bring the pair close together. At the limit, keep track of the pair on a tiny second sphere attached to the first at a node.';
  tip=`Pair ${chosen} separates from the other three. The large sphere still has four special points including the node. Once three are fixed, one complex coordinate remains. That is why this limit is a curve of real dimension two.`;
  const rest=[...'12345'].filter(i=>!chosen.includes(i)),d=78-.78*near;
  svg=disk(165,177,132,'#214852',sea)+rest.map((v,i)=>tag([[95,125],[103,236],[199,81]][i],v,sea)).join('');
  if(near<100){
   svg+=disk(210,177,Math.max(12,d*.62),'none',gold);
   for(const i of [0,1])svg+=disk(210,177+(i-.5)*d,4,gold);
   svg+=line([235,177],[341,177],gold)+txt(421,76,'Zoom',gold);
  }else svg+=line([297,177],[339,177],gold)+txt(318,147,'node',gold,15);
  svg+=disk(420,177,81,'#244450',gold)+tag([420,144],chosen[0],gold)+tag([420,211],chosen[1],gold)+txt(260,348,near===100?'The nodal limit':'Watch the gap inside the gold circle',sea,16);
 }else{
  let adj;[svg,adj]=graph();
  if(stage===2){
   title='Which pairs can meet?';
   body='Imagine two separate clusters forming at once. A dot cannot belong to both. So 15 and 24 can occur together, while 15 and 25 cannot at this stage. Each line records one simultaneous limit.';
   tip=`Select a pair. For ${chosen}, choose two of the three remaining marks. The three possibilities are ${adj.join(', ')}. Counting from both ends gives 10 × 3 ÷ 2 = 15 crossings.`;
  }else if(stage===3){
   title=['Find the crossing 12 | 34','Separate the two curves','Keep eight boundary curves'][phase];
   body=['The construction of E singles out the two coral curves. Each represents a family of limiting configurations. They cross once because 12 and 34 are disjoint.','Replace their intersection by a sphere of possible approach directions. This operation is a blow-up. The two old curves now touch this new sphere E₀ at different points.','Shrink each of the two old curves to a point. The neighbors of 12 now meet at one point, and the neighbors of 34 meet at another. Each point has a half-turn symmetry.'][phase];
   tip=['Follow the other two gold lines out of 12. Where will 35 and 45 meet if 12 shrinks to a point?','The new sphere minus those two points will be part of the interior. It will not be a ninth boundary curve.','The new crossings are 35 with 45 and 15 with 25. Ten original crossings survive. This gives twelve in total.'][phase];
  }else{
   if(pants)svg=face(adj);
   title='Thicken a curve into a face';
   body='Cut three little disks out of each boundary sphere where it meets the others. Draw one opening as the outer rim and the other two as holes. What remains is a pair of pants. At every point of that surface, go a tiny fixed distance in the normal plane. The possible directions form a circle.';
   tip=`Two dimensions along the pants plus one around the circle give face ${chosen}. Each cuff carries another circle, making a torus. Its three neighbors are ${adj.join(', ')}.`;
   $('nextStep').href='../?face='+chosen+'#construction';
   $('nextStep').textContent='Trace '+chosen+' in the assembly →';
  }
 }
 if(stage===1)$('nextStep').textContent=near<100?'See the limit →':'Find crossings →';
 if(stage===3)$('nextStep').textContent=['Blow up →','Contract →','See the faces →'][phase];
 $('picture').innerHTML=svg;
 $('picture').setAttribute('aria-label',title+'. '+tip);
 $('lesson').innerHTML=`<h2>${title}</h2><p>${body}</p><p class="prompt">${tip}</p>`;
}
function change(){
 stage=Math.max(0,tabs.findIndex(a=>a.hash===location.hash));
 tabs.forEach((a,i)=>i===stage?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
 if(stage===4&&!cycle.includes(chosen))chosen='15';
 $('prev').href=stage?tabs[stage-1].hash:'../';
 $('prev').textContent=stage?'← Back':'← Home';
 $('nextStep').href=tabs[stage+1]?.hash||'proof.html';
 $('nextStep').textContent=['Choose a pair →','Find crossings →','Change the core →','See the faces →','Next →'][stage];
 const options=stage===3?['Before','Blow up','Contract']:[...(stage===4?cycle:all)].sort();
 const choices=options.map((s,i)=>`<button aria-pressed="${stage===3?i===phase:s===chosen}">${s}</button>`).join('');
 $('tools').innerHTML=stage===0?`<label>Orbit <input type="range" min="0" max="360" value="${angle}"></label>`:
 (stage===1?`<label>Approach <input type="range" value="${near}"></label>`:'')+choices;
 const input=$('tools').querySelector('input');
 if(input)input.oninput=()=>{if(stage===0)angle=+input.value;else near=+input.value;render()};
 if(stage===4){
   const toggle=document.createElement('button');
   toggle.textContent=pants?'Show map':'Show surface';
   toggle.onclick=()=>{pants=!pants;change();$('tools').firstChild.focus({preventScroll:true})};
   $('tools').prepend(toggle);
 }
 const buttons=[...$('tools').querySelectorAll('button[aria-pressed]')];
 buttons.forEach((b,i)=>b.onclick=()=>{
   if(stage===3)phase=i;else chosen=b.textContent;
   buttons.forEach(el=>el.setAttribute('aria-pressed',el===b));render();
 });
 render();
}
$('nextStep').onclick=e=>{
 if(stage===1&&near<100){e.preventDefault();near=100;change();return}
 if(stage===3&&phase<2){e.preventDefault();phase++;change()}
};
$('prev').onclick=e=>{
 if(stage===3&&phase>0){e.preventDefault();phase--;change()}
};
function navigate(){
 change();
 if(innerWidth<801)document.querySelector('.steps').scrollIntoView({block:'start'});
}
for(const a of [...tabs,$('prev'),$('nextStep')]){
 a.addEventListener('click',e=>{
   if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!a.getAttribute('href').startsWith('#'))return;
   e.preventDefault();
   if(location.hash!==a.hash)history.pushState(null,'',a.hash);
   navigate();
 });
}
window.addEventListener('hashchange',navigate);
change();
