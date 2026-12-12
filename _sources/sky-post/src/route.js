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
  return {path,center,begin,record,finish,update,stop,get playing(){return playing}}
}
