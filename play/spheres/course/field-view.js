const FieldView=(()=>{
  'use strict';
  const T=THREE,V=T.Vector3,Q=T.Quaternion,{min,max,hypot,PI}=Math;
  const {minus,mul,unit,dot}=FieldMesh;
  function mount(canvas){
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,15),stage=new T.Group();
    cam.position.z=5;cam.updateMatrixWorld();scene.add(stage);
    const angles=(x,y,z)=>new Q().setFromAxisAngle(new V(1,0,0),x)
      .multiply(new Q().setFromAxisAngle(new V(0,1,0),y))
      .multiply(new Q().setFromAxisAngle(new V(0,0,1),z));
    function donut(){
      const g=new T.BufferGeometry(),p=[],n=[],indices=[];
      for(let i=0;i<=112;i++)for(let j=0;j<=60;j++){
        const u=PI*i/56,v=PI*j/30,r=FieldMesh.major+FieldMesh.minor*Math.cos(v);
        const x=[r*Math.cos(u),r*Math.sin(u),FieldMesh.minor*Math.sin(v)];
        p.push(...x);n.push(...m.normal(x));
        if(i&&j){const k=i*61+j;indices.push(k-62,k-1,k,k-62,k,k-61)}
      }
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(indices);return g;
    }
    const uniforms={time:{value:0},aspect:{value:1},pixel:{value:1}};
    const surface=new T.ShaderMaterial({
      vertexShader:`varying vec3 n;
        void main(){ n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`varying vec3 n;
        void main(){
          vec3 u=normalize(n);
          float l=dot(u,normalize(vec3(-.36,.67,.68)));
          float edge=pow(1.-abs(u.z),3.);
          gl_FragColor=vec4(mix(vec3(.025,.095,.155),vec3(.145,.34,.426),.55+.45*l)+vec3(.16,.23,.28)*edge,1.);
        }`
    });
    // Extrude paths in screen space to keep the arrowheads legible on a phone.
    const ink=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:`attribute vec3 endpoint,inkColor,params;
        attribute float width;
        varying vec3 shade,info;
        uniform float pixel,aspect;
        void main(){
          vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.);
          vec4 b=projectionMatrix*modelViewMatrix*vec4(endpoint,1.);
          vec2 u=(b.xy-a.xy)*vec2(aspect,1.);
          vec2 normal=vec2(-u.y,u.x)/max(.0001,length(u));
          a.xy+=normal*width*vec2(pixel/aspect,pixel);
          gl_Position=a;shade=inkColor;info=params;
        }`,
      fragmentShader:`uniform float time;
        varying vec3 shade,info;
        void main(){
          float a=info.x;
          float d=abs(fract(a+info.y-time*info.z)-.5);
          float shine=1.-smoothstep(.006,.054,d);
          float mask=a<0.?1.:smoothstep(.0,.16,min(a,1.-a));
          vec3 col=a<0.?shade:mix(shade,vec3(1.,1.,.95),shine*.94);
          gl_FragColor=vec4(col,(a<0.?1.:.64+shine*.36)*mask);
        }`
    });
    let m,chart,h,solid,wire,flow,depth=0,style,grid=true,clock=0,last=0,running=false,ticket=0;
    const dirty=()=>{if(!ticket)ticket=requestAnimationFrame(frame)};
    function frame(t){
      ticket=0;
      if(running&&last&&style==='lines')clock+=min(.065,(t-last)/1000);
      uniforms.time.value=clock;last=t;renderer.render(scene,cam);
      if(running&&style==='lines'&&flow?.visible&&!document.hidden)dirty();
    }
    function animate(on){running=on;last=0;dirty()}
    document.addEventListener('visibilitychange',dirty);
    const dispose=o=>{if(o){stage.remove(o);o.geometry.dispose();if(o===wire)o.material.dispose()}};
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const s=2.18/min(w,h);
      cam.left=-w*s/2;cam.right=w*s/2;cam.top=h*s/2;cam.bottom=-h*s/2;cam.updateProjectionMatrix();
      uniforms.aspect.value=w/h;uniforms.pixel.value=2/h*max(.82,min(1.25,min(w,h)/440));
      renderer.setPixelRatio(min(devicePixelRatio,2));renderer.setSize(w,h,false);dirty();
    }
    new ResizeObserver(resize).observe(canvas);
    function center(){
      stage.quaternion.copy(angles(m.ring?-.88:-.53,.16,m.ring?.02:-.36));dirty();
    }
    function setup(mesh,ct){
      m=mesh;chart=ct;depth=-1;
      dispose(solid);dispose(wire);wire=null;
      const geo=m.ring?donut():new T.SphereGeometry(1,80,52);
      solid=new T.Mesh(geo,surface);solid.visible=!ct.volume;stage.add(solid);
      center();resize();
    }
    function lattice(){
      if(depth===h.depth)return;
      depth=h.depth;dispose(wire);
      const lines=[],keep=new Set();
      const pos=x=>chart.volume?mul(x,h.end):lift(chart.fit(x),.004);
      for(const f of m.base.c)for(let j=0;j<3;j++){
        const i=f[j],k=f[(j+1)%3],key=min(i,k)*10000+max(i,k);
        if(keep.has(key))continue;keep.add(key);
        const a=m.base.p[i],b=m.base.p[k];
        let prev=pos(a),n=chart.volume?1:4;
        for(let t=1;t<=n;t++){
          const p=pos(a.map((v,d)=>v+(b[d]-v)*t/n));
          lines.push(...prev,...p);prev=p;
        }
      }
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(lines,3));
      wire=new T.LineSegments(geom,new T.LineBasicMaterial({color:0x90d9e6,transparent:true,opacity:chart.volume?.18:.21,depthWrite:false}));
      wire.visible=grid;stage.add(wire);
    }
    const lift=(x,t=.012)=>chart.volume?x:x.map((v,d)=>v+t*m.normal(x)[d]);
    function show(ch,how,empty,route){
      h=ch;style=how;lattice();solid.scale.setScalar(h.end);
      dispose(flow);flow=null;
      if(empty&&!route){dirty();return}
      const P=[],D=[],W=[],C=[],U=[];
      function seg(a,b,u,v,c,f,g,offset,vel){
        for(const k of [0,1,2,2,1,3]){
          const at=k>=2;
          P.push(...(at?b:a));D.push(...(at?a:b));
          W.push((k%2?1:-1)*(at?-v:u));C.push(...c);
          U.push(at?g:f,offset,vel);
        }
      }
      function color(w,s){
        if(m.dim===4&&h.ws>1e-7&&Math.abs(w)>.06*h.ws){
          const a=min(1,Math.abs(w)/h.ws*1.38),b=w>0?[1,.59,.29]:[.74,.61,1];
          return [.49,.97,.88].map((x,i)=>x+(b[i]-x)*a);
        }
        const t=min(1,s/h.scale);
        return [.34+.42*t,.77+.21*t,.99-.25*t];
      }
      function arrow(x,v,w,arrowOnly){
        const s=hypot(...v);
        if(s<h.scale*.032)return;
        const u=unit(v),t=min(1,s/h.scale),len=arrowOnly?.115*t+.024:.06;
        const at=l=>lift(chart.fit(x.map((q,i)=>q+u[i]*l)),.018);
        const col=m.dim===4&&h.ws>1e-7?color(w,s):[1,.79,.4];
        if(arrowOnly)seg(at(-len*.53),at(len*.16),1.1,1.1,color(w,s),-1,-1,0,0);
        seg(at(len*.53-min(.047,len*.52)),at(len*.53),arrowOnly?3.5:3.65,0,col,-1,-1,0,0);
      }
      if(route){
        const nodes=route.path;
        for(let i=0;i<nodes.length;i++){
          const a=nodes[i],b=nodes[(i+1)%nodes.length];
          const at=t=>lift(chart.fit(a.map((x,j)=>x+t*(b[j]-x))),.024);
          const gold=[1,.73,.21];
          for(let k=0;k<6;k++)seg(at(k/6),at((k+1)/6),2,2,gold,-1,-1,0,0);
          if(i%4===1)seg(at(.25),at(.75),5.8,0,gold,-1,-1,0,0);
        }
      }
      if(!empty&&h.crossing){
        // At a purely transverse point no projected streamline exists.
        // The sign and size of the normal component stay visible.
        const inv=stage.quaternion.clone().invert();
        const dx=new V(1,0,0).applyQuaternion(inv).toArray(),dy=new V(0,1,0).applyQuaternion(inv).toArray();
        h.points.forEach(({w,x},i)=>{
          if(i%3||Math.abs(w)<.085*h.ws)return;
          const len=.012+.019*Math.abs(w)/h.ws,c=color(w,0);
          const mark=d=>seg(x.map((v,k)=>v-len*d[k]),x.map((v,k)=>v+len*d[k]),1.25,1.25,c,-1,-1,0,0);
          mark(dx);if(w>0)mark(dy);
        });
      }else if(!empty&&style==='lines'){
        chart.trails(h).forEach(({seq,at},idx)=>{
          const seed=seq[at],vel=.17+.4*min(1,seed.speed/h.scale);
          let p=lift(seq[0].x);
          for(let j=1;j<seq.length;j++){
            const q=lift(seq[j].x),r=seq[j],width=.68+.59*min(1,r.speed/h.scale);
            seg(p,q,width,width,color(r.w,r.speed),(j-1)/(seq.length-1),j/(seq.length-1),idx*.75488,vel);
            p=q;
          }
          if(at>2&&at<seq.length-3)arrow(seed.x,minus(seq[at+1].x,seq[at-1].x).map(x=>x*45*h.scale),seed.w,false);
        });
      }else if(!empty)h.points.forEach(({x,v,w})=>arrow(x,v,w,true));
      const geo=new T.BufferGeometry();
      for(const [n,p] of Object.entries({position:P,endpoint:D,width:W,inkColor:C,params:U}))geo.setAttribute(n,new T.Float32BufferAttribute(p,n==='width'?1:3));
      flow=new T.Mesh(geo,ink);flow.frustumCulled=false;flow.renderOrder=2;flow.visible=P.length>0;
      stage.add(flow);dirty();
    }
    function pick(e){
      const b=canvas.getBoundingClientRect();
      const x=(2*(e.clientX-b.left)/b.width-1)*cam.right,y=(1-2*(e.clientY-b.top)/b.height)*cam.top;
      const z2=h.end*h.end-x*x-y*y;if(z2<0)return null;
      const q=stage.quaternion.clone().invert(),at=z=>new V(x,y,z).applyQuaternion(q).toArray();
      const z=Math.sqrt(z2);
      if(!m.ring)return h.lift(at(z));
      // Sphere trace the torus distance from the front of its bounding sphere.
      let t=z;
      for(let j=0;j<80&&t>=-z;j++){
        const p=at(t),d=hypot(hypot(p[0],p[1])-FieldMesh.major,p[2])-FieldMesh.minor;
        if(d<.0001)return h.lift(p);
        t-=d;
      }
      return null;
    }
    function turn(dx,dy){
      const q=angles(dy*.009,dx*.009,0);
      stage.quaternion.premultiply(q).normalize();
      if(h?.crossing)show(h,style,false);else dirty();
    }
    function compare(x,vectors){
      const u=new V(...x).applyQuaternion(stage.quaternion);
      const n=new V(...m.normal(x)).applyQuaternion(stage.quaternion);
      // Open this tangent plane toward the camera without an additional twist.
      const q=new Q().setFromUnitVectors(n,new V(0,0,1)).multiply(stage.quaternion);
      const position=[.5+.5*u.x/cam.right,.5-.5*u.y/cam.top];
      return {position,arrows:vectors.map(a=>{const b=new V(...a).applyQuaternion(q);return [b.x,-b.y]})};
    }
    return {setup,show,turn,pick,compare,animate,center,mesh(on){wire.visible=grid=on;dirty()}};
  }
  return {mount};
})();
