(()=>{
'use strict';
const $=id=>document.getElementById(id),m=buildBridge(),{steps,items,frames}=movie(m);
let tracking=false;
const overview=fillingMap($('map'),m,{steps,items,frames},id=>{
 stop();
 const item=items[id];
 if(item.dies)jump(item.dies-1,item.removedBy,0);
 else if(item.born)jump(item.born-1,item.facet,1);
 else itemInfo(id);
},()=>tracking);
const parts=['H₂H₃σ','H₂B₃','−H₃B₂','K(a) × P₆B','6 A × K(b)','2 L₃(a) × P₃L₂(b)','−3 L₂(a) × P₂L₃(b)'];
const ids=[0,1,2,3,4],colorIn=['#ff9357','#ffc08b','#eb7049','#ffd09c'],colorOut=['#56ebbc','#6ecbff','#39c5bf','#96fada'];
const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]);
const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
const avg=vs=>vs.reduce((s,p)=>add(s,p,1/vs.length),[0,0,0]);
const without=(i,j)=>ids.filter(k=>k!==i&&k!==j);
const fmt=([n,a,b])=>{
 const s=[a?(a===1?'':a)+'a':'',b?(b===1?'':b)+'b':''].filter(Boolean).join('+');
 return n===1?s:s?'('+s+')D'+n:'D'+n;
};
const sign=k=>k>0?'+':'−';
const label=([k,...x])=>sign(k)+'['+x.map(fmt).join(' | ')+']';
const lineages=items.map(({born,dies})=>(born?'Born in move '+born:'From C')+(dies?' · removed in move '+dies:' · survives to C′'));
let pairTime=null;
let index=0,u=0,focus=-1,apart=false,seq=false,raf=0,last,phase='',shown='',layout;
function positions(s){
 const [small,large]=s.I.length<s.J.length?[s.I,s.J]:[s.J,s.I],v=[];
 if(small.length===2){
   // The line between the two poles crosses the inside of the equator.
   v[small[0]]=[0,0,1.47];v[small[1]]=[0,0,-1.02];
   large.forEach((id,j)=>{const a=2*Math.PI*j/3;v[id]=[1.43*Math.cos(a),1.43*Math.sin(a),0]});
 }else{
   v[small[0]]=[.13,-.1,.10];
   large.forEach((id,j)=>v[id]=[[1,1,1],[-1,-1,1],[1,-1,-1],[-1,1,-1]][j]);
 }
 return v;
}
function paint({sheet,rod,dot}){
 const {I,J}=steps[index],v=layout;
 const t=Math.max(0,Math.min(1,(u-.22)/.56));
 const point=mix(avg(J.map(j=>v[j])),avg(I.map(i=>v[i])),t);
 function triangle(a,b,c,color,alpha){
   sheet((x,y)=>mix(mix(a,b,x),c,y),1,1,color,alpha);
 }
 function tet(p,col,alpha,radius){
   for(let i=0;i<4;i++){
     dot(p[i],radius*1.35,col);
     for(let j=0;j<i;j++){
       rod(p[i],p[j],radius,col);
       for(let k=0;k<j;k++)triangle(p[i],p[j],p[k],col,alpha);
     }
   }
 }
 if(pairTime!==null){
   const raw=without(focus).map(i=>v[i]),center=avg(raw);
   const d=Math.max(0,1-pairTime/.76),r=Math.min(1,(1-pairTime)/.17);
   const x=Math.cos(.04),y=-Math.sin(.04);
   if(r>0)for(const j of [-1,1]){
     const p=raw.map(q=>add(mix([0,0,0],add(q,center,-1),r*.74),[x,y,0],j*d*1.05));
     tet(p,j<0?'#ffa075':'#b69bff',.36,.018);
     if(!d)break;
   }
   return;
 }
 if(u<=.22||u>=.78){
   const before=u<=.22,list=before?I:J;
   const gap=apart?Math.max(0,before?1-u/.22:(u-.78)/.22):0;
   list.forEach((id,j)=>{
     if(focus>=0&&focus!==id)return;
     const face=without(id).map(l=>v[l]),center=avg(face);
     const f=gap*(list.length===1?0:list.length===2?.92:1.08);
     const away=list.length===2?[0,0,Math.sign(center[2])*.52]:center;
     const p=face.map(a=>add(mix(a,center,gap*(list.length===1?0:.18)),away,f));
     tet(p,(before?colorIn:colorOut)[j],focus>=0?.55:.31,.022);
     const shared=before?J:I;
     const gold=shared.map(l=>p[without(id).indexOf(l)]);
     if(gold.length===3)triangle(...gold,'#ffcb58',.56);
     if(gold.length<4)gold.forEach((a,k)=>{
       dot(a,.049,'#ffe08b');
       for(let j=0;j<k;j++)rod(a,gold[j],.036,'#ffd479');
     });
   });
 }else{
   // A cone from the moving point to each ridge of the common rim.
   const lines=new Set(),faces=new Set();
   for(const i of I)for(const j of J){
     const tri=without(i,j);
     triangle(...tri.map(k=>v[k]),'#66b5c9',.11);
     for(const k of tri)for(const l of tri)if(k<l){
       const key=k*5+l;if(lines.has(key))continue;lines.add(key);
       rod(v[k],v[l],.016,'#99d9e0');
       triangle(v[k],v[l],point,'#ffca6f',.16);
       faces.add(k);faces.add(l);
     }
   }
   for(const id of faces){
     const col=I.includes(id)?'#77dfca':'#ffae77';
     dot(v[id],.044,col);rod(v[id],point,.018,'#ffce70');
   }
   dot(point,.079,'#ffdd70');
 }
}
layout=positions(steps[0]);
const viewer=spatial($('view'),paint);
function home(){viewer?.view(.04,.41,2.05);viewer?.draw()}
function showLabels(on){
 $('labels').hidden=!on;
 $('analogy').hidden=on;
 $('mode').textContent=on?'← Back to the picture guide':'Inspect signed tetrahedra →';
 $('mode').setAttribute('aria-expanded',on);
}
$('mode').onclick=()=>{showLabels($('labels').hidden);if($('labels').hidden)jump(index,-1,u)};
function itemInfo(id){
 showLabels(true);
 const o=items[id];
 $('inspect').textContent='#'+(id+1)+'  '+label(o.term)+' · '+lineages[id];
 const term=o.term,opposite=[-term[0],...term.slice(1)];
 const leaving=o.dies===index+1;
 $('why').textContent='Tetrahedron '+(id+1)+' · '+lineages[id]+(leaving?' · '+label(term)+' cancels with '+label(opposite)+' from −∂W.':'');
 $('match').hidden=!leaving;
 $('match').onclick=()=>watch(id);
 $('source').hidden=!o.born;$('death').hidden=!o.dies;
 $('source').onclick=()=>jump(o.born-1,o.facet,1);
 $('death').onclick=()=>jump(o.dies-1,o.removedBy,0);
}
function selectFace(i){
 stop();
 const s=steps[index];focus=i;phase='';
 u=s.I.includes(i)?0:1;
 refresh();itemInfo(s.faces[i].index);
}
function faces(){
 const s=steps[index];
 $('simplex').textContent=label(s.term);
 $('stepNo').textContent='Move '+(index+1)+' / '+steps.length;
 $('thread').replaceChildren('Where do the new pieces go? ');
 for(const j of s.J){
   const o=items[s.faces[j].index],b=document.createElement('button');
   b.textContent='#'+(o.index+1)+' → '+(o.dies?'move '+o.dies:'finish');
   b.onclick=()=>o.dies?jump(o.dies-1,o.removedBy,0):jump(index,j,1);
   $('thread').append(b);
 }
 $('film').value=index+1;$('prev').disabled=!index;$('next').disabled=index===steps.length-1;
 $('faces').replaceChildren();
 for(const i of [...s.I,...s.J]){
   const btn=document.createElement('button'),old=s.I.includes(i);
   btn.dataset.i=i;
   const term=items[s.faces[i].index].term;
   btn.innerHTML=`<i class="${old?'in':'out'}">${old?'Remove':'Add'} · f${i}</i> <span>${label(term)}</span>`;
   btn.onclick=()=>selectFace(i);$('faces').append(btn);
 }
 $('why').textContent='Orange leaves the filling. Green enters it. Face fᵢ omits vertex i.';
 $('match').hidden=$('source').hidden=$('death').hidden=true;
 $('inspect').textContent='Term '+(s.number+1)+' of W before reordering · '+parts[s.part];
 phase=shown='';
}
function refresh(){
 const s=steps[index],after=u>=.78,middle=u>.22&&!after;
 const now=after?'after':middle?'middle':'before';
 $('time').value=u*1000;
 $('clear').hidden=focus===-1;
 for(const b of $('faces').children)b.setAttribute('aria-pressed',String(+b.dataset.i===focus));
 if(phase!==now){
   phase=now;overview(index,after,focus);
   if(!tracking)$('traceNote').textContent='Try five moves. Watch #136 appear in move 1, wait through three swaps, then cancel in move 5.';
   if(tracking)$('traceNote').textContent=index===0&&!after?'Two orange tetrahedra will be replaced by three. Watch for the white ring.':index===4?(after?'#136 has cancelled. The two gold boundary faces remain.':'Now #136 is orange. Move 5 removes it.'):'The white ring marks #136. It stays put as other pieces change.';
   $('guide').dataset.phase=now;
   for(const [key,state] of [['in','before'],['mid','middle'],['out','after']])
     $(key).setAttribute('aria-pressed',state===now);
   $('swap').textContent='In 3D · '+s.I.length+' → '+s.J.length+' tetrahedra';
   const guides=[
    '',
    'A new point inside one tetrahedron connects to all four outer faces.',
    'Two tetrahedra share a gold triangle. Replace it with a gold edge. Each of the triangle’s three sides now forms a tetrahedron with that edge.',
    'Three tetrahedra meet along a gold edge. Replace it with a triangle shared by just two tetrahedra, one on each side.',
    'Four tetrahedra share a point. Remove the internal walls to leave one tetrahedron.'
   ];
   $('guideText').textContent=guides[s.I.length]+(apart?' Turn off “Separate pieces” to see the shared parts.':' The same '+s.I.length*s.J.length+' triangles stay on the outside.');
   const shape=['','a point','an edge','a triangle','a tetrahedron'];
   const before=frames[index].length;
   $('phase').textContent=focus>=0?'Selected tetrahedron #'+(s.faces[focus].index+1):middle?'Inside the 4-simplex':(after?'After · '+s.J.length+' added':'Before · '+s.I.length+' to remove');
   $('explain').textContent=middle?
     'The gold point sweeps from the center of '+shape[s.J.length]+' to the center of '+shape[s.I.length]+'. The cut now consists of '+s.I.length*s.J.length+' small tetrahedra. Its outer triangles stay fixed.':
     ((after?s.J:s.I).length===1?'A single tetrahedron fills this region':(after?'The new tetrahedra meet along ':'The old tetrahedra meet along ')+shape[after?s.I.length:s.J.length])+'. Remove '+s.I.length+' and add '+s.J.length+'. The filling goes from '+before+' to '+s.total+' tetrahedra. The torus boundary stays fixed.';
 }
 const state=index+(after?1:0);
 if(shown!==state){
   shown=state;
   $('population').textContent=frames[state].length+' tetrahedra';
   $('blocks').replaceChildren();
   for(const id of frames[state]){
     const o=items[id],b=document.createElement('button');
     b.title='#'+(id+1)+' '+label(o.term)+' · '+lineages[id];
     b.setAttribute('aria-label',b.title);
     b.className=after&&o.born===state?'enter':!after&&o.dies===state+1?'leave':'';
     b.onclick=()=>{stop();focus=-1;refresh();itemInfo(id);for(const el of $('blocks').children)el.classList.toggle('active',el===b)};
     $('blocks').append(b);
   }
 }
 viewer?.draw();
}
function jump(n,f=-1,v=0){
 stop();index=n;u=v;focus=f;layout=positions(steps[index]);faces();refresh();
 if(f>=0)itemInfo(steps[index].faces[f].index);
}
function watch(id){
 const o=items[id],k=o.term[0];
 jump(index,o.removedBy,0);
 viewer?.view(.04,.41,2.25);
 const start=performance.now();
 function meeting(now){
   pairTime=Math.min(1,(now-start)/3300);
   $('phase').textContent=pairTime===1?'Cancelled · coefficient 0':sign(k)+'1 in the filling    /    '+sign(-k)+'1 from the new boundary';
   $('explain').textContent=label(o.term)+'  '+label([-k,...o.term.slice(1)])+'  =  0. The two terms have identical labels and opposite orientations.';
   viewer?.draw();
   if(pairTime<1)raf=requestAnimationFrame(meeting);
   else raf=0;
 }
 meeting(start);
}
function stop(){
 if(tracking){
  tracking=false;
  $('follow').textContent='Follow #136';
  $('traceNote').textContent=index===4&&u>=.78?'#136 has cancelled. The two gold boundary faces remain.':'Replay moves 1–5 to trace the white ring.';
  overview(index,u>=.78,focus);
 }
 if(pairTime!==null){pairTime=null;phase='';refresh()}
 cancelAnimationFrame(raf);raf=0;$('play').textContent=u===1?'Replay move':'Play one move';$('run').textContent='Play sequence';
}
function play(all){
 if(raf&&pairTime===null){stop();return}
 seq=all;focus=-1;
 if(pairTime!==null)stop();
 faces();
 if(u>=1){
   if(all){index=(index+1)%steps.length;layout=positions(steps[index]);faces()}
   u=0;
 }
 last=performance.now();
 $(all?'run':'play').textContent='Pause';
 function animate(now){
   const dt=Math.max(0,Math.min(.12,(now-last)/1000));last=now;
   if(u===1){
     if(!seq||index===steps.length-1||(tracking&&index===4))return stop();
     index++;u=0;layout=positions(steps[index]);faces();
   }
   u=Math.min(1,u+dt/(tracking?2.3:seq?Number($('speed').value):4.4));
   refresh();raf=requestAnimationFrame(animate);
 }
 raf=requestAnimationFrame(animate);
}
$('follow').onclick=()=>{
 if(tracking)return stop();
 $('reset').click();tracking=true;$('follow').textContent='Stop tracing';play(true);
};
$('play').onclick=()=>play(false);$('run').onclick=()=>play(true);
$('film').oninput=e=>jump(+e.target.value-1);
$('time').oninput=e=>{stop();if(focus>=0)phase='';focus=-1;u=+e.target.value/1000;refresh()};
$('prev').onclick=()=>jump(index-1);$('next').onclick=()=>jump(index+1);
$('reset').onclick=()=>{showLabels(false);apart=false;$('separate').setAttribute('aria-pressed',false);jump(0);home()};$('home').onclick=home;
$('find').onchange=e=>{
 const count=+e.target.value;
 for(let k=1;k<=steps.length;k++){
   const n=(index+k)%steps.length;
   if(count&&steps[n].I.length===count){jump(n);break}
 }
 e.target.value='';
};
$('separate').onclick=()=>{$('separate').setAttribute('aria-pressed',apart=!apart);phase='';refresh()};
$('clear').onclick=()=>jump(index,-1,u);
for(const [id,v] of [['in',0],['mid',.5],['out',1]])$(id).onclick=()=>jump(index,-1,v);
$('check').textContent='✓ All '+frames.length+' boundaries equal σ';
window.addEventListener('blur',stop);
jump(0);home();
})();
