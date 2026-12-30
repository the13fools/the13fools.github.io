(function(){
'use strict';
const $=id=>document.getElementById(id);
const search=$('search');
const labels={disk:'The disk',rim:'The rim',slices:'The slices',test:'The test',proof:'One solution',collapse:'Why 120°?',cone:'The cone',weights:'One rotation, three modes',modes:'Inside the spinor',spinor:'Spinor on a loop',spin:'The minus sign',twists:'Four twist types',tip:'Meet at the tip',gap:'Why red stays put',target:'Why both point down',open:'Why only 00?',pairs:'Pairs',odd:'The odd count',twice:'The factor of two',match:'The contradiction'};
function resume(){
 let name;
 try{name=sessionStorage.getItem('spheres-guide-step')}catch{}
 if(!Object.hasOwn(labels,name))return;
 for(const a of document.querySelectorAll('.mast > a,footer > a:first-child')){
  a.href='./#'+name;
  a.textContent='← Guide · '+labels[name];
 }
}
resume();
const fold=text=>text.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/\^/g,'');
const groups=Array.from(document.querySelectorAll('#groups details'),group=>({
 group,topic:fold(group.querySelector('summary').textContent),
 items:Array.from(group.querySelectorAll('a'),a=>({a,text:fold(a.textContent)}))
}));
let filtering=false;
function filter(){
 const words=fold(search.value.trim()).split(/\s+/).filter(Boolean);
 let total=0;
 for(const g of groups){
  let count=0;
  if(!filtering&&words.length)g.last=g.group.open;
  for(const {a,text} of g.items){
   a.hidden=!words.every(w=>text.includes(w)||(w.length>=3&&g.topic.includes(w)));
   if(!a.hidden)count++;
  }
  g.group.hidden=!count;
  if(words.length)g.group.open=!!count;
  else if(filtering)g.group.open=g.last;
  total+=count;
 }
 filtering=!!words.length;
 $('count').textContent=total+(total===1?' study':' studies');
 $('empty').hidden=!!total;
}
function jump(){
 const section=$(location.hash.slice(1));
 if(section?.matches('details')){section.open=true;section.scrollIntoView()}
}
search.oninput=filter;
window.addEventListener('hashchange',jump);
window.addEventListener('pageshow',()=>{filter();resume()});
filter();jump();
})();
