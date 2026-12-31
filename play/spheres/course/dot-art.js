// Dot vs. The End. The printed short and the live cut share these drawings.
// All poses can be evaluated out of order, including scrubbing backwards.
const DotArt=(()=>{
  'use strict';
  const {PI,sin,cos,sqrt,abs,min,max,floor,atan2,hypot}=Math;
  const tau=2*PI,clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const radius=h=>sqrt(max(0,1-h*h));
  const sides=[-1,1],ink='#162330',paper='#f6e9c8',white='#fff8e3',blue='#079b99',
    red='#ed492d',gold='#ffcc20',pink='#e94878',pale='#9acdbe',rust='#ac271f';
  const color=s=>s<0?blue:red;
  const heavy='Impact, "Arial Narrow", sans-serif',bold='"Arial Black", "Arial Bold", sans-serif';
  const type='"American Typewriter", "Courier New", monospace';
  // Each road has two independently bendable pieces. At bend=1 a piece
  // is a quarter circle with a vertical tangent at its outside endpoint.
  // The two copies have opposite y, so their tangents line up at a join.
  function road(side,u,left,right,span=530,r=241){
    const b=u<0?left:right,angle=PI/2*b,v=abs(u);
    const len=mix(span,r*PI/2,b);
    const x=angle?len*sin(angle*v)/angle:span*v;
    const y=angle?len*2*sin(angle*v/2)**2/angle:0;
    return [Math.sign(u)*x,side*(r-y)];
  }
  // At a fixed vertical coordinate h, a unit disk gives an interval,
  // a ball gives a disk. An extra fixed coordinate w rescales both.
  function section(h,w=0){
    const outer=radius(w),y=h*outer;
    return {outer,y,r:outer*radius(h)};
  }
  function studio(g,makeCanvas){
    let t=0;
    const at=(a,b)=>ease((t-a)/(b-a));
    const beat=(a,d=.36)=>{const u=clamp((t-a)/d);return sin(u*PI)*(1-u)*1.8};
    const pop=a=>at(a,a+.1)+.15*beat(a+.05);
    const on=(a,b)=>at(a,a+.13)*(1-at(b-.12,b));
    const withInk=(opacity,fn)=>{
      if(opacity<=0)return;
      g.save();g.globalAlpha*=min(opacity,1);fn();g.restore();
    };
    function place(x,y,k,rotation,fn){
      if(k<=0)return;
      g.save();g.translate(x,y);g.rotate(rotation);g.scale(k,k);fn();g.restore();
    }
    function brush(fill,stroke,width=1){
      if(fill){g.fillStyle=fill;g.fill()}
      if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
    }
    function oval(x,y,a,b,c,edge,w){
      g.beginPath();g.ellipse(x,y,abs(a),abs(b),0,0,tau);brush(c,edge,w);
    }
    function circ(x,y,r,c,edge,w){oval(x,y,r,r,c,edge,w)}
    function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
    function path(pts,c,w,fill){
      g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
      if(fill)g.closePath();brush(fill,c,w);
    }
    const run=(fn,a=0,b=1,n=64)=>Array.from({length:n+1},(_,i)=>fn(mix(a,b,i/n)));
    function label(str,x,y,size,c=ink,font=bold,align='center',mw=1520){
      g.font=(font===heavy?'':'bold ')+size+'px '+font;g.textAlign=align;
      g.textBaseline='middle';g.fillStyle=c;g.fillText(str,x,y,mw);
    }
    function tag(str,x,y,size,back=ink,fore=white,rot=-.025,mw=1490){
      g.font='bold '+size+'px '+type;
      const a=min(mw,g.measureText(str).width)/2+size*.45,b=size*.77;
      place(x,y,1,rot,()=>{
        path([[-a-4,-b+3],[a,-b],[a-5,b-3],[-a+3,b]],null,0,back);
        label(str,0,0,size,fore,type,'center',mw);
      });
    }
    function burst(x,y,k,n,col){
      place(x,y,k,0,()=>{
        path(run(i=>{const r=i%2?.69+.06*sin(i*11):1+.05*sin(i*14);return [r*cos(PI*i/n),r*sin(PI*i/n)]},0,2*n,n*2),null,0,col);
      });
    }
    // A slightly uneven screenprint on a sheet of buff paper.
    let seed=704;
    function random(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
    const stock=makeCanvas(1600,900),bg=stock.getContext('2d'),pigment=bg.createImageData(1600,900);
    for(let i=0;i<1600*900;i++){
      const x=i%1600,y=floor(i/1600);
      const v=9*(random()+random()-1)-5*((x/800-1)**2+(y/450-1)**2);
      pigment.data.set([247+v,235+v,205+v,255],i*4);
    }
    bg.putImageData(pigment,0,0);
    for(let i=0;i<3200;i++){
      bg.fillStyle=i%2?'#43341617':'#fffceb66';
      bg.fillRect(random()*1600,random()*900,random()*3,random()*1.8);
    }
    function hatch(x,y,r,a,c,step=10){
      if(r<4||a<4)return;
      g.save();oval(x,y,r,a,null);g.clip();
      for(let j=-a;j<a;j+=step){
        const dy=j/a,dx=r*radius(dy);
        for(let i=-dx;i<dx;i+=step)if(i>r*.08||dy>.17-i/r*.88)
          circ(x+i,y+j,step*.21,c);
      }
      g.restore();
    }
    // Dot has somewhere important to be. The eyebrows disagree.
    function dot(x,y,r,look=1,pose='run',crush=0,tilt=0){
      place(x,y,r/80,tilt,()=>{
        g.scale(look*(1-.59*crush),1+.46*crush);
        const angry=pose==='mad',shock=pose==='ow',smile=pose==='whee';
        circ(4,6,79,ink);circ(-2,-1,79,gold,ink,5);
        g.save();circ(-2,-1,75,null);g.clip();
        for(let j=-6;j<8;j++)for(let i=-9;i<5;i++)if(j>4.3+.43*i||i<-6)
          circ(i*10+(j%2)*4,j*11,2.65,'#ec8f17');
        g.restore();
        const shut=(t>2.55&&t<2.7)||t%3.28>3.16;
        for(const i of [-1,1]){
          const a=16+i*24,b=-17+i*2;
          if(shock){
            for(const s of sides)path([[a-13,b+14*s],[a+13,b-14*s]],ink,8);
          }else if(shut){path([[a-19,b],[a+18,b-1]],ink,6)}
          else{
            oval(a,b,22,32,white,ink,5);
            oval(a+(angry?5:10),b+(angry?3:0),9,15,ink);
          }
          if(angry)path([[a-22,b-33+10*i],[a+19,b-33-10*i]],ink,9);
        }
        if(shock)oval(22,34,13,18,ink);
        else if(smile)path([[0,27],[44,21],[38,35],[28,42],[15,42],[6,36]],ink,4,ink);
        else path([[10,35],[23,angry?27:34],[39,30]],ink,6);
        if(angry)for(let j=0;j<3;j++)path([[-63+j*13,-59-j*5],[-78+j*14,-76-j*6]],ink,5);
      });
    }
    function endpoint(p,right,k=1){
      place(...p,k,0,()=>{
        if(right){
          path([[0,-25],[25,0],[0,25],[-25,0]],ink,5,white);
          path([[0,-11],[11,0],[0,11],[-11,0]],null,0,ink);
        }else{circ(0,0,20,white,ink,5);circ(0,0,8,pink)}
      });
    }
    function impact(x,y,k,dir=1){
      place(x,y,k,0,()=>{
        g.scale(dir,1);
        for(let i=-2;i<=2;i++){
          const a=i*.56;
          const point=(n,b)=>[n*cos(a+b),n*sin(a+b)];
          path([point(34,0),point(100+19*(i%2),.08),point(115,-.065)],null,0,red);
        }
      });
    }
    function barrier(x,y,k,side){
      place(x,y,k,0,()=>{
        g.scale(side,1);
        box(-13,-101,26,143,ink);
        box(-18,-100,24,142,red);
        for(let i=0;i<5;i++)path([[-18,-70+i*25],[6,-83+i*25],[6,-96+i*25],[-18,-83+i*25]],null,0,white);
        circ(-3,-126,43,ink);circ(-6,-130,40,red,white,5);
        box(-31,-137,50,14,white);
      });
    }
    function caption(copy){
      if(!copy)return;
      const [a,b]=copy.split('|');
      if(b){
        label(a,800,770,46,ink,bold,'center',1510);
        label(b,800,837,37,ink,type,'center',1510);
      }else label(a,800,805,52,ink,bold,'center',1510);
    }
    function slate(n,name){
      tag(n+' / '+name,46+name.length*9+84,53,28,ink,white,-.024);
    }
    function title(){
      const typeBlock=(word,x,y,w,rot,c,from)=>{
        [...word].forEach((ch,i)=>{
          const k=pop(from+i*.115);
          place(x+w*i,y,k,rot+.064*sin(3*i+from),()=>{
            const letter=(u,v,col)=>label(ch,u,v,262,col,heavy,'center',w*1.07);
            letter(8,10,ink);letter(0,0,c);
          });
        });
      };
      withInk(at(0,.26),()=>tag('SPHERES & KNOTS PRESENTS',379,125,36,ink,paper,-.04));
      typeBlock('DOT',221,326,179,-.07,red,.03);
      place(797,339,pop(.5),-.18,()=>{
        burst(0,0,120,13,ink);label('vs.',0,2,65,white,type);
      });
      typeBlock('THE',238,610,158,.035,blue,.8);
      typeBlock('END',766,600,161,-.034,ink,1.35);
      const x=1215+72*at(.5,1.94)-45*beat(2.06),j=beat(1.91,.42);
      barrier(1441,373,pop(.96)*1.9,1);
      impact(1430,350,j);
      dot(x,340,159*pop(.24),1,j>.45?'ow':'mad',j,-.16+.05*sin(t*4));
      withInk(at(1.88,2.01),()=>tag('A VERY SHORT COMMUTE',1181,769,35,red,white,-.075));
    }
    function rail(points,w,c){
      path(points,ink,w+9);path(points,c,w);
    }
    function roads(override){
      const right=override?min(1,override.join*2):at(19.94,21);
      const left=override?max(0,override.join*2-1):at(29.78,31.12);
      const delivery=override?1:at(12,14.5);
      const base=415+199*(1-delivery);
      const point=(s,u)=>{
        const [x,y]=road(s,u,left,right);
        return [800+x,base+y+(s===1?(1-delivery)*440:0)];
      };
      const join=override?0:at(16.23,16.54);
      const open=s=>s<0?1-left:1-right;
      for(const s of sides){
        if(s>0&&!delivery)continue;
        rail(run(u=>point(s,u),-1,1,96),25,color(s));
        for(const e of sides){
          const p=point(s,e);
          if(override||join){
            if(s===-1||open(e)>0)endpoint(p,e>0,1+(override?0:beat(e<0?17:17.52)));
          }else{
            const k=s===-1?1:at(14.6,15);
            barrier(...p,k*(1-at(15.49,16.35)),e);
          }
        }
      }
      for(const e of sides)if(open(e)===0)endpoint(point(-1,e),e>0);
      if(override){
        const total=override.join===1?4:override.join>=.5?3:1;
        const travel=total*override.lap;
        const s=travel<1||travel>3?-1:1;
        const u=travel<1?travel:travel>3?travel-4:2-travel;
        const p=point(s,u),q=point(s,u+.0001);
        dot(...p,48,1,override.join===1?'whee':override.lap===1?'mad':'run',
          0,atan2(q[1]-p[1],q[0]-p[0])+(s>0?PI:0));
        tag(override.join===1?'NO ENDS':override.join>=.5?'2 ENDS':'4 ENDS',800,415,39);
        return;
      }
      if(t>16&&t<31.2)for(const e of sides){
        const [x,y]=point(-1,e),b=point(1,e);
        withInk(on(e<0?17:17.5,e<0?30.99:20.98)*open(e),()=>{
          g.setLineDash([5,14]);path([[x,y+32],[b[0],b[1]-32]],ink,4);g.setLineDash([]);
        });
      }
      for(const [time,e] of [[21,1],[31.05,-1]]){
        const p=point(-1,e);withInk(1-at(time+.05,time+.44),()=>impact(...p,beat(time-.03,.45),e));
      }
      const first=t<21.93,lap=t>=31.15;
      let u=-.81+1.706*clamp((t-4.95)/4.17)**1.5-.36*at(9.16,9.61);
      let s=-1,dir=1;
      if(!first){
        const travel=.536+2.35*clamp((t-21.93)/4.04)-.32*at(25.99,26.57);
        s=travel<1?-1:1;u=s<0?travel:2-travel;dir=s<0?1:-1;
      }
      if(lap){
        const k=(t-31.15)/6.82;
        const travel=(3.566+8.434*clamp(k))%4;
        s=travel<2?-1:1;u=s<0?travel-1:3-travel;dir=s<0?1:-1;
      }
      const [x,y]=point(s,u),q=point(s,u+.0001);
      const squash=max(beat(9.09,.33),beat(25.94,.36));
      const d=dir===1?1:-1;
      const runTime=t>5&&t<9.15||t>22&&t<26||t>=31.15&&t<38;
      const pose=squash>.15?'ow':(t>9.4&&t<21.7||t>26&&t<31.15)?'mad':lap?'whee':'run';
      if(runTime)for(let j=0;j<3;j++){
        const v=u-d*(.13+.095*j);
        if(abs(v)<.99)circ(...point(s,v),7-j*1.8,ink);
      }
      const turn=atan2(q[1]-y,q[0]-x);
      dot(x,y,47+(runTime?sin(t*25)*2.3:0),1,pose,squash,turn+(d<0?PI:0));
      impact(1333,373,beat(9.1,.54));
      impact(255,656,beat(25.94,.57),-1);
      if(t<11.98){
        tag('MEET DOT.',465,135,43,ink,white,-.04);
        withInk(at(9.4,9.47),()=>tag('MEET THE END.',1175,540,48,red,white,-.075));
      }
      if(t>=13.12&&t<16.42){
        tag('PLAN B',800,374,58,ink,paper,-.09);
        tag('ANOTHER ROAD',800,469,37,blue,white,.012);
      }
      if(t>=16.42&&t<19.9)tag('MATCH LIKE WITH LIKE',800,415,40);
      if(t>=21&&t<25.9)tag('ONE JOIN',675,415,38,ink,paper);
      if(t>=26.45&&t<29.81)place(699,416,pop(26.45),-.07,()=>tag('STILL TWO ENDS.',0,0,49,red,white));
      if(t>=31.15)place(800,408,pop(31.15),.02,()=>{
        label('S¹',0,-21,95,ink,bold);label('CIRCLE',0,62,32,ink,type);
      });
      caption(t<9.38?'Dot lives on a line segment.':t<12?'The commute is short.':
        t<16.4?'Two roads. Four dead ends. A triumph.':
        t<21?'Glue the two diamonds together.':t<25.93?'Now Dot can go right through.':
        t<29.7?'Ah.':t<31.7?'Glue the pink ends too.':t<37.9?'Two segments make one circle.':'Zero dead ends. Several laps.');
    }

    // In the two disks, matching points have the same x and height h.
    // Only the two ends of each chord belong to the boundary.
    const xc=283,ys=s=>403+179*s,rc=151,X=1072,Y=406,R=287;
    function disk(s,h,scale=1,k=1,outline=false){
      const x=xc,y=ys(s),r=rc*scale,c=color(s);
      place(x,y,k,0,()=>{
        circ(4,6,r,ink);circ(0,0,r,c,ink,6);hatch(0,0,r-3,r-3,'#16233042');
        const rim=outline||(t>=74&&t<81);
        circ(0,0,r,null,rim?gold:white,rim?6:3);
        if(h==null)return;
        const dx=r*radius(h),dy=-r*h;
        path([[-dx,dy],[dx,dy]],ink,15);path([[-dx,dy],[dx,dy]],white,6);
        if(dx<1)circ(0,dy,10,gold,ink,3);
        else for(const i of sides)endpoint([dx*i,dy],i>0,.73);
      });
    }
    // Tip the finished wire globe toward us. The two original rims
    // trace d=0, where d is depth before the camera rotates. Its near
    // arc is v = -cos(a) sqrt(1-x²). It is the gold seam of the next act.
    function finishGlobe(a){
      const outline=(v,dir=1)=>run(u=>[X+R*cos(u),Y+R*v*sin(u)],dir>0?0:PI,dir>0?PI:0,100);
      circ(X,Y,R,red,ink,5);
      path([...outline(-1),...outline(-cos(a),-1)],ink,4,blue);
      hatch(X,Y,R,R,'#16233025');
      for(let j=-8;j<=8;j++){
        const h=j/9,r=radius(h);
        let front=[];
        for(let i=0;i<=160;i++){
          const u=tau*i/160,d=r*sin(u);
          if(h*sin(a)+d*cos(a)>0)front.push([X+R*r*cos(u),Y+R*(d*sin(a)-h*cos(a))]);
          else{if(front.length>1)path(front,ink+'6b',2.3);front=[]}
        }
        if(front.length>1)path(front,ink+'6b',2.3);
      }
      path(outline(-cos(a)),ink,9);path(outline(-cos(a)),gold,5);
      circ(X,Y,R,null,ink,4);
    }
    function punch(s,h,bend,off=0){
      // Straight copies leave each disk before they bend. The top
      // road becomes the far semicircle when the circle tips away.
      const r=radius(h),span=R*r,dy=Y;
      const initY=ys(s)-h*rc;
      const pts=run(u=>{
        const [x,y]=road(s,u,bend,bend,1,1);
        return [mix(xc+u*r*rc,X+x*span,off),mix(initY,dy+y*span,off)];
      },-1,1);
      rail(pts,16,color(s));
      endpoint(pts[0],false,.78);endpoint(pts.at(-1),true,.78);
    }
    function latitude(h,tilt,scale=1,marks=true,thin=false){
      const r=scale*R*radius(h),a=Y-scale*R*h*sqrt(max(0,1-tilt*tilt));
      if(r<1){circ(X,a,10,ink);return}
      for(const s of sides){
        const ring=run(v=>[X+r*cos(v),a+tilt*r*s*sin(v)],0,PI,74);
        if(thin){
          path(ring,ink,7);path(ring,color(s),4.8);
        }else rail(ring,13,color(s));
      }
      if(marks)for(const i of sides)endpoint([X+r*i,a],i>0,.74);
    }
    function globe(h,amount=1,tip=.32,spin=0){
      const hMax=-1+2*amount,cosine=radius(tip);
      const point=(z,u)=>[X+R*radius(z)*cos(u),Y-R*cosine*z+R*tip*radius(z)*sin(u)];
      // Back halves first, then the gold seam and the near halves.
      // Keep poles single even though the two strips share them.
      const heights=run(z=>z,-1,1,18).filter(z=>z<=hMax+.00001);
      if(amount===1){
        circ(X,Y,R,white,ink,5);
      }
      for(const z of heights){
        const row=run(a=>point(z,a+spin),PI,2*PI);
        path(row,blue+'9f',6);
      }
      for(const a of [0,PI])path(run(z=>point(z,a+spin),-1,hMax,120),ink,6);
      for(const z of heights)path(run(a=>point(z,a+spin),0,PI),red,6);
      for(const a of [0,PI])path(run(z=>point(z,a+spin),-1,hMax,120),gold,3);
      if(h!=null)latitude(h,tip);
      for(const z of [-1,1])if(hMax>=z)circ(...point(z,0),8,ink);
    }
    function diskAct(manual){
      const live=!!manual;
      const h=live?manual.h:.74*at(57.95,58.88)+.26*at(62.96,64)-2*at(65.04,66.03)+2*at(66.03,70)-at(70.05,72.75);
      const building=live?manual.all:t>=65.04;
      const off=live?min(1,manual.bend*2.5):at(47.94,50.03)-Number(t>=57.98)+at(59,60.07);
      const bend=live?clamp((manual.bend-.4)*2.5):at(51,54.12)-Number(t>=57.98)+at(60.05,61.68);
      const tipOver=live?clamp((manual.bend-.8)*5):at(55.27,57.56)-Number(t>=57.98)+at(61.8,62.93);
      for(const s of sides)disk(s,live&&manual.skin||t<42.75&&!live?null:h,1,live?1:pop(s===-1?40.46:41.44),live&&manual.skin);
      if(!live&&t<47.94){
        const roll=on(40.45,42.73);
        withInk(roll,()=>{
          label('TWO',X,259,135,ink,heavy);
          label('PANCAKES?',X,421,157,red,heavy,'center',816);
          tag('TECHNICALLY, DISKS.',X,566,33,ink,paper,-.04);
        });
        withInk(at(42.7,42.92),()=>{
          for(let j=0;j<4;j++){
            const i=j%2?1:-1,s=j<2?-1:1;
            const pt=[xc+rc*i,ys(s)];
            endpoint(pt,i===1,.73+beat(42.72+j,.48));
            if(t>=42.72+j)impact(pt[0]+i*12,pt[1],.6*beat(42.72+j,.54),i);
          }
          label('TWO',X,242,107,ink,heavy);
          label('ROADS!',X,389,180,blue,heavy);
          tag('RIGHT THROUGH THE MIDDLE',X,553,36,ink,white);
        });
        caption(t<42.75?'Can we glue all the way around both rims?':'Pick a line across each disk at the same height.');
        return;
      }
      if(!live)slate('2','DISKS');
      if(building){
        const fill=live?1:at(66.03,70),tip=live?.34:mix(.34,.45,at(70,73));
        if(!live&&t<66.03){
          circ(X,Y+R*radius(tip),9,ink);
        }else
        globe(h,fill,tip);
        if(!live&&t>=72.85){
          const a=tau*at(72.85,75.3);
          withInk(1-at(75.2,75.5),()=>dot(X+R*cos(a),Y+R*tip*sin(a),28,1,'whee',0,a));
          withInk(at(74.95,75.65),()=>finishGlobe(mix(Math.asin(.45),PI/2+Math.asin(.35),at(75.32,77.76))));
        }else if(live&&manual.skin)finishGlobe(PI/2+Math.asin(.35));
      }else if(abs(h)>.9999){
        circ(X,Y-R*h,17,ink);circ(X,Y-R*h,9,gold);
        impact(X+12,Y-R*h,beat(63.97,.49),1);
        tag('ONE POINT.',X,365,45);
        if(!live){
          dot(760,570,64*pop(64.01),1,'mad');
          withInk(at(64.07,64.23),()=>tag('AHEM.',958,539,36,red,white,.05));
        }
      }else if(tipOver>0){
        if(abs(h)>.01)withInk(.45*tipOver,()=>latitude(0,.34,1,false,true));
        const angle=Math.acos(.34)*tipOver;
        latitude(h,cos(angle));
        if(!live&&h>.2)tag('SHORTER!',X,600,40);
      }else{
        for(const s of sides)punch(s,h,bend,off);
        if(bend===1&&abs(h)<.001)tag('SAME OLD CIRCLE',X,Y,32);
      }
      if(live)return;
      if(t>=70)place(X+355,158,pop(70),-.1,()=>tag('SPHERE',0,0,32));
      caption(t<51?'Lift out the two roads. Keep their ends marked.':
        t<55.27?'Pink to pink. Diamond to diamond.':
        t<57.9?'Tip the circle back. It’s our equator.':
        t<60?'Try a little higher. The roads get shorter.':
        t<62.84?'So we get a smaller circle.':
        t<65.04?'Right at the top? One measly point.':
        t<66.31?'Start at the bottom.':
        t<70?'Now do it at every height.':
        t<73.3?'Each pair makes one ring of the sphere.':
        t<75?'All those circles and the two tips make S².':
        'The two rims now form one gold seam.');
    }
    // Orthographic views of balls. Latitude in the source ball is
    // measured along its axis, projected to the vertical with cosine c.
    function ball(s,h,k=1,scale=1,show=true){
      const tilt=.35,c=radius(tilt),r=rc*scale;
      place(xc,ys(s),k,0,()=>{
        if(r<.2){circ(0,0,7,ink);return}
        circ(3,4,r,ink);circ(0,0,r,s<0?'#9dd7c6':'#f69c78',ink,5);
        hatch(0,0,r-2,r-2,'#15223026');
        for(let j=-3;j<=3;j++){
          const a=j/4;
          oval(0,-r*c*a,r*radius(a),r*tilt*radius(a),null,'#17233158',2.4);
        }
        for(const a of [0,.93,1.87]){
          path(run(u=>[r*cos(a)*sin(u),r*(tilt*sin(a)*sin(u)-c*cos(u))],0,tau),ink+'57',2.3);
        }
        if(!show)return;
        const w=r*radius(h);
        oval(0,-r*c*h,w,w*tilt,color(s),ink,8);
        oval(0,-r*c*h,w,w*tilt,null,gold,4);
        if(w<1)circ(0,-r*c*h,9,gold,ink,3);
      });
    }
    // The flat cut disk becomes a cap with the very same boundary.
    // Project (x,depth,z) to (x, depth*sin(view) - z*cos(view)).
    // For z = +/- b*sqrt(1-x²-depth²), an oblate hemisphere has
    // projected vertical radius sqrt(sin(view)^2+(b*cos(view))^2).
    function cap(s,x,y,r,b,alpha=1,grid=true){
      if(r<1){circ(x,y,5,gold,ink,2);return}
      const v=.35,c=radius(v),k=hypot(v,b*c);
      const edge=(z,side)=>run(a=>[x+r*cos(a),y+side*z*r*sin(a)],0,PI);
      const outline=[...edge(k,s),...edge(v,-s).reverse()];
      withInk(alpha,()=>{
        path(outline,ink,5,color(s));
        if(grid){
          g.save();g.clip();
          hatch(x,y,r,r*k,'#16233030',11);
          for(const z of [.25,.5,.75,.92]){
            const p=r*radius(z);
            path(run(a=>[x+p*cos(a),y+r*b*s*c*z+p*v*sin(a)],0,PI),ink+'6f',2.6);
          }
          for(let i=1;i<=5;i++){
            const a=i*PI/6;
            path(run(u=>[x+r*cos(a)*cos(u),y+r*v*sin(a)*cos(u)+r*s*b*c*sin(u)],0,PI/2),ink+'6f',2.7);
          }
          g.restore();
        }
        path(outline,ink,5);
        path(edge(v,-s),ink,9);path(edge(v,-s),gold,5);
      });
    }
    function result(x,y,r,bend=1,gap=0,grid=true){
      for(const s of [1,-1])cap(s,x,y+s*gap,r,bend,1,grid);
    }
    function ballsAct(manual){
      const live=!!manual;
      const w=live?manual.w:0;
      const h=live?manual.h:.73*at(94.28,95.73)-1.73*at(98.15,99.84)+2*at(99.84,109.95);
      const {outer,r}=section(h,w);
      const delivery=live?min(1,manual.bend*2):at(87.97,90.35);
      const b=live?max(0,2*manual.bend-1):at(90.82,93.92);
      const rows=live?manual.all:t>=98.45;
      if(!live&&t<87.97){
        for(const s of sides){
          if(t<81)disk(s,null);
          else ball(s,0,1+.07*beat(s<0?81:81.5),1,t>83.9);
        }
        if(t<81){
          tag('THE END.',X,367,95);
          withInk(at(78.97,79.07),()=>tag('OBJECTION!',X+34,414,87,red,white,-.18));
          dot(701,578,87*pop(78.92),1,'mad',0,-.17);
          caption('Dot would like a word about the third dimension.');
        }else if(t<83.9){
          tag('TWO SOLID BALLS',X,362,58);
          tag('YES, THE INSIDES TOO.',X,481,35,red,white,.025);
          caption('Now match every point on both skins.');
        }else{
          for(const s of sides)impact(xc+rc,ys(s),.8*beat(s<0?83.95:84.46));
          label('DISKS',X,318,153,ink,heavy);
          tag('HELLO AGAIN.',X,488,47,blue,white,.035);
          caption('Slice both balls at the same height.');
        }
        return;
      }
      if(!live)slate('3','BALLS');
      for(const s of sides)ball(s,h,1,outer);
      const reduced=rows?(live?1:at(98.45,99.94)):0;
      const size=R*(1-.32*reduced);
      const eye=Y-126*reduced;
      if(delivery>0){
        if(b>=.99999){
          result(X,eye,r*size);
        }else for(const s of sides){
          const x=mix(xc,X,delivery);
          const y=mix(ys(s)-.93675*rc*outer*h,eye+s*size*.72*(1-b)*r,delivery);
          cap(s,x,y,mix(rc,size,delivery)*r,b);
        }
      }
      if(rows){
        withInk(live?1:at(99.8,100.12),()=>{
          const x=j=>614+91.8*j;
          for(let i=0;i<=10;i++){
            const z=i/5-1;
            if(!live&&z>h+.001)continue;
            const rd=outer*radius(z)*41;
            result(x(i),597,rd,1,0,false);
          }
          const mark=x((1+h)*5);
          path([[614,683],[1532,683]],ink,3);
          for(let i=0;i<=10;i++)path([[x(i),677],[x(i),690]],ink,4);
          path([[mark,652],[mark-11,668],[mark+11,668]],ink,3,gold);
          label('LOW',615,712,23,ink,type);label('HIGH',1524,712,23,ink,type);
        });
      }
      if(live)return;
      if(t>=110)tag('S³',X,411,62,ink,white,-.1);
      caption(t<90.84?'Each cut gives a disk. Gold marks its rim.':
        t<94.35?'Glue these two rims. We know this trick.':
        t<98.3?'One height gives a whole sphere.|A higher cut gives a smaller one.':
        t<104?'Keep a sphere for every height.':
        t<110?'Each frame shows just one slice.|Imagine filling in every height between frames.':
        'All those spheres and the two tips make S³.');
    }
    function ending(){
      place(800,377,1,.02,()=>{
        label('THE END',0,0,287,ink,heavy);
        withInk(at(114.45,114.55),()=>tag('REMOVED BY DOT',-12,56,97,red,white,-.131));
      });
      dot(1286,627,96*pop(115.94),-1,'whee',0,.16);
      withInk(at(116,116.2),()=>label('Try a fourth dimension?',800,776,51,ink,type));
    }
    function paint(time,manual=null){
      t=time;
      g.save();g.lineCap='round';g.lineJoin='round';
      g.drawImage(stock,0,0);
      if(manual){
        if(manual.n===1)roads(manual);
        else if(manual.n===2)diskAct(manual);
        else if(manual.n===4&&abs(manual.w)===1){
          circ(800,392,19,gold,ink,5);
          tag(manual.w>0?'TOP TIP':'BOTTOM TIP',800,244,38);
        }else {
          ballsAct(manual);
          if(manual.n===4){
            tag('4-BALLS SLICED',420,46,27);
            tag('BALLS SLICED AGAIN',1110,46,27);
          }
        }
        caption(manual.copy);
      }else if(t<4.96)title();
      else if(t<40.42)roads();
      else if(t<78.04)diskAct();
      else if(t<112.98)ballsAct();
      else ending();
      g.restore();
    }
    return paint;
  }
  return {road,section,studio};
})();
if(typeof module!=='undefined')module.exports=DotArt;
