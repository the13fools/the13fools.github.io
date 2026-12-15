// Shared reference implementation for scenes 01 and 02.
// Model coordinates: XY sheet, +Z points toward the viewer. The route can descend into the body.
const Washer = (() => {
  const inner = 0.47, outer = 1, slack = 0.8;
  function sample({ pull, filled, height = 0, tilt = 0, turn = 0 }, edits) {
    pull = Film.clamp(edits.pull ?? pull, 0, 1);
    filled = edits.filled ?? filled;
    height = Film.clamp(edits.height ?? height, 0, 0.6);
    const desired = slack * (1 - pull);
    const radius = filled ? desired : Math.max(inner + 0.022, desired);
    return {
      pull, filled, height, tilt, turn, radius,
      beadRadius: filled ? .046 : Math.min(.046,radius-inner-.005),
      explanation: filled ? 'Pull the thread across the filled center. It can now shrink all the way to a point.' :
        'Try pulling the loop to the rim. Adding height leaves the central tunnel open.',
      detail: radius === 0 ? 'Contracted to a point' :
        !filled && desired <= inner + 0.022 + 1e-9 ? 'Stopped at the rim' : filled ? 'Disk in place' : 'Hole open'
    };
  }
  const controls = [
    { key: 'pull', label: 'Pull', min: 0, max: 1, step: 0.01 },
    { key: 'filled', label: 'Fill the hole', type: 'checkbox' }
  ];

  // A ribbon between two circles. Separate ribbons keep normals sharp at the rims.
  // The local Three build lacks CylinderGeometry and TorusGeometry.
  function ribbon(r0, z0, r1, z1, color) {
    const pos = [], idx = [];
    const N = 160;
    for (let i = 0; i < N; i++) {
      const a = 2 * Math.PI * i / N, x = Math.cos(a), y = Math.sin(a);
      pos.push(r0*x,r0*y,z0, r1*x,r1*y,z1);
      const a0 = 2*i, b = (a0+2) % (2*N);
      if (r0 > 0) idx.push(a0,a0+1,b);
      idx.push(b,a0+1,b+1);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setIndex(idx);
    geom.computeVertexNormals();
    return new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ color, roughness: 0.78 }));
  }

  function mount({ root }) {
    const body = new THREE.Group(), plug = new THREE.Group();
    const top = ribbon(inner,0,outer,0,0x91d4be);
    top.material.transparent=true;
    body.add(top,
             ribbon(outer,0,outer,-1,0x379685),
             ribbon(inner,-1,inner,0,0x27716a), plug);
    plug.add(ribbon(0,0,inner,0,0x5fc0a5));

    const curve = new THREE.CatmullRomCurve3(Array.from({length:64}, (_,i) => {
      const a = i*Math.PI/32;
      return new THREE.Vector3(Math.cos(a),Math.sin(a),0);
    }), true);
    const thread = new THREE.Mesh(new THREE.TubeGeometry(curve,192,0.019,12,true),
      new THREE.MeshStandardMaterial({color:0xde451c,roughness:0.48}));
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.046,32,20),
      new THREE.MeshStandardMaterial({color:0xffbb22,roughness:0.42}));
    root.add(body,thread,bead);
    // Geometry is allocated once. All transforms are overwritten on every seek.
    return function draw({radius,filled,height,turn,tilt,beadRadius,depth=0}) {
      root.rotation.x = -tilt;
      root.position.y = height * Math.sin(tilt)/2;
      body.scale.z = Math.max(0.001,height);
      plug.visible = filled;
      thread.visible = radius > 0.002;
      thread.scale.setScalar(radius);
      const z=.022*(1-depth)-height*.56*depth;
      top.material.opacity=1-.79*depth;
      top.material.depthWrite=depth===0;
      thread.position.z=z;
      bead.scale.setScalar(beadRadius/.046);
      bead.position.set(radius*Math.cos(turn),radius*Math.sin(turn),z);
    };
  }
  return { sample, mount, controls, inner, outer };
})();
