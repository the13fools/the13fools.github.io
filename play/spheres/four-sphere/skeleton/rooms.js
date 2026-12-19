(() => {
'use strict';
const $=id=>document.getElementById(id), canvas=$('view'), ctx=canvas.getContext('2d');
const teal='#007568',ink='#173d3d',rust='#ba481d',gray='#54706e';
const chapters=[
  ['2 + 1 dimensions','Stack every floor','Slide the square from the bottom of the room to the ceiling. The lamp moves up with it. All the squares together fill the entire cube.','Height z','The square has area. The full sweep has volume. Now give every point of that volume one more direction to move.'],
  ['3 + 1 dimensions','Keep the lamp in place','Move the slider. Watch the lamp stay at the center of its own room. Each position on the slider selects a different room. Every value in between counts too.','Fourth coordinate w','All the solid rooms together form one four-dimensional box. One box is a small part of the manifold, just as a flat patch can be a small part of a sphere.'],
  ['2 dimensions inside 4','What disappears?','Move the slider until the rings vanish. Then stack their history. We can draw the torus by using the vertical axis for w because the rings always lie at z = 0.','Fourth coordinate w','The rings trace the torus. The whole room traces the four-dimensional space. The torus marks where to operate on that space.'],
  ['From one box to a manifold','Through the eighth door','Try W+ and then W−. You return to the same room. Cross a few other walls, then try the same walk on Larch’s mesh.','','Every room has eight neighbors. The way all the rooms connect is what you are exploring. Room size and shape here are schematic.']
];
const btns=[...$('tabs').children], exits=['X− · Left','X+ · Right','Y− · Far','Y+ · Near','Z− · Down','Z+ · Up','W− · Previous','W+ · Next'];
const standard=Array.from({length:6},(_,i)=>[0,1,2,3,4,5].filter(v=>v!==i));
// A chart is (simplex, winning vertex, four other vertices, local signs).
function atlas(cells){
  const neighbors=cells.map(()=>new Map()), faces=new Map(),key=(i,c)=>5*i+cells[i].indexOf(c);
  cells.forEach((cell,i)=>cell.forEach(v=>{
    const f=cell.filter(t=>t!==v).join(',');
    if(faces.has(f)){
      const [j,w]=faces.get(f);
      if(neighbors[j].has(w))throw Error('Nonmanifold face');
      neighbors[j].set(w,[i,v]);neighbors[i].set(v,[j,w]);
    }else faces.set(f,[i,v]);
  }));
  if(neighbors.some(m=>m.size!==5))throw Error('Unpaired face');
  function start(i=0,k=0){
    const c=cells[i][k];
    return {i,c,axes:cells[i].filter(t=>t!==c),sign:[1,1,1,1],id:key(i,c)};
  }
  function cross(room,d){
    const a=d>>1, axes=room.axes.slice(),sign=room.sign.slice(),v=axes[a];
    let {i,c}=room;
    if((d%2?1:-1)*sign[a]>0){axes[a]=c;c=v}
    else [i,axes[a]]=neighbors[i].get(v);
    sign[a]*=-1;
    return {i,c,axes,sign,id:key(i,c)};
  }
  return {start,cross,size:5*cells.length};
}
const spaces=[atlas(standard),atlas(window.roomCells)];
let space=spaces[0],room=space.start(),trail=[],seen=new Set([0]),motion=null;
let phase=0,h=0,stack=false,yaw=.51,playing=false,dir=1,prev=0,raf=0,W,H,scale;
const project=([x,y,z])=>[(x*Math.cos(yaw)-y*Math.sin(yaw)), -(x*Math.sin(yaw)+y*Math.cos(yaw))*.48-z*.877];
function line(pts,color,width=1,fill=null,dash=[]){
  ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(width){ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([])}
}
function label(t,x,y,c=ink,size=14){
  ctx.fillStyle=c;ctx.font=`600 ${size*scale}px system-ui`;ctx.textAlign='center';ctx.fillText(t,x,y);
}
function lamp([x,y],r){
  const halo=ctx.createRadialGradient(x,y,0,x,y,r*3);
  halo.addColorStop(0,'#ffca35ab');halo.addColorStop(1,'#ffbf2200');
  ctx.fillStyle=halo;ctx.fillRect(x-r*3,y-r*3,r*6,r*6);
  ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle='#ffbd24';ctx.fill();ctx.strokeStyle='#784010';ctx.lineWidth=1.7;ctx.stroke();
}
function view(x,y,s){
  return p=>{const [u,v]=project(p);return [x+s*u,y+s*v]};
}
function floor(P,z,active){
  const border=[[-1,-1,z],[1,-1,z],[1,1,z],[-1,1,z],[-1,-1,z]].map(P);
  line(border,active?teal:'#6f938d',active?2:1,active?'#68c7ad66':'#bfd8ce55');
  for(let i=-.75;i<1;i+=.25)for(const l of [[[i,-1,z],[i,1,z]],[[-1,i,z],[1,i,z]]])line(l.map(P),'#35726945',.8);
}
function cube(P,active=true){
  floor(P,-1,false);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]];
  const col=active?'#27695f':'#8ea9a1';
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[i+1];
    line([[...a,-1],[...a,1],[...b,1],[...b,-1]].map(P),col,active?1.5:1,active?'#5bbaa812':'#ffffff33');
  }
}
function rings(P,w){
  if(Math.abs(w)>.25)return 0;
  const x=Math.sqrt(.25**2-w*w);
  for(const r of new Set([.55-x,.55+x])){
    line(Array.from({length:101},(_,i)=>P([r*Math.cos(i*Math.PI/50),r*Math.sin(i*Math.PI/50),0])),rust,4*scale);
  }
  return x?2:1;
}
function fixed(v){return (Math.abs(v)<.005?0:v).toFixed(2)}
function sweep(){
  const big=view(W*.5,H*.49,H*.253);
  if(phase===2&&stack){
    // The toy surface lies at z=0, so (x,y,w) records it faithfully.
    cube(big);
    const historyRing=(w,r,color,width)=>{
      line(Array.from({length:101},(_,i)=>big([r*Math.cos(i*Math.PI/50),r*Math.sin(i*Math.PI/50),w])),color,width*scale);
    };
    for(let j=0;j<44;j++){
      const a=j*Math.PI/22;
      historyRing(.25*Math.sin(a),.55+.25*Math.cos(a),'#a13f1944',1.25);
    }
    floor(big,h,true);
    if(Math.abs(h)<=.25){
      const d=Math.sqrt(.0625-h*h);
      for(const r of new Set([.55-d,.55+d]))historyRing(h,r,rust,4);
    }
    lamp(big([0,0,h]),8*scale);
    label('Vertical axis = w     •     z held at 0',W*.5,H*.957);
    $('hint').textContent='The grid is one floor of the room, carried through w. The faint rings show the entire torus. Switch back to see the rest of each room.';
  }else if(phase===0){
    cube(big);
    if(stack)for(let i=-1;i<=1;i+=.25)floor(big,i,false);
    floor(big,h,true);
    line([big([0,0,-1]),big([0,0,1])],ink,1,null,[4,4]);
    lamp(big([0,0,h]),9*scale);
    label('x = 0     y = 0     z = '+fixed(h),W*.5,H*.957);
    $('hint').textContent='The lamp stays in the middle of the square. Only its height changes. Drag the picture sideways to rotate.';
  }else{
    const n=phase===2?(Math.abs(h)>.25?0:Math.abs(h)===.25?1:2):0;
    const spread=stack;
    const x0=spread?W*(.17+.66*(h+1)/2):W/2;
    if(spread){
      const y=H*.83;
      line([[W*.17,y],[W*.83,y]],gray,1.2);
      for(const a of [-1,0,1]){
        const x=W*(.5+.33*a);
        line([[x,y-4],[x,y+4]],gray);
        label(String(a),x,y+22*scale);
      }
      line([[x0,y-9],[x0,y+8]],rust,3);
      label('Fourth coordinate w',W/2,H*.13,gray);
    }
    for(const d of spread?[-2,-1,1,2,0]:[0]){
      const w=h+d;
      if(Math.abs(w)>1.00001)continue;
      const x=x0+d*W*.33;
      const P=spread?view(x,H*.47,W*.1):big;
      ctx.globalAlpha=d?.43:1;
      cube(P,!d);
      line([P([0,0,-1]),P([0,0,0])],ink,1,null,[3,4]);
      if(phase===2)rings(P,w);
      lamp(P([0,0,0]),(spread?7:9)*scale);
      if(spread)label(fixed(w),x,H*.745,d?gray:teal);
      ctx.globalAlpha=1;
    }
    if(!spread)label('x = y = z = 0     w = '+fixed(h),W*.5,H*.957);
    $('hint').textContent=phase===1?(spread?'The faint rooms show other values of w. They are spread sideways for comparison. The lamp has the same x, y and z in each.':'A single room looks identical at every w. Choose “Show stack” to see several at once.'):(n===0?'No ring here. The entire three-dimensional room still exists.':n===1?'At this height the inner and outer rings meet in one circle.':'Two orange rings lie in this room. Their entire history forms a torus.');
  }
  $('value').textContent=fixed(h);
  $('cursor').value=Math.round(h*100);
}
function walk(){
  const axis=motion?motion.d>>1:3;
  const sign=motion&&motion.d%2===0?-1:1;
  const t=motion?motion.t:0;
  const size=axis===3?W*.099:H*.174;
  const offset=axis===3?[W*.327,0]:project([0,1,2].map(i=>i===axis?2*size:0));
  const cx=W/2-sign*t*offset[0],cy=H*.47-sign*t*offset[1];
  for(const side of (motion?[0,sign]:[-1,1,0])){
    const r=side?space.cross(room,axis*2+(side>0?1:0)):room;
    const x=cx+side*offset[0],y=cy+side*offset[1],active=motion?(t<.5?!side:!!side):!side;
    const P=view(x,y,size);
    ctx.globalAlpha=active?1:.52;
    cube(P,active);
    if(axis===3){
      label('Room '+(r.id+1),x,y+size*1.84,active?teal:gray,14);
      if(side)label(side<0?'W−':'W+',x,y-size*1.7,rust,15);
      else if(!motion){
        for(const [p,text] of [[[1,0,0],'X+'],[[-1,0,0],'X−'],[[0,1,0],'Y+'],[[0,-1,0],'Y−'],[[0,0,1],'Z+'],[[0,0,-1],'Z−']]){
          const [a,b]=P(p);label(text,a,b+3,ink,12);
        }
      }
    }
    ctx.globalAlpha=1;
  }
  if(motion){
    line([[cx,cy],[cx+sign*offset[0],cy+sign*offset[1]]],rust,2,null,[5,5]);
    label('Room '+(room.id+1)+'   →   '+(motion.next.id+1),W/2,H*.9);
  }else label('Three local views along w',W/2,H*.1);
  lamp([W/2,H*.47],8*scale);
  $('hint').textContent=axis===3?'Each cube shows a middle slice of one 4D cell. W− and W+ lead to the neighboring cells shown beside it. The gold lamp stays with you.':'You are crossing a wall at fixed w. The next cell shares that entire wall.';
}
function draw(){
  ctx.clearRect(0,0,W,H);
  if(phase===3)walk();else sweep();
}
function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;
  const d=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
  ctx.scale(d,d);scale=Math.max(.78,Math.min(1.12,W/610));
  draw();
}
function refresh(){
  $('status').textContent=`Room ${room.id+1} of ${space.size.toLocaleString('en-US')} · ${seen.size} visited`;
  [...$('doors').children].forEach((button,i)=>{
    button.disabled=!!motion;
    button.title='Enter room '+(space.cross(room,i).id+1);
  });
  $('undo').disabled=!!motion||!trail.length;
}
function move(d,undo=false){
  if(motion)return;
  playing=false;
  motion={d,t:0,started:performance.now(),next:space.cross(room,d),undo};
  refresh();wake();
}
function tick(now){
  raf=0;
  if(motion){
    const p=Math.min(1,(now-motion.started)/850);
    motion.t=(1-Math.cos(Math.PI*p))/2;
    if(p===1){
      if(motion.undo)trail.pop();else trail.push(motion.d);
      room=motion.next;seen.add(room.id);
      motion=null;refresh();
    }
  }else if(playing){
    h+=dir*Math.min(60,now-prev)/3600;
    if(Math.abs(h)>=1){h=Math.sign(h);dir=-Math.sign(h)}
  }
  prev=now;draw();
  if(playing||motion)wake();
}
function wake(){if(!raf)raf=requestAnimationFrame(tick)}
function play(on){
  playing=on;prev=performance.now();$('play').textContent=on?'Pause':'Play';
  if(on)wake();
}
function resetWalk(){
  motion=null;space=spaces[$('space').selectedIndex];room=space.start();trail=[];seen=new Set([room.id]);
  refresh();draw();
}
function stackText(){
  $('stack').textContent=phase===2?(stack?'Back to room':'Stack rings'):(stack?'One slice':'Show stack');
  $('stack').setAttribute('aria-pressed',String(stack));
}
function open(i){
  phase=i;play(false);motion=null;h=0;dir=1;stack=i===1;
  ['part','title','text','label','take'].forEach((id,j)=>$(id).textContent=chapters[i][j]);
  btns.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  $('sweep').hidden=i===3;$('walk').hidden=i!==3;
  $('next').textContent=i===3?'See surgery →':'Next →';$('back').disabled=i===0;
  stackText();refresh();resize();
}
function go(i){
  if(i===4){location.href='dimensions.html';return}
  history.replaceState(null,'','#'+(i+1));open(i);
}
btns.forEach((b,i)=>b.onclick=()=>go(i));
exits.forEach((name,i)=>{
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>move(i);$('doors').append(b);
});
$('play').onclick=()=>play(!playing);
$('stack').onclick=()=>{stack=!stack;stackText();draw()};
$('reset').onclick=()=>{play(false);h=0;draw()};
$('cursor').oninput=e=>{play(false);h=Number(e.target.value)/100;draw()};
$('home').onclick=$('space').onchange=resetWalk;
$('undo').onclick=()=>move(trail[trail.length-1]^1,true);
$('next').onclick=()=>go(phase+1);$('back').onclick=()=>go(phase-1);
let x;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX};
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return;
  yaw+=(e.clientX-x)/125;x=e.clientX;draw();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
const fromHash=()=>open(/^[1-4]$/.test(location.hash.slice(1))?Number(location.hash.slice(1))-1:0);
addEventListener('resize',resize);addEventListener('hashchange',fromHash);
fromHash();
})();
