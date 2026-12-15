// Diagrams of gluing data. Only the winding curve is drawn in boundary coordinates.
function galleryModels(canvas) {
  const T = THREE, pi = Math.PI, tau = pi * 2, {cos,sin} = Math;
  const v = (x,y,z=0) => new T.Vector3(x,y,z);
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.1,50);
  camera.position.z = 15;
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:true});
  scene.add(new T.HemisphereLight(0xe6fbff,0x8397b5,1.65));
  for(const [x,y,z,c,k] of [[-4,6,4,0xfff7e1,2.45],[3,1,-4,0x77edff,3.6],[3,-3,2,0xfa945a,.64]]) {
    const light = new T.DirectionalLight(c,k);
    light.position.set(x,y,z);
    scene.add(light);
  }
  const root = new T.Group();
  scene.add(root);
  const material = (color,metalness=.12,roughness=.34) => new T.MeshStandardMaterial({color,metalness,roughness});
  const pearl=material(0xc3e5dc), jade=material(0x11b9ac), ice=material(0x65d6df);
  const gold=material(0xffbc55,.32,.26), amber=material(0xe76b32), navy=material(0x12526d);
  const coral=material(0xf67656), lilac=material(0xb297ff), white=material(0xfff8da);
  function add(parent,child) {parent.add(child);return child}
  function group(parent) {return add(parent,new T.Group())}
  function ball(parent,rad,mat,pos=v(0,0)) {
    const mesh=add(parent,new T.Mesh(new T.SphereGeometry(rad,56,36),mat));
    mesh.position.copy(pos);
    return mesh;
  }
  function sample(fn,n,closed) {
    return Array.from({length:n+(closed?0:1)},(_,i)=>fn(i/n));
  }
  function pipe(parent,fn,r,mat,closed=true,n=96,sides=12) {
    const curve=new T.CatmullRomCurve3(sample(fn,n,closed),closed);
    const geom=new T.TubeGeometry(curve,n,r,sides,closed);
    return add(parent,new T.Mesh(geom,mat));
  }
  function stroke(parent,fn,c,opacity=.5,closed=true) {
    const geom = new T.BufferGeometry().setFromPoints(sample(fn,100,closed));
    return add(parent,new (closed?T.LineLoop:T.Line)(geom,new T.LineBasicMaterial({color:c,transparent:true,opacity})));
  }
  const loop = (r,h=0)=>u=>v(r*cos(tau*u),r*sin(tau*u),h);
  function globe(parent,r,mat) {
    const g=group(parent);
    ball(g,r,mat);
    for(let i=-5;i<=5;i++) {
      const a=i*pi/12;
      stroke(g,loop((r+.002)*cos(a),(r+.002)*sin(a)),0x155966,.38);
    }
    for(let i=0;i<12;i++) {
      const a=i*pi/12;
      stroke(g,t=>v(cos(a)*cos(t*tau),sin(a)*cos(t*tau),sin(t*tau)).multiplyScalar(r+.002),0x155966,.38);
    }
    g.rotation.set(-.45,.35,.1);
    return g;
  }
  // The four pairs are positioned adjacently around this icon for legibility.
  function block(parent,knot) {
    const g=group(parent),bars=[],caps=[];
    globe(g,.69,pearl);
    for(let i=0;i<4;i++) {
      const sector=group(g);
      sector.rotation.z=pi*i/2;
      const bar=group(sector), tied=knot && i%2===0;
      bars.push(bar);
      for(const sign of [-1,1]) {
        const p=v(.59,.256*sign,.18);
        ball(sector,.127,navy,p);
        ball(sector,.079,gold,p.clone().multiplyScalar(1.15));
      }
      const arc=u=>v(.626+.67*sin(pi*u),-.265*cos(pi*u)-.224*sin(tau*u),.2+.22*sin(tau*u));
      // Open braid motif, with both endpoints on the core. It labels a knot input.
      const braid=u=>{
        const a=(.5-u)*1.75*pi;
        return v(1.32+.192*(cos(a)-2*cos(2*a)),.218*(sin(a)+2*sin(2*a)),.18+.175*sin(3*a));
      };
      if(tied) {
        const points=[arc(0),...sample(braid,96,false),arc(1)];
        const path=new T.CatmullRomCurve3(points);
        pipe(bar,t=>path.getPoint(t),.085,knot,false,180);
      } else pipe(bar,arc,.126,i%2?jade:ice,false);
      const cap=group(sector);
      caps.push(cap);
      cap.position.set(.584,.584,.23);
      cap.rotation.set(.39,-.45,.8);
      pipe(cap,loop(.172),.067,gold,true,56);
      ball(cap,.09,amber,v(0,0,-.105));
    }
    return {g,bars,caps};
  }
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>.5-.5*cos(pi*clamp(x));
  const show=(object,t)=>{object.visible=t>0;object.scale.setScalar(Math.max(.001,t))};
  function copies(n,knot) {
    const blocks=Array.from({length:n},()=>block(root,knot));
    const joins=[];
    for(let i=1;i<n;i++){
      const neck=group(root);
      pipe(neck,t=>v(2*t-1,0,0),.197,amber,false,8,32);
      for(const x of [-.21,-.105,0,.105,.21]){
        const ring=pipe(neck,loop(.198),x===0?.049:.021,gold,true,48);
        ring.rotation.y=pi/2;
        ring.position.x=x;
      }
      joins.push(neck);
    }
    const d=2.64;
    return (stage,t)=>{
      const joined=stage==='join'?ease(t*1.6):1;
      const spacing=d+.88*(1-joined);
      blocks.forEach(({g,bars,caps},i)=>{
        g.position.x=spacing*(i-(n-1)/2);
        g.rotation.set(.04,.08*(i-1),knot ? .05 : pi/4);
        bars.forEach((b,k)=>show(b,stage==='faces'?0:stage==='bars'?ease(t*5-k):1));
        caps.forEach((c,k)=>show(c,['faces','bars'].includes(stage)?0:stage==='fill'?ease(t*5-k):1));
      });
      joins.forEach((neck,i)=>{
        neck.position.x=spacing*(i+1-n/2);
        show(neck,ease(2*joined-.82));
      });
      return [n===1?(knot?3.85:3.3):spacing*(n-1)+2.95,n===1?3.22:3.06];
    };
  }
  function exchange(){
    const pieces=[globe(root,.8,pearl),globe(root,.8,ice)];
    const branch=pipe(root,loop(.43),.095,gold);
    branch.rotation.x=.64;
    return (stage,t)=>{
      const merge=stage==='fold'?ease(1.4*t):0;
      pieces.forEach((g,i)=>{
        g.position.x=(i?1:-1)*(1.07-merge*1.07);
        g.position.z=-i*.05;
        g.rotation.y=i*pi+t;
      });
      pieces[1].visible=merge<.999;
      branch.position.z=.85*merge;
      return [4.6,2.8];
    };
  }
  function surgery(){
    // Fix the first torus coordinate. Longitude is t₂ and meridian is μ.
    const R=1.14,r=.475;
    const torus=(a,b,h=r)=>v((R+h*cos(b))*cos(a),(R+h*cos(b))*sin(a),h*sin(b));
    pipe(root,loop(R),r,jade,true,160,64);
    for(let i=0;i<40;i++) stroke(root,t=>torus(i*tau/40,t*tau,r+.002),0x073644,.63);
    for(let i=0;i<16;i++) stroke(root,t=>torus(t*tau,i*tau/16,r+.002),0x073644,.56);
    const winding=t=>torus(-tau*t,3*tau*t,r+.042), rim=t=>torus(0,tau*t,r+.04);
    const path=pipe(root,winding,.045,gold,true,360);
    // A faint broken line continues the route on the back of the torus.
    const dashes = Array.from({length:54},(_,i)=>{
      const dash=stroke(root,t=>winding((i+.5*t)/54),0xffeba9,.85,false);
      dash.material.depthTest=false;
      dash.renderOrder=2;
      return dash;
    });
    const original=pipe(root,rim,.042,gold);
    const bead=ball(root,.088,white);
    return (stage,t)=>{
      const old=stage==='rim';
      original.visible=old;
      path.visible=!old;
      const f=stage==='wind'?clamp(t*1.15):1;
      path.geometry.setDrawRange(0,Math.floor(360*f)*12*6);
      dashes.forEach((dash,i)=>dash.visible=!old && (i+1)/54<=f);
      bead.position.copy(old?rim(t):winding(f));
      return [3.94,3.15];
    };
  }
  let active,update;
  function draw(id,stage,t,x,y,w,h){
    if(active!==id) {
      const mats=new Set();
      root.traverse(o=>{o.geometry?.dispose(); if(o.isLine)mats.add(o.material)});
      mats.forEach(m=>m.dispose());
      root.clear();
      if(id==='x')update=surgery();
      else if(id==='swap')update=exchange();
      else update=copies(Number(id[1])*(id[0]==='e')||1,id==='y1'?coral:id==='y2'?lilac:null);
      active=id;
    }
    const [width,height]=update(stage,t);
    const aspect=w/h,size=Math.max(width/aspect,height)/2;
    camera.left=-size*aspect;camera.right=size*aspect;camera.top=size;camera.bottom=-size;
    camera.updateProjectionMatrix();
    root.rotation.set((id==='x'?-.75:-.26)+x,(id==='x'?-.2:.24)+y,id==='x'?-.33:(id==='e2'||id==='e3' ? .14 : -.12),'YXZ');
    if(canvas.width!==w || canvas.height!==h) renderer.setSize(w,h,false);
    renderer.render(scene,camera);
  }
  return draw;
}
