'use strict';
const $=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const entries=records.map(([id,date,topic,state,short,title,result,method,prediction,interpret,refs])=>({id,date,topic,state,short,title,result,method,prediction,interpret,refs}));
const unique=a=>Array.from(new Set(a));
const stamp=date=>new Date(date+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
$('updated').textContent='Updated '+stamp(entries.at(-1).date);
const badges={Observed:'Observation',Mixed:'Mixed',Negative:'Negative',Held:'Prediction held',Verified:'Verified',Open:'Open'};
const facts=e=>['method','prediction','interpret'].map((s,i)=>e[s]?`<p><b>${['Method','Prediction recorded before the run','Interpretation'][i]}</b>${esc(e[s])}</p>`:'').join('');
$('entries').innerHTML=entries.slice().reverse().map(e=>`<details class="entry" data-state="${e.state}" id="${e.id}"><summary>
<span class="stamp">${stamp(e.date)} · ${e.topic}<b class="badge">${badges[e.state]}</b></span><strong>${esc(e.title)}</strong><span>${esc(e.result)}</span></summary>
<div class="body">${facts(e)}<div class="refs">${e.refs.map(([name,url])=>`<a href="${esc(url)}">${esc(name)}</a>`).join('')}<a href="#${e.id}">Permalink</a></div></div></details>`).join('');
function choices(id,key,dict={}){
 unique(entries.map(e=>e[key])).forEach(v=>$(id).add(new Option(dict[v]||v,v)));
}
choices('topic','topic');choices('verdict','state',badges);
function filter(){
 let count=0;
 for(const e of entries){
  const show=(!$('topic').value||e.topic===$('topic').value)&&(!$('verdict').value||e.state===$('verdict').value)&&
   [e.title,e.result,e.method,e.interpret,e.prediction,e.id,e.topic,e.short].join(' ').toLowerCase().includes($('q').value.trim().toLowerCase());
  $(e.id).hidden=!show;if(show)count++;
 }
 $('count').textContent=`${count} of ${entries.length} entries`+(count?'':' · Clear filters to see more.');
 $('expand').disabled=!count;expandLabel();
}
const vis=()=>Array.from(document.querySelectorAll('.entry:not([hidden])'));
function expandLabel(){$('expand').textContent=vis().length&&vis().every(x=>x.open)?'Collapse all':'Expand all'}
$('expand').onclick=()=>{let expand=vis().some(x=>!x.open);vis().forEach(x=>x.open=expand);expandLabel()};
$('entries').addEventListener('toggle',expandLabel,true);
for(const key of ['q','topic','verdict'])$(key).addEventListener('input',filter);
function jump(){
 const node=$(location.hash.slice(1)); if(!node?.classList.contains('entry'))return;
 if(node.hidden){for(const k of ['q','topic','verdict'])$(k).value='';filter()}
 node.open=true;node.querySelector('summary').focus({preventScroll:true});requestAnimationFrame(()=>node.scrollIntoView({block:'start'}));
}
addEventListener('hashchange',jump);
document.addEventListener('click',ev=>{const a=ev.target.closest('a');if(a&&a.getAttribute('href')===location.hash)jump()});
function toggle(id,key,fn){
 $(id).querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
  $(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
  fn(btn.dataset[key]);
 });
}
function timeline(view){
 const by=view==='time'?'date':'topic';
 $('how').textContent=view==='time'?'Select a study to read its entry. Studies run from left to right within each date.':'Follow each question from the earliest study to its latest result.';
 $('timeline').innerHTML=unique(entries.map(e=>e[by])).map(x=>`<div class="trow"><div class="tlab">${by==='date'?stamp(x):x}</div><div class="marks">${entries.filter(e=>e[by]===x).map(e=>`<a href="#${e.id}" class="pill" data-state="${e.state}" title="${esc(e.title)}">${esc(e.short)}</a>`).join(by==='date'?'':'<span aria-hidden="true">→</span>')}</div></div>`).join('');
}
filter();timeline('time');toggle('mode','view',timeline);
let law='ordinary',focus=null;
const notes={H:'H measures alignment across signed walks of different lengths. The selected group is the top 64 of a separate pool of 4,096 graphs by H.',A:'A measures how often two members agree on an outsider, counting both shared edges and shared nonedges. Zero means equal agreement and disagreement.',degree:'Average number of neighbors of a clique member, including the other seven. Agreement can change even when every degree stays fixed.'};
const label={H:'Signed walk score H',A:'Signed agreement A',degree:'Mean clique degree'};
const fixed=(x,p=3)=>Number(x).toFixed(p).replace(/^-0\.000$/,'0.000');
function describe(r){
 $('sample').textContent=`${r.selected?'Selected':'Fresh'} · h = ${fixed(r.h)} · ${r.cap}/8 in the best 45° cap. H = ${fixed(r.H)}, A = ${fixed(r.A)}, degree = ${fixed(r.degree,2)}.`;
}
function plot(){
 const key=$('measure').value, include=$('selected').checked;
 const base=runs.filter(r=>r.law===law), data=base.filter(r=>include||!r.selected);
 const fresh=base.filter(r=>!r.selected), chosen=base.filter(r=>r.selected);
 $('orange').hidden=!include;
 $('metricNote').textContent=notes[key];
 $('lawLabel').textContent=law==='ordinary'?'Ordinary planting':'Degree-preserving';
 const ratio=g=>g.filter(r=>r.cap===8).length+' / '+g.length;
 const rate=(l,v)=>`<div class="rate"><span>${l}</span><b>${v}</b></div>`;
 $('rates').innerHTML=rate('Fresh rank correlation',correlations[law][key])+rate('Full caps · fresh',ratio(fresh))+(include?rate('Full caps · selected',ratio(chosen)):'');
 const svg=$('chart'),width=Math.max(240,svg.parentElement.clientWidth),height=310;
 const l=44,w=width-l-15,t=28,h=228;
 const values=base.map(r=>r[key]),lo=Math.min(...values),hi=Math.max(...values);
 const low=lo-.04*(hi-lo),high=hi+.04*(hi-lo);
 const X=x=>l+(x-low)/(high-low)*w,Y=y=>t+h-(y-.15)/.75*h;
 const line=(x,y,xx,yy,style='stroke="var(--line)"')=>`<line x1="${x}" y1="${y}" x2="${xx}" y2="${yy}" ${style}/>`;
 const text=(x,y,val,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${esc(val)}</text>`;
 svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
 let markup=text(l,15,'Tightness h','start');
 for(const y of [.2,.3,.4,.5,.6,.7,.8,.9])markup+=line(l,Y(y),l+w,Y(y))+text(l-7,Y(y)+4,y.toFixed(1),'end');
 const ticks=width<420?4:6;
 for(let i=0;i<ticks;i++){const x=lo+(hi-lo)*i/(ticks-1);markup+=text(X(x),t+h+21,fixed(x,key==='degree'?1:3))}
 markup+=text(l+w/2,302,label[key]);
 markup+=line(l,Y(Math.SQRT1_2),l+w,Y(Math.SQRT1_2),'stroke="var(--teal)" stroke-dasharray="5 4" stroke-width="1.7"');
 const p=data.find(r=>r.seed===focus);
 for(const r of data){
  const x=X(r[key]),y=Y(r.h);
  const attr=`class="point${p===r?' chosen':''}" data-seed="${r.seed}" opacity="${r.selected?0.77:0.58}"`;
  markup+=r.selected?`<rect ${attr} fill="var(--amber)" x="${x-3}" y="${y-3}" width="6" height="6" transform="rotate(45 ${x} ${y})"/>`:`<circle ${attr} fill="var(--blue)" cx="${x}" cy="${y}" r="3.3"/>`;
 }
 svg.innerHTML=markup;
 $('seed').replaceChildren(...data.slice().sort((a,b)=>a.seed-b.seed).map(r=>new Option(r.seed,r.seed)));
 $('seed').value=(p||data[0]).seed;describe(p||data[0]);
 const tip=$('tip');tip.hidden=true;
 function pick(seed){
  const r=data.find(r=>r.seed===Number(seed));if(!r)return;focus=r.seed;
  svg.querySelector('.chosen')?.classList.remove('chosen');
  const el=svg.querySelector(`[data-seed="${focus}"]`);
  el.classList.add('chosen');svg.appendChild(el);$('seed').value=focus;describe(r);
  tip.innerHTML=`Seed ${r.seed} · ${r.cap}/8<br>${key} = ${fixed(r[key])}<br>h = ${fixed(r.h)}`;
  tip.hidden=false;tip.style.left=Math.max(0,Math.min(width-tip.offsetWidth,X(r[key])+8))+'px';tip.style.top=Math.max(0,Y(r.h)-80)+'px';
 }
 svg.onpointerover=e=>{if(e.target.dataset.seed)pick(e.target.dataset.seed)};
 svg.onclick=e=>{if(e.target.dataset.seed){pick(e.target.dataset.seed);$('sample').parentElement.open=true}};
 svg.onpointerleave=()=>tip.hidden=true;
 $('seed').onchange=()=>pick($('seed').value);
}
toggle('law','law',v=>{law=v;focus=null;plot()});
$('selected').onchange=plot;$('measure').onchange=plot;new ResizeObserver(plot).observe($('scatter'));
plot();jump();
