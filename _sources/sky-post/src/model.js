import * as T from 'three'

export const PI=Math.PI, TAU=2*PI, rad=PI/180, R=5
export const {sin,cos,abs,sqrt,pow}=Math, V=(...a)=>new T.Vector3(...a)
export const up=V(0,1,0), clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp
let seed=731
export const random=(min=0,max=1)=>mix(min,max,((seed=1664525*seed+1013904223>>>0)/4294967296))
export const pick=a=>a[Math.floor(random(0,a.length))]
export function group(parent,x=0,y=0,z=0) {
  const g=new T.Group()
  if(parent)parent.add(g)
  g.position.set(x,y,z)
  return g
}
export function geometry(points,indices,colors){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices)
  if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}
export const solid=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88,side:T.DoubleSide})
export const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
export const windowMat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.34,emissive:0xff9236,emissiveIntensity:.1})
const geos=new Map()
function cache(id,f){
  if(!geos.has(id))geos.set(id,f())
  return geos.get(id)
}
export function mesh(g,geo,c,x=0,y=0,z=0,material=solid){
  const m=new T.Mesh(geo,material)
  m.position.set(x,y,z)
  m.userData.color=new T.Color(c)
  g.add(m)
  return m
}
export function box(g,c,x,y,z,w,h,d,mat){
  const m=mesh(g,cache('box',()=>new T.BoxGeometry()),c,x,y,z,mat)
  m.scale.set(w,h,d)
  return m
}
export function ball(g,c,x,y,z,w,h=w,d=w,detail=0,mat){
  const m=mesh(g,cache('ball'+detail,()=>new T.DodecahedronGeometry(1,detail)),c,x,y,z,mat)
  m.scale.set(w,h,d)
  return m
}
export function cyl(g,c,x,y,z,rt,rb,h,n=12,mat){
  const k=rt/rb
  const m=mesh(g,cache('c'+n+'/'+k,()=>new T.CylinderGeometry(k,1,1,n)),c,x,y,z,mat)
  m.scale.set(rb,h,rb)
  return m
}
export function ring(g,c,x,y,z,r,w,n=20,mat){
  const m=mesh(g,cache('r'+n+'/'+w/r,()=>new T.TorusGeometry(1,w/r,6,n)),c,x,y,z,mat)
  m.scale.setScalar(r)
  m.rotation.x=PI/2
  return m
}
export function beam(g,c,a,b,r,top=r,n=6,mat){
  const from=V(...a),to=V(...b),mid=from.clone().lerp(to,.5)
  const m=cyl(g,c,...mid.toArray(),top,r,to.distanceTo(from),n,mat)
  m.quaternion.setFromUnitVectors(up,to.sub(from).normalize())
  return m
}
export function tri(g,c,a,b,d,mat){
  return mesh(g,geometry([...a,...b,...d],[0,1,2]),c,0,0,0,mat)
}
// Bake each rigid model into one draw call per material, keeping the animated parts separate.
export function bake(g,cast=true,receive=true){
  const buckets=new Map(),p=V()
  function collect(o,parent){
    o.updateMatrix()
    const mat=parent.clone().multiply(o.matrix)
    if(o.isMesh){
      const {geometry:geo,material,userData:{color}}=o
      if(!buckets.has(material))buckets.set(material,{pos:[],idx:[],rgb:[]})
      const {pos,idx,rgb}=buckets.get(material), offset=pos.length/3
      const attr=geo.attributes.position, colors=geo.attributes.color
      for(let i=0;i<attr.count;i++){
        p.fromBufferAttribute(attr,i).applyMatrix4(mat)
        pos.push(p.x,p.y,p.z)
        if(colors)rgb.push(colors.getX(i),colors.getY(i),colors.getZ(i))
        else rgb.push(color.r,color.g,color.b)
      }
      if(geo.index)for(const i of geo.index.array)idx.push(offset+i)
      else for(let i=0;i<attr.count;i++)idx.push(offset+i)
    }
    for(const child of o.children)collect(child,mat)
  }
  for(const child of g.children)collect(child,new T.Matrix4())
  g.clear()
  for(const [material,{pos,idx,rgb}] of buckets){
    const m=new T.Mesh(geometry(pos,idx,rgb),material)
    m.castShadow=cast && material!==lit
    m.receiveShadow=receive && material!==lit
    g.add(m)
  }
  return g
}
export const ink=0x203650,red=0xed3b28,cream=0xfff4d2,wood=0x985332,gold=0xffb412,white=0xfffbeb
export const at=(x,z,h=0)=>V(x,R,z).setLength(R+h)
export function surface(parent,x,z,h=0,angle=0){
  const g=group(parent)
  g.position.copy(at(x,z,h))
  g.quaternion.setFromUnitVectors(up,g.position.clone().normalize())
  g.rotateY(angle)
  return g
}
export function islandFrame(parent,lat,lon){
  const g=group(parent)
  g.rotation.order='YXZ'
  g.rotation.y=lon*rad
  g.rotation.x=PI/2-lat*rad
  return g
}
