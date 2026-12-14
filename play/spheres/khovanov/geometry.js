// Put the braid in an annulus. A point with larger z passes over a
// point with smaller z. The planar coordinates are shared by all views.
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const PI=Math.PI, tau=2*PI;
const palette=['#087f80','#e96636','#7957bb','#c1971a','#cb4e86'];
function lanesOf(link){
  return link.lanes===3?[.235,.59,1]:link.lanes===1?[.871]:[.292,1];
}
function polar(r,a,z=0){return V(r*Math.cos(a),r*Math.sin(a),z)}
function track(link,e,u){
  const {k,type,side,sign}=e, lanes=lanesOf(link), n=link.word.length||1;
  const midAngle=PI/2+tau*k/n+(n===2?PI/2:0);
  let t=u,r,z=0;
  if(type==='lane')r=lanes[side];
  else{
    const lane=Math.abs(link.word[k])-1;
    const lo=lanes[lane],hi=lanes[lane+1],a=(hi-lo)/2;
    let f=Math.sin(PI*u/2);
    if(type==='cross'){
      f*=-side;
      const liftProfile=Math.cos(PI*u/2);
      z=-side*sign*(link.lanes===3?.22*liftProfile**2:.34*liftProfile);
    }else if(type==='parallel'){
      f=side*Math.sqrt(.078+.922*f*f);
    }else{
      const gap=link.lanes===3?.23:.215;
      t=side*Math.sqrt(gap*gap+(1-gap*gap)*u*u);
    }
    r=lo+a*(1+f)-.16*a*(1-f*f);
    // Spend more of each sector near its inner arc, rounding the lobes.
    if(link.lanes===2 && type!=='cap')t+=.024*Math.sin(PI*t)*(1-f*f);
  }
  return polar(r,midAngle+PI*t/n,z);
}
function sampleLoop(link,loop,N=64){
  const pts=[];
  for(const {edge,reverse} of loop)for(let i=0;i<N;i++){
    pts.push(track(link,edge,(reverse?-1:1)*(2*i/N-1)));
  }
  return pts;
}
function miniature(link,s){
  const path=s.loops.map((loop,i)=>{
    const pts=sampleLoop(link,loop,link.word.length<2?56:26);
    const d=pts.map(p=>(p.x*43+50).toFixed(1)+','+(50-p.y*43).toFixed(1)).join(' ');
    return '<polygon points="'+d+'" stroke="'+palette[i]+'"/>';
  }).join('');
  return '<svg viewBox="0 0 100 100" fill="none" stroke-width="5.6" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
}
// Inverse stereographic projection to the diagram sphere.
function surface(p){
  const x=.68*p.x, y=.68*p.y, d=1+x*x+y*y;
  return V(2*x/d,2*y/d,2/d-1);
}
// Inverse stereographic projection R³ -> S³, then retain xyz and the
// hemisphere sign. Both unit boundaries describe the same w = 0 set.
function lift(p){
  const q=p.clone().multiplyScalar(1.58),d=1+q.lengthSq();
  return {xyz:q.multiplyScalar(2/d),w:1-2/d};
}
function segments(pts,value,map){
  const out=[],n=pts.length;
  const start=pts.findIndex(p=>value(p)<0);
  if(start<0)return [{pts:pts.map(map),closed:true}];
  let part=[];
  for(let j=0;j<n;j++){
    const a=pts[(start+j)%n],b=pts[(start+j+1)%n],va=value(a),vb=value(b);
    if((va<0)!==(vb<0)){
      const mid=a.clone().lerp(b,va/(va-vb));
      part.push(map(mid));
    }
    if(vb>=0)part.push(map(b));
    else if(part.length){
      if(part.length>=3)out.push({pts:part,closed:false});
      part=[];
    }
  }
  return out;
}
function dispose(root){
  const mats=new Set();
  root.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material)});
  for(const m of mats)m.dispose();
  root.clear();
}
function shell(){
  const globe=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.ShaderMaterial({
    vertexShader:`varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 n;void main(){
      vec3 N=normalize(n);
      float l=.5+.5*dot(N,normalize(vec3(-.48,.72,.52)));
      vec3 a=mix(vec3(.60,.765,.754),vec3(.97,.995,.96),smoothstep(.07,1.,l));
      a=mix(a,vec3(.66,.81,.79),.38*pow(1.-max(0.,N.z),.65));
      a=mix(a,vec3(.41,.60,.59),.42*(1.-smoothstep(.0,.13,N.z)));
      gl_FragColor=vec4(a,1.);}`
  }));
  return globe;
}
function sphereGrid(ghost=false){
  const obj=new THREE.Group();
  const mat=new THREE.LineBasicMaterial({color:ghost?0x9aa8a2:0x508584,transparent:true,opacity:ghost?.24:.28,depthWrite:false});
  function ring(fn){
    const pts=Array.from({length:160},(_,i)=>fn(tau*i/160).multiplyScalar(1.001));
    obj.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),mat));
  }
  for(let i=-5;i<=5;i++){
    const lat=i*PI/12;
    ring(a=>V(Math.cos(lat)*Math.cos(a),Math.sin(lat),Math.cos(lat)*Math.sin(a)));
  }
  for(let j=0;j<12;j++)ring(a=>polar(Math.cos(a),j*PI/12,Math.sin(a)));
  obj.rotation.set(.22,0,-.24);
  return obj;
}
function tube(root,pts,closed,width,color,shade=false){
  const line=new THREE.CatmullRomCurve3(pts,closed);
  const geometry=new THREE.TubeGeometry(line,Math.max(12,pts.length),width,20,closed);
  const mat=new THREE.MeshStandardMaterial({color,roughness:.32,metalness:.16,vertexColors:shade});
  if(shade){
    // Local occlusion from nearby strands, baked in object space.
    const {position,normal}=geometry.attributes, colors=[];
    const samples=line.getSpacedPoints(96);
    const p=V(),n=V(),d=V();
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);
      let shadow=0;
      for(const q of samples){
        d.subVectors(q,p);
        const facing=n.dot(d);
        if(facing>0)shadow+=facing/Math.pow(d.lengthSq()+.016,1.5);
      }
      const ao=Math.max(.38,1-shadow*.006);
      colors.push(ao,ao,ao);
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  }
  root.add(new THREE.Mesh(geometry,mat));
  if(!closed)for(const p of [pts[0],pts.at(-1)]){
    const end=new THREE.Mesh(new THREE.SphereGeometry(width,18,12),
      new THREE.MeshStandardMaterial({color,roughness:.35}));
    end.position.copy(p);root.add(end);
  }
}
class View {
  constructor(id,diagram){
    this.el=document.getElementById(id);this.diagram=diagram;
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    this.renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
    this.el.prepend(this.renderer.domElement);
    this.scene=new THREE.Scene();
    this.camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,20);
    this.camera.position.z=6;
    this.root=new THREE.Group();this.scene.add(this.root);
    this.labels=[];this.grid=true;
    this.scene.add(new THREE.HemisphereLight(0xfffefa,0xbbb6b4,1.68));
    for(const [x,y,z,intensity] of [[-3,5,4,2.15],[3,1,-4,2.4],[2,-1,3,.52]]){
      const light=new THREE.DirectionalLight(0xffffff,intensity);
      light.position.set(x,y,z);this.scene.add(light);
    }
    this.q=new THREE.Quaternion();this.reset();
    const el=this.el;
    let prev=null;
    el.onpointerdown=e=>{
      if(e.button!==0)return;
      el.setPointerCapture(e.pointerId);prev=e;this.onDrag?.();
    };
    el.onpointermove=e=>{
      if(!prev||e.pointerId!==prev.pointerId)return;
      const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;
      this.turn(dx*.011,dy*.011);prev=e;
    };
    el.onlostpointercapture=()=>prev=null;
    new ResizeObserver(()=>this.resize()).observe(el);
    this.resize();
  }
  reset(){
    this.q.setFromEuler(new THREE.Euler(...(this.diagram?[0,0,0]:[.17,-.09,.015])));
    this.paint();
  }
  turn(dx,dy){
    this.q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dy,dx,0))).normalize();
    this.paint();
  }
  resize(){
    const x=this.el.clientWidth,y=this.el.clientHeight;
    if(!x||!y)return;
    const wide=this.balls?2.25:1;
    const r=Math.max(wide*y/x,1)*(this.balls?1.045:this.diagram?1.156:1.165);
    this.renderer.setSize(x,y,false);
    Object.assign(this.camera,{top:r,bottom:-r,left:-r*x/y,right:r*x/y});
    this.camera.updateProjectionMatrix();this.paint();
  }
  paint(){
    if(!this.groups)return;
    for(const g of this.groups)g.quaternion.copy(this.q);
    if(this.net)this.net.visible=this.grid;
    this.renderer.render(this.scene,this.camera);
    for(const {el,point} of this.labels){
      const p=point.clone().applyQuaternion(this.q);
      el.style.visibility=p.z<.02?'hidden':'visible';
      p.project(this.camera);
      el.style.left=(50+50*p.x)+'%';el.style.top=(50-50*p.y)+'%';
    }
  }
  draw(link,s,balls=false){
    dispose(this.root);this.net=null;
    for(const label of this.labels)label.el.remove();
    this.labels=[];this.groups=[];this.balls=balls;
    this.el.classList.toggle('balls',balls);
    const original=s.bits===null;
    const points=s.loops.map(l=>sampleLoop(link,l,link.word.length<2?164:72));
    const thin=link.lanes===3||link.word.length>4;
    for(const sign of balls?[1,-1]:[1]){
      const group=new THREE.Group();
      this.groups.push(group);this.root.add(group);
      if(balls){
        group.position.x=-1.11*sign;
        group.add(sphereGrid(true));
        const rim=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
          Array.from({length:160},(_,j)=>polar(1,j*tau/160))),new THREE.LineBasicMaterial({color:0x9faaa4}));
        rim.position.x=group.position.x;this.root.add(rim);
      }else if(this.diagram){
        group.add(shell());this.net=sphereGrid();group.add(this.net);
        if(original)link.word.forEach((_,k)=>{
          const edge=s.arcs.find(e=>e.k===k&&e.type==='cross');
          const p=surface(track(link,edge,0));
          const dir=V(p.x,p.y,0).normalize();
          const end=dir.clone().multiplyScalar(1.06);end.z=.06;
          const path=[];
          const angle=Math.atan2(p.z,Math.hypot(p.x,p.y));
          for(let j=0;j<=20;j++){
            const a=angle*(1-j/20);
            const q=dir.clone().multiplyScalar(1.023*Math.cos(a));q.z=1.023*Math.sin(a);path.push(q);
          }
          path.push(end);
          group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),
            new THREE.LineBasicMaterial({color:0x587671,transparent:true,opacity:.7})));
          const el=document.createElement('span');el.textContent=k+1;el.className='cross-number';
          this.el.append(el);this.labels.push({point:end,el});
        });
      }
      points.forEach((pts,i)=>{
        const color=original&&!this.diagram?(i?'#097f8c':'#ee532b'):palette[i];
        if(balls){
          const parts=segments(pts,p=>lift(p).w*sign,p=>lift(p).xyz);
          for(const part of parts)tube(group,part.pts,part.closed,.035,color);
        }else if(this.diagram){
          if(!original){
            // Anchor a generator label to a point of its own circle. Choose a
            // point well away from the other circles in the initial view.
            let best=-Infinity,point;
            for(let j=0;j<pts.length;j+=5){
              const candidate=surface(pts[j]);
              let clearance=.65;
              for(const [k,other] of points.entries())if(k!==i){
                for(let h=0;h<other.length;h+=4){
                  const q=surface(other[h]);
                  clearance=Math.min(clearance,Math.hypot(q.x-candidate.x,q.y-candidate.y));
                }
              }
              const score=clearance+.09*candidate.y+.08*candidate.z;
              if(score>best){point=candidate;best=score}
            }
            const el=document.createElement('button');
            el.className='circle-label';el.style.backgroundColor=color;
            el.onpointerdown=e=>e.stopPropagation();
            el.onclick=()=>this.onLabel(i);
            this.el.append(el);this.labels.push({point,el,circle:i});
          }
          const halfGap=link.lanes===3?.175:link.word.length===1?.114:thin?.151:.165;
          const gap=link.lanes===3?.22*Math.cos(PI*halfGap/2)**2:.34*Math.cos(PI*halfGap/2);
          const parts=segments(pts,p=>p.z+gap,p=>surface(p).multiplyScalar(1.026));
          for(const part of parts)tube(group,part.pts,part.closed,thin?.029:.041,color);
        }else{
          tube(group,pts,true,thin?.052:original?.084:.065,color,true);
        }
      });
    }
    this.resize();
  }
}
