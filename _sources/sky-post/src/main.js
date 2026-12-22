import {flightLog,chart} from './route.js'
import {receiver} from './radio.js'
import {skyRings} from './rings.js'
import {stamp,seaPrint} from './stamps.js'
import * as T from 'three'
import {PI,TAU,rad,sin,cos,sqrt,V,group,mix,clamp,random,R,windowMat} from './model.js'
import {airplane,parcel,contrail} from './aircraft.js'
import {stops,islands} from './islands.js'
import {ocean,weather,whale} from './sea.js'

const $=id=>document.getElementById(id),canvas=$('view')
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.08,115)
let renderer
try{
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
}catch(e){
  $('alert').hidden=false
  $('alert').textContent='Sky Post needs WebGL 2. Try a browser with hardware acceleration enabled.'
  throw e
}
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const hemi=new T.HemisphereLight(0xfff8e9,0xbfdeff,1.97)
const key=new T.DirectionalLight(0xffeed3,2.51)
key.position.set(-6,11,5)
key.castShadow=true
key.shadow.mapSize.set(2048,2048)
Object.assign(key.shadow.camera,{left:-8.5,right:8.5,top:8.5,bottom:-8.5,near:.3,far:30})
key.shadow.normalBias=.014
key.shadow.bias=-.00023
key.shadow.radius=2
const rim=new T.DirectionalLight(0xe6f9ff,1.09)
rim.position.set(5,3,-5)
scene.add(key,hemi,rim)
const world=group(scene)
const log=flightLog(world)
const sea=ocean(world),land=islands(world),sky=weather(scene),swim=whale(world)
const {plane,livery,update:engine}=airplane(scene),letter=parcel(scene),trail=contrail(plane)
const STORAGE='sky-post-v1'
let stamps=new Set()
try{stamps=new Set(JSON.parse(localStorage.getItem(STORAGE)).filter(n=>Number.isInteger(n)&&stops[n]))}catch{}
let selected=stops.findIndex((s,i)=>!stamps.has(i))
if(selected<0)selected=0
let w,h,baseH,zoom=1,targetZoom=1,elapsed=0,last=0,night=0,nightTarget=0
let yaw=0,pitch=0,targetYaw=0,targetPitch=0,velocityX=0,velocityY=0
let flight=null,free=false,bank=0,flyDrop=null,steer=0,speed=1
const pointer=new Map(),keys=new Set()
const angle=x=>Math.atan2(sin(x),cos(x))
const ease=x=>x*x*(3-2*x)
function resize(){
  w=innerWidth;h=innerHeight
  baseH=Math.max(18.2,15.3*h/w)
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3520000/(w*h))))
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  $('zoomTip').textContent=matchMedia('(pointer:coarse)').matches?'Pinch to zoom':'Scroll to zoom'
}
resize()
window.addEventListener('resize',resize)
const color=(obj,c1,c2)=>obj.color.setHex(c1).lerp(new T.Color(c2),night)
function lighting(){
  color(hemi,0xfff8e9,0xabbfff)
  hemi.groundColor.setHex(0xbfdeff).lerp(new T.Color(0x9472ce),night)
  color(key,0xffeed3,0xa1bcff)
  color(rim,0xe6f9ff,0xb8e3ff)
  key.intensity=mix(2.51,1.06,night)
  hemi.intensity=mix(1.97,.85,night)
  rim.intensity=mix(1.09,1.93,night)
  windowMat.emissiveIntensity=.1+night*1.7
}
for(let i=0;i<176;i++){
  const s=document.createElement('i'),r=random(1,3)
  s.style.cssText='left:'+random(0,100)+'%;top:'+random(0,100)+'%;height:'+r+'px;width:'+r+'px;animation-delay:-'+random(0,4)+'s'
  $('stars').append(s)
}
$('time').onclick=()=>{
  nightTarget=1-nightTarget
  document.body.classList.toggle('night',!!nightTarget)
  $('time').innerHTML=icon(nightTarget?'sun':'moon')
  $('time').ariaLabel=$('time').title='Switch to '+(nightTarget?'day':'night')
  play(nightTarget?[659,494,392]:[392,494,659])
}
let audio,sound=false
function play(notes){
  if(!sound)return
  notes.forEach((hz,i)=>{
    const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+i*.091
    o.frequency.value=hz;o.type='sine'
    v.gain.setValueAtTime(.00001,t)
    v.gain.exponentialRampToValueAtTime(.095,t+.015)
    v.gain.exponentialRampToValueAtTime(.00001,t+.66)
    o.connect(v).connect(audio.destination);o.start(t);o.stop(t+.7)
  })
}
$('audio').onclick=()=>{
  if(!audio)audio=new AudioContext()
  audio.resume()
  sound=!sound
  $('audio').innerHTML=icon(sound?'sound':'mute')
  $('audio').ariaLabel=$('audio').title='Turn '+(sound?'off':'on')+' sound'
  play([523,659,784])
}
let toastId
function say(text,duration=2600){
  clearTimeout(toastId)
  $('toast').textContent=text
  $('toast').classList.add('show')
  toastId=setTimeout(()=>$('toast').classList.remove('show'),duration)
}
for(const [i,s] of stops.entries()){
  const btn=document.createElement('button')
  btn.className='pin'
  btn.addEventListener('click',()=>stamps.has(i)?showBook(i):deliver(i))
  $('pins').append(btn)
  s.pin=btn
}
function ui(){
  $('count').textContent=stamps.size+' / 6'+(found?' ★':'')
  $('book').ariaLabel='Stamp book, '+stamps.size+' of 6 stamps'
  $('name').textContent=stops[selected].name
  $('index').textContent=(stamps.has(selected)?'Delivered  ·  ':'Island ')+'0'+(selected+1)+' / 06'
  const done=stamps.has(selected)
  $('deliver').innerHTML=icon(flight?'letter':done?'album':'send')+'<span>'+(flight?'Flying…':done?'Read reply':'Deliver mail')+'</span>'
  for(const id of ['deliver','nextStop','prev','fly'])$(id).disabled=!!flight
  for(const [i,s] of stops.entries()){
    const d=stamps.has(i)
    s.pin.classList.toggle('done',d)
    s.pin.classList.toggle('active',selected===i)
    s.pin.ariaLabel=(d?'Read reply from ':'Deliver to ')+s.name
    s.pin.innerHTML='<span class="mark">'+icon(d?'check':'letter')+'</span><span class="label">'+s.name+'</span>'
  }
  $('route').inert=!!flight
  $('controls').hidden=free
  $('pilot').hidden=!free
  $('fly').innerHTML=free?icon('back')+'End flight':icon('plane')+'Free flight'
  document.body.classList.toggle('flying',free)
}
function select(i,immediate=false){
  log.stop()
  selected=(i+stops.length)%stops.length
  const s=stops[selected]
  targetYaw=yaw+angle((-s.lon+7)*rad-yaw)
  targetPitch=(s.lat-34)*rad
  velocityX=velocityY=0
  if(immediate){yaw=targetYaw;pitch=targetPitch}
  ui()
}
function step(by){
  if(flight||free)return
  $('toast').classList.remove('show')
  select(selected+by)
  play([523,659])
}
$('prev').onclick=()=>step(-1)
$('nextStop').onclick=()=>step(1)
$('deliver').onclick=()=>stamps.has(selected)?showBook(selected):deliver(selected)
function deliver(i){
  if(flight||free||stamps.has(i))return
  $('toast').classList.remove('show')
  flight={time:0,origin:plane.position.clone(),initialScale:plane.scale.x,id:i,dropped:false}
  targetZoom=1
  select(i)
  play([392,523,659,784])
}
function save(){
  try{localStorage.setItem(STORAGE,JSON.stringify([...stamps]))}catch{}
}
function arrive(i){
  stamps.add(i)
  save()
  ui()
  play([523,659,784,1047,1319])
  say(stops[i].name+' stamp collected!  ✦  '+stamps.size+' / 6')
}
function finish(){
  const i=flight.id
  flight=null
  ui()
  if(stamps.size===6)showBook(i)
}
const normal=V(),pin=V(),proj=V()
function markers(){
  for(const s of stops){
    if(free||flight||log.playing){s.pin.hidden=true;continue}
    s.anchor.getWorldPosition(normal)
    pin.copy(normal).setLength(normal.length()+.76)
    const factor=normal.dot(proj.subVectors(camera.position,normal))
    proj.copy(pin).project(camera)
    const x=(proj.x+1)*w/2,y=(1-proj.y)*h/2-24
    const hidden=factor<-2 || x<18 || x>w-18 || y<32 || y>h-82
    s.pin.hidden=hidden
    if(!hidden){
      s.pin.style.transform='translate3d('+Math.round(x-22)+'px,'+Math.round(y-22+sin(elapsed*2.3+s.lon)*2)+'px,0)'
    }
  }
}
let gap=0,tap=null
const picker=new T.Raycaster()
function callWhale(x,y){
  picker.setFromCamera({x:x/w*2-1,y:1-y/h*2},camera)
  const point=picker.ray.intersectSphere(new T.Sphere(V(),R),V())
  if(!point)return
  const local=world.worldToLocal(point).normalize()
  for(const s of stops){
    const v=local.clone().applyQuaternion(s.frame.quaternion.clone().invert())
    if(v.y>0&&s.radius(v.x*R/v.y,v.z*R/v.y)<1.15)return
  }
  swim.ping(local)
  play([523,784])
}
const oceanMail={name:'Open Water',accent:'#344687',note:'I heard your little engine six times today. Once for each island. On the seventh pass, would you cut the motor and listen? I have a song for you.'}
const routeMail={name:'My Flight',accent:'#086c88',note:'I took the long way home. Here’s the trail I left in the sky.'}
const cards=[...stops,oceanMail,routeMail]
const bonusKey=STORAGE+'-whale'
let found=false
try{found=localStorage.getItem(bonusKey)==='yes'}catch{}
select(selected,true)
$('whaleMail').onclick=()=>showBook(stops.length)
function whaleReply(){
  if(!found&&stamps.size===stops.length&&nightTarget&&!free&&!flight){
    found=true
    try{localStorage.setItem(bonusKey,'yes')}catch{}
    say('A letter from the whale! Open Stamps to read it.',4800)
    ui()
  }
  play(nightTarget?[196,294,392,330,247]:[262,392,523,659,523])
}
canvas.onpointerdown=e=>{
  log.stop()
  if(flight)return
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
  canvas.setPointerCapture(e.pointerId)
  pointer.set(e.pointerId,[e.clientX,e.clientY])
  tap=!free&&pointer.size===1?[e.clientX,e.clientY]:null
  if(pointer.size===2)gap=distance()
  if(free)steer=clamp((e.clientX-w*.5)/(.32*w),-1,1)
  velocityX=velocityY=0
}
function distance(){
  const [[x,y],[a,b]]=[...pointer.values()]
  return Math.hypot(x-a,y-b)
}
canvas.onpointermove=e=>{
  if(!pointer.has(e.pointerId)||flight)return
  if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>6)tap=null
  const [x,y]=pointer.get(e.pointerId)
  pointer.set(e.pointerId,[e.clientX,e.clientY])
  if(free){
    steer=clamp((e.clientX-w*.5)/(.32*w),-1,1)
  }else if(pointer.size===2){
    const d=distance()
    if(gap>0)targetZoom=clamp(targetZoom*d/gap,.7,2.37)
    gap=d
  }else{
    const factor=baseH/(5.7*h*zoom)
    velocityX=(e.clientX-x)*factor
    velocityY=(e.clientY-y)*factor
    targetYaw+=velocityX
    targetPitch=clamp(targetPitch+velocityY,-PI/2,PI/2)
  }
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
  if(tap&&e.type==='pointerup'&&!flight&&!free)callWhale(...tap)
  tap=null
  pointer.delete(e.pointerId)
  if(!pointer.size)steer=0
}
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  if(flight||free)return
  targetZoom=clamp(targetZoom*Math.exp(-e.deltaY*(e.deltaMode?.035:.0013)),.7,2.37)
},{passive:false})
canvas.ondblclick=()=>{if(!free&&!flight){targetZoom=1;select(selected)}}
window.onblur=()=>{keys.clear();steer=0;pointer.clear()}
window.onkeyup=e=>keys.delete(e.code)
window.onkeydown=e=>{
  if(document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return
  keys.add(e.code)
  if(e.repeat||flight)return
  if(e.code==='KeyF'||(e.code==='Escape'&&free))toggleFly()
  else if(free){
    if(e.code==='KeyG')$('rings').click()
    if(rings.active)return
    if(e.code==='BracketLeft'||e.code==='BracketRight')radio.tune(e.code==='BracketLeft'?-1:1)
    else if(e.code==='KeyT')$('tuning').click()
    return
  }
  else if(e.code==='ArrowRight')step(1)
  else if(e.code==='ArrowLeft')step(-1)
  else if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){
    e.preventDefault();$('deliver').click()
  }else if(e.key==='+'||e.key==='=')targetZoom=Math.min(2.37,targetZoom+.23)
  else if(e.key==='-')targetZoom=Math.max(.7,targetZoom-.23)
  else if(e.code==='KeyR'){targetZoom=1;select(selected)}
}
const radio=receiver(stops,play)
function toggleFly(){
  if(flight)return
  free=!free
  if(free){
    log.begin()
    radio.reset()
    steer=bank=0
    speed=1
    flyDrop=null
    world.rotation.set(pitch-PI*.5+.64,yaw,0,'XYZ')
    $('flightTip').innerHTML=w<640?'Hold left or right to steer':'← → &nbsp; Steer &emsp; ↑ &nbsp; Boost &emsp; ↓ &nbsp; Slow down'
    say('Fly over an island to deliver its letter.',3400)
    play([392,494,587])
    ui()
  }else{
    rings.stop()
    log.finish()
    const lastDrop=flyDrop?.id
    if(flyDrop){arrive(flyDrop.id);flyDrop=null}
    letter.visible=false
    let nearest=0,high=-100
    for(const [i,s] of stops.entries()){
      const score=s.anchor.getWorldPosition(pin).dot(plane.position)
      if(score>high){high=score;nearest=i}
    }
    targetZoom=zoom=1
    select(nearest,true)
    const focus=log.center()
    if(focus){
      yaw=targetYaw=-Math.atan2(focus.x,focus.z)
      pitch=targetPitch=Math.asin(clamp(focus.y,-1,1))
    }
    if(lastDrop==null)$('toast').classList.remove('show')
    else if(stamps.size===6)showBook(lastDrop)
  }
}
$('fly').onclick=toggleFly
const dir=V(1,0,0),turnAxis=V(0,7.84,3.39).normalize()
function launchRun(continuing){
  if(flyDrop){arrive(flyDrop.id);flyDrop=null}
  letter.visible=false
  if(!continuing)log.begin()
  log.record(0,turnAxis,0)
  radio.reset()
  steer=bank=0
  speed=1
  $('toast').classList.remove('show')
}
function finishRun(id){
  keys.clear();steer=0;pointer.clear()
  if(stamps.has(id))return false
  arrive(id)
  $('toast').classList.remove('show')
  return true
}
const rings=skyRings(world,stops,turnAxis,{play,launch:launchRun,deliver:finishRun,land:toggleFly,livery})
$('rings').onclick=()=>{
  keys.clear();steer=0;pointer.clear()
  rings.menu()
}
function pilot(dt,t){
  const l=keys.has('KeyA')||keys.has('ArrowLeft'),r=keys.has('KeyD')||keys.has('ArrowRight')
  const boost=keys.has('KeyW')||keys.has('ArrowUp'),brake=keys.has('KeyS')||keys.has('ArrowDown')
  bank=mix(bank,l?-1:r?1:steer,1-Math.exp(-dt*(rings.active?7:4)))
  speed=mix(speed,boost?1.92:brake?.2:1,1-Math.exp(-dt*3))
  const arc=(rings.active?.145*rings.pace:.232)*speed*dt
  world.rotateOnWorldAxis(turnAxis,bank*1.24*dt)
  world.rotateOnWorldAxis(dir,arc)
  log.record(dt,turnAxis,arc)
  plane.position.set((rings.active?.1:.49)*bank,7.84+.06*sin(t*3.3),3.39)
  plane.rotation.set(bank*.56,PI*.5-bank*.18,.28,'YXZ')
  plane.scale.setScalar(Math.min(.355,.48*w/h))
  if(rings.active){
    camera.position.set(0,11.34,6.58)
    camera.lookAt(0,5.3,-1.5)
  }else{
    camera.position.set(0,10.55,5.55)
    camera.lookAt(0,5.35,0)
  }
  sky(t,16*w/h,16,26,world.rotation.y,0)
  camera.fov=52
  camera.updateProjectionMatrix()
  if(rings.active){
    camera.updateMatrixWorld()
    rings.update(dt,t,camera)
    return
  }
  if(!flyDrop){
    const heading=normal.copy(plane.position).normalize()
    const i=stops.findIndex((s,i)=>!stamps.has(i)&&s.anchor.getWorldPosition(pin).normalize().dot(heading)>.951)
    if(i>=0){
      flyDrop={id:i,time:0}
      play([523,659,784])
    }
  }
  if(flyDrop){
    const u=Math.min(1,flyDrop.time+=dt)
    letter.visible=true
    letter.position.copy(plane.position).lerp(stops[flyDrop.id].anchor.getWorldPosition(pin),u)
    letter.scale.setScalar(.56*Math.min(1,u*6,(1-u)*8))
    letter.rotation.set(-.44,.08,sin(t*6)*.2)
    if(u>=1){
      arrive(flyDrop.id)
      if(stamps.size===6)showBook(flyDrop.id)
      flyDrop=null
      letter.visible=false
    }
  }
  radio.update(dt,plane.position,nightTarget,stamps)
}
function mapFrame(dt,t){
  const cursor=log.update(dt)
  if(cursor){
    targetYaw=yaw+angle(-Math.atan2(cursor.x,cursor.z)-yaw)
    targetPitch=Math.asin(clamp(cursor.y,-1,1))-.25
    velocityX=velocityY=0
    targetZoom=1
  }
  if(!pointer.size&&!flight){
    const friction=Math.exp(-11*dt)
    velocityX*=friction
    velocityY*=friction
    targetYaw+=velocityX*dt*31
    targetPitch=clamp(targetPitch+velocityY*dt*31,-PI/2,PI/2)
  }
  const follow=1-Math.exp(-dt*(pointer.size?24:flight?4.8:6))
  zoom=mix(zoom,targetZoom,follow)
  yaw=mix(yaw,targetYaw,follow)
  pitch=mix(pitch,targetPitch,follow)
  world.rotation.set(pitch,yaw,0,'XYZ')
  const span=baseH/zoom
  camera.position.set(0,-.41+Math.max(0,zoom-1)*2.28,29)
  camera.rotation.set(0,0,0)
  camera.fov=2*Math.atan(span/58)/rad
  camera.updateProjectionMatrix()
  sky(t,span*w/h,span,29,yaw,pitch)
  const wide=clamp((w/h-.92)*2.2,0,1)
  const portrait=clamp((h/w-1.13)*1.8,0,1)
  const home=V(mix(-4.49+.94*portrait,-7.35,wide)+.105*sin(t*1.1),mix(mix(-1.31,6.53,portrait),.53,wide)+.135*sin(t*1.78),4.71)
  const scale=(mix(.84,1.24,wide)+.41*portrait)*(flight?1:clamp(1-(zoom-1.04)*4.8,0,1))
  document.body.classList.toggle('closeup',zoom>1.125)
  plane.position.copy(home)
  plane.rotation.set(.37+sin(t*1.2)*.077+.15*portrait,.52,.095+.044*cos(t*1.63),'YXZ')
  plane.scale.setScalar(scale)
  letter.visible=false
  if(!flight)return
  flight.time+=dt*(reduced?3:1)
  const f=flight.time
  const dest=stops[flight.id].anchor.getWorldPosition(V())
  const aim=dest.clone().setLength(dest.length()+2.69)
  const start=flight.origin.clone(), pass=V(7.25,4.84,3.02)
  if(f<1.5){
    const u=f/1.5
    plane.position.copy(start).lerp(aim,u)
    plane.position.y+=.71*sin(u*PI)
    plane.position.z+=1.6*sin(u*PI)
    plane.rotation.z=(.4-.54*portrait)*(1-u)
    plane.rotation.y=mix(.52,.19,u)
    plane.scale.setScalar(mix(mix(flight.initialScale,scale,Math.min(1,4*u)),.656,u))
  }else if(f<2.68){
    const u=(f-1.5)/1.18
    plane.position.copy(aim).lerp(pass,u)
    plane.rotation.y=.19+u*.65
    plane.rotation.x=.26+u*.54
    plane.scale.setScalar(.656*(1-u**5))
  }else{
    const u=ease(clamp((f-2.7)/1.28,0,1))
    plane.position.x-=3.7*(1-u)
    plane.scale.setScalar(scale*u)
  }
  if(f>=1.5&&f<3.63){
    const u=(f-1.5)/2.13
    letter.visible=true
    letter.position.copy(aim).lerp(dest,u*.86)
    letter.position.x+=.22*sin(u*TAU)
    letter.rotation.set(0,0,.21*cos(u*TAU))
    letter.scale.setScalar(Math.min(1,.32+u*5,10*(1-u)))
  }
  if(f>=3.63&&!flight.dropped){flight.dropped=true;arrive(flight.id)}
  if(f>=4.03)finish()
}
function showBook(i){
  const ocean=i===stops.length
  $('song').hidden=!ocean
  $('whaleMail').hidden=!found
  $('whaleMail').setAttribute('aria-pressed',ocean)
  if(found)$('whaleMail').innerHTML=stamp(stops.length,oceanMail.accent,true)+'Letter from the whale'
  cardIndex=i;$('postcard').hidden=!ocean&&!stamps.has(i)
  const all=stamps.size===stops.length
  $('collection').replaceChildren()
  $('summary').textContent=all?(found?'Six islands and a letter from the sea.':'Six delivered! Tap the sea after dark. Someone else is listening.'):'Deliver a letter to collect a stamp and read a reply.'
  $('again').hidden=!all||!!flight
  stops.forEach((s,n)=>{
    const button=document.createElement('button')
    button.innerHTML=stamp(n,s.accent,stamps.has(n))+s.name
    button.ariaLabel=s.name+(stamps.has(n)?', read reply':', view island')
    button.setAttribute('aria-pressed',i===n)
    button.onclick=()=>{
      if(stamps.has(n))showBook(n)
      else if(!flight){
        $('journal').close()
        if(free)toggleFly()
        select(n)
        targetZoom=1
      }
    }
    if(!stamps.has(n)&&flight)button.disabled=true
    $('collection').append(button)
  })
  const s=cards[i]
  $('reply').innerHTML=ocean?'<strong>Dear pilot,</strong>'+s.note:stamps.has(i)?'<strong>A note from '+s.name+'</strong>'+s.note:'<strong>'+stamps.size+' of 6 stamps</strong>Choose an empty space to visit its island.'
  if(!$('journal').open&&!$('credits').open){
    keys.clear();steer=0
    $('journal').showModal()
    $('close').focus()
  }else if(ocean)$('whaleMail').focus()
  else $('collection').children[i].focus()
}
$('again').onclick=()=>{
  if(free)toggleFly()
  stamps.clear();save();$('journal').close();select(0)
  targetZoom=1
  say('Six fresh letters, ready to fly.')
}
$('journal').onclick=e=>{
  if(e.target!==$('journal'))return
  const r=e.target.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('journal').close()
}

$('book').onclick=()=>showBook(found&&stamps.size===6?stops.length:selected)
$('close').onclick=()=>$('journal').close()
function frame(now){
  const dt=Math.min(.08,(now-last)/1000||.016)
  last=now
  if(!$('journal').open&&!$('credits').open&&!$('studio').open&&!$('courses').open){
    elapsed+=dt*(reduced?.22:1)
    if(Math.abs(nightTarget-night)>.0001){
      night=mix(night,nightTarget,1-Math.exp(-4*dt))
      lighting()
    }
    if(free)pilot(dt,elapsed)
    else mapFrame(dt,elapsed)
    land(elapsed);sea(elapsed);engine(elapsed);swim.update(elapsed,Math.max(0,sin(elapsed*.92))**12,dt,whaleReply)
    trail(elapsed,free?0:flight?Math.max(0,1-flight.time):clamp(1-night*.44,0,1))
    camera.updateMatrixWorld()
    markers()
    renderer.render(scene,camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

$('about').onclick=()=>{keys.clear();$('credits').showModal()}
$('closeCredits').onclick=()=>$('credits').close()
const card=$('picture'),ctx=card.getContext('2d'),photo=document.createElement('canvas')
photo.width=820;photo.height=900
let cardIndex=0,dark=false,seal=null
function shoot(){
  const s=cards[cardIndex],rot=world.quaternion.clone(),oldNight=night
  const p=photo.getContext('2d'),g=p.createLinearGradient(0,0,0,900)
  g.addColorStop(0,dark?'#182452':'#78cbf7');g.addColorStop(1,dark?'#a381bb':'#fffbd3')
  p.fillStyle=g;p.fillRect(0,0,820,900)
  if(dark)for(let j=0;j<110;j++){p.fillStyle='#fff';p.fillRect((j*297)%820,(j*j*71)%900,3,3)}
  if(s===routeMail)chart(p,log.snapshot,stops,dark)
  else if(s===oceanMail)seaPrint(p,dark)
  else {
  const cam=new T.OrthographicCamera(-4.1,4.1,4.5,-4.5,.1,55)
  cam.position.set(0,5.5,22)
  const hidden=scene.children.filter(o=>o.isGroup&&o!==world&&o.visible)
  if(log.path.visible)hidden.push(log.path)
  if(rings.active)hidden.push(rings.root)
  hidden.forEach(o=>o.visible=false)
  const ratio=renderer.getPixelRatio()
  try{
    night=dark?1:0;lighting();land(elapsed)
    world.rotation.set((s.lat-49)*rad,-s.lon*rad,0,'XYZ')
    renderer.setPixelRatio(1);renderer.setSize(820,900,false)
    renderer.render(scene,cam);p.drawImage(canvas,0,0)
  }finally{
    world.quaternion.copy(rot);night=oldNight;lighting();land(elapsed)
    hidden.forEach(o=>o.visible=true)
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);renderer.render(scene,camera)
  }
  }
  $('cardTime').innerHTML=icon(dark?'sun':'moon')
  $('cardTime').ariaLabel=dark?'Switch postcard to day':'Switch postcard to night'
  paint()
}
function paint(){
  const s=cards[cardIndex],c=ctx
  c.fillStyle='#fff9e9';c.fillRect(0,0,1600,1000)
  for(let j=-1;j<40;j++){
    c.fillStyle=j%2?'#e74432':'#205684'
    c.beginPath();c.moveTo(j*80,0);c.lineTo(j*80+52,0);c.lineTo(j*80-948,1000);c.lineTo(j*80-1000,1000);c.fill()
  }
  c.fillStyle='#fff9e9';c.fillRect(22,22,1556,956);c.drawImage(photo,50,50)
  c.fillStyle=dark?'#fff9e9':'#143551';c.textAlign='center'
  c.font='800 26px Nunito';c.fillText(s===routeMail?'F L I G H T   L O G':'G R E E T I N G S   F R O M',460,114)
  c.font='italic 900 84px Fraunces';c.fillText(s.name,460,201,766)
  c.fillStyle='#143551';c.textAlign='left'
  c.font='italic 900 62px Fraunces';c.fillText('Sky Post',932,148)
  c.font='800 24px Nunito';c.fillText(s===routeMail?'PILOT COPY':s===oceanMail?'SEA MAIL   /   ★': 'AIR MAIL    /    0'+(cardIndex+1)+'   OF   06',936,196)
  if(seal)c.drawImage(seal,1324,62,202,202)
  c.strokeStyle='#345979aa';c.lineWidth=4
  for(let j=0;j<4;j++){
    const y=218+j*15;c.beginPath();c.moveTo(1190,y);c.bezierCurveTo(1250,y-42,1320,y+45,1392,y);c.stroke()
  }
  const msg=$('message').value.trim().replace(/\s+/g,' ')
  let lines=[],size=42
  do{
    c.font='800 '+size+'px Nunito';lines=['']
    for(const word of msg.split(' ')){
      const line=lines.at(-1)
      if(line&&c.measureText(line+' '+word).width>586)lines.push(word)
      else lines[lines.length-1]=(line+' '+word).trim()
    }
    if(lines.length*size*1.45<524)break
    size-=2
  }while(size>=20)
  lines.forEach((line,j)=>c.fillText(line,935,362+j*size*1.45,586))
  c.fillStyle=s.accent;c.fillRect(935,865,580,5)
  c.font='800 25px Nunito';c.fillStyle='#32536a';c.fillText('PIP    ✦    FOOLZONE.COM/PLAY/SKY-POST',935,924,580)
}
$('routeCard').onclick=()=>{
  log.stop()
  cardIndex=cards.indexOf(routeMail)
  openCard()
}
$('postcard').onclick=openCard
async function openCard(){
  const s=cards[cardIndex]
  $('backBook').ariaLabel=s===routeMail?'Back to globe':'Back to stamp book'
  $('restore').textContent=s===routeMail?'Reset message':s===oceanMail?'Use whale reply':'Use island reply'
  dark=s===oceanMail||!!nightTarget
  $('message').value=s.note
  const img=new Image()
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(stamp(cardIndex,s.accent,true).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="202" height="202" '))
  await img.decode()
  seal=img;shoot();$('studio').showModal()
}
$('message').oninput=paint
$('restore').onclick=()=>{$('message').value=cards[cardIndex].note;paint()}
$('backBook').onclick=()=>$('studio').close()
$('cardTime').onclick=()=>{dark=!dark;shoot()}
$('download').onclick=()=>{
  const a=document.createElement('a')
  a.download='sky-post-'+cards[cardIndex].name.toLowerCase().replace(' ','-')+'.png'
  a.href=card.toDataURL();a.click()
}

// A pair of overlapping voices answer each other across an octave.
let songBus
function stopSong(){
  if(!songBus)return
  songBus.disconnect()
  songBus=null
}
$('journal').addEventListener('close',stopSong)
$('song').onclick=()=>{
  stopSong()
  if(!audio)audio=new AudioContext()
  audio.resume()
  songBus=audio.createGain()
  songBus.connect(audio.destination)
  for(const [start,low,high,length] of [[0,147,220,1.5],[1.1,196,165,1.6],[2.4,294,440,1.3],[3.4,392,330,1.5],[4.6,220,147,2.5],[5,294,294,2]]){
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+start
    o.frequency.setValueAtTime(low,t)
    o.frequency.exponentialRampToValueAtTime(high,t+length*.71)
    o.frequency.exponentialRampToValueAtTime(high*.96,t+length)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(.086,t+.28)
    g.gain.exponentialRampToValueAtTime(.0001,t+length)
    o.connect(g).connect(songBus);o.start(t);o.stop(t+length)
  }
}
