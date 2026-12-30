// The same first view is used in the geometry and spinor lessons.
const AdjacentView=(()=>{
  'use strict';
  const A=Adjacent;
  const {PI,hypot,cos,sin,min,max,abs,round,atan2}=Math;
  const ink='#09212e',white='#fff7e6',grey='#afcdd4',gold='#ffcb72',coral='#ff9277',mint='#72efd0';
  const rad=PI/180;
  const clamp=(x,a,b)=>min(b,max(a,x));
  const labels=['A','B','C','D','E⁺','E⁻'];
  const colors=[gold,gold,gold,gold,coral,mint];
  const mid=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);
  const area=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  const pairs=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
  function depth(p,[a,b,c]){
    const det=area(a,b,c);
    if(abs(det)<.00001)return -Infinity;
    const x=area(p,b,c)/det,y=area(p,c,a)/det,z=1-x-y;
    return min(x,y,z)<-1e-6?-Infinity:x*a[2]+y*b[2]+z*c[2];
  }
  function hull(points){
    const q=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const chain=seq=>{
      const out=[];
      for(const p of seq){
        while(out.length>1&&area(out[out.length-2],out[out.length-1],p)<=0)out.pop();
        out.push(p);
      }
      out.pop();return out;
    };
    return chain(q).concat(chain(q.reverse()));
  }
  function mount({lab,first,after}){
    const host=document.createElement('section');
    host.className='lab adjoining';
    host.setAttribute('aria-label','Two 4-simplices sharing a tetrahedron');
    host.innerHTML=`
      <div class="scene">
        <div class="bar">
          <div class="modes" role="group" aria-label="Motion">
            <button data-motion="fold">Fold green</button><button data-motion="turn">Rotate both</button>
          </div>
          <button id="pairReset">↺ Reset</button>
        </div>
        <div class="pairStage"><canvas id="pairView" tabindex="0" aria-label="A gold tetrahedron shared by two 4-simplices. Drag to orbit. Arrow keys turn the model."></canvas></div>
        <div class="pairFocus" role="group" aria-label="Highlight geometry">
          <button data-focus="both">Both</button><button data-focus="first">E⁺ cell</button>
          <button data-focus="wall">ABCD</button><button data-focus="second">E⁻ cell</button>
        </div>
        <div class="pairAction">
          <button id="pairPlay"></button><input id="pairAngle" type="range" min="0" max="1000" step="1" aria-label="Rotation angle"><output id="angleValue" for="pairAngle"></output>
        </div>
      </div>
      <aside>
        <section class="control">
          <h2 id="pairTitle"></h2>
          <p>The gold tetrahedron <b>ABCD</b> belongs to both cells. Add the coral tip E⁺ to get one 4-simplex. Add the green tip E⁻ to get its neighbor.</p>
          <p id="pairInstruction"></p>
          <div id="pairPlanes" role="group" aria-label="Direction into which the normal turns" hidden>
            <button data-plane="0">Toward BC</button><button data-plane="1">Toward DA</button><button id="pairQuarter">+90°</button>
          </div>
          <div class="pairChecks"><label><input type="checkbox" id="pairGuide" checked> Show start</label><button id="cameraHome" class="inline">Center view</button></div>
        </section>
        <section class="control evidence">
          <small id="pairCaption"></small>
          <svg id="pairDiagram" viewBox="0 0 310 116" role="img"></svg>
          <div class="row data"><span id="pairMeasure"></span><strong id="pairResult"></strong></div>
          <p id="pairNote"></p>
        </section>
        <nav class="pager pairPager" aria-label="Continue exploring">
          <a href="#slices">${first==='join'?'Pull apart & slice':'Slice the pair'}</a>
          <a class="go" href="${after}">${first==='join'?'Four cells →':'Around ABC →'}</a>
        </nav>
      </aside>`;
    lab.before(host);
    const explanation=document.createElement('details');
    explanation.className='pairExplanation';
    explanation.innerHTML=`
      <summary>Why does the green cell fold through 53.13°?</summary>
      <div class="reading">
        <section><h2>Stand at the center of ABCD</h2>
          <p>Three directions run along the solid tetrahedron. In four dimensions that leaves one perpendicular direction. The two tips lie at opposite ends of this line when the cells are laid flat.</p>
          <p>The mesh sits in five dimensions. Now there are two perpendicular directions. Look straight down the tetrahedron onto that plane. All of ABCD projects to one dot. The two colored rays in the small diagram point to the tips.</p>
        </section>
        <section><h2>Measure the bend</h2>
          <p>Use the five coordinate axes of the <a href="https://www.cis.upenn.edu/~cis6100/sp06Parkcity.pdf#page=6">cross-polytope</a>. Take A through D at the first four unit vectors and the two tips at ±e₅. Their common face has center c = (¼, ¼, ¼, ¼, 0).</p>
          <p>The vectors e₅ − c and −e₅ − c have dot product −¾ and squared lengths 5/4. Their angle is arccos(−3/5) ≈ 126.87°. Starting from 180° gives a bend of 53.13°. This angle describes one join. The 57.91° return turn in the loop experiment comes from crossing four joins around ABC.</p>
        </section>
      </div>`;
    host.after(explanation);
    const $=id=>host.querySelector('#'+id);
    const canvas=$('pairView'),ctx=canvas.getContext('2d');
    let w,h,scale,center,small,kind='fold',axis=0,t=0,focus='both',yaw=.52,pitch=.21,frame=0,drag,points=[];
    const angle=()=>t*(kind==='fold'?A.foldAngle:2*PI);
    const degrees=a=>(a/rad).toFixed(kind==='fold'?2:1)+'°';
    function line(p,q,c,l=1,dash=[]){
      ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);
      ctx.strokeStyle=c;ctx.lineWidth=l;ctx.stroke();ctx.setLineDash([]);
    }
    function shape(ps,c){
      if(!ps.length)return;
      ctx.beginPath();for(const p of ps)ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fillStyle=c;ctx.fill();
    }
    function disk(p,r,c){
      ctx.beginPath();ctx.arc(p[0],p[1],r,0,2*PI);ctx.fillStyle=c;ctx.fill();
    }
    function text(p,s,c,font,pad=false){
      ctx.font=font;ctx.textBaseline='middle';ctx.textAlign='center';
      if(pad){
        const a=ctx.measureText(s).width*.5+4;
        ctx.beginPath();ctx.roundRect(p[0]-a,p[1]-10,2*a,20,5);ctx.fillStyle=ink+'e0';ctx.fill();
      }
      ctx.fillStyle=c;ctx.fillText(s,...p.slice(0,2));
    }
    function projection(v){
      const [x,y,z]=A.project(v,yaw,pitch);
      return [center[0]+x*scale,center[1]-y*scale,z*scale];
    }
    const world=a=>A.points(kind,a,axis).map(projection);
    function guide(){
      if(!$('pairGuide').checked)return;
      const fold=kind==='fold',start=world(0);
      const ids=fold?[5]:[4,5];
      if(!fold)for(const [i,j] of pairs)line(start[i],start[j],gold+'55',1,[3,5]);
      for(const k of ids){
        if(t>.006){
          for(let i=0;i<4;i++)line(start[i],start[k],colors[k]+'5b',1,[3,6]);
          disk(start[k],6,colors[k]+'c0');disk(start[k],4,ink);
        }
        if(!fold&&k===4)continue;
        const n=fold?40:100;
        const path=Array.from({length:n+1},(_,i)=>projection(A.points(kind,(fold?A.foldAngle:2*PI)*i/n,axis)[k]));
        ctx.beginPath();ctx.setLineDash([4,5]);
        path.forEach(p=>ctx.lineTo(p[0],p[1]));
        ctx.strokeStyle=mint+'ad';ctx.lineWidth=1.8;ctx.stroke();ctx.setLineDash([]);
        if(fold&&t<.94){
          const p=path[n];disk(p,4,mint+'aa');disk(p,2,ink);
        }
      }
    }
    function draw(){
      if(!w||!h||host.hidden)return;
      ctx.clearRect(0,0,w,h);
      small=w<520;
      const ry=kind==='fold'?.51:.77,rx=kind==='fold'?.685:.79;
      // Keep magnification fixed for the whole turn, including the ghost.
      // Refit only after changing the viewing direction or plane.
      let a=0,b=0;
      for(let j=0;j<=16;j++){
        const sample=A.points(kind,(kind==='fold'?A.foldAngle:2*PI)*j/16,axis);
        for(const v of sample){
          const p=A.project(v,yaw,pitch);
          a=max(a,abs(p[0]));b=max(b,abs(p[1]));
        }
      }
      scale=min((w*.5-(small?25:42))/max(rx*.80,a),(h*.5-(small?32:41))/max(ry*.78,b));
      center=[w/2,h/2];
      points=world(angle());
      const wall=points.slice(0,4);
      const fade=i=>focus==='wall'||focus==='first'&&i===5||focus==='second'&&i===4;
      const triangles=[];
      for(let k=0;k<4;k++){
        const ids=[0,1,2,3].filter(j=>j!==k);
        const vertices=ids.map(j=>wall[j]),[u,v,d]=vertices,p=wall[k];
        const det=area(u,v,d);
        if(abs(det)<.005)continue;
        const z=(area(p,v,d)*u[2]+area(p,d,u)*v[2]+area(p,u,v)*d[2])/det;
        if(z>p[2])triangles.push({ids,vertices,k});
      }
      const visible=(i,j)=>triangles.some(f=>f.ids.includes(i)&&f.ids.includes(j));
      const front=p=>triangles.every(f=>depth(p,f.vertices)<=p[2]+.01);
      for(const k of [4,5]){
        const c=colors[k],p=points[k];
        if(fade(k))continue;
        const wash=ctx.createLinearGradient(...p.slice(0,2),...center);
        wash.addColorStop(0,c+'62');wash.addColorStop(1,c+'0d');
        shape(hull([...wall,p]),wash);
      }
      guide();
      // A spoke is dimmed only where a closer face covers it.
      const frontSpokes=[];
      for(const k of [4,5]){
        const p=points[k],c=colors[k];
        for(const v of wall){
          if(fade(k)){line(p,v,c+'26',1,[3,6]);continue;}
          let last=front(p),start=p;
          for(let j=1;j<=100;j++){
            const q=mid(p,v,j/100),open=front(q);
            if(open!==last||j===100){
              if(last)frontSpokes.push([start,q,c]);
              else line(start,q,c+'c5',1.7,[5,4]);
              start=q;last=open;
            }
          }
        }
      }
      for(const [i,j] of pairs)if(!visible(i,j))line(wall[i],wall[j],gold+'b5',1.9,[4,5]);
      for(const {vertices:ps,k} of triangles){
        const gradient=ctx.createLinearGradient(...ps[0].slice(0,2),...ps[2].slice(0,2));
        gradient.addColorStop(0,['#f2a440','#ffcb73','#f7be69','#e69336'][k]+'85');
        gradient.addColorStop(1,['#7c430e','#bc7329','#9c4e19','#ad722d'][k]+'86');
        shape(ps,gradient);
        for(let j=1;j<=4;j++)line(mid(ps[0],ps[2],j/5),mid(ps[1],ps[2],j/5),'#ffe2a526',1);
      }
      for(const [i,j] of pairs)if(visible(i,j)){
        line(wall[i],wall[j],ink+'bb',4.4);
        line(wall[i],wall[j],gold,small?2:2.6);
      }
      for(const [p,q,c] of frontSpokes){
        line(p,q,ink+'a6',3.6);line(p,q,c,small?1.6:2.2);
      }
      if(kind==='turn'){
        const [i,j]=axis?[1,2]:[0,3];
        line(wall[i],wall[j],ink,5);
        line(wall[i],wall[j],white,2.6,visible(i,j)?[]:[4,4]);
        for(const k of [i,j]){disk(wall[k],10,white);disk(wall[k],8,ink);}
      }
      // Place name tags clear of points and one another during an orbit.
      const placed=[];
      for(const k of [4,5,0,1,2,3]){
        const p=points[k],tip=k>3,c=colors[k];
        if(tip&&fade(k)){disk(p,3,c+'88');continue;}
        const radius=(tip?8:6)*(small?.8:1);
        disk(p,radius+2,ink);disk(p,radius,c);disk([p[0]-1,p[1]-1],radius*.42,white+'85');
        const dir=atan2(p[1]-center[1],p[0]-center[0]);
        let best,cost=Infinity;
        for(let j=0;j<16;j++){
          const theta=dir+j*PI/8,d=tip?24:20;
          const q=[clamp(p[0]+d*cos(theta),16,w-16),clamp(p[1]+d*sin(theta),13,h-13)];
          let score=2*(1-cos(theta-dir));
          for(const other of points)if(hypot(q[0]-other[0],q[1]-other[1])<17)score+=20;
          for(const other of placed)if(abs(q[0]-other[0])<30&&abs(q[1]-other[1])<21)score+=25;
          if(score<cost){cost=score;best=q;}
        }
        placed.push(best);
        text(best,labels[k],c,'650 '+(small?12:15)+'px ui-monospace,monospace',true);
      }
    }
    function resize(){
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(!w||!h)return;
      const ratio=min(2,devicePixelRatio||1);
      canvas.width=round(w*ratio);canvas.height=round(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineCap=ctx.lineJoin='round';draw();
    }
    function compass(){
      const fold=kind==='fold',a=angle(),r=fold?85:44,cy=fold?94:58;
      const point=b=>[155+r*cos(b),cy-r*sin(b)];
      const [x,y]=point(a),u=point(0),v=point(PI);
      const text=(x,y,s,c)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" dominant-baseline="middle">'+s+'</text>';
      const ray=(p,c)=>'<path d="M155 '+cy+'L'+p+'" stroke="'+c+'" stroke-width="3"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="4.5" fill="'+c+'"/>';
      const d=fold?point(A.foldAngle):point(PI/2);
      const arc=fold?'<path d="M'+u+' A85 85 0 0 0 '+d+'" fill="none" stroke="#579489" stroke-dasharray="4 4"/>':
        '<circle cx="155" cy="58" r="44" fill="none" stroke="#8aa9a4" stroke-dasharray="4 4"/>';
      $('pairDiagram').innerHTML=arc+
        '<path d="M'+v+'L'+u+'" stroke="#9daead" stroke-dasharray="3 4"/>'+
        (fold?text(155,25,'ABCD','#956014')+'<path d="M155 38V91" stroke="#ad7523" stroke-dasharray="2 3"/>':
          '<path d="M155 13V103" stroke="#9daead" stroke-dasharray="3 4"/>'+text(259,59,'Normal','#235a54')+text(109,16,axis?'DA':'BC','#956014'))+
        ray(fold?v:point(a+PI),'#b74633')+ray([x,y],'#00775d')+
        '<circle cx="155" cy="'+cy+'" r="5.3" stroke="#795320" fill="#fdc667"/>'+
        (fold?text(v[0]-18,v[1],'E⁺','#a84232')+text(x+19,y,'E⁻','#096c5a'):'');
      $('pairDiagram').setAttribute('aria-label',(fold?'Green tip folded by ':'Pair rotated by ')+degrees(a));
    }
    function sync(){
      const fold=kind==='fold',a=angle();
      const set=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
      const active=(items,key,value)=>host.querySelectorAll(items).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===value)));
      active('[data-motion]','motion',kind);active('[data-plane]','plane',String(axis));active('[data-focus]','focus',focus);
      set('pairTitle',fold?'One face, two tips':'Turn the entire pair');
      set('pairInstruction',fold?'Drag to orbit. Move the slider to swing the green tip while the coral cell and all of ABCD stay fixed.':
        'The line through the tips is perpendicular to ABCD. Turn it toward a gold edge. The opposite edge, marked in white, stays fixed.');
      $('pairPlanes').hidden=fold;
      set('pairCaption',fold?'End view · ABCD projects to the dot':'Plane of rotation · both tips');
      set('pairMeasure',fold?'Tip angle at face center':'Fixed edge');
      set('pairResult',fold?degrees(PI-a):axis?'BC':'AD');
      set('pairNote',fold?'The flat pair fits in 4D. Folding one cell around the shared tetrahedron uses a fifth direction. This mesh bends here by 53.13°.':
        'In 4D both cells turn together. At 90° the tip line points along the original '+(axis?'DA':'BC')+' direction. At 180° the tips trade places.');
      set('angleValue',degrees(a));
      set('pairPlay',frame?'Ⅱ Pause':fold?(t>=1||backward?'↶ Unfold':'▶ Fold'):(t>=1?'↻ Replay':'▶ Rotate'));
      $('pairAngle').value=round(1000*t);
      $('pairAngle').setAttribute('aria-valuetext',degrees(a));
      compass();draw();
    }
    function stop(){cancelAnimationFrame(frame);frame=0;}
    function setFocus(next){focus=next;sync();}
    function home(){yaw=.52;pitch=.21;}
    function motion(type){
      stop();kind=type;focus='both';backward=false;t=0;sync();
    }
    host.querySelectorAll('[data-motion]').forEach(b=>b.onclick=()=>{if(b.dataset.motion!==kind)motion(b.dataset.motion);});
    host.querySelectorAll('[data-plane]').forEach(b=>b.onclick=()=>{axis=+b.dataset.plane;sync();});
    host.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>setFocus(b.dataset.focus));
    $('pairGuide').onchange=draw;
    $('cameraHome').onclick=()=>{home();draw();};
    let backward=false;
    $('pairQuarter').onclick=()=>{
      const a=t===1?0:t,b=(Math.floor(a*4)+1)/4,now=performance.now();
      stop();
      function tick(time){
        const s=clamp((time-now)/1150,0,1);
        t=s===1?b:a+(b-a)*s*s*(3-2*s);
        frame=s===1?0:requestAnimationFrame(tick);sync();
      }
      frame=requestAnimationFrame(tick);
    };
    $('pairReset').onclick=()=>{home();axis=0;backward=false;$('pairGuide').checked=true;motion('fold');};
    $('pairAngle').oninput=()=>{stop();t=+$('pairAngle').value/1000;backward=false;sync();};
    $('pairPlay').onclick=()=>{
      if(frame){stop();sync();return;}
      if(kind==='turn'&&t===1)t=0;
      if(t===0)backward=false;
      if(t===1)backward=true;
      if(kind==='turn')backward=false;
      if(focus==='wall'||focus==='first'&&kind==='fold')focus='both';
      const start=t,end=backward?0:1,time=performance.now(),duration=(kind==='fold'?3700:11000)*abs(end-start);
      function tick(now){
        const s=clamp((now-time)/duration,0,1);
        t=s===1?end:start+(end-start)*s;
        frame=s===1?0:requestAnimationFrame(tick);sync();
      }
      frame=requestAnimationFrame(tick);sync();
    };
    function cursor(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];}
    canvas.onpointerdown=e=>{
      if(e.button||drag)return;
      const [x,y]=cursor(e);drag={id:e.pointerId,x,y,moved:false};canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const [x,y]=cursor(e),dx=x-drag.x,dy=y-drag.y;
      if(!drag.moved&&hypot(dx,dy)<4)return;
      yaw+=dx*.011;pitch+=dy*.011;Object.assign(drag,{x,y,moved:true});draw();
    };
    canvas.onpointerup=e=>{
      if(!drag||drag.moved||e.pointerId!==drag.id)return;
      const [x,y]=cursor(e);
      const k=points.findIndex(p=>hypot(x-p[0],y-p[1])<20);
      if(k>=0){const next=k<4?'wall':k===4?'first':'second';setFocus(focus===next?'both':next);}
    };
    canvas.onlostpointercapture=()=>drag=null;
    canvas.onkeydown=e=>{
      if(!['ArrowRight','ArrowLeft',' '].includes(e.key))return;
      e.preventDefault();
      if(e.key===' '){$('pairPlay').click();return;}
      stop();backward=false;t=clamp(t+(e.key==='ArrowRight'?.025:-.025),0,1);sync();
    };
    function display(on){
      host.hidden=explanation.hidden=!on;lab.hidden=on;
      if(on){resize();sync();}else stop();
    }
    // On a phone the bottom links sit below the entire drawing.
    const showTop=()=>{
      const nav=document.querySelector('.chapters');
      if(nav.getBoundingClientRect().top<0)nav.scrollIntoView();
    };
    host.querySelector('.pairPager').addEventListener('click',e=>{if(e.target.closest('a'))showTop();});
    lab.querySelector('.pairBack').addEventListener('click',showTop);
    new ResizeObserver(resize).observe(canvas);
    return {display};
  }
  return {mount};
})();
