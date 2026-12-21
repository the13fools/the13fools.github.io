(()=>{
const $=id=>document.getElementById(id),slider=$('foldTime'),buttons=[...$('foldSteps').children];
const colors=['#ff8153','#35e4b9','#b492ff'],gold='#ffce61',tau=2*Math.PI;
let mode=0,raf;
const cyclic=(i,x,y,z)=>{const p=[];p[i]=x;p[(i+1)%3]=y;p[(i+2)%3]=z;return p};
function map(p,t){
 if(t===0)return p;
 const q=borromeanChart(p.map(x=>x/2));
 if(!q)return p;
 const r=Math.hypot(...q),k=r>2.24?(2.24+.42*(1-Math.exp(-(r-2.24)/.42)))/r:1;
 return p.map((x,i)=>x*(1-t)+t*k*q[i]);
}
const viewer=spatial($('faces'),({sheet,path,dot,rod})=>{
 const t=slider.value/1000;
 if(mode<2){
   for(let i=0;i<(mode?3:1);i++)for(const s of mode?[-1,1]:[1]){
     const col=colors[(i+2)%3];
     if(mode&&$('focusWall').checked&&(i!==0||s!==1))continue;
     for(const sign of [-1,1]){
       function F(u,v){
         // Trim a neighborhood of each corner, the omitted chart point.
         let z=2*v-1;
         if(!mode)return [u*Math.sin(t*Math.PI/2)-.4,sign*u*Math.cos(t*Math.PI/2),z];
         if(u+Math.abs(z)>1.94){const k=1.94/(u+Math.abs(z));u*=k;z*=k}
         return map(cyclic(i,s,sign*u,z),t);
       }
       if(!(sign===1&&t===1)){
         const tint=mode&&!$('focusWall').checked?col:sign>0?'#5bb6f7':'#efaa7f';
         sheet(F,32,64,tint,mode&&!$("focusWall").checked?.085:.42);
         for(let j=1;j<=4;j++)path(v=>F(j/4,v),mode?32:1,mode?.005:.009,tint);
         for(let j=0;j<=6;j++)path(v=>F(v,j/6),mode?16:1,mode?.005:.009,tint);
       }
       if(!mode||i===0&&s===1)dot(F(.72,.69),.07,gold);
       if(!mode)dot(F(1,.5),.082,colors[0]);
     }
     if(!mode)path(v=>[-.4,0,2*v-1],1,.043,col,true);
   }
   if(!mode)return;
 }
 for(let i=0;i<3;i++)for(const s of [-1,1]){
   const F=x=>map(cyclic(i,x,s,0),mode===1?t:1);
   const points=[-1,-.5,.5,1].map(F);
   points.forEach((a,j)=>{dot(a,.042,colors[i]);if(j)rod(points[j-1],a,.042,colors[i])});
 }
 if(mode===1)return;
 const jade=(u,v)=>[0,4*u-2,2*v-1];
 const violet=(u,v)=>{
   const x=2*u-1,z=4*v-2;
   return [x,2.5*(1-Math.abs(x))*Math.min(1,2-Math.abs(z)),z];
 };
 if($('disks').checked)for(const [f,i] of [[jade,1],[violet,2]]){
   sheet(f,20,32,colors[i],.30);
   for(let j=1;j<10;j++)path(v=>f(j/10,v),16,.007,colors[i]);
   for(let j=1;j<12;j++)path(u=>f(u,j/12),12,.007,colors[i]);
 }
 const route=d=>d<=4?[d-2,1,0]:d<=6?[2,5-d,0]:d<=10?[8-d,-1,0]:[-2,d-11,0];
 const hits=[1.4,2,2.6,8];
 hits.forEach((d,i)=>dot(route(d),.08,d<=12*t+1e-6?gold:'#ffffff'));
 for(const [a,b] of [[0,4],[4,6],[6,10],[10,12]])if(12*t>a)rod(route(a),route(Math.min(b,12*t)),.056,gold);
 dot(route(12*t),.115,gold);
 $('word').textContent=['B','A','B⁻¹','A⁻¹'].filter((_,i)=>hits[i]<=12*t+1e-6).join('  ')||'Start';
});
if(!viewer)return;
const notes=[
 'Look at just the +X face. Its violet midline stays fixed. Fold the two halves outward. The two gold marks coincide, as do the rust endpoints. Drag to look along the hinge.',
 'Now every face folds along its own colored line. Follow the same gold pair on +X. Each pair of half-faces lands on a shared patch. At the end, look for the rust ring in the XY plane, jade in YZ and violet in ZX.',
 'Span jade with a flat disk A and violet with a bent disk B. The arch keeps B clear of A. Follow gold around rust. Each white bead is a passage through a disk. Watch the order, including the return crossings.'
];
function stop(){cancelAnimationFrame(raf);raf=0;$('foldPlay').textContent=mode===2?'Trace rust':'Play fold'}
function select(i){
 mode=i;stop();slider.value=[0,0,0][i];
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 $('wallControls').hidden=i!==1;$('diskControls').hidden=i!==2;$('foldNote').textContent=notes[i];
 $('foldStart').textContent=['Flat','Cube','Start'][i];$('foldEnd').textContent=['Paired','Joined','Full circuit'][i];
 viewer.view(...[[.99,.42,1.52],[.55,.49,2.75],[.49,1.29,2.72]][i]);viewer.draw();
}
buttons.forEach((b,i)=>b.onclick=()=>select(i));
slider.oninput=()=>{stop();viewer.draw()};$('disks').onchange=viewer.draw;$('focusWall').onchange=viewer.draw;
$('foldPlay').onclick=()=>{
 if(raf)return stop();
 const from=slider.value==1000?0:+slider.value,start=performance.now();
 $('foldPlay').textContent='Pause';
 function tick(now){
   slider.value=Math.min(1000,from+(now-start)/[4,7,13][mode]);viewer.draw();
   if(+slider.value===1000)stop();else raf=requestAnimationFrame(tick);
 }
 tick(start);
};
select(0);
})();
