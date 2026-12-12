import * as T from 'three'
import {PI,TAU,rad,R,sin,cos,sqrt,abs,pow,V,mix,random,pick,group,geometry,mesh,box,cyl,ring,beam,ball,tri,bake,at,surface,islandFrame,ink,red,cream,wood,gold,white,lit,windowMat} from './model.js'

export const stops=[
  {name:'Beacon Bay',lat:36,lon:0,w:2.92,d:2.08,h:.35,grass:0x9ace46,accent:'#e24a34',mail:[.47,1.05],note:'The keeper got a letter from her sister at sea. She flashed the lamp three times to say hello.'},
  {name:'Clover Mill',lat:30,lon:-85,w:2.27,d:2,h:.26,grass:0xb1cf46,accent:'#e28a26',mail:[-.52,.99],note:'A recipe for cloud bread! The miller sent a warm loaf back for the trip.'},
  {name:'Starfall Isle',lat:-21,lon:-137,w:2.45,d:2.18,h:.34,grass:0x62bb88,accent:'#595ab2',mail:[.37,.87],note:'The astronomer opened a new star chart. There’s a little plane drawn between the constellations.'},
  {name:'Peach Hollow',lat:39,lon:151,w:2.65,d:2.3,h:.27,grass:0x95c954,accent:'#d45782',mail:[-.33,1.02],note:'Grandma pressed the first blossom of spring into her reply. It still smells like peaches.'},
  {name:'Sugar Peak',lat:-8,lon:76,w:2.35,d:2.14,h:.43,grass:0xf1fafa,accent:'#237eb4',mail:[-.15,.98],note:'The mountaineers sent a snowflake in return. By the time it arrived, it was a tiny lake.'},
  {name:'Coconut Key',lat:-50,lon:31,w:2.42,d:1.92,h:.2,grass:0xfada83,accent:'#119880',mail:[.18,.89],note:'A treasure map for the castaway. The cross marks a shady spot and a hammock for two.'}
]
const darkWood=0x643833, sand=0xffd78c, seafoam=0xaffff2
const green=[0x258752,0x35a75b,0x62b848,0x408647,0x95c93f]
const flowers=[0xf95739,0xffec7a,white,0xffb80d]
const shakes=[]
const darken=(c,f)=>new T.Color(c).multiplyScalar(f)
function makeLand(g,s,id) {
  const {w,d,h,grass}=s, snow=id===4, key=id===5
  const n=84,phase=random(0,TAU)
  function edge(a){return 1+.074*sin(3*a+phase)+.052*cos(5*a+2*phase)+.033*cos(8*a+phase)+.041*sin(6*a+phase)+.012*cos(15*a)}
  s.radius=(x,z)=>sqrt((x/w)**2+(z/d)**2)/edge(Math.atan2(z/d,x/w))
  const rock=snow?0x8495ab:0xc47e49
  const rows=[
    [0,h,grass],[.47,h,grass],[.84,h,grass],[.96,h-.025,grass],
    [1,h-.08,darken(grass,.78)],[1.015,h-.145,key?sand:rock],
    [1.03,.07,key?sand:darken(rock,.78)],[1.106,.052,snow?0xb7ccdc:sand],
    [1.16,.012,snow?0xc4dfef:0xffe3ad],[1.2,-.05,0xf5c472]]
  const shore=[ [1.13,.004,seafoam],[1.19,.019,seafoam],[1.32,.016,0x59ebd0],[1.46,.005,0x45dcd5],[1.55,-.055,0x25c9dc] ]
  function strips(rows,wet){
    const pos=[],cols=[],indices=[]
    for(let j=1;j<rows.length;j++){
      const color=new T.Color(rows[j][2])
      for(let i=0;i<n;i++){
        const off=pos.length/3,f=random(.94,1.055)
        for(const [k,l] of [[i,j-1],[i+1,j-1],[i+1,j],[i,j]]){
          const a=TAU*k/n,dist=rows[l][0]*edge(a)*(1+Math.max(0,l-(wet?0:5))*.014*sin(9*a+phase))
          const v=at(w*dist*cos(a),d*dist*sin(a),rows[l][1])
          pos.push(...v.toArray())
          const light=(j<4&&!wet)?(1-.055*rows[l][0]):f
          cols.push(color.r*light,color.g*light,color.b*light)
        }
        indices.push(off,off+1,off+2,off,off+2,off+3)
      }
    }
    mesh(g,geometry(pos,indices,cols),white)
  }
  strips(rows,false)
  strips(shore,true)
  // Boulders along the waterline.
  for(let k=0;k<8;k++){
    const a=random(0,TAU),r=edge(a)*random(1.03,1.34)
    for(let j=0;j<random(2,6);j++){
      const size=random(.055,.24)
      const b=surface(g,w*r*cos(a)+random(-.22,.22),d*r*sin(a)+random(-.2,.2),.02,random(-1,1))
      ball(b,pick(snow?[0xc8d6dd,0x87adbf,0xecffff]:[0x817674,0xa38a7d,0x686370,0xcfac87]),0,0,0,size*1.28,size*random(.66,1.52),size)
    }
  }
}
function path(g,h,points,color=0xffd481,w=.15){
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,0,z)))
  const pos=[],idx=[]
  for(let j=0;j<=40;j++){
    const {x,z}=curve.getPoint(j/40),dir=curve.getTangent(j/40)
    for(const f of [-w,w])pos.push(...at(x-dir.z*f,z+dir.x*f,h+.019).toArray())
    const i=j*2
    if(j)idx.push(i-2,i,i+1,i-2,i+1,i-1)
  }
  mesh(g,geometry(pos,idx),color)
}
function tree(g,x,z,h,size,kind='pine'){
  const t=surface(g,x,z,h-.035,random(0,TAU))
  t.scale.setScalar(size)
  cyl(t,wood,0,.29,0,.038,.07,.57,7)
  if(kind==='pine'||kind==='snow'){
    const c=pick([0x106f55,0x14895b,0x147653,0x21894b,0x51a743])
    for(let j=0;j<3;j++){
      const y=.44+.208*j,r=.287-.046*j
      cyl(t,new T.Color(c).multiplyScalar(.78+j*.2),0,y,0,.018,r,.46,8)
      if(kind==='snow')cyl(t,0xf4ffff,0,y+.055,0,0,r*.89,.43,8)
    }
  }else if(kind==='palm'){
    beam(t,0xae6233,[0,0,0],[.12,.49,0],.068,.05,8)
    beam(t,0xd28844,[.12,.49,0],[.1,.89,0],.05,.037,8)
    for(let k=0;k<9;k++){
      const b=group(t,.1,.88,0)
      b.rotation.y=TAU*k/9
      b.rotation.z=random(-.42,.27)
      const c=pick([0x149853,0x52be38,0x93cf2f,0x29ad49])
      const a=[0,0,0],l=[.32,.065,-.13],r=[.32,.065,.13],mid=[.34,.147,0],end=[.65,-.093,0]
      tri(b,c,a,mid,r);tri(b,c,a,l,mid);tri(b,c,mid,end,r);tri(b,c,l,end,mid)
    }
    for(const x of [-.05,.1,.19])ball(t,wood,x,.81,.05,.07)
  }else{
    const pink=kind==='pink', shade=pick(pink?[0xfc7693,0xff96ad,0xfa9caa]:green)
    for(let j=0;j<4;j++){
      const a=j*2.1
      ball(t,j===3?new T.Color(shade).lerp(new T.Color(0xfff5cc),.22):shade,j===3?0:.173*cos(a),j===3?.8:.57,j===3?0:.173*sin(a),.295,.284,.295)
    }
  }
}
function fence(g,h,x,z,num,yaw=0) {
  const spacing=.23
  let prev
  for(let i=0;i<num;i++){
    const a=x+i*spacing*cos(yaw),b=z+i*spacing*sin(yaw)
    const p=surface(g,a,b,h-.04,-yaw)
    box(p,cream,0,.12,0,.046,.24,.051)
    if(prev)for(const y of [.067,.148])beam(g,cream,at(...prev,h+y).toArray(),at(a,b,h+y).toArray(),.022,.022,4)
    prev=[a,b]
  }
}
function cottage(g,x,z,h,sz,angle,wall,roof,snow=false){
  const a=surface(g,x,z,h-.045,angle)
  a.scale.setScalar(sz)
  box(a,wall,0,.32,0,1,.64,.79)
  box(a,darkWood,0,.073,0,1.03,.14,.815)
  for(const s of [-1,1]){
    tri(a,wall,[-.5,.64,.396*s],[0,1.055,.396*s],[.5,.64,.396*s])
    const panel=box(a,roof,s*.30,.839,0,.823,.105,1.02)
    panel.rotation.z=-s*.691
    if(snow)box(a,white,s*.30,.92,0,.826,.088,1.04).rotation.z=-s*.691
    else for(let i=0;i<7;i++)box(a,darken(roof,.88),s*.305,.888,-.473+i*.155,.82,.034,.032).rotation.z=-s*.691
    box(a,wood,s*.47,.338,.407,.055,.676,.04)
    box(a,ink,s*.507,.384,0,.025,.26,.27)
    box(a,0xffbc51,s*.522,.39,0,.026,.193,.19,windowMat)
    box(a,cream,s*.542,.39,0,.023,.025,.19)
  }
  box(a,wood,-.135,.25,.422,.224,.5,.048)
  ball(a,gold,-.068,.29,.465,.022)
  box(a,ink,.23,.38,.413,.232,.244,.039)
  box(a,0xffce6d,.23,.38,.445,.174,.196,.023,windowMat)
  box(a,cream,.23,.38,.462,.022,.194,.014)
  box(a,cream,.23,.38,.462,.184,.026,.014)
  box(a,red,.23,.24,.469,.28,.044,.075)
  box(a,wood,-.32,.968,-.224,.152,.47,.146)
  box(a,darkWood,-.32,1.18,-.224,.184,.059,.185)
  return a
}
function lighthouse(g){
  cyl(g,0x667481,0,.07,0,.45,.505,.19,16)
  for(let j=0;j<5;j++)cyl(g,j%2?red:white,0,.285+j*.33,0,.399-(j+1)*.031,.399-j*.031,.331,16)
  for(let j=0;j<3;j++){
    const q=group(g)
    q.rotation.y=[-.13,.48,-.33][j]
    const z=.404-.062*j
    box(q,ink,0,.3+j*.663,z,.132,j?.172:.34,.058)
    if(j)box(q,0xffe998,0,.3+j*.663,z+.03,.081,.12,.018,windowMat)
    else ball(q,0xffca31,.031,.28,z+.033,.016)
  }
  cyl(g,ink,0,1.787,0,.434,.32,.142,16)
  cyl(g,red,0,1.882,0,.435,.435,.055,16)
  cyl(g,ink,0,1.961,0,.226,.252,.158,12)
  cyl(g,0xffcb51,0,2.165,0,.211,.212,.274,12,windowMat)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    cyl(g,ink,.411*sin(a),1.993,.411*cos(a),.012,.012,.186,5)
    if(i%2===0)cyl(g,ink,.215*cos(a),2.158,.215*sin(a),.018,.018,.295,5)
  }
  ring(g,ink,0,2.09,0,.413,.016,24)
  cyl(g,ink,0,2.302,0,.298,.298,.043,16)
  cyl(g,red,0,2.435,0,.054,.334,.239,16)
  ball(g,gold,0,2.586,0,.072)
  beam(g,ink,[0,2.58,0],[0,2.91,0],.014)
  tri(g,red,[0,2.71,0],[0,2.92,0],[.45,2.84,0])
}
function mill(g,spin){
  cyl(g,0xffe3ac,0,.758,0,.299,.534,1.55,12)
  cyl(g,wood,0,.67,0,.55,.52,.087)
  cyl(g,red,0,1.709,0,.054,.463,.43)
  ball(g,gold,0,1.94,0,.06)
  box(g,darkWood,0,.226,.488,.245,.47,.08)
  spin.position.set(0,1.33,.48)
  for(let j=0;j<4;j++){
    const b=group(spin)
    b.rotation.z=j*PI*.5
    box(b,wood,0,.581,0,.081,1.162,.06)
    box(b,cream,.108,.76,0,.175,.776,.046)
    for(let k=0;k<5;k++)box(b,0xb06d41,.108,.39+.18*k,0,.217,.03,.061)
  }
  ball(spin,red,0,0,.032,.147,.147,.119,1)
}
function observatory(g,tube){
  cyl(g,0xffecca,0,.42,0,.762,.788,.92,18)
  cyl(g,0x505490,0,.87,0,.85,.85,.14,18)
  for(let i=0;i<12;i++){
    const f=group(g)
    f.rotation.y=i*PI/6
    box(f,ink,0,.48,.76,.208,.36,.08)
    box(f,0xffcb60,0,.498,.809,.152,.276,.022,windowMat)
  }
  ball(tube,0x7468b4,0,.89,0,.806,.839,.806,2)
  ring(tube,gold,0,1,0,.797,.034)
  const b=group(tube,0,1.27,0)
  b.rotation.x=1.09
  cyl(b,ink,0,.721,0,.241,.193,1.43)
  for(const y of [.69,1.37])cyl(b,gold,0,y,0,.278,.278,.148)
  cyl(b,0x60e4f2,0,1.454,0,.214,.214,.04,16,windowMat)
}
function pagoda(g){
  for(let i=0;i<3;i++){
    const layer=group(g,0,i*.62,0)
    layer.scale.set(1-i*.17,1,1-i*.17)
    box(layer,0xffebc9,0,.24,0,1.27,.542,1.27)
    for(const s of [-1,1]){
      for(const u of [-1,1])box(layer,red,s*.62,.264,u*.62,.118,.63,.119)
      box(layer,red,0,.17,s*.642,1.34,.083,.063)
      box(layer,red,s*.642,.17,0,.063,.083,1.34)
      for(const x of [-.29,0,.29])box(layer,wood,x,.25,s*.646,.041,.43,.045)
    }
    cyl(layer,0x164458,0,.691,0,i===2?.06:.679,1.34,.392,4).rotation.y=PI/4
    box(layer,red,0,.465,0,1.84,.075,1.84)
    for(const s of [-1,1])for(const u of [-1,1])ball(layer,red,s*.846,.33,u*.846,.085,.127,.085)
  }
  cyl(g,gold,0,2.238,0,0,.093,.5,8)
}
function pier(g,h,x,z,angle){
  const a=surface(g,x,z,h,angle)
  for(let i=0;i<10;i++){
    const k=group(a,0,-i*.033,i*.118)
    box(k,i%2?0xcf8650:0xd8934e,0,0,0,.452,.047,.113).rotation.x=.22
    if(i%3===0)for(const s of [-1,1])cyl(k,wood,s*.203,-.166,0,.038,.046,.61,7)
  }
}
function mailbox(g){
  cyl(g,wood,0,.206,0,.036,.045,.458,7)
  box(g,red,0,.419,0,.211,.171,.244)
  cyl(g,red,0,.5,0,.106,.106,.245,10).rotation.x=PI/2
  box(g,ink,0,.502,.127,.14,.032,.015)
  box(g,cream,0,.43,.128,.071,.041,.014)
}
function sailboat(g){
  ball(g,0x863c2a,0,.061,0,.513,.169,.218,1)
  ball(g,cream,0,.129,0,.524,.105,.218,1)
  beam(g,wood,[0,.118,0],[0,1.04,0],.019)
  tri(g,white,[-.47,.294,0],[-.035,.915,0],[-.035,.266,.083])
  tri(g,red,[.04,.277,0],[.048,.802,0],[.39,.29,.073])
  tri(g,gold,[0,.923,0],[0,1.041,0],[-.234,.99,0])
}
function buildIsland(world,s,id){
  const frame=islandFrame(world,s.lat,s.lon), g=group(frame), h=s.h
  makeLand(g,s,id)
  const put=(x,z,a=0)=>surface(g,x,z,h,a)
  const move=(x,z,a=0)=>surface(frame,x,z,h,a)
  const grove=(coords,kind)=>coords.forEach(([x,z,sz])=>tree(g,x,z,h,sz,kind))
  if(id===0){
    lighthouse(put(-.43,-.41,.13))
    const beacon=group(move(-.43,-.41),0,2.167,0)
    const lightCone=new T.CylinderGeometry(.78,.135,4.82,36,1,true)
    const lightMat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      uniforms:{power:{value:0}},
      vertexShader:'varying float amt;void main(){amt=1.-uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float power;varying float amt;void main(){gl_FragColor=vec4(1.,.8,.36,power*amt*amt*.27);}'
    })
    const ray=new T.Mesh(lightCone,lightMat)
    ray.rotation.z=-PI/2
    ray.position.x=2.41
    beacon.add(ray)
    shakes.push(t=>{
      lightMat.uniforms.power.value=(windowMat.emissiveIntensity-.1)/1.7
      beacon.rotation.y=t*.78
      beacon.visible=lightMat.uniforms.power.value>.02
    })
    cottage(g,1.025,.086,h,.92,-.33,cream,red)
    cottage(g,1.76,-.38,h,.6,-.52,0xffc55a,0xbd4433)
    path(g,h,[[-.42,-.17],[-.455,.37],[.05,.77],[-.15,1.18],[-.83,1.66]])
    path(g,h,[[.93,.25],[.72,.614],[.14,.79]],0xffd481,.112)
    fence(g,h,-2,.73,6,-.15)
    fence(g,h,.98,.93,5,-.37)
    pier(g,h,-.88,1.58,-.37)
    grove([[-1.36,-.55,1.04],[-1.75,-.31,1.13],[-1.95,.16,.82],[-2.27,.12,.55],[-.96,-1.14,.95],[.76,-.87,1.26],[1.23,-1.09,1.06],[2.12,.04,.84],[2.28,.22,.59]])
    grove([[-1.22,.06,.86],[-1.55,.36,.56],[.27,-.69,.78],[1.6,.344,.43],[-.9,.99,.35],[-1.87,-.78,.57],[1.84,-.81,.82]],'oak')
    // A line of signal pennants between two posts.
    for(const x of [-.08,.71])cyl(put(x,.06),wood,0,.313,0,.015,.018,.67,6)
    for(let i=0;i<6;i++){
      const x=-.08+i*.132, y=.62-.114*sin(i*PI/6),next=.62-.114*sin((i+1)*PI/6)
      const a=at(x,.06,h+y).toArray(),b=at(x+.132,.06,h+next).toArray()
      beam(g,wood,a,b,.009)
      tri(g,[red,cream,0x138ea8,gold][i%4],a,b,at(x+.063,.06,h+y-.135).toArray())
    }
  }else if(id===1){
    const spin=group(move(-.07,-.43,.26))
    mill(put(-.07,-.43,.26),spin)
    bake(spin)
    shakes.push(t=>spin.rotation.z=t*.606+.45)
    path(g,h,[[.03,-.17],[.27,.246],[-.071,.887],[.48,1.78]])
    cottage(g,-1.15,0,h,.64,.42,0xfff3d1,0xc05837)
    grove([[-1.54,-.38,.95],[-1.28,-.73,.94],[-1.56,.44,.52],[.857,-.934,1.05],[1.384,-.623,.8],[1.673,-.03,.588]],'oak')
    fence(g,h,.51,.97,5,-.35)
    for(let i=0;i<5;i++)for(let j=0;j<9;j++){
      const t=put(.586+i*.163+.03*j,.708-j*.137)
      cyl(t,0xe79c2d,0,.13,0,.051,.069,random(.246,.39),5)
      ball(t,0xffda57,0,.269,0,.077,.142,.077)
    }
  }else if(id===2){
    const scope=move(-.19,-.37)
    observatory(put(-.19,-.37),scope)
    bake(scope)
    shakes.push(t=>scope.rotation.y=.87+sin(t*.38)*.66)
    path(g,h,[[.04,.35],[-.31,.94],[-.21,1.99]])
    fence(g,h,-1.57,1,5,-.22)
    grove([[1.34,-.71,1.21],[1.01,-1.14,1.4],[-1.72,.054,1.12],[-1.35,-.46,1.18],[-1.1,.12,.63],[-1.19,-1.06,.72],[1.247,.77,.59],[1.687,.35,.87]])
    for(let i=0;i<7;i++){
      const a=i*TAU/7
      const b=put(1.04+.45*cos(a),.03+.45*sin(a))
      cyl(b,0xc9c4bb,0,.15,0,.09,.126,random(.29,.65),6)
      ball(b,gold,0,.404,0,.06,.06,.06,0,windowMat)
    }
  }else if(id===3){
    pagoda(put(.23,-.77,.07))
    path(g,h,[[.21,-.32],[.42,.477],[.02,1.08],[.185,1.89]])
    grove([[-1.6,.5,1.02],[-1.44,-.13,1.39],[-1.21,-.94,.987],[1.26,.29,1.05],[1.87,-.44,1.43],[1.853,.52,.91],[-.99,.87,.67]],'pink')
    const gate=put(.22,1.46)
    for(const i of [-1,1])cyl(gate,red,i*.462,.51,0,.059,.072,1.02,9)
    box(gate,red,0,.775,0,1.236,.094,.099)
    box(gate,red,0,.983,0,1.384,.12,.13)
    box(gate,ink,0,1.067,0,1.448,.064,.164)
    box(gate,gold,0,.893,0,.161,.244,.068)
    fence(g,h,-1.91,.972,6,.353)
  }else if(id===4){
    for(const [x,z,sz] of [[-1,-.43,1.6],[.86,-.77,1.67],[-.16,-.883,2.254]]){
      const m=put(x,z)
      cyl(m,0x8297ab,0,.31*sz,0,.188*sz,.476*sz,.665*sz,7)
      cyl(m,white,0,.79*sz,0,.026*sz,.217*sz,.421*sz,7)
    }
    cottage(g,.28,.26,h,.98,-.34,0xbf562e,ink,true)
    path(g,h,[[.28,.572],[-.31,1.42],[-.83,1.683]],0xaed4e4)
    grove([[-1.33,.218,1.09],[-1.07,.629,.79],[-.72,.244,1.21],[1.33,-.06,.985],[1.02,.385,.721],[1.79,.23,.52],[-1.71,-.05,.7]],'snow')
    const man=put(.84,1.06)
    ball(man,white,0,.16,0,.19,.195,.19,1)
    ball(man,white,0,.417,0,.139,.139,.139,1)
    cyl(man,red,0,.318,0,.147,.156,.068)
    cyl(man,ink,0,.599,0,.102,.111,.159)
    cyl(man,ink,0,.517,0,.161,.161,.04)
    for(const x of [-.052,.052])ball(man,ink,x,.427,.128,.017)
    beam(man,0xff661b,[0,.396,.12],[0,.394,.232],.032,.001)
  }else{
    grove([[-1.254,-.27,1.69],[-1.554,.15,1.09],[-.614,-.92,1.26],[1.076,-.941,1.34],[1.477,.19,1.66],[1.757,.599,1.06]],'palm')
    cottage(g,.22,-.494,h,.902,.19,0x1aafa7,0xef8428)
    pier(g,h,-.56,1.409,.13)
    for(const [x,z] of [[-.626,.51],[.934,.623]]){
      const q=put(x,z)
      cyl(q,cream,0,.327,0,.02,.02,.68)
      for(let i=0;i<10;i++)tri(q,i%2?white:red,[0,.742,0],[.377*cos(i*TAU/10),.571,.377*sin(i*TAU/10)],[.377*cos((i+1)*TAU/10),.571,.377*sin((i+1)*TAU/10)])
      box(q,0x17adbb,0,.014,.164,.234,.03,.487)
    }
  }
  if(id!==4){
    for(let i=0;i<150;i++){
      const x=random(-s.w,s.w),z=random(-s.d,s.d)
      if(s.radius(x,z)>.909||abs(x)<.178)continue
      const p=put(x,z)
      if(i%5===0){
        const size=random(.07,.155)
        ball(p,pick(green),0,0,0,size*1.35,size,size)
        ball(p,pick(green),size,.01,0,size*.79,size*.76,size*.794)
      }else if(id!==5){
        const f=pick(flowers)
        for(let j=0;j<3;j++)ball(p,i%2?f:0xdbed73,random(-.079,.079),random(.012,.07),random(-.07,.07),.036,.058,.034)
      }
    }
  }
  s.anchor=move(...s.mail)
  mailbox(put(...s.mail))
  s.frame=frame
  bake(g)
  const boat=group(surface(frame,id%2?-2.97:-5.55,id%2?2.29:6.95,0,id%2?.7:-.31))
  sailboat(boat)
  boat.scale.setScalar(id===0?1:.78)
  bake(boat)
  shakes.push(t=>{
    boat.rotation.z=.081*sin(t*1.6+id)
    boat.position.y=.047+.038*sin(t*1.6+id)
    boat.position.x=.391*sin(t*.33+id)
  })
}
export function islands(world){
  stops.forEach((s,id)=>buildIsland(world,s,id))
  for(const [lat,lon,sz] of [[13,44,.61],[18,-47,.38],[-31,-55,.46],[-19,106,.41],[-36,89,.59],[72,123,.66],[61,-108,.54],[4,169,.58],[-46,154,.7],[-68,-100,.51],[2,-103,.35]]){
    const g=islandFrame(world,lat,lon)
    makeLand(g,{w:sz,d:sz*.81,h:.165,grass:0x9ed64b},6)
    for(let i=0;i<3;i++)tree(g,sz*(i-1)*.45,sz*random(-.3,.2),.16,sz*(i===1?1.34:.96),lat<0?'palm':'pine')
    bake(g)
  }
  return t=>shakes.forEach(fn=>fn(t))
}
