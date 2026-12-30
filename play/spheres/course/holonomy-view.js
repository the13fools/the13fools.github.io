const HolonomyView = (() => {
  'use strict';
  const {Vector3:V, Quaternion:Q, Matrix4:M}=THREE;
  const {min,max,abs,sin,cos,hypot,PI}=Math;
  const tau=2*PI, X=new V(1,0,0), Y=new V(0,1,0), Z=new V(0,0,1);
  const dark='#092231',mint='#8affe0',white='#fbf9e9',gold='#ffc158';
  const cross=(a,b)=>new V().crossVectors(a,b);
  const clamp=(n,a,b)=>max(a,min(b,n));
  const add=(a,b,s)=>a.clone().addScaledVector(b,s);
  function create(canvas,overlay) {
    const ctx=overlay.getContext('2d');
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    const renderer=gl?new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):null;
    const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,30);
    let width,height,radius,tri,band,vertices,pose,showGlobe=true;
    const right=new V(),up=new V(),front=new V();
    const edges={edge0:{value:new V()},edge1:{value:new V()},edge2:{value:new V()}};
    const uniforms={...edges,ghost:{value:0}};
    const sphere=new THREE.Mesh(new THREE.SphereGeometry(1,120,80),new THREE.ShaderMaterial({
      uniforms,
      vertexShader:`
        varying vec3 globe,eye;
        void main(){
          globe=position;
          eye=mat3(modelViewMatrix)*position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 globe,eye;
        uniform vec3 edge0,edge1,edge2;
        uniform float ghost;
        float rule(float a) {
          float d=abs(fract(a+.5)-.5)/max(.00001,fwidth(a));
          return 1.-smoothstep(.1,1.,d);
        }
        void main(){
          vec3 p=normalize(globe), n=normalize(eye);
          float d=min(dot(p,edge0),min(dot(p,edge1),dot(p,edge2)));
          float inside=smoothstep(-.002,.002,d);
          float light=clamp(.42+.55*dot(n,normalize(vec3(-.6,.8,.45))),0.,1.);
          vec3 sea=mix(vec3(.048,.176,.259),vec3(.265,.556,.676),light);
          vec3 region=mix(vec3(.044,.385,.409),vec3(.24,.735,.659),light);
          vec3 col=mix(sea,region,inside);
          float lon=atan(p.y,p.x)*1.90985932;
          float lat=asin(clamp(p.z,-1.,1.))*3.81971863;
          float grid=max(rule(lon)*smoothstep(.006,.06,length(p.xy)),rule(lat));
          col=mix(col,vec3(.85,.94,.98),grid*.235);
          float major=max(rule(lat/6.),rule(lon/6.)*.60);
          col=mix(col,vec3(.8,.98,1.),major*.32);
          col+=vec3(.115,.29,.29)*pow(1.-abs(n.z),3.);
          col+=.10*pow(max(0.,dot(n,normalize(vec3(-.42,.62,.78)))),18.);
          if(ghost>.5) col=mix(vec3(.048,.14,.194),col,.25)+.07*grid;
          gl_FragColor=vec4(col,1.);
        }`
    }));
    sphere.renderOrder=-1;
    scene.add(sphere);
    // The texture coordinate u follows one lap of the centerline. The
    // boundary parameter is u on one side and u+1 on the other.
    const steps=384, geo=new THREE.BufferGeometry();
    const positions=new THREE.Float32BufferAttribute(new Float32Array((steps+1)*6),3);
    const params=[],indices=[];
    for(let i=0;i<=steps;i++) {
      params.push(i/steps,-1,i/steps,1);
      const k=i*2;
      if(i<steps) indices.push(k,k+2,k+1,k+1,k+2,k+3);
    }
    geo.setAttribute('position',positions);
    geo.setAttribute('param',new THREE.Float32BufferAttribute(params,2));
    geo.setIndex(indices);
    const fine=geo.getIndex(),coarse=[];
    for(let i=0;i<steps;i+=16) {
      const j=i*2;
      coarse.push(j,j+32,j+1,j+1,j+32,j+33);
    }
    geo.setIndex(coarse);
    const coarseIndex=geo.getIndex();
    geo.setIndex(fine);
    const meshFlag={value:0},progress={value:0};
    const option=document.getElementById('coarse');
    if(option)option.onchange=()=>{
      meshFlag.value=option.checked?1:0;
      geo.setIndex(option.checked?coarseIndex:fine);
      if(band)render(progress.value,false,-1,showGlobe);
    };
    const strip=new THREE.Mesh(geo,new THREE.ShaderMaterial({
      side:THREE.DoubleSide,uniforms:{progress,meshFlag},
      vertexShader:`
        attribute vec2 param;
        varying vec2 st;
        varying vec3 v;
        void main(){
          st=param;
          v=(modelViewMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*vec4(v,1.);
        }`,
      fragmentShader:`
        varying vec2 st;
        varying vec3 v;
        uniform float progress,meshFlag;
        void main(){
          vec3 n=normalize(cross(dFdx(v),dFdy(v)));
          float t=st.x,s=st.y;
          float illum=.48+.4*dot(n,normalize(vec3(-.6,.8,.35)));
          vec3 col=mix(vec3(.07,.27,.40),vec3(.58,.9,.89),illum);
          float lines=abs(fract(t*48.+.5)-.5);
          col=mix(col,vec3(.05,.21,.30),.36*(1.-smoothstep(.0,1.05,lines/(fwidth(t)*48.+.00001))));
          col+=.052*cos(13.*s);
          if(meshFlag>.5){
            float u=t*24., diag=u+.5*(s+1.);
            float d=min(abs(fract(u+.5)-.5)/(fwidth(u)+.00001),
                        abs(fract(diag+.5)-.5)/(fwidth(diag)+.00001));
            col=mix(vec3(.04,.13,.18),mix(vec3(.10,.34,.47),vec3(.8,.94,.97),illum),smoothstep(.4,1.65,d));
          }
          float edgeT=t+(s<0.?1.:0.);
          vec3 color=edgeT<progress?vec3(1.,.68,.18):vec3(.55,.985,.855);
          float pixel=fwidth(s)+.0001;
          col=mix(col,vec3(.04,.14,.2),smoothstep(.87-pixel,.93,abs(s)));
          col=mix(col,color,smoothstep(.91-pixel,.97,abs(s)));
          if(fract(t*60.)<.56)col=mix(col,vec3(.95,.99,.93),1.-smoothstep(.011,.021+pixel,abs(s)));
          gl_FragColor=vec4(col,1.);
        }`
    }));
    strip.frustumCulled=false;
    scene.add(strip);
    function change(model,ribbon) {
      tri=model;band=ribbon;
      vertices=tri.vertices;
      uniforms.ghost.value=band?1:0;
      sphere.material.depthWrite=!band;
      strip.visible=!!band;
      for(let i=0;i<3;i++) {
        const normal=cross(vertices[i],vertices[(i+1)%3]).normalize();
        uniforms['edge'+i].value.copy(normal).multiplyScalar(tri.sign*(tri.reverse?-1:1));
      }
      if(band) {
        for(let i=0;i<=steps;i++)for(let j=0;j<2;j++) {
          const p=band.at(i/steps,2*j-1).edge;
          positions.setXYZ(i*2+j,p.x,p.y,p.z);
        }
        positions.needsUpdate=true;
      }
    }
    function orient(look,vertical) {
      const f=look.clone().normalize();
      let h=cross(vertical,f);
      if(h.lengthSq()<1e-9) h=cross(abs(f.z)<.9?Z:Y,f);
      h.normalize();
      pose=new Q().setFromRotationMatrix(new M().makeBasis(h,cross(f,h),f));
    }
    function center() {
      if(band) {
        orient(add(band.axis,band.zero,.96),band.axis);
      } else {
        const fam=Globe.family(vertices);
        let f=new V().add(vertices[0]).add(vertices[1]).add(vertices[2]);
        if(f.lengthSq()<1e-5||tri.area>PI*1.2) f=fam.pole;
        f.normalize();
        // Prefer the enclosing hemisphere for wide triangles.
        if(vertices.some(v=>v.dot(f)<-.03))f=fam.pole;
        orient(f,vertices[0]);
      }
    }
    function orbit(dx,dy) {
      pose.multiply(new Q().setFromAxisAngle(Y,-dx/radius));
      pose.multiply(new Q().setFromAxisAngle(X,-dy/radius)).normalize();
    }
    function resize() {
      width=overlay.clientWidth;height=overlay.clientHeight;
      const dpr=min(devicePixelRatio||1,2);
      overlay.width=Math.round(width*dpr);overlay.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      if(renderer) {renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);}
    }
    function setup() {
      right.copy(X).applyQuaternion(pose);
      up.copy(Y).applyQuaternion(pose);
      front.copy(Z).applyQuaternion(pose);
      camera.position.copy(front).multiplyScalar(6);
      camera.quaternion.copy(pose);
      radius=band?min(width*.36,height*.43):min(width,height)*.446;
      camera.left=-(camera.right=width/(2*radius));
      camera.bottom=-(camera.top=height/(2*radius));
      camera.updateProjectionMatrix();
    }
    function project(p) {
      return {x:width/2+radius*p.dot(right),y:height/2-radius*p.dot(up),z:p.dot(front)};
    }
    function pick(x,y) {
      let best=-1,dist=23;
      vertices.forEach((v,i)=>{
        const p=project(v),d=hypot(x-p.x,y-p.y)+(p.z<0?3:0);
        if(d<dist) {dist=d;best=i;}
      });
      return best;
    }
    function drag(x,y,side) {
      let a=(x-width/2)/radius,b=(height/2-y)/radius;
      const r=hypot(a,b);
      if(r>1) {a/=r;b/=r;}
      return right.clone().multiplyScalar(a).addScaledVector(up,b)
        .addScaledVector(front,side*Math.sqrt(max(0,1-a*a-b*b))).normalize();
    }
    function nudge(i,dx,dy) {
      return vertices[i].clone().applyAxisAngle(up,dx).applyAxisAngle(right,dy).normalize();
    }
    function dot(p,r,c,stroke=null,w=1) {
      ctx.beginPath();ctx.arc(p.x,p.y,r,0,tau);ctx.fillStyle=c;ctx.fill();
      if(stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke();}
    }
    function path(ps,c,w,dash=[]) {
      ctx.beginPath();
      ctx.setLineDash(dash);ctx.strokeStyle=c;ctx.lineWidth=w;
      for(const p of ps)ctx.lineTo(p.x,p.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function text(p,s,c,size=12) {
      ctx.fillStyle=c;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold '+size+'px system-ui';ctx.fillText(s,p.x,p.y);
    }
    function arrow(a,b,c,w) {
      const dx=b.x-a.x,dy=b.y-a.y,l=hypot(dx,dy);
      const h=min(.32,12/max(1,l));
      if(l<6) {dot(a,5,c,dark,2);return;}
      for(const [color,sw] of [[dark,w+3.6],[c,w]]) {
        path([a,b],color,sw);
        for(const k of [-.55,.55]) path([b,{x:b.x-h*(dx+k*dy),y:b.y-h*(dy-k*dx)}],color,sw);
      }
    }
    function fallbackSphere() {
      const g=ctx.createRadialGradient(width*.42,height*.34,0,width/2,height/2,radius);
      g.addColorStop(0,'#518aa3');g.addColorStop(1,'#0e3a4b');
      dot({x:width/2,y:height/2},radius,g);
      // Sample the hemisphere on the same three oriented half-spaces as the shader.
      const n=Object.values(edges).map(u=>u.value);
      ctx.fillStyle='#6df9d75c';
      for(let y=-radius;y<radius;y+=2) {
        let start=null;
        for(let x=-radius;x<=radius+2;x+=2) {
          const inside=x*x+y*y<=radius*radius && n.every(u=>
            u.dot(right)*x-u.dot(up)*y+u.dot(front)*Math.sqrt(radius*radius-x*x-y*y)>=0);
          if(inside&&start===null)start=x;
          if(!inside&&start!==null) {ctx.fillRect(width/2+start,height/2+y,x-start,2);start=null;}
        }
      }
    }
    function globe(t,editable,selected) {
      if(!renderer)fallbackSphere();
      dot({x:width/2,y:height/2},radius,'transparent','#acd9dc88',1.2);
      // Draw hidden pieces dashed, making the great circle readable edge-on.
      for(const leg of tri.legs) {
        const count=Math.ceil(leg.angle*62);
        let ps=[],behind=false;
        function flush() {
          if(ps.length<2)return;
          if(behind) path(ps,'#b9e8e689',1.65,[4,6]);
          else {path(ps,dark,5.8);path(ps,mint,3.1);}
        }
        for(let i=0;i<=count;i++) {
          const p=project(leg.p.clone().applyAxisAngle(leg.axis,leg.angle*i/count));
          if(behind!==(p.z<-.00001)) {flush();ps=[];behind=p.z<-.00001;}
          ps.push(p);
        }
        flush();
      }
      const route=[];
      for(let i=0;i<=Math.ceil(220*t);i++)route.push(project(tri.at(min(i/220,t)).point));
      path(route,gold,2.55);
      const current=tri.at(t), p=project(current.point);
      const a=project(vertices[0]), L=clamp(75/radius,.37,.56);
      // The tips lie in the actual tangent plane. Foreshortening is intentional.
      const tip=project(add(current.point,current.arrow,L));
      if(t>1e-5)arrow(a,project(add(vertices[0],tri.first,L)),white,3.5);
      arrow(p,tip,gold,4.3);
      for(let i=0;i<3;i++) {
        const v=project(vertices[i]),active=i===selected;
        const r=editable?11.5:8.5;
        if(active&&editable)dot(v,r+5,'#ffcf6938',gold,1.5);
        dot(v,r,v.z<-.01?dark:white,dark,2.3);
        if(v.z<-.01)dot(v,r,'transparent',mint,1.3);
        text(v,'ABC'[i],v.z<-.01?white:dark,editable?13:11);
      }
      if(vertices.every(v=>v.distanceTo(current.point)>.08))dot(p,5,gold,dark,2);
    }
    function fallbackRibbon(t) {
      const tiles=[];
      const count=meshFlag.value?24:192;
      for(let i=0;i<count;i++){
        const pts=[[i,-1],[i,1],[i+1,1],[i+1,-1]].map(([j,d])=>project(band.at(j/count,d).edge));
        tiles.push({pts,i,z:pts.reduce((s,p)=>s+p.z,0)});
      }
      for(const {pts,i} of tiles.sort((a,b)=>a.z-b.z)) {
        ctx.beginPath();for(const p of pts)ctx.lineTo(p.x,p.y);
        ctx.closePath();ctx.fillStyle='#529aab';ctx.fill();ctx.strokeStyle='#508798';ctx.lineWidth=1;ctx.stroke();
        if(meshFlag.value){path([pts[0],pts[1]],dark,2);path([pts[1],pts[3]],dark,2);}
        path([pts[1],pts[2]],t>=i/count?gold:mint,3);
        path([pts[0],pts[3]],t>=i/count+1?gold:mint,3);
      }
    }
    function ribbon(t) {
      if(!renderer) {
        if(showGlobe)dot({x:width/2,y:height/2},radius,'#194455','#417987',1);
        fallbackRibbon(t);
      }
      const plus=project(band.at(0,1).edge),minus=project(band.at(0,-1).edge);
      function tip(side) {
        if(!meshFlag.value)return band.at(t,side).edge;
        const i=Math.floor(24*t);
        return band.at(i/24,side).edge.lerp(band.at((i+1)/24,side).edge,24*t-i);
      }
      const head=project(tip(1)),foot=project(tip(-1));
      const current=project(band.at(t).p);
      if(showGlobe) for(let i=0;i<3;i++) {
        const v=project(vertices[i]);
        if(i===0) v.x+=22;
        if(hypot(v.x-current.x,v.y-current.y)<15)continue;
        dot(v,9,white,dark,2);text(v,'ABC'[i],dark,11);
      }
      path([plus,minus],dark,5);
      path([plus,minus],white,2,[3,4]);
      path([head,foot],dark,6);
      path([head,foot],gold,3);
      dot(foot,5,white,dark,2);dot(current,4,dark,white,1.7);
      for(const [p,s] of [[plus,'+'],[minus,'−']]) {
        dot(p,10,dark,white,1.6);text(p,s,white,15);
      }
      if(hypot(plus.x-head.x,plus.y-head.y)<10||hypot(minus.x-head.x,minus.y-head.y)<10) {
        dot(head,14,'transparent',gold,3);
      } else dot(head,8,gold,dark,2.5);
    }
    function render(t,editable,selected,ghost) {
      if(!width||!height||!pose||!tri)return;
      showGlobe=ghost;
      sphere.visible=!band||showGlobe;
      setup();
      ctx.clearRect(0,0,width,height);
      ctx.lineCap=ctx.lineJoin='round';
      progress.value=t;
      if(renderer)renderer.render(scene,camera);
      if(band)ribbon(t);
      else globe(t,editable,selected);
    }
    return {change,center,orbit,resize,render,project,pick,drag,nudge};
  }
  return {create};
})();
