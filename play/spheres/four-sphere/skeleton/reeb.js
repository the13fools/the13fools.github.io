// Torus chart (u,v,theta), with u²+v²+h² ≤ 1 for a fixed fourth coordinate h.
function reebStudy(){
 const $=id=>document.getElementById(id),tau=2*Math.PI,{cos,sin,sqrt,max}=Math;
 const gold='#ffca5a',jade='#55e5c2',blue='#79baff',rust='#ff976c',R=1.72;
 let mode,r,end,offset,h,book,glue=false;
 const torus=(a,b,r)=>[(R+r*cos(b))*cos(a),(R+r*cos(b))*sin(a),r*sin(b)];
 const viewer=spatial($('torus'),({sheet,dot,path})=>{
   if(glue){
     for(const sign of [-1,1]){
       const F=(a,b,r=1)=>{
         const [x,y,z]=torus(a,b,r);
         return [sign*1.61+x*.54,y*.54,z*.54];
       };
       for(let i=0;i<16;i++)path(t=>F(i*tau/16,t*tau),48,.005,'#476c7a');
       for(let i=0;i<8;i++)path(t=>F(t*tau,i*tau/8),64,.005,'#476c7a');
       path(t=>F(t*tau,0),96,.026,sign<0?blue:rust);
       path(t=>F(0,t*tau),64,.026,sign<0?rust:blue);
       const a=offset,b=2*offset+.6;
       dot(sign<0?F(a,b):F(b,a),.068,gold);
     }
     return;
   }
   const wall=sqrt(1-h*h);
   if($('cage').checked){
     for(let j=0;j<16;j++)path(t=>torus(j*tau/16,t*tau,wall),56,.005,'#4c7887');
     for(let j=0;j<6;j++)path(t=>torus(t*tau,j*tau/6,wall),96,.005,'#4c7887');
   }
   path(t=>torus(t*tau,0,0),100,.014,jade);
   if(Math.abs(h)>r)return;
   const start=book?Math.abs(h):Math.expm1(h*h/(1-h*h));
   const extent=Math.max(0,end-start);
   function F(u,v){
     const a=start+extent*u*u;
     const q=book?a*a:Math.log1p(a)/(1+Math.log1p(a));
     return torus(offset+(book?0:a),tau*v,sqrt(max(0,q-h*h)));
   }
   // Use a nondegenerate grid near the center by sampling in sqrt(time).
   const cut=$('peel').checked;
   const skin=(u,v)=>F(u,cut?.45+.60*v:v);
   sheet(skin,320,48,'#36aeb4',1,true);
   for(let j=0;j<=6;j++)path(u=>skin(u,j/6),210,.006,'#7ad8d3');
   for(let j=1;j<16;j++)path(v=>skin(j/16,v),56,.006,'#91dddb');
   path(u=>F(u,.25),300,.019,gold);
   path(v=>F(1,v),90,.024,gold);
   dot(F(1,.25),.06,gold);
 });
 if(!viewer)return ()=>{};
 function refresh(){
   offset=+$('phase').value*tau/360-.7;
   h=mode===0?0:+$('depth').value/100;
   $('sliceRow').hidden=mode===0;
   $('hValue').textContent='h = '+h.toFixed(2);
   $('phaseValue').textContent=$('phase').value+'°';
   $('match').hidden=mode!==0;
   $('match').setAttribute('aria-pressed',glue);
   $('match').textContent=glue?'Back to the leaf':'Glue two solid tori';
   $('skinControls').hidden=glue;
   for(const el of [$('play').parentElement,$('leaf'),$('lesson')])el.style.display=glue?'none':'';
   if(glue&&$('play').textContent==='Pause')$('play').click();
   $('torusNote').textContent=glue?
    'Two charts of S³. Orange goes around the small disk on the left and around the long way on the right. Blue swaps the other way. Move the angle to follow one gold point on the shared wall.':
    Math.abs(h)>r?'The slice misses the part of the leaf grown so far. Move h closer to zero or travel farther.':
    mode===0?'The green circle is the core. The gold circle is the growing edge of the patch shown. Move the starting angle to visit another leaf. Drag the torus to turn it.':
    'At this height the ball of directions cuts down to a disk. The gold circle has radius √(r² − h²) = '+sqrt(max(0,r*r-h*h)).toFixed(3)+'. The lower diagrams show the full, unsliced page or leaf.';
   viewer.draw();
 }
 function orient(){viewer.view(...(glue?[0,.65,1.92]:[.14,.91,2.54]))}
 $('match').onclick=()=>{glue=!glue;orient();refresh()};
 for(const id of ['peel','cage','depth'])$(id).oninput=refresh;
 $('phase').oninput=()=>{if(glue)refresh()};
 $('torusHome').onclick=()=>{orient();refresh()};
 orient();
 return (i,radius,turn)=>{
   if(mode!==i){
     glue=false;orient();$('depth').value=0;$('peel').checked=i!==2;
   }
   mode=i;r=radius;book=i===2;end=book?r:turn;refresh();
 };
}
