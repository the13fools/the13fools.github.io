'use strict';
// Orthographic view of latitude bands. Each horizontal circle projects
// to an ellipse, translated along the tilted axis as the gap opens.
const layers=document.getElementById('layers');
const gap=document.getElementById('gap');
const figure=document.getElementById('slices');
const colors=['#006396','#0086aa','#2db7c0','#8ed7c5','#ffe6ae','#ffa369','#fc7843','#ee5228','#d33c22'];
function draw(){
  const separation=Number(gap.value),R=103,s=.33,c=Math.sqrt(1-s*s);
  const y=i=>R*c*(1-2*i/9),radius=i=>R*Math.sqrt(Math.max(0,1-(1-2*i/9)**2));
  let html='<ellipse rx="202" ry="61" transform="rotate(-44)" fill="none" stroke="#819894" stroke-dasharray="4 5"/>';
  for(let i=0;i<9;i++){
    const b=radius(i+1),top=y(i+1),offset=(4-i)*separation;
    // At each horizontal coordinate the extremum occurs on a cut
    // or at the limb of the globe, whichever is within this band.
    const lo=R*(1-2*(i+1)/9),hi=R*(1-2*i/9);
    const width=radius(Math.min(i+1,Math.max(i,4.5)));
    const edge=sign=>Array.from({length:121},(_,j)=>{
      const x=width*Math.cos(Math.PI*j/120);
      const h2=R*R-x*x;
      const v=Math.max(lo,Math.min(hi,sign*c*Math.sqrt(Math.max(0,h2))));
      return [x.toFixed(2),(c*v+sign*s*Math.sqrt(Math.max(0,h2-v*v))).toFixed(2)].join(',');
    });
    const path='M'+edge(1).concat(edge(-1).reverse()).join('L')+'Z';
    html+='<g transform="translate(0 '+offset+')"><path d="'+path+'" fill="'+colors[i]+'" stroke="#163634" stroke-width=".85"/><path d="'+path+'" fill="url(#light)"/>';
    html+='<ellipse cy="'+top+'" rx="'+b+'" ry="'+s*b+'" fill="'+colors[i]+'" stroke="#163634" stroke-width=".85"/>'+
      '<ellipse cy="'+top+'" rx="'+b+'" ry="'+s*b+'" fill="white" opacity=".36"/>';
    for(const r of [.42,.72])html+='<ellipse cy="'+top+'" rx="'+b*r+'" ry="'+s*b*r+'" fill="none" opacity=".47" stroke="white"/>';
    for(let j=1;j<10;j++){
      const t=j*Math.PI/10;
      const points=Array.from({length:13},(_,k)=>{
        const u=i+k/12;
        if(c*radius(u)*Math.sin(t)<s*R*(1-2*u/9))return "";
        return [radius(u)*Math.cos(t),y(u)+s*radius(u)*Math.sin(t)].join(',');
      });
      html+='<polyline points="'+points.join(' ')+'" stroke="#203f38" stroke-opacity=".43" stroke-width=".76" fill="none"/>';
    }
    html+='</g>';
  }
  html+='<g transform="rotate(-44)"><path d="M-202 0A202 61 0 0 0 202 0" fill="none" stroke="#173a39" stroke-width="1.45"/><circle cx="141" cy="43.68" r="8.5" fill="#ffd54e" stroke="#183632" stroke-width="1.8"/><circle cx="139" cy="40.4" r="2.4" fill="#fffad9"/></g>';
  layers.innerHTML=html;
}
document.getElementById('spacing').hidden=false;
gap.oninput=draw;
let start;
figure.onpointerdown=e=>{
  figure.setPointerCapture(e.pointerId);
  start={x:e.clientX,value:Number(gap.value)};
};
figure.onpointermove=e=>{
  if(!figure.hasPointerCapture(e.pointerId))return;
  gap.value=start.value+30*(e.clientX-start.x)/figure.clientWidth;
  draw();
};
draw();
