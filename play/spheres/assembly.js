(()=>{
const $=id=>document.getElementById(id);
const faces=[15,24,35,14,25,13,45,23];
const edges=faces.map((f,i)=>[f,faces[(i+1)%8]]).concat([[15,25],[24,13],[35,45],[14,23]]);
const bars=[[13,14],[15,35],[23,25],[24,45]],pairs=[[14,24],[45,15]];
const caps=[[[13,24],[14,23],[23,45]],[[13,25],[14,25]],[[13,45],[14,35],[15,24]],[[15,23],[24,35],[35,45],[15,25]]];
const palette=['#ffc666','#75e6cb','#ff947c','#a8baff'];
const pos=f=>{
  const a=(faces.indexOf(f)-2.5)*Math.PI/4;
  return [280+179*Math.cos(a),207+172*Math.sin(a)];
};
let step=0,E=true,selected=15,cap=2,twist=true;
const requested=Number(new URLSearchParams(location.search).get('face'));
if(faces.includes(requested))selected=requested;
const steps=[...document.querySelectorAll('.chapters button')];
function svgEdge([a,b],color,width,dash=''){
 const [x,y]=pos(a),[u,v]=pos(b);
 return `<path d="M${x} ${y}L${u} ${v}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
}
function map(){
 const focus=step===2?caps[cap].flat():[selected];
 const joins=E?bars:pairs;
 const joined=joins.find(p=>p.includes(selected));
 let html=edges.map(p=>svgEdge(p,'#58787e',2)).join('');
 if(step===0)html+=edges.filter(p=>p.includes(selected)).map(p=>svgEdge(p,'#ffca6d',5)).join('');
 if(step===1){
  for(const [i,p] of joins.entries()){
   const [[x,y],[u,v]]=p.map(pos);
   const d=`M${x} ${y} Q${280+(x+u-560)*.22} ${207+(y+v-414)*.22} ${u} ${v}`;
   html+=`<path d="${d}" stroke="#112e38" stroke-width="12"/><path d="${d}" stroke="${p===joined?'#ffca6d':'#60dbc6'}" stroke-width="6" stroke-dasharray="10 5"/>`;
  }
  if(!E)for(const f of [13,23,25,35]){
    html+=`<circle cx="${pos(f)[0]}" cy="${pos(f)[1]}" r="31" stroke="${selected===f?'#ffca6d':'#68e0c8'}" stroke-width="4" stroke-dasharray="5 3"/>`;
  }
 }
 if(step===2)html+=caps[cap].map(p=>svgEdge(p,palette[cap],6)).join('');
 for(const f of faces){
   const [x,y]=pos(f);
   const on=focus.includes(f)||step===1&&joined?.includes(f);
   const color=step===2?palette[cap]:'#ffce79';
   const adj=edges.some(p=>p.includes(f)&&p.includes(selected));
   html+=`<g data-face="${f}" role="button" aria-label="Face ${f}" tabindex="0" transform="translate(${x},${y})">
    <circle r="24" fill="${on?color:step===0&&adj?'#24515a':'#14343e'}" stroke="${on||step===0&&adj?color:'#7cdccf'}" stroke-width="2"/>
    <text fill="${on?'#112c36':'#f7fbf2'}" y="7">${f}</text></g>`;
 }
 return html;
}
function surgery(){
 let html='';
 function line(u,v){
   const r=135+54*Math.cos(v);
   return [280+r*Math.cos(u),207+.53*r*Math.sin(u)-46*Math.sin(v)];
 }
 function path(f,stroke,width,opacity){
   const d=Array.from({length:361},(_,i)=>f(i*Math.PI/180).map(n=>n.toFixed(2)).join(',')).join(' ');
   return `<polyline points="${d}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>`;
 }
 for(let i=0;i<36;i++)html+=path(t=>line(i*Math.PI/18,t),'#83dace',1.5,.5);
 for(let i=0;i<12;i++)html+=path(t=>line(t,i*Math.PI/6),'#83dace',1.3,.42);
 const curve=t=>line((twist?3:1)*t,twist?-t:0);
 return html+path(curve,'#102d36',9,1)+path(curve,'#ffd17a',4.5,1)+`<text x="280" y="397" fill="#ffcf74">${twist?'3z − δ':'z'}</text>`;
}
function draw(){
 const fill=step===2;
 $('recipeE').setAttribute('aria-pressed',E);$('recipeX').setAttribute('aria-pressed',!E);
 steps.forEach((b,i)=>b.setAttribute('aria-pressed',i===step));
 const names=edges.filter(p=>p.includes(selected)).flat().filter(v=>v!==selected);
 const match=(E?bars:pairs).find(p=>p.includes(selected));
 const other=match?.find(f=>f!==selected);
 const text=step===0?['Start with a piece with boundary','Each numbered dot stands for a three-dimensional face. A line means two faces meet along a torus. Select a dot to see its neighbors.',`Face ${selected} touches ${names.join(', ')}. Watch what happens to it when you join the faces.`]:
 step===1?E?['Connect four pairs','Attach a bridge, called a bar, between each pair of faces. Dashed lines show the new connections. In the bar from 23 to 25, two curves on a punctured torus cross once.',`Face ${selected} joins ${other}. Switch to X to compare its partner.`]:
 ['Pair some faces and fold others','This diagram shows the quotient, where two copies are treated as one. Two pairs join directly. A dotted ring marks a face folded onto itself.',other?`Face ${selected} pairs with ${other}.`:`Face ${selected} folds onto itself.`]:
 E?['Cap four circuits','The remaining openings form four circuits. Each has a three-torus boundary. Glue in a torus times a disk, choosing which boundary loop becomes the rim of that disk.',`Cap ${cap} uses these corners · ${caps[cap].map(p=>p.join('–')).join(', ')}.`]:
 ['Change one loop','After completing the quotient, take out a thickened torus. The gold line shows which loop bounds a disk when it goes back. This drawing shows two directions on the three-torus boundary.',twist?'For X the loop goes three times along z and once backwards along δ.':'Filling along z gives the ordinary four-sphere.'];
 ['storyTitle','storyBody','selection'].forEach((id,i)=>$(id).textContent=text[i]);
 $('graphCount').textContent=fill?(E?'4 circuits':'Filling slope'):step===1?(E?'4 bars':'2 pairs · 4 folds'):'8 faces · 12 corners';
 $('assembly').innerHTML=fill&&!E?surgery():map();
 $('assembly').setAttribute('aria-label',fill&&!E?'The filling loop on a torus':'Select a numbered face to trace its connections.');
 $('graphKey').innerHTML=fill?(E?caps.map((_,i)=>`<button aria-pressed="${cap===i}">Cap ${i}</button>`).join(''):
 ['Standard · z','X · 3z − δ'].map((t,i)=>`<button aria-pressed="${twist===!!i}">${t}</button>`).join('')):
 step===0?'Select a face · gold lines show where it meets others':E?'Solid lines · corners &nbsp; / &nbsp; Dashes · bars':'Dashes · pairs &nbsp; / &nbsp; Rings · folds';
 $('graphKey').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(E)cap=i;else twist=!!i;draw();$('graphKey').children[i].focus({preventScroll:true})});
 $('go').textContent=['Join the faces →','Fill the openings →',E?'Relax the E mesh ↓':'See the E simulation ↓'][step];
 $('deep').href=!E&&fill?'four-sphere/skeleton/flow.html#surgery':'four-sphere/skeleton/#wiring';
 $('deep').textContent=!E&&fill?'Torus surgery ↗':'Full diagram ↗';
}
function choose(e){
 const f=Number(e.target.closest('[data-face]')?.dataset.face);
 if(!f)return;
 selected=f;
 if(step===2)cap=caps.findIndex(p=>p.flat().includes(f));
 draw();
 if(e.type==='keydown')$('assembly').querySelector('[data-face="'+f+'"]').focus({preventScroll:true});
}
$('assembly').onclick=choose;
$('assembly').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(e)}};
$('recipeE').onclick=()=>{E=true;draw()};
$('recipeX').onclick=()=>{E=false;draw()};
steps.forEach((b,i)=>b.onclick=()=>{step=i;draw()});
$('go').onclick=()=>{if(step===2){location.hash='willmore';$('willmore').scrollIntoView()}else{step++;draw();if(innerWidth<=765)$('construction').scrollIntoView()}};
draw();
})();
