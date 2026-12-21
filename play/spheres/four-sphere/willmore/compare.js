'use strict';
(()=>{
const $=id=>document.getElementById(id);
const fmt=x=>Math.round(x).toLocaleString('en-US');
const bound=SHELL4.chen;
const modes={
  weights:{
    data:[SHELL4,SHARES],titles:['Fixed weights','Fixed shares'],
    prompt:'Only the weights change. Compare the sizes, then inspect step 5. Both runs use 992 vertices and a bending coefficient of 0.08.',
    headline:'A smaller score can mislead',
    lesson:'At step 5 the new estimate slips below the smooth bound. The numerical formula can underestimate bending even when it handles changes of scale correctly.'
  },
  force:{
    data:[SHARES,STRONG],titles:['Bending × 0.08','Bending × 0.30'],
    prompt:'Keep the volume shares fixed in both runs. Give bending more weight on the right. Does the mesh get closer to round by both measures?',
    headline:'Two measures of roundness',
    lesson:'A small radius spread means the vertices sit at similar distances from the center. Bending also depends on how the mesh joins those vertices. Watch how the two measures change at different rates.'
  },
  grid:{
    data:[SHARES,FINE],titles:['992 vertices','2,882 vertices'],
    prompt:'Subdivide each edge into four intervals instead of three. Compare 25 shared steps, with the same fixed shares rule and bending coefficient of 0.08.',
    headline:'A different grid, a different answer',
    lesson:'At step 25 the finer grid has less radius spread (2.85% versus 3.53%) but a higher bending estimate (7,275 versus 6,625). The two grids give estimates on opposite sides of the smooth bound. Two resolutions cannot establish convergence.'
  }
};
let mode,frame,max,timer,views;
function init(){
  const canvas=$('view'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  const camera=new THREE.OrthographicCamera(-3,3,1.5,-1.5,.1,20),scene=new THREE.Scene();
  camera.position.z=6;
  const mat=new THREE.ShaderMaterial({
    side:2,uniforms:{lines:{value:1}},
    vertexShader:`attribute vec3 bary;
      attribute float offset;
      varying vec3 N,B;
      varying float D;
      void main(){
        N=normalMatrix*normal; B=bary; D=offset;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 N,B;
      varying float D;
      uniform float lines;
      void main(){
        vec3 n=normalize(N);
        if(n.z<0.)n=-n;
        vec3 base=mix(vec3(1.,.92,.77), D<0.?vec3(.23,.58,.92):vec3(1.,.38,.15),clamp(abs(D)/.14,0.,1.));
        vec3 light=normalize(vec3(-.5,.65,.65));
        vec3 col=base*(.52+.47*max(0.,dot(n,light))+.09*n.z);
        vec3 d=B/max(fwidth(B),vec3(.00001));
        float edge=1.-smoothstep(.0,1.,min(min(d.x,d.y),d.z));
        gl_FragColor=vec4(col*(1.-lines*.36*edge),1.);
      }`
  });
  const objects=[0,1].map(()=>{
    const obj=new THREE.Mesh(new THREE.BufferGeometry(),mat);
    obj.visible=false;scene.add(obj);return obj;
  });
  let pitch=.32,yaw=-.50,drag;
  function paint(){
    objects.forEach((o,i)=>{
      o.rotation.set(pitch,yaw,0,'YXZ');
      if(mode)o.scale.setScalar($('match').getAttribute('aria-pressed')==='true'?1/mode.data[i].frames[frame].r:1);
    });
    renderer.render(scene,camera);
  }
  function fit(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);
    const v=Math.max(2.62*h/w,1.25*h/(h-76));
    const x=v*w/h;
    Object.assign(camera,{left:-x,right:x,top:v,bottom:-v});
    camera.updateProjectionMatrix();
    objects.forEach((o,i)=>o.position.x=(i-.5)*x);paint();
  }
  new ResizeObserver(fit).observe(canvas);
  canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw+=(e.clientX-drag.clientX)*.01;pitch+=(e.clientY-drag.clientY)*.01;
    drag=e;paint();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();pitch+=.1*((e.key==='ArrowDown')-(e.key==='ArrowUp'));
    yaw+=.1*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));paint();
  };
  $('match').onclick=()=>{
    $('match').setAttribute('aria-pressed',$('match').getAttribute('aria-pressed')!=='true');
    paint();
  };
  $('wire').onclick=()=>{
    mat.uniforms.lines.value=1-mat.uniforms.lines.value;
    $('wire').setAttribute('aria-pressed',!!mat.uniforms.lines.value);paint();
  };
  $('reset').onclick=()=>{pitch=.32;yaw=-.5;$('match').setAttribute('aria-pressed','false');$('v').value=$('w').value=0;render()};
  return (v,w)=>{
    mode.data.forEach((D,i)=>{
      const {coords,edges,offsets}=section(D,frame,v,w);
      const o=objects[i],g=new THREE.BufferGeometry();
      o.visible=coords.length>0;
      document.querySelectorAll('.missing span')[i].textContent=o.visible?'':'Outside this slice';
      if(!o.visible)return;
      g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
      g.setAttribute('bary',new THREE.Float32BufferAttribute(edges,3));
      g.setAttribute('offset',new THREE.Float32BufferAttribute(offsets,1));
      g.computeVertexNormals();
      o.geometry.dispose();o.geometry=g;
    });paint();
  };
}
function chart(){
  const xs=i=>58+442*i/max;
  const top=Math.max(...mode.data.map(d=>d.frames[0].W4))*1.04;
  const ys=v=>175-159*Math.log(v/5700)/Math.log(top/5700);
  let svg='';
  for(const x of [bound,10000,15000,30000].filter(v=>v<=top)){
    svg+=`<path d="M58 ${ys(x)}H500" stroke="${x===bound?'#455957':'#d2dcd7'}" stroke-dasharray="${x===bound?'5 4':'none'}"/><text x="50" y="${ys(x)+4}" text-anchor="end">${fmt(x)}</text>`;
  }
  for(let i=0;i<=max;i+=max>8?5:1)svg+=`<text x="${xs(i)}" y="196" text-anchor="middle">${i}</text>`;
  svg+=`<path d="M${xs(frame)} 8V177" stroke="#809893"/>`;
  mode.data.forEach((d,j)=>{
    const color=j?'#007569':'#a14127';
    const points=d.frames.slice(0,max+1).map((f,i)=>xs(i)+','+ys(f.W4));
    svg+=`<polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="2.6"/><circle cx="${xs(frame)}" cy="${ys(d.frames[frame].W4)}" r="5" stroke="white" fill="${color}"/>`;
  });
  $('plot').innerHTML=svg;
}
function render(){
  const v=$('v').value/100,w=$('w').value/100;
  $('vOut').value=v.toFixed(2);$('wOut').value=w.toFixed(2);
  $('clock').value=frame+' / '+max;$('time').value=frame;
  $('step').disabled=frame===max;
  $('play').textContent=timer?'Pause':frame===max?'Replay':'Play';
  const pair=mode.data.map(d=>d.frames[frame]);
  pair.forEach((f,j)=>{
    $(j?'second':'first').innerHTML=`<span>Bending<b>${fmt(f.W4)}</b></span><span>Mean radius<b>${f.r.toFixed(3)}</b></span><span>Spread<b>${(f.round*100).toFixed(2)}%</b></span>`;
  });
  $('mark').textContent='Step '+frame+' / '+max;
  $('read').textContent=pair.map((f,j)=>mode.titles[j]+' · '+Math.abs(100*(f.W4/bound-1)).toFixed(1)+'% '+(f.W4>=bound?'above':'below')+' the smooth score.').join(' ');
  chart();views?.(v,w);
}
function stop(){clearInterval(timer);timer=null}
function seek(i){stop();frame=Math.max(0,Math.min(i,max));render()}
function route(){
  const name=Object.hasOwn(modes,location.hash.slice(1))?location.hash.slice(1):'weights';
  mode=modes[name];
  $('finishLink').hidden=name!=='grid';
  max=Math.min(...mode.data.map(d=>d.frames.length))-1;
  $('time').max=max;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===name));
  ['prompt','headline','lesson'].forEach(id=>$(id).textContent=mode[id]);
  $('left').textContent=mode.titles[0];$('right').textContent=mode.titles[1];
  const below=mode.data[1].frames.findIndex(f=>f.W4<bound);
  const jump=below>0&&below<=max?below:max;
  $('jump').textContent=jump===max?'Last step':'Crossing · '+jump;
  $('jump').onclick=()=>seek(jump);
  seek(jump);
}
$('plot').onclick=e=>{
  const box=$('plot').getBoundingClientRect();
  seek(Math.round(((e.clientX-box.left)*520/box.width-58)*max/442));
};
$('time').oninput=e=>seek(+e.target.value);
$('start').onclick=()=>seek(0);
$('step').onclick=()=>seek(frame+1);
$('play').onclick=()=>{
  if(timer){seek(frame);return}
  if(frame===max)frame=0;
  timer=setInterval(()=>{frame++;if(frame===max)stop();render()},360);
  render();
};
$('v').oninput=$('w').oninput=render;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)seek(frame)});
window.addEventListener('hashchange',route);
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{location.hash=b.dataset.mode});
try{views=init()}catch(e){document.querySelector('.legend').textContent='Enable WebGL 2 to see the meshes. The numerical comparisons are still available.'}
route();
})();
