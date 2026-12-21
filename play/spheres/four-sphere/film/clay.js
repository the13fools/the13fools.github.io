// Shared cutaway for the two views of H(K). The side-by-side framing
// illustrates a parallel pair. It is not a calculation of the zero framing.
const Clay = (() => {
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const curve = points => new THREE.CatmullRomCurve3(points, false);
  const bore = .039, roof = .91;
  function path(offset) {
    const points = [V(.27,roof,offset+.1), V(.27,.775,offset+.1)];
    for (let i=0; i<=180; i++) {
      const t = .175 + (2*Math.PI-.35)*i/180, r = .52+.21*Math.cos(3*t);
      points.push(V(r*Math.sin(2*t), r*Math.cos(2*t), .21*Math.sin(3*t)+offset));
    }
    points.push(V(-.27,.775,offset-.1), V(-.27,roof,offset-.1));
    const line = curve(points);
    line.arcLengthDivisions = 1000;
    return line;
  }
  function routes() { return [path(-.075), path(.075), path(.21)]; }
  function mesh(geometry,color) {
    return new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,side:2,roughness:.68}));
  }
  function face(points,indices,color) {
    const g = new THREE.BufferGeometry().setFromPoints(points);
    g.setIndex(indices);
    g.computeVertexNormals();
    return mesh(g,color);
  }
  function wall(group,a,b,c,d,color) {
    group.add(face([a,b,c,d],[0,1,2,2,3,0],color));
  }
  // Each cell is a rectangular sheet with a circular hole. Sample all
  // four edges, including corners, then project radially onto the rim.
  function plate(group,y,x0,x1,z0,z1,cx,cz,r) {
    const points=[], indices=[], corners=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
    const steps=64;
    corners.forEach(([x,z],i)=>{
      const [u,v] = corners[(i+1)%4];
      for(let j=0;j<steps;j++) {
        const a=x+(u-x)*j/steps, b=z+(v-z)*j/steps;
        const f = r/Math.hypot(a-cx,b-cz);
        const k=points.length, next=(k+2)%(8*steps);
        points.push(V(a,y,b), V(cx+(a-cx)*f,y,cz+(b-cz)*f));
        indices.push(k,k+1,next,next,k+1,next+1);
      }
    });
    const sheet=face(points,indices,0x92d2ba);
    group.add(sheet);
    return sheet;
  }
  function line(group,points) {
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({color:0x39776e,transparent:true,opacity:.6})));
  }
  function tube(group,path,r,color,closed=false) {
    group.add(mesh(new THREE.TubeGeometry(path,closed?120:420,r,20,closed),color));
  }
  function marker(group) {
    const bead = mesh(new THREE.SphereGeometry(.05,24,16),0xffb611);
    group.add(bead);
    return bead;
  }
  function straight(n) {
    const group=new THREE.Group(), slice=new THREE.Group();
    group.add(slice);
    const x=n===1?0:-.43, r=n===1?.28:.22, loop=r+.115;
    const front=[V(-.94,.5,-.64),V(-.94,.5,.64),V(.94,.5,.64),V(.94,.5,-.64)];
    const back=front.map(p=>V(p.x,-.5,p.z));
    for(let i=0;i<4;i++) {
      line(group,[front[i],back[i]]);
      const j=(i+1)%4;
      wall(group,back[i],back[j],front[j],front[i],0x529b88);
    }
    line(group,[...front,front[0]]);
    for (const c of n===1?[0]:[x,-x]) {
      plate(slice,0,c>0?0:-.94,c<0?0:.94,-.64,.64,c,0,r);
      tube(slice,curve([V(c,-1,0),V(c,0,0)]),r,0x296d65);
    }
    // Clip the sides and tunnel walls at the moving section.
    const ring=t=>V(x+loop*Math.cos(t),.02,-loop*Math.sin(t));
    tube(slice,new THREE.CatmullRomCurve3(Array.from({length:72},(_,i)=>ring(Math.PI*i/36)),true),.015,0xdc471c,true);
    const bead=marker(slice);
    const sides=group.children.filter(o=>o.isMesh);
    const tunnels=slice.children.filter(o=>o.geometry.type==='TubeGeometry' && !o.geometry.parameters.closed);
    function set(depth,turn) {
      slice.position.y=.5-depth;
      for(const side of sides) {side.scale.y=1-depth;side.position.y=-depth/2}
      for(const t of tunnels) t.scale.y=1-depth;
      bead.position.copy(ring(turn));
    }
    group.rotation.set(1.01,-.31,0);
    return {group,set,bead,x,r,loop};
  }
  function knot() {
    const group=new THREE.Group(), [a,b,route]=routes();
    const corner=(x,y,z)=>V(.92*x,roof*y,.5*z);
    for(const h of [-1,1]) {
      const mid=h*.1;
      for(const k of [-1,1]) {
        const top=plate(group,roof,h<0?-.92:0,h<0?0:.92,k<0?-.5:mid,k<0?mid:.5,
          h*.27,mid+k*.075,bore);
        top.material.transparent=true;
        top.material.opacity=.7;
        top.material.depthWrite=false;
        const rim=Array.from({length:41},(_,i)=>{
          const t=Math.PI*i/20;
          return V(h*.27+bore*Math.cos(t),roof+.002,mid+k*.075+bore*Math.sin(t));
        });
        line(group,rim);
      }
      wall(group,corner(h,1,-1),corner(h,-1,-1),corner(h,-1,1),corner(h,1,1),0x599f92);
      line(group,[corner(h,1,1),corner(h,-1,1)]);
    }
    wall(group,corner(-1,-1,-1),corner(1,-1,-1),corner(1,1,-1),corner(-1,1,-1),0xb5ddcc);
    wall(group,corner(-1,-1,-1),corner(1,-1,-1),corner(1,-1,1),corner(-1,-1,1),0x73b6a2);
    // Keep the front open. Show the tunnel walls through the remaining material.
    tube(group,a,bore,0x195652);
    tube(group,b,bore,0x278b82);
    tube(group,route,.012,0xd84218);
    const bead=marker(group);
    // Keep the traveler legible when it passes behind a wall in projection.
    bead.material.depthTest=false;
    bead.material.transparent=true;
    bead.renderOrder=2;
    const locate=t=>route.getPointAt(.02+.96*t);
    function set(t) { bead.position.copy(locate(t)); }
    group.rotation.set(.58,-.34,0);
    return {group,bead,set,locate};
  }
  return {straight,knot,routes,bore,roof};
})();
