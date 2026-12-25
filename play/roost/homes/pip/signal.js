// One lamp under the visitor's hand, one in the keeper's gallery.
const key=document.querySelector('#key'),dock=document.querySelector('#dock'),sound=document.querySelector('#sound')
const statusLine=document.querySelector('#status'),message=document.querySelector('#message')
const pulses=document.querySelector('#pulses')
const notes=[
  '“Oh, good. Somebody’s still up.”',
  '“I thought you were a fishing boat at first.”',
  '“I used to keep a book of all the lights I saw.”',
  '“One night I wrote down a train. We haven’t got a railway.”',
  '“It was a line of ducks crossing the moon.”',
  '“I left it in the book as a train.”',
  '“I’ve put you down as a friend.”'
]
const extras=[
  '“The tide just turned. Can you hear the pebbles?”',
  '“I’ve got the kettle on. One of these nights, row over.”',
  '“The ducks are running a little late tonight.”',
  '“I can see your window in the brass of my lamp.”'
]
let audio,sounding=false,voice
function hush(){
  if(!voice)return
  const {gain,tone}=voice,t=audio.currentTime
  gain.gain.cancelScheduledValues(t)
  gain.gain.setTargetAtTime(0,t,.045)
  tone.stop(t+.35)
  voice=null
}
function ring(other){
  if(!sounding)return
  hush()
  const tone=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  tone.frequency.value=other?659.26:440
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(other?.052:.068,t+.024)
  gain.gain.setTargetAtTime(.019,t+.04,.24)
  tone.connect(gain).connect(audio.destination)
  tone.start()
  voice={tone,gain}
}
if(!window.AudioContext)sound.hidden=true
sound.onclick=e=>{
  if(e.detail)sound.blur()
  sounding=!sounding
  if(sounding){
    audio||=new AudioContext()
    audio.resume()
  }else hush()
  sound.setAttribute('aria-pressed',sounding)
  sound.title=sounding?'Turn sound off':'Turn sound on'
}
let turn=0,mode='idle',source=null,timer,started,finished,flashes=[]
function reset(){
  clearTimeout(timer)
  source=null;mode='idle';flashes=[]
  key.classList.remove('lit')
  hush();inlet.light(0,false);inlet.light(1,false)
  pulses.replaceChildren()
}
function down(who){
  if(source!==null)return
  if(mode!=='writing'||flashes.length===8)reset()
  clearTimeout(timer)
  source=who;mode='writing'
  started=performance.now()
  const dot=document.createElement('b')
  dot.style.width='7px';dot.className='playing'
  pulses.append(dot)
  flashes.push({dot,gap:flashes.length?Math.max(95,started-finished):0})
  message.textContent='Your light'
  statusLine.textContent='Release for a short flash or hold for a long one'
  key.classList.add('lit')
  inlet.light(0,true);ring(false)
  timer=setTimeout(()=>up(who),1500)
}
function up(who){
  if(source!==who)return
  clearTimeout(timer)
  finished=performance.now()
  const flash=flashes.at(-1)
  flash.duration=Math.max(110,Math.min(finished-started,1500))
  flash.dot.style.width=(6+flash.duration*.014)+'px'
  flash.dot.className=''
  source=null
  key.classList.remove('lit')
  inlet.light(0,false);hush()
  statusLine.textContent=flashes.length===8?'Across the water…':'Tap again or wait for a reply'
  timer=setTimeout(()=>echo(0),flashes.length===8?450:920)
}
function echo(i){
  if(i===flashes.length){
    mode='idle'
    const reply=notes[turn]||extras[(turn-notes.length)%extras.length]
    message.textContent=reply
    if(reply===notes[4]||reply===extras[2])inlet.cross()
    statusLine.textContent='From the keeper  ·  Signal again'
    turn++
    return
  }
  mode='echo'
  message.textContent='The far shore'
  statusLine.textContent='The keeper is answering'
  const {dot,duration,gap}=flashes[i]
  timer=setTimeout(()=>{
    dot.className='echo playing'
    inlet.light(1,true);ring(true)
    timer=setTimeout(()=>{
      dot.className='echo'
      inlet.light(1,false);hush()
      echo(i+1)
    },duration)
  },gap)
}
for(const button of [key,dock]){
  button.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    button.setPointerCapture(e.pointerId)
    down(e.pointerId)
  }
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>up(e.pointerId)
  button.oncontextmenu=e=>e.preventDefault()
  button.onclick=e=>{
    if(e.detail===0&&source===null){down('click');up('click')}
  }
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target===sound)return
  if(e.code==='Space'||(e.key==='Enter'&&(e.target===key||e.target===dock))){
    e.preventDefault()
    if(!e.repeat)down(e.code)
  }
})
window.addEventListener('keyup',e=>{
  // Some browsers activate a focused button again on Space release.
  if(e.code==='Space'&&(e.target===dock||e.target===key))e.preventDefault()
  up(e.code)
})
window.addEventListener('blur',()=>{
  if(mode==='idle')return
  reset()
  message.textContent='Tap out a rhythm. Wait for the other light.'
  statusLine.textContent='Tap or hold the button · Space works too'
})
