// Both maps use the same camera angles. Only the closed end is a quotient chart.
function drawLink({canvas,angle,pitch,eye,near,trail,colors,solo,chosen,xyz}){
 const g=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2);
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 }
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 const t=document.getElementById('join').value/1000;
 const scale=Math.min(w,h)*(.262-.081*t);
 function project(p){
   const q=borromeanChart(p);
   if(!q&&t)return null;
   const r=q?Math.hypot(...q):0;
   // Keep the neighborhood of the link isometric in chart units.
   const c=r>2.24?(2.24+.38*(1-Math.exp(-(r-2.24)/.38)))/r:1;
   const [x,y,z]=p.map((v,i)=>2*v*(1-t)+(q?t*c*q[i]:0));
   const v=x*Math.sin(angle)+y*Math.cos(angle);
   return [w/2+scale*(x*Math.cos(angle)-y*Math.sin(angle)),
      h/2-scale*(v*Math.sin(pitch)+z*Math.cos(pitch)),v*Math.cos(pitch)-z*Math.sin(pitch)];
 }
 function line(a,b,color,width){
   g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke();
 }
 function dot(p,r,col,edge='#081826'){
   if(!p)return;
   g.beginPath();g.arc(p[0],p[1],r,0,Math.PI*2);g.fillStyle=col;g.fill();g.strokeStyle=edge;g.lineWidth=1.6;g.stroke();
 }
 const bars=[],tips=[],joints=[],thick=Math.max(4,scale*.14);
 for(let i=0;i<3;i++){
   if(t<1){
     g.globalAlpha=.4*(1-t);
     for(const a of [-.5,.5])for(const b of [-.5,.5]){
       // Reference cube stays fixed as the ends close.
       const raw=x=>{
         const [u,v,z]=xyz(i,x,2*a,2*b);
         return [w/2+scale*(u*Math.cos(angle)-v*Math.sin(angle)),h/2-scale*((u*Math.sin(angle)+v*Math.cos(angle))*Math.sin(pitch)+z*Math.cos(pitch))];
       };
       line(raw(-1),raw(1),'#a2c5d2',1);
     }
     g.globalAlpha=1;
   }
   if(solo&&i!==chosen)continue;
   for(const side of [-.5,.5]){
     const points=[-1,-.5,.5,1].map(x=>project(xyz(i,x/2,side,0)));
     for(let n=0;n<3;n++){
       const a=points[n],b=points[n+1];
       bars.push({a,b,i,z:(a[2]+b[2])/2});
     }
     joints.push([points[1],i],[points[2],i]);
     tips.push([points[0],i],[points[3],i]);
   }
 }
 // Show where straight flight would take the observer up to the next face.
 if(t===1){
   let prev=project(eye);
   for(let j=1;j<=64;j++){
     const next=project(eye.map((x,i)=>x+(near.from[i]-x)*j/64));
     if(prev&&next&&j%4<2&&Math.hypot(prev[0]-next[0],prev[1]-next[1])<scale*.8)
       line(prev,next,'#f1fafbb0',1.4);
     prev=next;
   }
 }
 // Overpaint the nearer strand at each projected intersection.
 function tube(a,b,i){
   line(a,b,'#081826',thick+3);line(a,b,colors[i],thick);
 }
 bars.sort((a,b)=>b.z-a.z);
 for(const {a,b,i} of bars)tube(a,b,i);
 const delta=({a,b})=>a.map((v,i)=>b[i]-v);
 const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
 const at=(b,u)=>b.a.map((v,i)=>v+u*(b.b[i]-v));
 for(const [p,i] of joints)line(p,p,colors[i],thick+.2);
 for(const b of bars)for(const l of bars){
   if(b.i===l.i)continue;
   const u=delta(b),v=delta(l),d=cross(u,v);
   if(Math.abs(d)<1e-6)continue;
   const offset=delta({a:b.a,b:l.a}),s=cross(offset,v)/d,r=cross(offset,u)/d;
   if(Math.min(s,r)<0||Math.max(s,r)>1||at(b,s)[2]>=at(l,r)[2])continue;
   const e=(thick+2)*Math.hypot(v[0],v[1])/Math.abs(d);
   tube(at(b,Math.max(0,s-e)),at(b,Math.min(1,s+e)),b.i);
 }
 for(const [a,i] of tips)dot(a,thick*.69,colors[i]);
 if(t===1){
   let last;
   for(const p of [...trail,eye]){
     const b=project(p);
     if(last&&b&&Math.hypot(last[0]-b[0],last[1]-b[1])<scale*.85)line(last,b,'#ffd577',2);
     last=b;
   }
 }
 dot(project(near.to),5,'#ffb04c');dot(project(near.from),3.6,'white');
 const here=project(eye);
 dot(here,6,'#ffcd59');dot(here,8,'transparent','#ffe09b');
 document.getElementById('linkNote').textContent=!here?'You are at ∞, the shared corner.':t===1?
 'Gold is you. The white exit and amber entry coincide here. Drag either map to turn both.':
 'Watch the colored ends meet in pairs. In between, the drawing is schematic.';
}
