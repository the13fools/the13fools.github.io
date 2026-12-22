import {V} from './model.js'

// Each pair is a tiny two-part story. Change the light to hear the other half.
const stations=[
  ['The keeper here. A gull has stolen the key to the lamp room.',
   'We traded a sardine for the key. You should see us now.'],
  ['The mill is making flour so fine it floats. Watch for a low cloud.',
   'The cloud came down as pancakes. Bring a plate.'],
  ['We spotted a new moon. A very small one, with two yellow wings.',
   'Our new moon just waved back. Good evening, pilot.'],
  ['A petal landed in the wet ink. Shall I leave it there?',
   'I left the petal. It looks like a little pink boat.'],
  ['I called across the valley for my brother. Six voices answered.',
   'Five were echoes. The sixth is home for supper.'],
  ['We put a message in a bottle. The tide keeps bringing it back.',
   'We opened the bottle. Someone drew a little fish under our names.']
]
const $=id=>document.getElementById(id)

export function pointDial(bearing,nearby){
  $('needle').style.transform='rotate('+(nearby?0:bearing)+'rad)'
  $('needle').toggleAttribute('hidden',nearby)
  $('over').hidden=!nearby
  $('dial').ariaLabel=nearby?'Over the island':Math.abs(bearing)<.1?'Straight ahead':bearing<0?'Turn left':'Turn right'
  $('dial').title=$('dial').ariaLabel
}

export function receiver(stops,play){
  const vertical=V(),forward=V(),right=V(),target=V()
  const scores=stops.map(()=>0)
  let station=0,manual=false,previous='',age=0
  function reset(){
    manual=false
    previous=''
    age=0
  }
  function tune(by){
    station=(station+by+stops.length)%stops.length
    manual=true
    previous=''
  }
  $('tuneBack').onclick=()=>tune(-1)
  $('tuneNext').onclick=()=>tune(1)
  $('tuning').onclick=()=>{
    manual=!manual
    previous=''
  }
  function update(dt,position,night,stamps){
    vertical.copy(position).normalize()
    // Project the flight direction and station into the plane tangent to the globe.
    forward.set(0,0,-1).projectOnPlane(vertical).normalize()
    right.crossVectors(forward,vertical)
    let nearest=0
    stops.forEach((s,i)=>{
      scores[i]=s.anchor.getWorldPosition(target).normalize().dot(vertical)
      if(scores[i]>scores[nearest])nearest=i
    })
    if(!manual&&(!previous||scores[nearest]>scores[station]+.09))station=nearest
    const id=station+'-'+night
    if(id!==previous){
      previous=id
      age=0
      const name=stops[station].name
      $('station').textContent=name
      $('band').textContent=(manual?'LOCKED':'AUTO')+'  ·  '+(88.1+station*3.4).toFixed(1)+' FM'
      $('tuning').ariaLabel=name+(manual?', resume automatic tuning':', lock this station')
      $('tuning').title=manual?'Follow nearest island':'Lock this station'
      $('transmission').textContent=stations[station][night]
      const key=[392,440,523,587,659,784][station]*(night?.5:1)
      play([key,key*1.5,key*1.25])
    }
    age+=dt
    $('transmission').hidden=age>6.5
    stops[station].anchor.getWorldPosition(target)
    const bearing=Math.atan2(target.dot(right),target.dot(forward))
    const nearby=scores[station]>.951
    pointDial(bearing,nearby)
    $('over').textContent=stamps.has(station)?'✓':'✉'
  }
  return {reset,tune,update}
}
