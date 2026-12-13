import * as T from 'three'
import {V,group,TAU,R,clamp} from './model.js'

// Positions are unit vectors in the planet's frame. There is no seam at 180°.
export function flightLog(world){
  const key='sky-post-last-route-v1'
  const path=group(world),limit=1536
  const dots=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xfff5ad}),limit)
  const border=new T.InstancedMesh(dots.geometry,new T.MeshBasicMaterial({color:0x143551,side:T.BackSide}),limit)
  border.frustumCulled=dots.frustumCulled=false
  path.add(border)
  dots.count=0
  path.add(dots)
  function beacon(color){
    const ball=new T.Mesh(new T.SphereGeometry(.124,16,12),new T.MeshBasicMaterial({color}))
    const rim=new T.Mesh(new T.SphereGeometry(.164,16,12),new T.MeshBasicMaterial({color:0xfff9e9,side:T.BackSide}))
    ball.add(rim);path.add(ball)
    return ball
  }
  const start=beacon(0x048872),end=beacon(0xf4432e)
  const panel=document.getElementById('route'),toggle=document.getElementById('trace')
  const replay=document.getElementById('replay')
  const target=V(),inverse=new T.Quaternion(),matrix=new T.Matrix4()
  let points=[],distance=0,seconds=0,step=.034,playing=false,progress=0
  function draw(n){
    border.count=dots.count=n
    start.position.copy(points[0]).multiplyScalar(R+.7)
    end.position.copy(points[n-1]).multiplyScalar(R+.7)
  }
  function build(){
    points.forEach((p,i)=>{
      matrix.makeScale(.065,.065,.065).setPosition(target.copy(p).multiplyScalar(R+.62))
      dots.setMatrixAt(i,matrix)
      border.setMatrixAt(i,matrix.scale(V(1.4,1.4,1.4)))
    })
    dots.instanceMatrix.needsUpdate=border.instanceMatrix.needsUpdate=true
    draw(points.length)
    toggle.textContent='Trail · '+Math.round(distance*360/TAU)+'°'
    const duration=Math.round(seconds)
    toggle.title='Last flight · '+Math.floor(duration/60)+'m '+(duration%60)+'s · Toggle route'
    panel.hidden=false
  }
  function show(visible){
    path.visible=visible
    toggle.setAttribute('aria-pressed',visible)
  }
  function stop(){
    if(!playing)return
    playing=false
    replay.textContent='Replay'
    draw(points.length)
  }
  function begin(){
    stop();show(false);panel.hidden=true
    points=[];seconds=distance=0;step=.034
  }
  function record(dt,axis,arc){
    seconds+=dt;distance+=arc
    target.copy(axis).applyQuaternion(inverse.copy(world.quaternion).invert())
    if(points.length&&points.at(-1).dot(target)>Math.cos(step))return
    if(points.length>=limit-1){
      points=points.filter((_,i)=>i%2===0)
      step*=2
    }
    points.push(target.clone())
  }
  function finish(){
    if(!points.length)return
    points.push(target.clone())
    build();show(true)
    try{localStorage.setItem(key,JSON.stringify([distance,seconds,points.map(v=>v.toArray())]))}catch{}
  }
  function center(){
    // A full lap has no unique center. Frame the most recent third of a lap.
    const recent=points.slice(-Math.ceil(2.1/step))
    return recent.length?recent.reduce((sum,p)=>sum.add(p),V()).normalize():null
  }
  toggle.onclick=()=>{stop();show(!path.visible)}
  replay.onclick=()=>{
    if(playing)return stop()
    show(true);playing=true;progress=0
    replay.textContent='Stop'
    draw(1)
  }
  function update(dt){
    if(!playing)return null
    progress=Math.min(1,progress+dt/clamp(seconds*.38,3,22))
    const cursor=progress*(points.length-1),i=Math.floor(cursor)
    draw(i+1)
    target.copy(points[i]).lerp(points[Math.min(i+1,points.length-1)],cursor-i).normalize()
    end.position.copy(target).multiplyScalar(R+.7)
    if(progress===1)stop()
    return target
  }
  show(false)
  try{
    const saved=JSON.parse(localStorage.getItem(key))
    if(saved&&saved[2].length>=2&&saved[2].length<=limit){
      distance=saved[0];seconds=saved[1]
      points=saved[2].map(p=>V().fromArray(p).normalize())
      build()
    }
  }catch{}
  return {path,center,begin,record,finish,update,stop,get playing(){return playing},get snapshot(){return {points,distance,seconds}}}
}

// Unroll the sphere at the meridian opposite the flight's midpoint.
// Draw wrapped copies so crossing the chart edge never adds a false chord.
export function chart(c,log,stops,dark){
  const {points,distance,seconds}=log
  const mid=points[Math.floor(points.length/2)]
  const origin=Math.atan2(mid.x,mid.z)
  const ink=dark?'#fff6df':'#143551',paper='#fff9e9'
  function project(v){
    const lon=Math.atan2(v.x,v.z)-origin
    return [410+760*Math.atan2(Math.sin(lon),Math.cos(lon))/TAU,410-760*Math.asin(clamp(v.y,-1,1))/TAU]
  }
  function line(vectors){
    const path=new Path2D()
    let last
    for(const v of vectors){
      let [x,y]=project(v)
      if(last!==undefined)x+=760*Math.round((last-x)/760)
      if(last===undefined)path.moveTo(x,y)
      else path.lineTo(x,y)
      last=x
    }
    return path
  }
  function circle(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
  }
  c.save()
  c.textAlign='center';c.fillStyle=ink;c.font='800 28px Nunito'
  const t=Math.round(seconds)
  c.fillText(Math.round(distance*360/TAU)+'° flown     ✦     '+Math.floor(t/60)+'m '+t%60+'s',410,205)
  c.save()
  c.beginPath();c.rect(30,220,760,380);c.clip()
  c.fillStyle=dark?'#152f54':'#caece8';c.fillRect(30,220,760,380)
  c.fillStyle=dark?'#90dbff42':'#27708e42'
  for(let i=0;i<=12;i++){
    c.fillRect(30+i*760/12,220,2,380)
    if(i<=6)c.fillRect(30,220+i*380/6,760,2)
  }
  const coasts=stops.map(s=>line(Array.from({length:121},(_,j)=>{
    const a=j*TAU/120,x=Math.cos(a),z=Math.sin(a),r=1/s.radius(x,z)
    return V(x*r,R,z*r).normalize().applyQuaternion(s.frame.quaternion)
  })))
  const track=line(points)
  c.lineCap=c.lineJoin='round'
  // Repeat only over the horizontal extent of the recorded path.
  const copies=Math.min(points.length,Math.ceil(distance/TAU))+2
  for(let k=-1;k<=1;k++){
    c.save();c.translate(k*760,0)
    coasts.forEach((p,i)=>{
      c.strokeStyle=paper;c.lineWidth=6;c.stroke(p)
      c.fillStyle=stops[i].accent;c.fill(p)
    })
    c.restore()
  }
  for(let k=-copies;k<=copies;k++){
    c.save();c.translate(k*760,0)
    c.strokeStyle='#102d4a';c.lineWidth=10;c.stroke(track)
    c.setLineDash([5,13]);c.strokeStyle='#ffed87';c.lineWidth=6;c.stroke(track)
    c.restore()
  }
  stops.forEach((s,i)=>{
    const [x,y]=project(V(0,1,0).applyQuaternion(s.frame.quaternion))
    for(const dx of [-760,0,760]){
      circle(x+dx,y,15,paper);c.fillStyle='#143551';c.font='800 22px Nunito';c.fillText(i+1,x+dx,y+8)
    }
  })
  const colors=['#008565','#e73429']
  ;[points[0],points.at(-1)].forEach((v,i)=>{
    const [x,y]=project(v)
    for(const dx of [-760,0,760]){
      circle(x+dx,y,16-i*5,paper);circle(x+dx,y,13-i*5,colors[i])
    }
  })
  c.restore()
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(30,220,760,380)
  c.textAlign='left'
  stops.forEach((s,i)=>{
    const x=68+368*(i%2),y=659+54*Math.floor(i/2)
    circle(x,y-9,19,s.accent)
    c.fillStyle=paper;c.font='800 23px Nunito';c.fillText(i+1,x-7,y)
    c.fillStyle=ink;c.font='900 29px Fraunces';c.fillText(s.name,x+32,y)
  })
  c.font='800 27px Nunito'
  for(const [i,label] of ['Takeoff','Landing'].entries()){
    const x=226+i*235
    circle(x,836,15,paper);circle(x,836,11,colors[i])
    c.fillStyle=ink;c.fillText(label,x+24,846)
  }
  c.restore()
}
