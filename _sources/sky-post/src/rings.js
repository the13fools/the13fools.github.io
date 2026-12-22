import * as T from 'three'
import {PI,TAU,V,cos,sin,group,bake,tri,mesh,box,lit,cream,red} from './model.js'
import {pointDial} from './radio.js'

const $=id=>document.getElementById(id)
const key='sky-post-rings-v1'
// Signed steps off the shortest arc between each pair of mailboxes, in radians.
const bends=[
  [.086,.193,.143,0],
  [-.12,-.26,-.18,0],
  [.11,.24,.04,-.16,0],
  [-.12,-.32,-.28,-.07,0],
  [.14,.03,-.22,0],
  [-.14,-.28,-.05,.24,.18,0]
]
const notes=[523,587,659,784,880,1047]

function star(parent){
  const shape=group(parent)
  function tip(i){
    const a=i*PI/5,r=i%2?.16:.34
    return [r*sin(a),r*cos(a),0]
  }
  for(let i=0;i<10;i++){
    tri(shape,i%2?0xffaa15:0xffed69,[0,0,.12],tip(i),tip(i+1),lit)
    tri(shape,i%2?0xffed69:0xffaa15,[0,0,-.12],tip(i),tip(i+1),lit)
  }
  return bake(shape,false,false)
}

function hoop(parent,preview){
  const frame=group(parent),rim=group(frame)
  // Airmail bands and a warm inner light, all baked once per hoop.
  const arc=new T.TorusGeometry(1.06,.076,8,4,TAU/24)
  for(let i=0;i<24;i++){
    if(preview&&i%2)continue
    const color=preview?0xc0fff4:(i%3?red:cream)
    mesh(rim,arc,color,0,0,0,preview?lit:undefined).rotation.z=i*TAU/24
  }
  if(!preview){
    mesh(rim,new T.TorusGeometry(.975,.024,6,64),0xffdd55,0,0,0,lit)
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const wing=box(rim,i===1?cream:0xffb410,side*(1.3-.063*i),.12-i*.13,0,.55-.125*i,.097,.08)
      wing.rotation.z=side*.13
    }
  }
  bake(rim,false,false)
  return frame
}

// Convert a point on the planet and its next waypoint to a local camera basis.
function orientation(up,towards){
  const back=towards.clone().projectOnPlane(up).normalize().negate()
  const right=V().crossVectors(up,back)
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,back))
}

export function skyRings(world,stops,axis,{play,launch,deliver,land,livery}){
  const root=group(world),gate=hoop(root,false),coin=star(gate)
  const preview=hoop(root,true)
  const glitter=group(root)
  const spark=star(glitter)
  for(let i=1;i<12;i++)glitter.add(spark.clone())
  root.visible=false
  const forward=V(0,0,-1).projectOnPlane(axis).normalize()
  const view=orientation(axis,forward),target=V(),screen=V()
  const inverse=new T.Quaternion()
  const dialog=$('courses'),cue=$('findRing')
  let earned=new Set(),leg=0,points=[],index=0,burst=0,pace=1
  try{earned=new Set(JSON.parse(localStorage.getItem(key)).filter(i=>Number.isInteger(i)&&stops[i]))}catch{}
  const next=i=>(i+1)%stops.length
  const mailbox=i=>stops[i].anchor.position.clone().normalize().applyQuaternion(stops[i].frame.quaternion)
  const names=i=>stops[i].name+' → '+stops[next(i)].name
  function paint(blue){
    livery(blue)
    $('classic').setAttribute('aria-pressed',!blue)
    $('starlight').setAttribute('aria-pressed',blue)
  }
  let savedBlue=false
  try{savedBlue=localStorage.getItem('sky-post-paint')==='starlight'}catch{}
  paint(earned.size===stops.length&&savedBlue)
  for(const id of ['classic','starlight'])$(id).onclick=()=>{
    if(earned.size!==stops.length)return
    paint(id==='starlight')
    try{localStorage.setItem('sky-post-paint',id)}catch{}
  }

  function menu(finished=false,delivered=false){
    $('badges').textContent='★  '+earned.size+' / '+stops.length+' runs complete'
    const unlocked=earned.size===stops.length
    $('courseTitle').textContent=finished?(unlocked?'All six stars!':'Run complete!'):'Sky rings'
    $('courseNote').textContent=finished
      ? names(leg)+' · '+points.length+' rings. '+(delivered?'Letter delivered! ':'')+(unlocked?'Starlight paint is yours.':'Keep going to extend your trail.')
      : 'Fly through the striped rings in order. Follow the arrow if you miss one. Picking a run starts a new trail.'
    $('paintHint').hidden=unlocked
    $('paintShop').hidden=!unlocked
    $('courseList').hidden=finished
    $('nextLeg').hidden=!finished
    $('nextLeg').textContent='Next run to '+stops[next(next(leg))].name+' →'
    $('runExit').hidden=!finished&&!root.visible
    $('landRun').hidden=!finished
    $('leaveCourse').textContent=finished?'Free flight':'Leave run and fly freely'
    for(const [i,button] of Array.from($('courseList').children).entries()){
      button.classList.toggle('earned',earned.has(i))
      button.firstChild.textContent=earned.has(i)?'★':String(i+1).padStart(2,'0')
      button.ariaLabel=names(i)+', '+bends[i].length+' rings'+(earned.has(i)?', completed':'')
    }
    dialog.showModal()
    dialog.scrollTop=0
  }

  function start(i,continuing=false){
    dialog.close()
    // A linked run takes off at the actual finish point, including any drift.
    const from=continuing?axis.clone().applyQuaternion(world.quaternion.clone().invert()):mailbox(i)
    const to=mailbox(next(i)),normal=V().crossVectors(from,to).normalize()
    const step=from.angleTo(to)/bends[i].length
    points=bends[i].map((bend,k)=>from.clone().applyAxisAngle(normal,(k+1)*step)
      .multiplyScalar(cos(bend)).addScaledVector(normal,sin(bend)))
    leg=i;index=0;pace=1;burst=0
    glitter.visible=false
    world.quaternion.copy(view).multiply(orientation(from,points[0]).invert())
    root.visible=true
    document.body.classList.add('onRun')
    $('ringTarget').textContent=stops[next(i)].name
    position()
    launch(continuing)
    play([392,523])
  }

  function stop(){
    root.visible=false
    cue.hidden=true
    document.body.classList.remove('onRun')
  }

  function position(){
    $('ringCount').textContent='Ring '+(index+1)+' of '+points.length
    gate.position.copy(points[index]).multiplyScalar(8.54)
    const p=points[index+1]
    preview.visible=!!p
    if(p){
      preview.position.copy(p).multiplyScalar(8.54)
      preview.quaternion.copy(orientation(p,points[index]))
      preview.rotateY(PI)
      preview.rotateX(-.48)
    }
  }

  function guide(camera){
    // Swivel the hoop to face the approach, even on a second pass from behind.
    inverse.copy(world.quaternion).invert()
    gate.quaternion.setFromUnitVectors(axis,target).multiply(view).premultiply(inverse)
    gate.rotateX(-.48)
    const bearing=Math.atan2(target.x,target.dot(forward))
    screen.copy(gate.position).applyQuaternion(world.quaternion).project(camera)
    cue.hidden=Math.abs(screen.x)<.92&&Math.abs(bearing)<1.48
    if(!cue.hidden)cue.classList.toggle('right',bearing>0)
    // Tighten the turning circle on a missed approach.
    pace=1-.58*T.MathUtils.smoothstep(Math.abs(bearing),.8,1.5)
    pointDial(bearing,false)
  }

  function update(dt,t,camera){
    if(burst>0){
      burst=Math.max(0,burst-dt*2)
      glitter.visible=burst>0
      glitter.children.forEach((piece,i)=>{
        const a=i*TAU/12,r=.38+(1-burst)*1.41
        piece.position.set(cos(a)*r,sin(a)*r,0)
        piece.scale.setScalar(burst*(i%2?.23:.42))
        piece.rotation.z=burst*4+i
      })
    }
    coin.rotation.y=.8*sin(3*t)
    coin.rotation.z=.18*cos(2*t)
    target.copy(points[index]).applyQuaternion(world.quaternion)
    // A pass is measured at the wing line, with enough clearance to clip a rim.
    if(target.dot(axis)<cos(.124)||target.dot(forward)>.012)return guide(camera)
    if(index===points.length-1){
      earned.add(leg)
      try{localStorage.setItem(key,JSON.stringify([...earned]))}catch{}
      stop()
      const delivered=deliver(next(leg))
      if(!delivered)play([784,1047,1319,1568])
      menu(true,delivered)
      return
    }
    glitter.position.copy(gate.position)
    glitter.quaternion.copy(gate.quaternion)
    glitter.visible=true
    burst=1
    play([notes[index]])
    index++
    position()
    target.copy(points[index]).applyQuaternion(world.quaternion)
    guide(camera)
  }
  stops.forEach((stop,i)=>{
    const button=document.createElement('button')
    button.innerHTML='<b></b><span>'+names(i)+'</span><small>'+bends[i].length+' rings</small>'
    button.onclick=()=>start(i)
    $('courseList').append(button)
  })
  $('closeCourses').onclick=()=>dialog.close()
  $('leaveCourse').onclick=()=>{stop();dialog.close()}
  $('landRun').onclick=()=>{dialog.close();land()}
  $('nextLeg').onclick=()=>start(next(leg),true)
  return {root,stop,menu,update,get active(){return root.visible},get pace(){return pace}}
}
