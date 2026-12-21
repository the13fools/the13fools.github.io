// Dual graph of a chosen triangle pairing. Ports 4*i+j are the faces of i.
// Negative ports stand for the two prescribed boundary triangles.
function fillingGraphs(m,{frames,items,steps}){
 const mate=new Map(),terms=items.flatMap(o=>m.boundary([o.term]));
 const face=p=>p<0?m.sigma[-1-p]:terms[p];
 const sign=p=>face(p)[0]*(p<0?-1:1);
 function pair(p,q){
  m.check(p!==q&&sign(p)===-sign(q)&&face(p).slice(1).join()===face(q).slice(1).join(),'matching oriented triangles');
  mate.set(p,q);mate.set(q,p);
 }
 const open=new Map();
 function place(p){
  const key=face(p).slice(1).join(),stack=open.get(key)||[];
  if(stack.length&&sign(stack.at(-1))!==sign(p))pair(p,stack.pop());
  else stack.push(p);
  open.set(key,stack);
 }
 place(-1);place(-2);
 for(const i of frames[0])for(let j=0;j<4;j++)place(4*i+j);
 const pos=[...items.map(()=>null)];
 pos[-1]=[222,19];pos[-2]=[278,19];
 let seed=712;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 return frames.map((live,n)=>{
  let cx=250,cy=195;
  if(n){
   const s=steps[n-1],old=s.I.map(i=>s.faces[i].index);
   cx=cy=0;
   for(const id of old){cx+=pos[id][0]/old.length;cy+=pos[id][1]/old.length}
   // A ridge belongs to exactly two facets of the 4-simplex. Splice the
   // old pairings through that ridge, including any input-to-input paths.
   const port=(i,j)=>4*s.faces[i].index+j-(j>i);
   for(let i=0;i<5;i++)for(let j=0;j<i;j++){
    const p=port(i,j),q=port(j,i);
    const a=mate.get(p)??p,b=mate.get(q)??q;
    mate.delete(p);mate.delete(q);
    if(a!==q)pair(a,b);
   }
  }
  m.check(mate.size===live.length*4+2,'face count');
  const edges=[];
  for(const i of live)for(let j=0;j<4;j++){
   const p=4*i+j,q=mate.get(p);
   m.check(mate.get(q)===p,'complete matching');
   if(p>q)edges.push([i,q<0?q:Math.floor(q/4)]);
  }
  m.check([-1,-2].every(k=>edges.filter(([,j])=>j===k).length===1),'two distinct torus ports');
  const births=live.filter(i=>!pos[i]);
  for(const i of births)pos[i]=[cx+(rand()-.5)*(n?55:420),cy+(rand()-.5)*(n?55:300)];
  // Keep every survivor stationary, even when jumping backwards.
  const near=new Map(births.map(i=>[i,[]]));
  for(const [i,j] of edges){near.get(i)?.push(j);near.get(j)?.push(i)}
  for(let k=0;k<(n?52:240);k++)for(const i of births){
   const [x,y]=pos[i];
   let dx=(cx-x)*(n?.08:.016),dy=(cy-y)*(n?.08:.016);
   for(const j of near.get(i)){
    dx+=(pos[j][0]-x)*.019;dy+=(pos[j][1]-y)*.019;
   }
   for(const j of live)if(i!==j){
    const a=x-pos[j][0],b=y-pos[j][1],r=Math.sqrt(a*a+b*b)||.01;
    const f=3.6/(r*r)+Math.max(0,19-r)*.85/r;
    dx+=a*f;dy+=b*f;
   }
   pos[i]=[Math.max(15,Math.min(485,x+dx)),Math.max(54,Math.min(343,y+dy))];
  }
  // Clearance for picking, without moving any cell from the preceding frame.
  const placed=live.filter(i=>!near.has(i));
  for(const i of births){
   const [x,y]=pos[i];
   for(let k=0;k<30000;k++){
    const r=3*Math.sqrt(k),a=x+r*Math.cos(2.4*k),b=y+r*Math.sin(2.4*k);
    if(a<13||a>487||b<51||b>347)continue;
    if(placed.every(j=>(pos[j][0]-a)**2+(pos[j][1]-b)**2>=18**2)){
     pos[i]=[a,b];placed.push(i);break;
    }
   }
  }
  m.check(placed.length===live.length,'distinct pick targets');
  return {edges,pos,live};
 });
}
function fillingMap(canvas,m,data,onPick,tracking){
 const graphs=fillingGraphs(m,data),ctx=canvas.getContext('2d');
 canvas.width=1100;canvas.height=792;ctx.scale(2.2,2.2);
 let current,hover=-1;
 function render(n,after,focus){
  current=[n,after,focus];
  const s=data.steps[n],{edges,pos,live}=graphs[n+Number(after)];
  const hot=(after?s.J:s.I).map(i=>s.faces[i].index);
  const color=after?'#69ffd0':'#ffa269';
  const main=focus<0?-1:s.faces[focus].index;
  ctx.clearRect(0,0,500,360);
  const bright=i=>i>=0&&(i===hover||hot.includes(i));
  const counts=new Map();
  for(const layer of [false,true])for(const [i,j] of edges){
   const active=bright(i)||bright(j)||j<0;
   if(active!==layer)continue;
   const [x,y]=pos[i],[u,v]=pos[j],key=i+','+j,k=counts.get(key)||0;
   counts.set(key,k+1);
   ctx.strokeStyle=j<0?'#edd08a':i===hover||j===hover?'white':active?color:'#43818c88';
   ctx.lineWidth=active?1.9:1;
   ctx.beginPath();ctx.moveTo(x,y);
   if(i===j)ctx.bezierCurveTo(x-17,y-20,x+17,y-20,x,y);
   else if(k){
    const r=(k%2?1:-1)*Math.ceil(k/2)*13/Math.hypot(u-x,v-y);
    ctx.quadraticCurveTo((x+u)/2+r*(y-v),(v+y)/2+r*(u-x),u,v);
   }else ctx.lineTo(u,v);
   ctx.stroke();
  }
  ctx.fillStyle='#ffdc91';ctx.font='bold 14px system-ui';
  ctx.fillText('Torus',161,24);
  for(const [x,y] of [pos[-1],pos[-2]]){
   ctx.beginPath();ctx.moveTo(x,y-9);ctx.lineTo(x+9,y+7);ctx.lineTo(x-9,y+7);ctx.fill();
  }
  for(const i of [...live,...hot]){
   const [x,y]=pos[i];
   ctx.beginPath();ctx.arc(x,y,bright(i)?7:4.2,0,7);
   ctx.fillStyle=i===hover?'white':hot.includes(i)?color:'#93c3c9';
   ctx.fill();ctx.strokeStyle='#092336';ctx.lineWidth=1.5;ctx.stroke();
   if(bright(i)){
    ctx.beginPath();ctx.arc(x,y,11,0,7);
    ctx.strokeStyle=main===i?'white':color;ctx.stroke();
   }
  }
  if(tracking()&&live.includes(135)){
   const [x,y]=pos[135];
   ctx.beginPath();ctx.arc(x,y,15,0,7);ctx.strokeStyle='white';ctx.lineWidth=2.5;ctx.stroke();
   const a=x>435?x-68:x+17;
   ctx.fillStyle='#0b2434';ctx.fillRect(a,y-11,50,22);
   ctx.fillStyle='white';ctx.fillText('#136',a+4,y+5);
  }
  canvas.dataset.state=n+Number(after);
  canvas.dataset.active=hot.join(',');
  document.getElementById('mapInfo').textContent=hover<0?
   live.length+' tetrahedra · '+hot.length+(after?' added':' to remove')+' · 2 boundary faces':
   'Tetrahedron '+(hover+1)+' · '+(data.items[hover].born?'born at '+data.items[hover].born:'original')+' · '+(data.items[hover].dies?'removed at '+data.items[hover].dies:'survives');
 }
 function hit(e){
  const r=canvas.getBoundingClientRect(),x=500*(e.clientX-r.left)/r.width,y=360*(e.clientY-r.top)/r.height;
  const {pos,live}=graphs[+canvas.dataset.state];
  let best=13,id=-1;
  for(const i of live){const d=Math.hypot(pos[i][0]-x,pos[i][1]-y);if(d<best){best=d;id=i}}
  return id;
 }
 canvas.onpointermove=e=>{const id=hit(e);if(id!==hover){hover=id;render(...current)}};
 canvas.onpointerleave=()=>{hover=-1;render(...current)};
 canvas.onclick=e=>{const id=hit(e);if(id>=0)onPick(id)};
 return (...args)=>{hover=-1;render(...args)};
}
