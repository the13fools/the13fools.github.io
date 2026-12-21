// Bookmarks from the former single-page workshop.
function route(){
 const hash=location.hash;
 if(new URLSearchParams(location.search).has('face') ||
    (hash && !document.getElementById(hash.slice(1)))){
   location.replace('workshop.html'+location.search+(hash||'#construction'));
 }
}
route();
addEventListener('hashchange',route);
const $=id=>document.getElementById(id);
function project(a,b){
 const x=Math.sin(a)*Math.cos(b), y=Math.sin(b), z=Math.cos(a)*Math.cos(b);
 return [240+120*x,134-120*(.94*y-.341*z)];
}
function curve(f,start,end){
 return Array.from({length:61},(_,i)=> (i?'L':'M')+f(start+(end-start)*i/60).map(v=>v.toFixed(2)).join(',')).join('');
}
// Draw only the front hemisphere. At the rim the rotated depth is zero.
const tilt=.348;
for(let i=-5;i<=5;i++){
 const longitude=curve(b=>project(i*.29,b),-Math.atan(Math.cos(i*.29)/Math.tan(tilt)),Math.PI/2);
 const lat=i*.235;
 const limit=Math.acos(-Math.tan(lat)*Math.tan(tilt));
 const latitude=curve(a=>project(a,lat),-limit,limit);
 $('grid').innerHTML+=`<path d="${longitude} ${latitude}"/>`;
}
const path=t=>project(.86-1.55*t,.04+.66*t);
function draw(){
 const t=+$('distance').value/100;
 $('arc').setAttribute('d',curve(path,t,1));
 $('points').innerHTML=[path(1),project(.23,1.08),project(-.45,-.34),project(.32,-.29),path(t)].map(([x,y],i)=>{
 const color=['#ffcd70','#92ece1','#92ece1','#92ece1','#ff966b'][i];
 const dx=[-19,13,-18,-21,12][i];
 return `<circle cx="${x}" cy="${y}" r="${i===4?6:8}" stroke="#10313b" stroke-width="2" fill="${color}"/><text x="${x+dx}" y="${y+5}" fill="${color}" font-family="monospace" font-size="17">${i+1}</text>`;
 }).join('');
 $('readout').textContent=t===1?'1 and 5 meet. This is the pair behind the label “15”.':t>.5?'The gap shrinks. The other four points stay put.':'Slide right to see how a pair gives a face its name.';
}
$('distance').oninput=draw;
draw();
const groups=[...document.querySelectorAll('#groups details')];
function filter(){
 const q=$('search').value.toLowerCase().trim();
 for(const group of groups){
  const all=group.querySelector('summary').textContent.toLowerCase().includes(q);
  for(const a of group.querySelectorAll('a'))a.hidden=!all&&!a.textContent.toLowerCase().includes(q);
  group.hidden=!group.querySelector('a:not([hidden])');
  group.open=!!q&&!group.hidden;
 }
 document.querySelector('.features').hidden=!!q;
 document.querySelector('.transport').hidden=!!q;
 $('empty').hidden=groups.some(g=>!g.hidden);
}
$('search').oninput=filter;
filter();
