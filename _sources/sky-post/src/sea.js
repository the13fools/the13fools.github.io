import * as T from 'three'
import {PI,TAU,sin,cos,group,mesh,box,ball,beam,bake,V,lit,R,random,pick,islandFrame,white,ink,mix} from './model.js'
export function ocean(world){
  const water=new T.MeshStandardMaterial({color:0xffffff,roughness:.48,metalness:0,flatShading:true})
  const clock={value:0}
  water.onBeforeCompile=shader=>{
    shader.uniforms.seaTime=clock
    shader.vertexShader='varying vec3 spherePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      spherePoint=position;
      transformed+=normal*(0.009*sin(5.0*position.x+3.0*position.z+seaTime)+0.009*cos(5.0*position.y+seaTime));
    `)
    shader.vertexShader='uniform float seaTime;\n'+shader.vertexShader
    shader.fragmentShader='uniform mat3 normalMatrix; varying vec3 spherePoint; uniform float seaTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 loc=normalize(spherePoint);
      float band=sin(loc.y*8.0+loc.z*4.0+sin(loc.x*9.0))*.08;
      float shade=clamp(0.48+.46*loc.y+band,0.,1.);
      vec3 base=mix(vec3(.008,.23,.63),vec3(.006,.60,.69),shade);
      vec3 viewNormal=normalize(normalMatrix*loc);
      float edge=pow(1.-abs(dot(viewNormal,normalize(vViewPosition))),2.1);
      diffuseColor.rgb=mix(base,vec3(.175,.825,.84),edge*.77);
    `)
  }
  const sea=new T.Mesh(new T.IcosahedronGeometry(R,40),water)
  sea.receiveShadow=true
  world.add(sea)
  const waves=group(world),bright=group(world)
  for(let i=0;i<1100;i++){
    const shimmer=i%3===0
    const v=islandFrame(shimmer?bright:waves,Math.asin(random(-1,1))*180/PI,random(-180,180))
    const c=pick(shimmer?[0xd7ffff,0xc8fff5,0xfffef4]:[0x38dbed,0x4cdeed,0x73e6ed,0x2eadd5])
    const width=random(.05,.217)
    ball(v,c,0,R+.023,0,width,.011,random(.015,.04))
    if(i%6===0)ball(v,c,.153,R+.021,.099,width*.6,.011,.019)
  }
  bake(waves,false,true)
  bake(bright,false,true)
  return t=>{
    clock.value=t*1.1
    bright.rotation.y=.011*t
    waves.rotation.y=-.006*t
    bright.scale.setScalar(1+.0017*sin(t*1.91))
  }
}
// Soft banks of cloud in the distance, with a handful of nearer moving puffs.
export function weather(scene){
  const clouds=[],gulls=[]
  const cloudMat=new T.MeshStandardMaterial({flatShading:false,roughness:1,vertexColors:true})
  const positions=[[-.49,.254,1.82],[.477,.244,1.42],[-.346,-.171,.778],[.39,-.22,1.16],[-.226,.31,.67],[.294,.31,.483],[-.55,-.32,2.12],[.57,-.367,1.94],[-.473,-.036,.405],[.31,.081,.48]]
  for(const [x,y,s] of positions){
    const g=group(scene)
    const puff=(x,y,z,r,h=r)=>ball(g,0xfafcff,x,y,z,r,h,r*.77,2,cloudMat)
    puff(-.725,.211,0,.624,.478)
    puff(.005,.41,-.1,.81,.786)
    puff(.724,.274,-.04,.55,.522)
    puff(.202,.125,.362,.651,.414)
    puff(-.449,.118,.422,.494,.355)
    puff(0,0,0,1.496,.224)
    const dir=Math.sign(x)
    puff(1.213*dir,.111,.12,.553,.372)
    puff(-1.635*dir,-.043,0,.21,.114)
    bake(g,false,false)
    // Smooth normals across the duplicated vertices of each cloud puff.
    const attr=g.children[0].geometry.attributes, norms=attr.normal, positions=attr.position
    const normalMap=new Map(), keys=[]
    for(let i=0;i<positions.count;i++){
      const key=V().fromBufferAttribute(positions,i).toArray().map(n=>n.toFixed(4)).join(',')
      if(!normalMap.has(key))normalMap.set(key,V())
      normalMap.get(key).add(V().fromBufferAttribute(norms,i))
      keys.push(key)
    }
    keys.forEach((k,i)=>norms.setXYZ(i,...normalMap.get(k).normalize().toArray()))
    clouds.push({g,x,y,s})
  }
  for(let i=0;i<13;i++){
    const a=group(scene)
    for(const side of [-1,1]){
      beam(a,ink,[0,0,0],[.11*side,.078,0],.017,.021)
      beam(a,ink,[.11*side,.078,0],[.244*side,.057,0],.021,.003)
    }
    bake(a,false,false)
    gulls.push({g:a,x:(i%2?-1:1)*random(.271,.422),y:i%2?.196+random(-.08,.04):.119+random(-.067,.045),s:random(.426,.84)})
  }
  return (t,w,h,d,yaw,pitch)=>{
    for(const {g,x,y,s} of clouds){
      const z=-9-s*3,k=(d-z)/d
      g.position.set((x*w+.42*sin(t*.084+y*14)+.55*sin(yaw+x*6))*k,(y*h+.143*sin(t*.34+x*16)+.4*sin(pitch))*k,z)
      g.scale.setScalar(s*k*(w<14?.61:1))
    }
    for(const {g,x,y,s} of gulls){
      const k=(d+6)/d
      g.position.set((x*w+.89*sin(t*.21+y*15))*k,(y*h+.4*sin(t*.42+x*18))*k,-6)
      g.scale.set(s*k,s*k*sin(t*4+x*17),s*k)
      g.rotation.z=.39*sin(t*.47+x*51)
    }
  }
}

export function whale(world){
  const home=islandFrame(world,-14,14),body=group(home,0,R,0),fin=group(home)
  const blue=0x275694,pale=0x98dbe9
  ball(body,blue,.085,.048,0,.61,.305,.35,2)
  ball(body,pale,.235,-.056,0,.471,.212,.347,1)
  ball(body,blue,-.399,.089,0,.412,.175,.199,1)
  for(const s of [-1,1]){
    ball(body,ink,.424,.163,.255*s,.05,.053,.049,1)
    ball(body,white,.436,.182,.291*s,.014)
    ball(body,blue,-.122,.087,.36*s,.196,.064,.187,1).rotation.y=.67*s
    ball(fin,blue,-.123,.039,.134*s,.204,.052,.132,1).rotation.y=.72*s
  }
  bake(body);bake(fin)
  const spout=group(home),drops=[]
  for(let i=0;i<18;i++){
    const d=group(spout)
    ball(d,i%3===0?0xffffff:0x96faff,0,0,0,.04,.095,.04,0,lit)
    drops.push(bake(d,false,false))
  }
  const ripple=group(home)
  for(let i=0;i<36;i++){
    const angle=TAU*i/36
    ball(ripple,i%2?0x59ddff:0xd4ffff,.86*cos(angle),-.05, .489*sin(angle),.092,.018,.049)
  }
  bake(ripple,false)
  // A wavefront at angular distance a is a small circle on the sphere.
  const waves=[]
  let leap=10
  function ping(origin){
    if(waves.length>=5)return
    const wave=group(world)
    wave.quaternion.setFromUnitVectors(V(0,0,1),origin)
    const glow=new T.MeshBasicMaterial({color:0xe3ffff,transparent:true,depthWrite:false,side:T.DoubleSide})
    for(let i=0;i<2;i++)wave.add(new T.Mesh(new T.RingGeometry(.99,1,128),glow))
    waves.push({wave,origin,glow,age:0,heard:false})
  }
  function update(t,jump,dt,answer){
    leap+=dt
    const location=body.position.clone().applyQuaternion(home.quaternion).normalize()
    for(const pulse of [...waves]){
      const {wave,origin,glow}=pulse
      const a=(pulse.age+=dt)*1.16
      if(!pulse.heard&&origin.angleTo(location)<=a){
        pulse.heard=true
        if(leap>1.6){leap=0;answer()}
      }
      glow.opacity=.94*(1-a/3.25)
      wave.children.forEach((m,i)=>{
        const angle=a-i*.074
        m.visible=angle>0&&angle<PI
        m.position.z=(R+.048)*cos(angle)
        m.scale.setScalar((R+.048)*sin(angle))
      })
      if(a>PI+.074){
        world.remove(wave)
        wave.children.forEach(m=>m.geometry.dispose())
        glow.dispose()
        waves.splice(waves.indexOf(pulse),1)
      }
    }
    const u=Math.min(1,leap/1.35)
    if(u<1)jump=2.05*4*u*(1-u)
    home.rotation.y=(10+5.8*sin(t*.22))*PI/180
    home.rotation.x=(102+2.4*sin(t*.31))*PI/180
    body.position.y=R+.064+.055*sin(t*2.23)+jump*.72
    body.rotation.z=.11*sin(t*2.04)+jump*.47*(u<1?1-2*u:1)
    body.rotation.x=-.56-.12*cos(t*.85)
    fin.position.set(-.742,body.position.y+.121-.108*sin(t*2.23)-jump*.28,0)
    fin.rotation.z=.48*sin(t*2.23)-.47
    spout.position.copy(body.position)
    ripple.position.y=R+.035
    ripple.scale.setScalar(1+sin(t*2.23)*.058+jump*.3)
    drops.forEach((d,i)=>{
      const u=leap<1.55?(leap-i*.021)/1.15:((t*.8+4.72-i*.03)%4)
      d.visible=u>=0&&u<1
      if(!d.visible)return
      d.position.set(.193+u*.43*(i%2===0?1:-1),.34+2.5*u*(1-u)-u*.26,sin(i*15)*u*.28)
      d.rotation.z=(i%2?1:-1)*u*2.8
      d.scale.setScalar(1-u*.47)
    })
  }
  return {update,ping}
}
