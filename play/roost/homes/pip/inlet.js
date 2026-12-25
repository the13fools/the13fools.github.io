// The shore is painted once at the current resolution.
const inlet=(()=>{
  const canvas=document.querySelector('canvas')
  const front=canvas.getContext('2d',{alpha:false})
  const plate=document.createElement('canvas'),c=plate.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const {sin,cos,PI}=Math
  let w,h,d,horizon,moon,near,far,seed,ticks=0,frame,last=0
  const stars=[],ripples=[]
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const range=(a,b)=>a+random()*(b-a)
  const ink='#0b1429',honey='#ffdc91'
  function gradient(y,end,colors){
    const g=c.createLinearGradient(0,y,0,end)
    for(const [at,color] of colors)g.addColorStop(at,color)
    return g
  }
  function fill(color,x,y,width,height){c.fillStyle=color;c.fillRect(x,y,width,height)}
  function path(color,...pts){
    c.fillStyle=color;c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    c.closePath();c.fill()
  }
  function line(color,weight,...pts){
    c.strokeStyle=color;c.lineWidth=weight;c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    c.stroke()
  }
  function oval(color,x,y,rx,ry=rx,pen=c){
    pen.fillStyle=color;pen.beginPath();pen.ellipse(x,y,rx,ry,0,0,2*PI);pen.fill()
  }
  function glow(pen,x,y,r,color){
    const g=pen.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    pen.fillStyle=g;pen.fillRect(x-r,y-r,r*2,r*2)
  }
  function sparkle(x,y,r,pen){
    pen.fillStyle='#fff1bf';pen.beginPath()
    for(let j=0;j<8;j++){
      const a=PI*j/4,k=r*(j%2?.2:1)
      pen.lineTo(x+.72*cos(a)*k,y+sin(a)*k)
    }
    pen.fill()
  }
  function pine(x,y,size,color){
    const pts=[[x-size*.018,y],[x+size*.018,y]]
    const sides=[[],[]]
    for(let i=0;i<9;i++){
      const t=.18+i*.095
      for(const [j,s] of [-1,1].entries()){
        sides[j].push([x+s*t*size*range(.16,.27),y-size*(1-t)],[x+s*t*size*.09,y-size*(1-t+.058)])
      }
    }
    path(color,...pts,...sides[1].reverse(),[x,y-size],...sides[0])
  }
  function skyline(y,amplitude,color,phase,woods){
    const pts=[]
    for(let i=-2;i<w+5;i+=3){
      const p=i/w
      const v=y-amplitude*(.7+.24*sin(18*p+phase)+.23*sin(45*p+phase)+.4*cos(7*p+phase)+range(0,.16))
      pts.push([i,v])
      if(woods&&random()<.68)pine(i,v+3,range(.007,.026)*h,color)
    }
    path(color,...pts,[w,horizon+1],[0,horizon+1])
  }
  function sky(){
    fill(gradient(0,horizon,[[0,'#091630'],[.33,'#203360'],[.66,'#625783'],[.84,'#cd7881'],[1,'#ffc085']]),0,0,w,horizon)
    for(let i=0;i<w*h/2380;i++){
      const x=random()*w,y=range(0,.424*h),r=range(.25,1.18)
      if(Math.abs(x-w/2)<Math.min(274,w*.46)&&y<h*.21)continue
      c.globalAlpha=range(.4,1)
      if(i%14===0)stars.push([x,y,range(1.7,3.8)])
      else oval(i%3?'#bfd6ff':'#ffe5a5',x,y,r)
    }
    c.globalAlpha=1
    const [x,y,r]=moon
    glow(c,x,y,r*5,'#fbcf8560')
    glow(c,x,y,r*1.7,'#ffd69db0')
    oval('#ffedbc',x,y,r)
    for(let i=0;i<45;i++){
      const a=random()*2*PI,d=range(.3,.91)*r
      oval('#fdc9883d',x+cos(a)*d,y+sin(a)*d,r*range(.02,.09))
    }
    // Wind combs the lower clouds into narrow horizontal ribbons.
    for(let j=0;j<22;j++){
      const x=range(-.15,1.03)*w,y=range(.327,.496)*h,L=range(.06,.27)*w
      const col=j%2?'#f8aba74d':'#5c477351',ridge=[]
      for(let i=0;i<40;i++)ridge.push([x+i*L/39,y-h*.008*sin(i*PI/39)*(1+sin(i*.27)+random()*.45)])
      path(col,[x-L*.15,y],...ridge,[x+L*1.25,y])
      fill('#f8b3ae66',x,y+3,L*.62,1)
    }
    skyline(horizon-.018*h,.069*h,'#655683',1.2,false)
    skyline(horizon-.011*h,.05*h,'#3d426b',2.8,true)
    skyline(horizon,.026*h,'#282f54',-.5,true)
    for(let j=0;j<16;j++){
      const x=range(.04,.97)*w
      fill('#ffc481',x,horizon-range(.002,.012)*h,range(.6,2),1.1)
    }
    for(let j=0;j<4;j++){
      const x=(.34+j*.029)*w,y=(.35+.019*sin(j*1.8))*h,r=h*(.004+j*.0017)
      line('#332948',1.2,[x-r,y-1],[x-r*.35,y],[x,y+r*.36],[x+r*.42,y-1],[x+r*1.3,y-2])
    }
  }
  function water(){
    fill(gradient(horizon,h,[[0,'#a7748c'],[.067,'#595882'],[.32,'#254069'],[.68,'#112745'],[1,'#0d182e']]),0,horizon,w,h)
    for(let i=0;i<w*h/330;i++){
      const y=range(horizon,h),s=(y-horizon)/h
      fill(i%3?'#131c4b33':'#87badd38',random()*w,y,range(2,8+s*70),range(.4,1+s*2))
    }
    for(let i=0;i<280;i++){
      const t=random()**1.5,x=moon[0]+(random()+random()-1)*moon[2]*(1+4*t)
      ripples.push([x,horizon+t*.32*h,range(.5,1.4)*(.13+t*.45)*moon[2],range(0,PI*2),t])
    }
    for(const [x,y] of [[.56,.602],[.46,.648],[.34,.59]]){
      const r=Math.min(w,h)*range(.006,.013)
      const u=x*w,v=h*y
      path('#101e40',[u-r,v],[u+r,v],[u+r*.6,v+r*.5],[u-r*.5,v+r*.5])
      line('#18254b',.8,[u,v],[u,v-r*2.9])
      path('#f7d2b8',[u-1,v-r*2.6],[u-1,v-1],[u-r,v-1])
      path('#ae93a3',[u+1,v-r*2],[u+r*.9,v-1],[u+1,v-1])
    }
  }
  function house(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s)
    path('#795266',[-13,0],[-13,-13],[12,-13],[12,0])
    path('#362840',[-16,-11],[-10,-21],[10,-21],[16,-11])
    line('#dd9069',1.4,[-16,-11],[-10,-21],[10,-21])
    fill('#29233e',-8,-25,4,8)
    fill('#35243f',-4,-10,5,10)
    for(const u of [-10,5]){
      fill(honey,u,-8,4,4);glow(c,u+2,-6,8,'#fb973388')
    }
    c.restore()
  }
  function headland(){
    const [x,y,s]=far
    c.save();c.translate(x,y);c.scale(s,s)
    for(let j=0;j<44;j++){
      const a=range(38,280)
      pine(a,105-a*.13,range(25,45)+a*.19,'#182445')
    }
    path('#222845',[-92,148],[-69,132],[-58,110],[-39,104],[-29,82],[14,81],[39,94],[160,73],[480,60],[480,149])
    path('#4e3858',[-92,148],[-69,132],[-58,110],[-39,104],[-29,82],[14,81],[-10,93],[-1,99],[-38,113],[-28,120],[-60,133],[-42,136])
    path('#806075',[-69,132],[-58,110],[-42,107],[-54,113])
    path('#b26b6c',[-39,104],[-29,82],[-5,84],[-27,88])
    for(let i=0;i<35;i++){
      const xx=range(-100,330),yy=range(144,155),r=range(2,15)
      path('#111c38',[xx-r,yy],[xx-r*.6,yy-r*.63],[xx+r*.45,yy-r*.8],[xx+r,yy])
      fill('#5485ae',xx-r,yy,r*1.5,.55)
    }
    for(const [u,v,r] of [[-29,105,.78],[32,95,1],[64,96,.87],[93,93,.62]])house(u,v,r)
    // Whitewashed tower, copper roof and the iron gallery.
    path('#ffdfb2',[-15,83],[-7,10],[7,10],[15,83])
    path('#be92a2',[-1,83],[1,10],[7,10],[15,83])
    path('#5e4763',[7,83],[5,10],[7,10],[15,83])
    for(const v of [23,54]){
      const r=7+(v-10)*.11
      path('#ad4145',[-r,v],[r,v],[r+1.7,v+14],[-r-1.7,v+14])
      path('#712f45',[0,v],[r,v],[r+1.7,v+14],[0,v+14])
    }
    fill('#39263c',-9,71,7,12)
    fill('#39263c',-5,43,4,7);fill(honey,-4,44,2,4)
    fill(ink,-14,7,28,4);fill(ink,-10,-9,20,16)
    fill('#fcd487',-8,-6,16,12)
    for(let i=-1;i<=1;i++)fill(ink,i*6-1,-7,1.5,14)
    fill(ink,-12,-10,24,2)
    path('#903f42',[-12,-10],[0,-21],[12,-10])
    path('#d65d43',[-12,-10],[0,-21],[-2,-10])
    fill(ink,-.7,-31,1.4,13)
    path('#e76446',[0,-31],[17,-27],[0,-24])
    line(ink,1.3,[-14,7],[-14,1],[14,1],[14,7])
    c.restore()
  }
  function dock(){
    const [x,y,s]=near
    c.save();c.translate(x,y);c.scale(s,s)
    for(let i=-11;i<=-1;i++){
      const u=i*27
      pine(u,73-u*.32,range(140,257)-u*.6,'#111c36')
    }
    path('#101b30',[-800,-190],[-146,21],[-76,93],[-45,124],[17,144],[52,201],[96,209],[123,700],[-800,700])
    // Timber rail and rope, with warm light catching the top edge.
    for(let i=-5;i<=0;i++){
      const u=i*83,v=46-i*23
      fill(ink,u-10,v,20,160)
      fill('#55394a',u-9,v,4,82)
      oval('#b66c50',u,v,11,3)
      if(i<0){
        c.beginPath();c.moveTo(u,v+11);c.quadraticCurveTo(u+44,v+48,u+83,v-12)
        c.strokeStyle='#543346';c.lineWidth=5;c.stroke()
        c.strokeStyle='#c68056';c.lineWidth=1;c.stroke()
      }
    }
    // My lamp has a loop handle and two pieces of green glass.
    fill(ink,-17,31,34,123)
    fill('#453247',-15,32,6,82)
    fill('#7c4a42',-9,32,2,57)
    for(const v of [46,57])line('#795343',3,[-17,v],[18,v+3])
    c.beginPath();c.arc(0,-40,10,0,PI*2);c.strokeStyle=ink;c.lineWidth=4;c.stroke()
    fill('#eaab51',-18,-20,36,43)
    fill('#ffe9a2',-14,-17,19,36)
    fill('#ad6641',7,-19,9,41)
    path(ink,[-25,-19],[-9,-35],[8,-35],[25,-19])
    path('#733c43',[-24,-20],[-9,-35],[0,-35],[-5,-20])
    fill('#ce7044',-25,-21,48,2)
    for(const u of [-20,-7,8,17])fill(ink,u,-20,3,43)
    line('#6c4034',1.6,[-18,21],[17,-20]);line('#6c4034',1.6,[17,21],[-18,-20])
    fill(ink,-22,21,44,6);fill('#bb5b37',-23,27,46,5);fill(ink,-25,31,50,6)
    c.restore()
    for(const side of [-1,1]){
      for(let j=0;j<18;j++){
        const off=random()*.19*w
        pine(side<0?off:w-off,h*1.12,range(.25,.48)*h*(1-off/(w*.31)),ink)
      }
    }
  }
  function layout(){
    w=canvas.clientWidth;h=canvas.clientHeight
    d=Math.min(devicePixelRatio||1,2,Math.sqrt(3600000/(w*h)))
    plate.width=canvas.width=Math.ceil(w*d);plate.height=canvas.height=Math.ceil(h*d)
    c.setTransform(d,0,0,d,0,0)
    seed=101;stars.length=ripples.length=0
    horizon=h*.526
    moon=[.583*w,.293*h,Math.min(h*.054,w*.071)]
    const scale=Math.min(h/740,w/690)
    far=[w*.775,horizon-102*scale,scale]
    near=[.2*w,.549*h,Math.min(h/695,w/485)]
    sky();water();headland();dock()
    fill(gradient(.6*h,h,[[0,'#07112700'],[.46,'#08132981'],[1,'#080f20dd']]),0,.6*h,w,.4*h)
    // A fine grain keeps the sky and cliffs on the same paper.
    const paper=c.getImageData(0,0,plate.width,plate.height)
    for(let i=0;i<paper.data.length;i+=4){
      const speckle=range(-4,4)
      for(let j=0;j<3;j++)paper.data[i+j]+=speckle
    }
    c.putImageData(paper,0,0)
    render()
  }
  const lit=[false,false]
  let crossing=null,clearFlock
  // The keeper calls the evening flight a train. One duck trails behind.
  function ducks(){
    const t=reduced.matches?2.5:(performance.now()-crossing)/1000
    const [mx,my,r]=moon
    const size=Math.max(8,r*.36),speed=w*.16
    const offsets=[0,.4,-.28,.24,.53,-.34,.35]
    front.save()
    front.globalAlpha=Math.min(1,t*2)
    for(let i=0;i<offsets.length;i++){
      const x=mx+(t-2.5)*speed+(3-i-(i===6?1.4:0))*size*1.88
      const flap=sin(t*13-i*1.9+sin(i)*.6)
      const y=my+size*(offsets[i]+.22*sin(t*2-i*.6)-flap*.06)
      front.save()
      front.translate(x,y)
      front.scale(size,size)
      front.fillStyle='#17203a'
      front.beginPath()
      front.moveTo(-.57,-.06)
      front.quadraticCurveTo(-.18,-.14,.23,-.09)
      front.bezierCurveTo(.32,-.1,.37,-.27,.49,-.13)
      front.lineTo(.65,-.09)
      front.lineTo(.48,-.06)
      front.bezierCurveTo(.13,-.02,-.09,.34,-.57,-.06)
      front.fill()
      for(const side of [-1,1]){
        const tip=-flap*(side===1?.56:.38)-.13
        front.beginPath()
        front.moveTo(.12,.03)
        front.quadraticCurveTo(.03+side*.13,tip*.7-.08,-.26+side*.17,tip)
        front.quadraticCurveTo(-.22,tip*.46,-.25,.04)
        front.fill()
      }
      front.restore()
    }
    front.restore()
  }
  function lamp([x,y,s],on,other){
    const radius=on?85:41,r=radius*s
    if(on){
      const dest=other?near:far
      const g=front.createLinearGradient(x,y,dest[0],dest[1])
      g.addColorStop(0,'#ffdf90af');g.addColorStop(1,'#ffd99400')
      front.beginPath();front.moveTo(x,y)
      front.lineTo(dest[0],dest[1]-r*.82);front.lineTo(dest[0],dest[1]+r*.82)
      front.closePath();front.fillStyle=g;front.fill()
    }
    glow(front,x,y,r*1.9,on?'#ffad3c88':'#ffaf4338')
    glow(front,x,y,r,on?'#ffdc61dc':'#ffb54c82')
    glow(front,x,y,r*.45,on?'#ffffcafc':'#ffdd8c8b')
    if(on)sparkle(x,y,r*.38,front)
  }
  function render(){
    front.setTransform(1,0,0,1,0,0)
    front.drawImage(plate,0,0)
    front.setTransform(d,0,0,d,0,0)
    for(const [x,y,r] of stars){
      front.globalAlpha=.57+.36*sin(ticks*1.1+x)
      sparkle(x,y,r,front)
    }
    for(const [x,y,r,a,t] of ripples){
      front.globalAlpha=(.3+.26*sin(a+ticks*2))*(1-t)
      front.fillStyle='#ffda9d'
      front.fillRect(x+sin(ticks+a)*4,y,r,1+t)
    }
    front.globalAlpha=1
    if(crossing!==null)ducks()
    lamp(near,lit[0],false);lamp(far,lit[1],true)
  }
  function move(now){
    if(now-last>66){
      last=now;ticks=now*.001;render()
    }
    frame=requestAnimationFrame(move)
  }
  function motion(){cancelAnimationFrame(frame);if(!reduced.matches)frame=requestAnimationFrame(move);else render()}
  layout();motion()
  reduced.addEventListener('change',motion)
  new ResizeObserver(layout).observe(canvas)
  return {
    light(which,on){lit[which]=on;render()},
    cross(){
      crossing=performance.now()
      clearTimeout(clearFlock)
      clearFlock=setTimeout(()=>{crossing=null;render()},7200)
      render()
    }
  }
})()
