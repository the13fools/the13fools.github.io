import * as T from 'three'
import {PI,TAU,sin,cos,V,group,geometry,mesh,box,cyl,ring,beam,ball,tri,bake,ink,red,cream,wood,gold,white,windowMat} from './model.js'
const orange=0xff890c, dark=0x352d37, yellow=0xffb800
function airframe(plane,starlight){
  const g=group(plane)
  const body=starlight?0x2055b6:yellow,trim=starlight?yellow:red
  // Nose along local +X. Both wings have rounded tips and painted racing stripes.
  for(const y of [-.14,.63]){
    const wing=group(g,y>0?.28:.17,y,0)
    for(const s of [-1,1]){
      for(const [z,w,c] of [[.578,1.156,body],[1.224,.136,trim],[1.358,.132,cream],[1.503,.158,trim]]){
        box(wing,c,0,0,s*z,.676,.086,w)
        for(const x of [-.338,.338])cyl(wing,c,x,0,s*z,.043,.043,w,8).rotation.x=PI/2
      }
      ball(wing,body,0,0,s*1.57,.373,.046,.194,1)
      if(starlight&&y>0){
        // Three little stars per wing, one for each completed run.
        for(const z of [.38,.71,1]){
          const point=i=>{
            const a=i*PI/5,r=(i%2?.06:.145)*(z===.71?1.25:.82)
            return [r*cos(a),.045,z*s+r*sin(a)]
          }
          for(let i=0;i<10;i++)tri(wing,yellow,[0,.045,z*s],point(i),point(i+1))
        }
      }
      beam(g,ink,[-.093,-.123,s*1.173],[.014,.619,s*1.254],.027)
      beam(g,ink,[.428,-.123,s*1.173],[.526,.619,s*1.254],.027)
      beam(g,ink,[-.093,-.123,s*1.173],[.526,.619,s*1.254],.012)
      for(const x of [.038,.502])beam(g,ink,[x,.15,s*.139],[x+.04,.649,s*.432],.025)
    }
  }
  for(const [x,x2,r1,r2,c] of [[-1.436,-.215,.083,.338,body],[-.215,.571,.338,.326,body],[.571,.663,.326,.339,cream],[.663,.847,.342,.338,trim],[.847,.93,.339,.27,ink]]){
    cyl(g,c,(x+x2)/2,0,0,r2,r1,x2-x,24).rotation.z=-PI/2
  }
  ball(g,trim,-1.193,.158,0,.281,.373,.064,1)
  ball(g,cream,-1.193,.15,.001,.163,.216,.071,1)
  ball(g,red,-1.161,.154,.001,.112,.145,.074,1)
  ball(g,body,-1.217,.006,0,.286,.055,.681,1)
  for(const s of [-1,1]){
    beam(g,ink,[-.058,-.102,s*.16],[.29,-.592,s*.361],.036)
    beam(g,ink,[.515,-.083,s*.16],[.29,-.592,s*.361],.036)
    cyl(g,dark,.29,-.603,s*.399,.182,.182,.124,18).rotation.x=PI/2
    cyl(g,cream,.29,-.603,s*.464,.097,.097,.015,12).rotation.x=PI/2
    cyl(g,red,.29,-.603,s*.478,.056,.056,.018,12).rotation.x=PI/2
    const star=group(g,-.56,0,.273*s)
    star.rotation.y=-s*.2
    cyl(star,red,0,0,0,.152,.152,.02,18).rotation.x=PI/2
    cyl(star,white,0,0,s*.012,.107,.107,.021,18).rotation.x=PI/2
    cyl(star,ink,0,0,s*.023,.062,.062,.022,18).rotation.x=PI/2
  }
  beam(g,ink,[.29,-.605,-.42],[.29,-.605,.42],.034)
  // Aviator and windscreen
  ball(g,wood,-.295,.268,0,.331,.122,.244,1)
  ball(g,dark,-.306,.296,0,.302,.097,.218,1)
  ball(g,red,-.343,.409,0,.212,.108,.187,1)
  ball(g,0x61372d,-.294,.61,0,.215,.24,.211,2)
  ball(g,0xffb571,-.173,.563,0,.14,.135,.168,1)
  ball(g,0xa24a31,-.032,.539,0,.039,.025,.042)
  cyl(g,0x331f2a,-.294,.651,0,.224,.222,.072,16)
  for(const s of [-1,1]){
    ball(g,orange,-.1,.659,.112*s,.071,.101,.102,1)
    ball(g,0x1a3444,-.066,.659,.124*s,.064,.079,.084,1)
    ball(g,0x80edff,-.034,.682,s*.173,.019,.026,.022,0,windowMat)
    ball(g,wood,-.352,.548,s*.195,.096,.1,.04,1)
  }
  return bake(g)
}
export function airplane(parent){
  const plane=group(parent),classic=airframe(plane,false)
  let stars
  function livery(blue){
    if(blue&&!stars)stars=airframe(plane,true)
    classic.visible=!blue
    if(stars)stars.visible=blue
  }
  const prop=group(plane,.983,0,0)
  for(const s of [-1,1]){
    ball(prop,ink,0,.334*s,0,.044,.358,.084,1)
    ball(prop,cream,0,.654*s,0,.042,.074,.047,1)
  }
  ball(prop,red,.045,0,0,.168,.139,.139,1)
  bake(prop)
  const glass=new T.MeshBasicMaterial({color:0xffffef,opacity:.13,transparent:true,depthWrite:false,side:T.DoubleSide})
  const blur=new T.Mesh(new T.CircleGeometry(.705,48),glass)
  blur.rotation.y=PI/2
  prop.add(blur)
  const scarf=[]
  for(let i=0;i<10;i++){
    const link=group(plane)
    box(link,red,0,0,0,.128,.124,.047)
    scarf.push(bake(link))
  }
  return {plane,livery,update(t){
    prop.rotation.x=33*t
    scarf.forEach((link,i)=>{
      const u=5*t-i*.735
      link.position.set(-.48-i*.1,.438+.019*i+.064*sin(u),.084+.036*cos(u))
      link.rotation.z=-.2+.43*cos(u)
    })
  }}
}

export function parcel(parent){
  const g=group(parent)
  const a=group(g)
  box(a,cream,0,0,0,.474,.307,.076)
  for(const s of [-1,1]){
    beam(a,red,[-.224,.14,s*.042],[0,-.026,s*.042],.016)
    beam(a,red,[.224,.14,s*.042],[0,-.026,s*.042],.016)
    ball(a,red,0,-.026,s*.043,.053,.053,.019)
  }
  for(let j=0;j<12;j++){
    const p=[],idx=[]
    for(let i=0;i<=6;i++){
      const phi=i*PI/12
      for(let k=0;k<=3;k++){
        const theta=(j+k/3)*PI/6,r=.55*sin(phi)*(1+.06*sin(k*PI/3))
        p.push(cos(theta)*r,.704+.38*cos(phi),sin(theta)*r)
        const a=i*4+k
        if(i>0&&k>0)idx.push(a-5,a-1,a,a-5,a,a-4)
      }
    }
    mesh(a,geometry(p,idx),j%2?red:white)
    if(j%2===0)beam(a,ink,[.55*cos(j*PI/6),.706,.55*sin(j*PI/6)],[.195*cos(j*PI/6),.086,0],.008)
  }
  bake(a)
  g.visible=false
  return g
}

// A dotted vapour trail curls behind the plane while it circles the map.
export function contrail(plane){
  const trail=group(plane)
  const material=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.79,depthWrite:false})
  const geom=new T.SphereGeometry(1,8,6)
  for(let i=0;i<18;i++){
    const puff=new T.Mesh(geom,material)
    trail.add(puff)
  }
  return (t,alpha)=>{
    trail.visible=alpha>0
    if(!trail.visible)return
    material.opacity=.83*alpha
    trail.children.forEach((puff,i)=>{
      const u=i+t*2%1,x=-1.79-u*.436
      puff.position.set(x,.02+.28*sin(.47*u+t*.33)-.014*u,.056*cos(u*.5))
      puff.scale.set(.142,.033,.033).multiplyScalar(Math.min(1,u)*Math.max(0,1-u/18))
      puff.rotation.z=-.291*cos(.47*u+t*.33)
    })
  }
}
