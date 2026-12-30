(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const L=TetraLab,F=FourMesh,canvas=$('overlay'),view=TetraDraw.create(canvas);
  const hashes=['#join','#walk','#hodge','#spinor','#equations'];
  const shared=AdjacentView.mount({lab:document.querySelector('.lab'),first:'join',after:'#walk'});
  const {PI,abs,round,min,max}=Math,rad=PI/180,half=F.angle(F.loop().pair[0]);
  const deg=a=>(abs(a)<.00001?0:a/rad).toFixed(2)+'°';
  const clamp=x=>min(1,max(0,x));
  const num=x=>x.toFixed(3);
  const seq=(items,highlight)=>'<div class="seq">'+items.map(([a,b],i)=>'<span class="'+(i===highlight?'on':'')+'"><small>'+a+'</small>'+b+'</span>').join('')+'</div>';
  const math=text=>'<div class="formula">'+text+'</div>';
  const st={page:-1,step:0,selected:0};
  let token,anim='',drag;
  function stop(){cancelAnimationFrame(token);anim='';}
  function run(name,ms,fn){
    if(anim===name){stop();sync();return;}
    stop();anim=name;
    const t0=performance.now();
    function frame(time){
      const t=clamp((time-t0)/ms);
      fn(t);if(t===1)stop();else token=requestAnimationFrame(frame);sync();
    }
    token=requestAnimationFrame(frame);
  }
  function field(){
    st.a=L.phases(st.pulse,st.gauge);
    st.decomp=L.split(st.a);
    st.psi=L.field(st.a,st.mix);
    st.zero=false;
  }
  function restore(){
    field();st.res=L.residuals(st.a,st.psi);
  }
  function cap(){
    return max(abs(Math.cos(st.tilt))*L.height,abs(Math.sin(st.tilt))/Math.sqrt(8));
  }
  function setTilt(a){st.tilt=a;st.height=min(cap(),max(-cap(),st.height));}
  function measure(){
    let tag,mode,hint,place,label,t,amount,title,fig,a,b,x,y,note;
    const {page,open,cut,step,travel,selected,pulse,gauge}=st;
    const cell=L.ids.indexOf(selected)+1;
    if(page===0){
      const [p,q]=L.pair(st.tilt,0,st.twist,open);
      const mismatch=p.slice(0,4).map((v,i)=>L.mag(F.sub(v,q[i])));
      const rms=Math.hypot(...mismatch)/2;
      const joined=rms<1e-9;
      const slice=L.slice(L.pair(st.tilt)[0],st.height);
      tag=cut?'3D section':'4D projection';mode=st.gallery?'Five heights':'Five tilts';
      hint='Drag to orbit · tap a preview';
      place=cut?'w = '+st.height.toFixed(2):joined?'Joined':'Separate';
      label=cut?'Height':'Pull apart';t=cut?.5+.5*st.height/cap():open;amount=cut?st.height.toFixed(2):round(t*100)+'%';
      title=cut?'Gold in this cut':'Two copies of ABCD';
      fig=cut?math(slice.entire?'A solid tetrahedron':['Outside ABCD','A point','An edge','A triangle','A quadrilateral'][slice.shared.length]):
        seq([...'ABCD'].map(k=>['Pair',k+' ↔ '+k]));
      a=cut?'Vertices in shared cut':'Matched corners';x=cut?slice.shared.length:mismatch.filter(d=>d<1e-9).length+' / 4';
      b=cut?'Edge length of ABCD':'RMS corner gap';y=cut?'1.000':num(rms);
      note=cut?'These are sections through the glued pair. At level tilt and height zero the cut contains all of ABCD.':
        joined?'ABCD is now one solid. Tilt the pair to move the tips. The shared solid stays glued.':
        st.twist?'Even with the centers together, the corners can miss. Glue together undoes the twist and closes the gap.':
        'Dashes link corresponding corners. Bringing all four pairs together identifies every point inside the tetrahedron.';
      $('twistRow').hidden=cut;
      $('twist').value=round(st.twist/rad);$('twistVal').textContent=$('twist').value+'°';
      $('tilt').value=round(st.tilt/rad);$('degree').textContent=$('tilt').value+'°';
      $('glue').textContent=cut?'Show joined pair':anim==='glue'?'Ⅱ Pause':joined?'Pull apart':'Glue together';
      $('sweep').textContent=anim==='sweep'?'Ⅱ Pause':'▶ Sweep slices';
      $('rotate').textContent=anim==='rotate'?'Ⅱ Pause':'▶ Rotate';
    }else if(page===1){
      const i=step%4;
      tag='Around ABC';mode=st.pull?'Join pair':'Separate pair';
      hint='Pick a cell below · drag to orbit';place=step===4?'Back at 1':'Cell '+(i+1);
      label='Crossings';t=step/4;amount=step+' / 4';
      title='Cells containing ABC';fig=seq(['++','+−','−−','−+'].map((v,k)=>['Cell '+(k+1),'D'+v[0]+' E'+v[1]]),i);
      a='Join in gold';x='ABC'+TetraDraw.join[i];b='Change next';y=i%2?'D':'E';
      note=step===4?'The signs are back where they started. An arrow carried through those four joins can still turn.':
        'The square is a map. Each corner stands for an entire 4-simplex. Each side stands for the tetrahedron you cross.';
      $('lap').textContent=anim==='lap'?'Ⅱ Pause':'▶ One lap';
      $('advance').textContent=step===4?'Start again':'Cross once';
    }else{
      t=(pulse/rad+60)/120;label='Extra phase';amount=deg(pulse);
      if(page===2){
        tag='80 joins';mode=st.all?'Show loop':'All crossings';hint=st.all?'One bar per tetrahedron':'Read each row from left to right';
        place='ABC';title='Dimensions on this mesh';
        fig=seq([['Exact',L.ranks[0]],['Coexact',L.ranks[1]],['Harmonic',80-L.ranks[0]-L.ranks[1]]]);
        a='Exact loop sum';x=deg(L.around(st.decomp.exact));b='Coexact loop sum';y=deg(L.around(st.decomp.coexact));
        note='The exact part cancels on a lap. The coexact part carries the loop sum. The harmonic part vanishes on this S⁴.';
        $('gauge').value=round(gauge/rad);$('gaugeVal').textContent=$('gauge').value+'°';
      }else if(page===3){
        st.clocks=L.travel(st.a,st.psi,st.local);
        tag=st.local?'Cell coordinates':'Aligned clocks';mode=st.local?'Align clocks':'Local axes';
        hint='Tap a column · dashed is start';place=travel===4?'Back at 1':'Cell '+(travel+1);
        title='After a full lap';fig=math('ψ = (z₁, z₂)');
        const both=L.around(st.a);
        a='Upper hand';x=abs(st.psi[0][0])<1e-9?'zero':deg(both+half);
        b='Lower hand';y=abs(st.psi[0][2])<1e-9?'zero':deg(both-half);
        note=st.local?'Inside each cell its local axes set the readings. Compare the first and last columns in the same axes.':
          'We aligned the first three crossings. Geometry contributes ±'+deg(half)+'. The extra phase adds '+deg(both)+' to both.';
        $('mix').value=round(st.mix/rad);$('mixVal').textContent=$('mix').value+'°';
        $('allSpins').textContent=st.allSpins?'Loop':'All 32';
        if(st.allSpins){
          tag='Cell coordinates';mode='Show loop';hint='Pick a cell · coral z₁, green z₂';place='Cell '+cell;
          title='Spinor in cell '+cell;
          const p=st.psi[selected],component=k=>num(p[2*k])+((k?-1:1)*p[2*k+1]<-1e-9?' − ':' + ')+num(abs(p[2*k+1]))+'i';
          a='Coral';b='Green';x=component(0);y=component(1);
          note='The first four entries follow ABC. Each pair is written in the local axes of its own 4-simplex.';
        }
        $('carry').textContent=anim==='carry'?'Ⅱ Pause':'▶ Carry it';
      }else{
        tag='32 cells';mode='Next neighbor';hint='Pick a cell · outlines mark neighbors';place='Cell '+cell;
        title='Cell '+cell+' · errors in the model';fig=math('D<sub>A</sub>ψ = 0 &nbsp; · &nbsp; ½ρ(F<sub>A</sub>⁺) = (ψψ†)₀');
        a='Dirac';x=num(st.res[selected].first);b='Curvature';y=num(st.res[selected].second);
        const ok=st.res.filter(p=>p.first<1e-7&&p.second<1e-7).length;
        note=ok+' of 32 pass both tests. '+(st.zero?'Zero spinor and zero auxiliary phase give the trivial solution.':
          'A fit fixes one curvature error. The Dirac test still depends on the neighbors.');
      }
    }
    $('mode').textContent=mode;
    for(const [id,v] of Object.entries({legendText:tag,hint,place,progressLabel:label,amount,caption:title,label1:a,result1:x,label2:b,result2:y,observation:note}))
      if($(id).textContent!==String(v))$(id).textContent=v;
    if($('figure').innerHTML!==fig)$('figure').innerHTML=fig;
    $('progress').value=round(t*1000);
    canvas.style.cursor=page<2?'grab':page===2?'default':'pointer';
    canvas.style.touchAction=page<2?'none':'pan-y';
  }
  function sync(){st.touring=anim==='carry';measure();view.draw(st);}
  function choose(page,reset=false){
    stop();view.home();
    const entry=st.page===-1;
    if(entry||reset){
      st.pulse=page===2||page===4?30*rad:0;st.gauge=0;st.mix=PI/4;st.selected=0;
    }
    if(page===2&&st.page===1&&!st.pulse&&!st.gauge)st.pulse=30*rad;
    Object.assign(st,{page,open:.84,twist:0,tilt:54*rad,height:0,cut:false,gallery:false,step:0,pull:0,local:false,travel:0,all:false,allSpins:false,neighbor:4});
    if(page>=2)restore();
    hashes.forEach((hash,i)=>{
      $('part'+i).hidden=page!==i;
      const e=document.querySelector('.chapters a[href="'+hash+'"]');
      if(page===i)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');
    });
    $('prev').hidden=page===0;
    $('next').textContent=['Keep ABC and cross →','Put a phase on each join →','Carry a spinor →','Test both equations →','How was this computed? ↓'][page];
    sync();
  }
  const route=()=>{
    const slices=location.hash==='#slices',i=slices?0:hashes.indexOf(location.hash);
    if(i>=0||st.page<0||!location.hash){
      shared.display(i<=0&&!slices);
      view.resize();choose(max(0,i));
    }
  };
  window.addEventListener('hashchange',route);
  function move(n){
    stop();sync();
    if(n===5){$('method').scrollIntoView();return;}
    location.hash=hashes[n];
    const nav=document.querySelector('.chapters');if(nav.getBoundingClientRect().top<0)nav.scrollIntoView();
  }
  $('next').onclick=()=>move(st.page+1);$('prev').onclick=()=>move(st.page-1);
  $('reset').onclick=()=>choose(st.page,true);
  function scrub(t){
    stop();
    if(!st.page){if(st.cut)st.height=(2*t-1)*cap();else st.open=t;}
    else if(st.page===1)st.step=round(4*t);
    else {st.pulse=(120*t-60)*rad;restore();}
    sync();
  }
  $('progress').oninput=()=>scrub(+$('progress').value/1000);
  $('mode').onclick=()=>{
    stop();
    if(st.page===0)st.gallery=!st.gallery;
    else if(st.page===1)st.pull=st.pull?0:.68;
    else if(st.page===2)st.all=!st.all;
    else if(st.page===3){if(st.allSpins)st.allSpins=false;else st.local=!st.local;}
    else {st.selected=F.other(st.selected,st.neighbor);st.neighbor=(st.neighbor+4)%5;}
    sync();
  };
  $('glue').onclick=()=>{
    if(st.cut){stop();st.cut=false;st.open=0;sync();return;}
    const u=st.open,twist=st.twist,v=(!twist&&!u) ? .84 : 0;
    run('glue',1400,t=>{const f=t*t*(3-2*t);st.open=u+(v-u)*f;st.twist=twist*(1-f);});
  };
  $('twist').oninput=()=>{stop();st.twist=+$('twist').value*rad;sync();};
  $('sweep').onclick=()=>{
    const v=st.cut&&st.height<cap()-.001?st.height:-cap();
    st.cut=true;st.open=st.twist=0;
    run('sweep',5200,t=>st.height=v+(cap()-v)*t);
  };
  $('rotate').onclick=()=>{
    const a=st.tilt;
    run('rotate',8100,t=>setTilt(Math.asin(Math.sin(a+2*PI*t))));
  };
  $('tilt').oninput=()=>{stop();setTilt(+$('tilt').value*rad);sync();};
  $('flat').onclick=()=>{stop();setTilt(0);st.height=0;sync();};
  $('slant').onclick=()=>{stop();setTilt(54*rad);st.height=0;sync();};
  $('advance').onclick=()=>{stop();st.step=(st.step+1)%5;sync();};
  function tour(name,key){
    const n=st[key]===4?0:st[key];
    run(name,1250*(4-n),t=>st[key]=n+Math.floor(t*(4-n)));
  }
  $('lap').onclick=()=>tour('lap','step');
  $('gauge').oninput=()=>{st.gauge=+$('gauge').value*rad;field();sync();};
  $('pure').onclick=()=>{st.gauge=45*rad;scrub(.5);};
  $('pulse').onclick=()=>scrub(.75);
  $('allSpins').onclick=()=>{stop();st.allSpins=!st.allSpins;sync();};
  $('carry').onclick=()=>{st.allSpins=false;tour('carry','travel');};
  $('step').onclick=()=>{stop();st.allSpins=false;st.travel=(st.travel+1)%5;sync();};
  $('zero').onclick=()=>{st.gauge=0;scrub(.5);};
  $('cancel').onclick=()=>{stop();st.allSpins=false;st.travel=4;st.pulse=-half;field();sync();};
  $('mix').oninput=()=>{stop();st.mix=+$('mix').value*rad;field();sync();};
  $('fit').onclick=()=>{
    const i=st.selected;
    st.psi[i]=L.fit(st.res[i].f);st.res=L.residuals(st.a,st.psi);sync();
  };
  $('undo').onclick=()=>{restore();sync();};
  $('trivial').onclick=()=>{
    st.pulse=st.gauge=0;restore();
    st.psi=st.psi.map(()=>[0,0,0,0]);st.res=L.residuals(st.a,st.psi);st.zero=true;sync();
  };
  $('restart').onclick=()=>choose(4,true);
  const point=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  canvas.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    const [x,y]=point(e);drag={x,y,id:e.pointerId,moved:false};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const [x,y]=point(e),dx=x-drag.x,dy=y-drag.y;
    if(drag.moved||Math.hypot(dx,dy)>4){
      if(st.page<2){view.orbit(dx,dy);view.draw(st);}
      Object.assign(drag,{x,y,moved:true});
    }
  };
  canvas.onpointerup=e=>{
    if(!drag||drag.moved||drag.id!==e.pointerId)return;
    const t=view.hit(drag.x,drag.y);if(!t)return;
    stop();
    if(t.key==='height'||t.key==='tilt'){st.cut=true;st.open=st.twist=0;}
    if(t.key==='height')st.height=t.n;
    if(t.key==='tilt'){st.tilt=t.n;}
    if(t.key==='cell')st.step=t.n;
    if(t.key==='travel')st.travel=t.n;
    if(t.key==='selected')st.selected=t.n;
    sync();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const d=e.key==='ArrowLeft'?-1:1;
    if(st.page===4||st.page===3&&st.allSpins){st.selected=L.ids[(L.ids.indexOf(st.selected)+d+32)%32];sync();}
    else scrub(clamp(+$('progress').value/1000+(st.page===1?.25:.025)*d));
  };
  view.resize();route();
  new ResizeObserver(()=>{view.resize();view.draw(st);}).observe($('view'));
})();
