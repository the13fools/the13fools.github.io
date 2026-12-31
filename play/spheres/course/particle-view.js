// Linked projections of the same five-coordinate particles.
const ParticleView=(()=>{
  'use strict';
  const {PI,cos,sin,abs,max,min,hypot,asin,round,atan2,sqrt}=Math;
  const P=FieldParticles,{point,latitude,STEPS}=P;
  const lesson=new URLSearchParams(location.search).get('lesson');
  const openPair=new URLSearchParams(location.search).has('pair');
  const guidedChart=openPair||lesson!==null&&Number.isFinite(+lesson)&&+lesson>=0&&+lesson<=STEPS;
  const {lower,lift,chartArrow}=guidedChart?P.lessonChart:P;
  const {unit,mul}=FieldMesh;
  const V=THREE.Vector3,Q=THREE.Quaternion;
  const gold='#ffcb66',mint='#7cf2cf',ice='#bcdded',ink='#092434';
  const colors=[gold,'#86d8ff','#f0a9ff','#ff9a80','#d6ee8c','#93b9ff'];
  const name=i=>String.fromCharCode(65+i),clamp=x=>max(-1,min(1,x));
  const deg=180/PI;
  const degree=x=>{const a=round(10*x*deg)/10;return (a>0?'+':a<0?'−':'')+abs(a).toFixed(1)+'°'};
  const same=(x,y)=>abs(x-y)<1e-5;
  const rot=(axis,a)=>new Q().setFromAxisAngle(new V(...axis),a);
  const initialCamera=()=>rot([1,0,0],-.46).multiply(rot([0,1,0],.33));
  const toWorld=(x,q)=>new V(...x).applyQuaternion(q).toArray();
  const starter=[sqrt(.75),.5,0,0,0];
  const count=16;
  const glyphs=Array.from({length:122},(_,i)=>{
    const z=1-2*(i+.5)/122,u=2.3999632*i,r=sqrt(1-z*z);
    return mul([r*cos(u),r*sin(u),z],.16+.735*sqrt((.43819*i)%1));
  });
  function setup(id){
    const el=document.getElementById(id),ctx=el.getContext('2d');
    let w,h,cx,cy,r;
    function resize(){
      w=el.clientWidth;h=el.clientHeight;if(!w||!h)return;
      const scale=min(2,devicePixelRatio||1);
      el.width=round(w*scale);el.height=round(h*scale);
      ctx.setTransform(scale,0,0,scale,0,0);
      cx=w/2;cy=h/2;r=min(w,h)*.422;
    }
    function line(a,b,c,width=1,dash=[]){
      ctx.beginPath();ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=c;
      ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
    }
    function path(points,c,width=1,dash=[]){
      ctx.beginPath();ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=c;
      for(const p of points)if(p)ctx.lineTo(...p);
      ctx.stroke();
    }
    function disk(x,y,rad,c,border=null,width=1){
      ctx.beginPath();ctx.setLineDash([]);ctx.arc(x,y,rad,0,2*PI);ctx.fillStyle=c;ctx.fill();
      if(border){ctx.lineWidth=width;ctx.strokeStyle=border;ctx.stroke()}
    }
    function label(x,y,s,color,size=12,align='center'){
      ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign=align;ctx.font='600 '+size+'px system-ui,sans-serif';ctx.fillText(s,x,y);
    }
    function arrow(a,b,c,l=5,width=1.5){
      const theta=atan2(b[1]-a[1],b[0]-a[0]);
      line(a,b,c,width);
      for(const d of [-.57,.57])line(b,[b[0]-l*cos(theta+d),b[1]-l*sin(theta+d)],c,width);
    }
    const xy=p=>[cx+r*p[0],cy-r*p[1]];
    function seed(pos,id,selected){
      const [x,y]=pos,c=selected?gold:colors[1+id%5],a=r>106?6:4.5;
      if(selected){
        disk(x,y,a+5,'#ffcd6530',gold,1.1);
        disk(x,y,a+1,gold,ink,1.6);
      }else disk(x,y,a,c,ink,1.4);
      const lx=x+(x+24>w?-1:1)*(selected?16:12),ly=y+(y<21?13:-12);
      disk(lx,ly,7.8,'#092434db');label(lx,ly,name(id),c,11);
    }
    function start(){
      ctx.clearRect(0,0,w,h);ctx.lineJoin='round';ctx.lineCap='round';
      const bg=ctx.createRadialGradient(cx-.28*r,cy-.34*r,.02*r,cx,cy,r);
      bg.addColorStop(0,'#215165');bg.addColorStop(.84,'#103144');bg.addColorStop(1,'#164259');
      disk(cx,cy,r,bg,'#78a6b8bb',1.2);
      return {w,h,cx,cy,r,ctx};
    }
    function mouse(e){
      const b=el.getBoundingClientRect();return [(e.clientX-b.left-cx)/r,(cy+b.top-e.clientY)/r];
    }
    return {el,ctx,resize,seed,xy,start,line,disk,arrow,label,path,mouse,get radius(){return r}};
  }
  function mount(){
    const $=id=>document.getElementById(id);
    $('shellOption').hidden=!guidedChart;
    let paired=openPair,pairLayout=null;
    const H=Hemispheres;
    const showShell=()=>!paired&&guidedChart&&$('tripShell').checked;
    const side=setup('overview'),room=setup('room');
    const pen=H.pen(room.ctx);
    let input=null,source=null,field=null,choice='',selection=0,paths=[],lat=0,follow=false;
    let ids=[];
    let time=0,playing=false,frame=0,last=0,show=false,simple=false,linger=0;
    let q=initialCamera(),drag=null,points=[],hits=[],arrows=[],arrowLat=NaN;
    const screen=p=>room.xy(toWorld(p,q));
    function overview(p,angle){
      const {cx,cy,r,w,h}=side.start();
      const {line,path,xy,arrow,disk,label}=side;
      const project=a=>xy([a[0],a[4]]);
      for(let i=-60;i<=60;i+=30){
        const a=i/deg,x=cos(a),h=sin(a);
        line(xy([-x,h]),xy([x,h]),i?'#8bb9cb4d':'#b5d9eebd',1,i?[]:[4,5]);
        if(i===0&&r>97&&abs(angle)>.19)label(cx+r-3,cy-10,'0°',ice,11,'right');
      }
      line(xy([0,-1]),xy([0,1]),'#98c9d733',1);
      if(h>235&&w>225){
        label(cx,cy-r-11,paired?'h = 1':'North',ice,11);label(cx,cy+r+11,paired?'h = −1':'South',ice,11);
      }
      const y=sin(angle),len=cos(angle),u=xy([-len,y]),v=xy([len,y]);
      const trail=paths[selection];
      path(trail.map(project),'#f6ca787d',1.5,[3,5]);
      if(paths.length>1)paths.forEach((ps,i)=>{
        if(i!==selection)path(ps.slice(max(0,Math.floor(time)-45),Math.ceil(time)+1).map(project),'#bae3ee85',1.2);
      });
      path([...trail.slice(0,Math.floor(time)+1).map(project),project(p)],gold,2.5);
      line(u,v,'#6df6d742',9);line(u,v,mint,2.6);
      disk(...u,3.2,mint);disk(...v,3.2,mint);
      if(paired){
        line([cx,u[1]],v,H.colors[1],3);disk(...v,3.3,H.colors[1]);
        disk(cx,u[1],3,'#ffffff',ink,1);
      }
      if(w>235&&abs(y)<.96){
        const e=v[0]+(w-12-v[0])*.53;
        path([v,[e,v[1]],[e,cy],[w-9,cy]],'#87e1cb99',1.4,[4,3]);
        arrow([w-15,cy],[w-7,cy],mint,5,1.5);
      }
      const g=project(p),foot=xy([max(-len,min(len,p[0])),y]);
      if(abs(g[1]-foot[1])>14){
        line(g,foot,'#fff2ccbd',1.45,[3,4]);disk(...foot,3,mint);
      }
      // Short tangent indicates motion even with the clock stopped.
      const vel=field.velocity(p),dx=vel[0],dy=-vel[4],s=hypot(dx,dy);
      if(s>.01){
        const l=min(30,r*.3);
        arrow([g[0]+dx*9/s,g[1]+dy*9/s],[g[0]+l*dx/s,g[1]+l*dy/s],gold,5,2);
      }
      hits=[];
      const spot=i=>{const loc=project(points[i]);side.seed(loc,ids[i],i===selection);hits.push({loc,i})};
      points.forEach((_,i)=>{if(i!==selection)spot(i)});spot(selection);
      if(showShell()&&same(latitude(p),angle))disk(...g,r>106?11:9.5,'transparent','#ff90ae',2);
    }
    function ball(p,angle,on){
      const {r,cx,cy,w,h}=room.start();
      const {line,path,label,disk,arrow}=room;
      if(abs(cos(angle))<1e-8){
        disk(cx,cy,r,'#0a2434e8');disk(cx,cy,6,mint);
        if(on)room.seed([cx,cy],ids[selection],true);
        label(cx,cy+24,'One point',mint);return;
      }
      // A polar ball with great circles on a half-radius shell, oriented axes
      // and a faint outer graticule for depth cues as the user turns the room.
      disk(cx,cy,r,'#09514c1a','#82dbc8cf',1.5);
      for(let i=0;i<3;i++)for(const rad of [.5,1]){
        const loop=[];
        for(let k=0;k<=80;k++){
          const x=[0,0,0];x[(i+1)%3]=rad*cos(k*PI/40);x[(i+2)%3]=rad*sin(k*PI/40);loop.push(screen(x));
        }
        path(loop,rad===1?'#9fdfda70':'#b4e6ee40',1,rad===1?[]:[2,3]);
      }
      for(const s of [-.68,-.36,.36,.68]){
        const circle=[],radius=sqrt(1-s*s);
        for(let j=0;j<=80;j++){
          const a=j*PI/40;
          circle.push(screen([radius*cos(a),s,radius*sin(a)]));
        }
        path(circle,'#9bdfd932',1);
      }
      for(let i=0;i<3;i++){
        const a=[0,0,0];a[i]=1;
        line(screen(mul(a,-.96)),screen(mul(a,.96)),'#a9deed24');
        if(i===0&&r>95)label(...screen(mul(a,1.08)),guidedChart?'−b':'x',ice,12);
      }
      if(on&&showShell()){
        // A constant x projects to a single radius in the lesson chart.
        const pos=lower(p),u=pos?hypot(...pos):1;
        disk(cx,cy,max(2,r*u),'#ff799415','#ff90ae',1.9);
        if(pos&&u>.002)for(let j=0;j<5;j++){
          const ring=[],theta=j*PI/5;
          for(let i=0;i<=80;i++){
            const a=i*PI/40;
            ring.push(screen([u*cos(a)*cos(theta),u*sin(a),u*cos(a)*sin(theta)]));
          }
          path(ring,'#ffadbf91',1.1);
        }
      }
      if($('tripArrows').checked){
        if(!Number.isFinite(arrowLat)||abs(arrowLat-angle)>.001){
          arrowLat=angle;
          arrows=glyphs.map(x=>{
            const a=lift(x,angle),v=field.velocity(a);
            return {x,...chartArrow(a,v)};
          });
        }
        const size=max(.1,...arrows.map(a=>hypot(...a.tangent)));
        const maxW=max(.02,...arrows.map(a=>abs(a.w)));
        arrows.forEach(({x,tangent,w},i)=>{
          if(r<105&&i%2)return;
          const a=toWorld(x,q),u=toWorld(tangent,q),pos=room.xy(a);
          const scale=r*.122/size,d=hypot(u[0],u[1])*scale;
          const tint=a[2]<-.15?'68':'af';
          if(d>2.6){
            const end=[pos[0]+u[0]*scale,pos[1]-u[1]*scale];
            arrow(pos,end,'#8be6d5'+tint,min(3.4,d*.45),1.1);
          }else if(abs(w)>.13*maxW){
            const s=(r>106?3:2)*(.55+.45*abs(w)/maxW),c=(w>0?'#ffaf6e':'#cfacff')+tint;
            line([pos[0]-s,pos[1]],[pos[0]+s,pos[1]],c,1.35);
            if(w>0)line([pos[0],pos[1]-s],[pos[0],pos[1]+s],c,1.35);
          }
        });
      }
      if(follow){
        let prev=null;
        const start=max(0,Math.floor(time)-105);
        for(let i=start;i<=Math.floor(time);i++){
          const a=lower(paths[selection][i]);
          if(a&&prev&&hypot(...FieldMesh.minus(a,prev))<.22&&i%6<4){
            line(screen(prev),screen(a),gold,2);
          }
          prev=a;
        }
      }else if(!on){
        const x=P.lastCrossing(paths[selection],time,angle),anchor=x&&lower(x);
        if(anchor){
          const [x,y]=screen(anchor);
          disk(x,y,6,ink,'#f9e1ae',1.7);
          if(w>226){
            const a=max(55,min(w-55,x)),b=y>cy+r*.35?y-22:y+21;
            room.ctx.fillStyle='#071f2eea';room.ctx.fillRect(a-48,b-10,96,20);
            label(a,b,'Last crossing','#f7e7c7',12);
          }
        }
      }
      for(const [i,a] of points.entries()){
        if(i===selection||!same(latitude(a),angle))continue;
        const pos=lower(a);if(pos)room.seed(screen(pos),ids[i],false);
      }
      if(on){
        const x=lower(p);
        if(x)room.seed(screen(x),ids[selection],true);
        else label(cx,cy,'At the rim',gold);
      }
      if(!on){
        const s=name(ids[selection])+(latitude(p)>angle?' is above':' is below');
        const width=room.ctx.measureText(s).width+30;
        room.ctx.fillStyle='#071f2eee';room.ctx.fillRect(cx-width/2,cy+r*.69-11,width,23);
        label(cx,cy+r*.69,s,gold,12);
      }
    }
    function twoBalls(p,angle,on){
      const {w,h,ctx}=room.start();
      ctx.clearRect(0,0,w,h);
      const r=min(w*.2,(h-32)*.42),cx=w*.25,cy=h*.49;
      const a=H.fromS4(p),at={},turn=v=>toWorld(v,q);
      pairLayout=null;
      if(abs(cos(angle))<1e-8){
        pen.disc([2*cx,cy],5,mint);
        if(on)room.seed([2*cx,cy],ids[selection],true);
        pen.label([2*cx,cy+25],'One point',mint);
        return;
      }
      pairLayout={cx,cy,r};
      for(const s of [-1,1]){
        const x=(2+s)*cx;
        at[s]=pen.map([x,cy],r,turn,s,false,on&&a&&(!a.side||a.side===s));
        pen.label([x,cy+r+17],s<0?'South':'North',H.colors[(s+1)/2],r>85?14:12);
      }
      // Never draw a spurious line across the gap between the maps.
      // At a seam, the endpoint of each fragment is the same unit vector.
      if(follow){
        let prev=null;
        const trace=b=>{
          if(b&&prev){
            const segment=(s,u,v)=>{
              if(hypot(...u.map((x,i)=>x-v[i]))<.4)pen.line([at[s](u),at[s](v)],gold,2.1);
            };
            if(b.side*prev.side<0){
              const seam=H.unit(b.v.map((x,i)=>x+prev.v[i]));
              segment(prev.side,prev.v,seam);segment(b.side,seam,b.v);
            }else for(const s of [-1,1]){
              if(s*b.side>=0&&s*prev.side>=0)segment(s,prev.v,b.v);
            }
          }
          prev=b;
        };
        for(let i=max(0,Math.floor(time)-105);i<time;i++)trace(H.fromS4(paths[selection][i]));
        trace(a);
      }
      function bead(pos,i,selected){
        if(!pos)return;
        if(selected&&!pos.side)pen.link(at[-1](pos.v),at[1](pos.v));
        for(const s of [-1,1])if(s*pos.side>=0)room.seed(at[s](pos.v),ids[i],selected);
      }
      points.forEach((u,i)=>{
        if(i!==selection&&same(latitude(u),angle))bead(H.fromS4(u),i,false);
      });
      if(on)bead(a,selection,true);
      else{
        const last=P.lastCrossing(paths[selection],time,angle);
        const pos=last&&H.fromS4(last);
        if(pos)for(const s of [-1,1])if(pos.side*s>=0)pen.disc(at[s](pos.v),6,ink,'#ffe2a0',2);
      }
    }
    function render(){
      if(!show||!paths.length||!side.radius||!room.radius)return;
      points=paths.map(a=>point(a,time));
      const p=points[selection],here=latitude(p),who=name(ids[selection]);
      if(follow)lat=here;
      const on=same(lat,here);
      overview(p,lat);
      if(paired)twoBalls(p,lat,on);else ball(p,lat,on);
      $('latitude').value=lat*deg;$('tripTime').value=round(time);
      $('pRead').textContent=who+' · '+degree(here);$('sRead').textContent='Slice · '+degree(lat);
      $('tripProgress').textContent=round(100*time/STEPS)+'%';
      $('tripNext').textContent=time===STEPS?'Continue':'Restart';
      $('hold').setAttribute('aria-pressed',String(!follow));$('follow').setAttribute('aria-pressed',String(follow));
      $('follow').textContent='Follow '+who;
      $('landmarks').hidden=!simple||selection!==0;
      for(const b of $('landmarks').querySelectorAll('button'))b.setAttribute('aria-pressed',String(abs(+b.dataset.time-time)<.5));
      const still=hypot(...field.velocity(p))<1e-7;
      let message;
      const guided=simple&&selection===0;
      if(paired&&on&&abs(cos(lat))<1e-8)message='This slice has shrunk to a point. Both balls come back as the slice moves away from the pole.';
      else if(still)message='The field is zero at '+who+'. Try another position, change the field, or reset the example.';
      else if(paired&&on){
        const s=H.fromS4(p).side;
        message=!s?'Both gold dots show '+who+' at one shared point on the equator of this S³.':
          who+' is in the '+(s<0?'south':'north')+' ball. '+(follow?'At the shared surface the bead appears in both maps. Each map is enlarged to fit.':'Press Follow '+who+' to keep the bead in view.');
      }
      else if(follow&&showShell()&&abs(lat)<PI/2-1e-7)message='Every point on the pink shell lines up with '+who+' on the left. The ball is enlarged to fit. Press Hold here to let '+who+' leave the slice.';
      else if(follow)message='The mint line moves with '+who+'. The ball shows the slice that contains '+who+' at every instant. Press Hold here to let the particle leave.';
      else if(!on)message=who+' is '+degree(abs(here-lat)).replace('+','')+(here>lat?' above':' below')+' this slice. '+(P.lastCrossing(paths[selection],time,lat)?'The ring marks the last crossing. ':'')+'Press Follow '+who+' to bring the slice to the particle.';
      else if(guided&&time<.01)message='A starts on the equator. Press Play. Watch the gold dot leave the mint line on the left and disappear from the ball.';
      else if(guided&&abs(time-240)<.1)message='A crosses the equator again, this time on the opposite side. It has traveled half a circle.';
      else if(guided&&time===STEPS)message='One full turn. A is back at its original position on the equator.';
      else message=who+' lies on the mint line, so it also appears inside the ball. Keep this latitude fixed or follow '+who+'.';
      $('tripCaption').textContent=message;
    }
    function size(){side.resize();room.resize();render()}
    const observer=new ResizeObserver(size);observer.observe(side.el);observer.observe(room.el);
    function stop(){
      cancelAnimationFrame(frame);playing=false;last=0;linger=0;
      $('tripPlay').textContent=time>=STEPS?'↺ Replay':'▶ Play';
    }
    function tick(t){
      if(!playing||!show)return;
      if(!document.hidden&&last&&t>=linger){
        const next=min(STEPS,time+min(80,t-last)*.03);
        // A point belongs to an exact level set for an instant. Stop the clock
        // briefly at a crossing so a skipped frame cannot hide the return.
        const a=paths[selection];
        const da=latitude(point(a,time))-lat,db=latitude(point(a,next))-lat;
        if(!follow&&abs(da)>1e-5&&da*db<=0){
          let lo=time,hi=next;
          for(let i=0;i<22;i++){
            const mid=(lo+hi)/2;
            if((latitude(point(a,mid))-lat)*da>0)lo=mid;else hi=mid;
          }
          time=hi;linger=t+1150;
        }else if(paired&&follow&&abs(point(a,time)[0])>1e-7&&point(a,time)[0]*point(a,next)[0]<=0){
          const sign=Math.sign(point(a,time)[0]);
          let lo=time,hi=next;
          for(let i=0;i<30;i++){
            const mid=(lo+hi)/2;
            if(sign*point(a,mid)[0]>0)lo=mid;else hi=mid;
          }
          time=hi;linger=t+1500;
        }else if(simple&&selection===0&&time<120&&next>=120){
          time=120;linger=t+800;
        }else time=next;
      }
      last=t;render();
      if(time<STEPS)frame=requestAnimationFrame(tick);else stop();
    }
    function run(){
      if(playing){stop();return}
      if(time>=STEPS)time=0;
      last=0;playing=true;$('tripPlay').textContent='Ⅱ Pause';frame=requestAnimationFrame(tick);
    }
    function refresh(){
      $('trackWho').replaceChildren(...ids.map((id,i)=>new Option(name(id),i)));
      $('trackWho').value=selection;
      $('dropSeed').disabled=paths.length<2;
      $('seedCenter').disabled=paths.length>=count;
      $('seedHint').textContent=paths.length>=count?'All 16 particles are in use. Remove one to make room.':
        paired?'Tap either ball to add a particle. Drag to turn both. Pick a letter to follow a different particle.':
        'Tap inside the ball to add a particle. Drag to turn the ball. Pick a letter to change which particle you follow.';
      render();
    }
    function setField(key){
      choice=key;
      const vec=key==='current'?input.vectors:input.m.arrows(input.m.preset(key));
      field=P.sampler(input.m,input.chart,vec);
      arrowLat=NaN;
      $('trackField').value=key;
    }
    function begin(seed,key,angle){
      time=0;stop();follow=paired;lat=angle;selection=0;q=initialCamera();
      ids=[0];paths=[];setField(key);
      simple=key==='through';paths.push(field.path(seed));refresh();
    }
    function demo(){
      $('tripArrows').checked=true;$('seedDepth').value=0;$('depthText').textContent='Middle';
      begin(starter,'through',0);
    }
    function add(x,hemisphere=-1){
      if(paths.length>=count)return;
      stop();
      const seed=paired?H.toS4(hemisphere,x,lat):lift(x,lat);
      let id=0;while(ids.includes(id))id++;ids.push(id);
      selection=paths.length;paths.push(field.path(seed,time));refresh();
    }
    function choose(i){selection=i;$('trackWho').value=i;render()}
    function fix(a){lat=a;follow=false;render()}
    function mapMode(on){
      paired=on;
      $('journey').classList.toggle('twins',paired);
      $('singleMap').setAttribute('aria-pressed',!paired);
      $('twoMaps').setAttribute('aria-pressed',paired);
      $('roomTitle').textContent=paired?'Two halves of one S³':'Inside one S³';
      $('lead').textContent=paired?'One S³ slice, drawn in two halves. The gold bead changes balls when it passes the middle of the colored line.':'The gold dot moves on S⁴. The mint line marks the entire 3-sphere shown on the right.';
      $('landmarks').querySelector('[data-time="120"]').textContent=paired?'At seam':'Highest point';
      $('landmarks').querySelector('[data-time="240"]').textContent=paired?'South ball':'Cross again';
      $('landmarks').querySelector('[data-time="360"]').hidden=!paired;
      $('seedCenter').textContent=paired?'Add at south center':'Add at center';
      $('seedNorth').hidden=!paired;
      $('modeNote').textContent=paired?'Each surface point has one twin on the other ball.':'Hold a latitude still or move it with a particle.';
      if(show&&paths.length){size();refresh()}
    }
    $('singleMap').onclick=()=>mapMode(false);
    $('twoMaps').onclick=()=>{
      if(!paired&&simple&&selection===0&&time===0&&lat===0)follow=true;
      mapMode(true);
    };
    function open(config){
      mapMode(paired);
      show=true;input=config;
      const resume=!source&&guidedChart;
      const changed=!source||source.data!==input.data||source.revision!==input.revision||source.m!==input.m||source.part!==input.part||source.slice!==input.slice;
      source=config;
      $('trackField').replaceChildren(new Option('One simple turn','through'),new Option('Combined flow','mix'),new Option('Painter · '+config.label,'current'));
      if(changed){
        const start=input.data.start;
        if(start==='through'&&input.part==='all'&&input.slice===4){
          demo();
          if(resume){
            time=+lesson||0;follow=true;stop();$('tripArrows').checked=false;
            if(!paired)$('modeNote').textContent='Same bead and shells. Turn on field directions to see the flow.';
          }
        }
        else{
          const ang=(input.slice-4)*PI/8;
          let seed=lift([1/3,.15,0],ang);
          if(start==='custom'){
            const last=input.data.strokes.at(-1);
            if(last?.length)seed=unit(last[Math.floor(last.length/2)][0]);
          }
          begin(seed,'current',latitude(seed));
        }
      }else $('trackField').value=choice;
      size();
    }
    function close(){show=false;stop()}
    $('tripDemo').onclick=demo;
    $('exampleAgain').onclick=()=>{demo();$('journey').scrollIntoView({block:'start'})};
    $('tripPlay').onclick=run;
    $('tripNext').onclick=()=>{
      if(time<STEPS){time=0;stop();render();return}
      stop();paths=paths.map(path=>field.path(path[STEPS]));time=0;simple=false;run();
    };
    $('tripTime').oninput=()=>{time=+$('tripTime').value;stop();render()};
    $('landmarks').querySelectorAll('button').forEach(b=>b.onclick=()=>{time=+b.dataset.time;stop();render()});
    $('latitude').oninput=()=>fix(+$('latitude').value/deg);
    $('hold').onclick=()=>fix(lat);
    $('follow').onclick=()=>{follow=true;render()};
    $('equator').onclick=()=>fix(0);
    $('trackWho').onchange=()=>choose(+$('trackWho').value);
    $('dropSeed').onclick=()=>{
      stop();if(paths.length<=1)return;
      if(selection===0)simple=false;
      paths.splice(selection,1);ids.splice(selection,1);selection=min(selection,paths.length-1);refresh();
    };
    $('trackField').onchange=()=>{
      const seeds=paths.map(a=>point(a,time));
      time=0;stop();simple=false;setField($('trackField').value);
      paths=seeds.map(a=>field.path(a));refresh();
    };
    $('tripArrows').onchange=render;
    $('tripShell').onchange=render;
    $('seedDepth').oninput=()=>{
      const t=+$('seedDepth').value;
      $('depthText').textContent=t===0?'Middle':abs(t)+'% '+(t>0?'front':'back');
    };
    $('seedCenter').onclick=()=>add([0,0,0]);
    $('seedNorth').onclick=()=>add([0,0,0],1);
    side.el.onpointerdown=e=>{
      const [x,y]=side.mouse(e),[u,v]=side.xy([x,y]);
      const near=hits.slice().reverse().find(a=>hypot(u-a.loc[0],v-a.loc[1])<14);
      if(near){choose(near.i);return}
      side.el.setPointerCapture(e.pointerId);fix(asin(clamp(y)));
    };
    side.el.onpointermove=e=>{if(side.el.hasPointerCapture(e.pointerId))fix(asin(clamp(side.mouse(e)[1])))};
    function turn(dx,dy){
      q.premultiply(rot([0,1,0],dx*.011)).premultiply(rot([1,0,0],dy*.011)).normalize();render();
    }
    room.el.onpointerdown=e=>{
      if(drag)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};room.el.setPointerCapture(e.pointerId);
    };
    room.el.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved&&hypot(dx,dy)<5)return;
      drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;turn(dx,dy);
    };
    room.el.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const clicked=!drag.moved;drag=null;if(!clicked)return;
      let [x,y]=room.mouse(e),hemisphere=-1;
      if(paired){
        if(!pairLayout)return;
        const {cx,cy,r}=pairLayout;
        const rect=room.el.getBoundingClientRect(),u=e.clientX-rect.left;
        hemisphere=u<2*cx?-1:1;
        x=(u-(2+hemisphere)*cx)/r;y=(cy-e.clientY+rect.top)/r;
      }
      const s=1-x*x-y*y;if(s<0)return;
      const z=sqrt(s)*Number($('seedDepth').value)/100;
      add(toWorld([x,y,z],q.clone().invert()),hemisphere);
    };
    room.el.onpointercancel=room.el.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
    room.el.onkeydown=e=>{
      const key={ArrowLeft:[-9,0],ArrowRight:[9,0],ArrowUp:[0,-9],ArrowDown:[0,9]}[e.key];
      if(key){e.preventDefault();turn(...key)}
    };
    return {open,close};
  }
  return {mount};
})();
