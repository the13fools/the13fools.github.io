// Orthographic drawings of regular simplex sections and two-plane diagrams.
const FourView=(()=>{
  'use strict';
  const F=FourMesh,{hypot,sin,cos,min,max,PI,sqrt}=Math,T=PI*2;
  const ink='#092431',paper='#f4f6ed',sub='#a6c6ce',gold='#ffc15d',mint='#79efd0',iris='#cea9ff',coral='#ff9777',blue='#8fccef';
  const atext=t=>(Math.abs(t)<.00001?0:t*180/PI).toFixed(2)+'°';
  const sign=(id,k)=>'ABCDE'[k]+(id&(1<<k)?'−':'+');
  const dir=(p,a,r)=>[p[0]+cos(a)*r,p[1]-sin(a)*r];
  const mean=pts=>F.scale(pts.reduce(F.add),1/pts.length);
  const mix=(p,q,t)=>F.add(F.scale(p,1-t),F.scale(q,t));
  const tetra=[[0,1,2],[0,1,3],[1,2,3],[2,0,3]];
  function create(canvas) {
    const ctx=canvas.getContext('2d');
    let w,h,s,small,yaw,tilt,targets=[];
    function resize(){
      w=canvas.clientWidth;h=canvas.clientHeight;small=w<520;s=min(w,h);
      const dpr=min(devicePixelRatio||1,2);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.lineCap=ctx.lineJoin='round';
    }
    function home(page){yaw=page===0?-.51:.04;tilt=page===0?.68:.74;}
    function orbit(dx,dy){yaw+=dx*.012;tilt=max(-1.5,min(1.5,tilt+dy*.009));}
    function stroke(points,c,l=1,dashes=[]){
      ctx.beginPath();ctx.setLineDash(dashes);
      for(const p of points)ctx.lineTo(p[0],p[1]);
      ctx.strokeStyle=c;ctx.lineWidth=l;ctx.stroke();ctx.setLineDash([]);
    }
    function poly(points,c,b,l=1){
      ctx.beginPath();for(const p of points)ctx.lineTo(p[0],p[1]);ctx.closePath();
      ctx.fillStyle=c;ctx.fill();
      if(b){ctx.lineWidth=l;ctx.strokeStyle=b;ctx.stroke();}
    }
    function circle(p,r,c,b,l=1){
      ctx.beginPath();ctx.arc(...p.slice(0,2),r,0,T);
      if(c){ctx.fillStyle=c;ctx.fill();}
      if(b){ctx.lineWidth=l;ctx.strokeStyle=b;ctx.stroke();}
    }
    function arc(p,r,start,d,c,l=2,dashes=[]){
      ctx.beginPath();ctx.setLineDash(dashes);ctx.arc(...p.slice(0,2),r,-start,-start-d,d>0);
      ctx.lineWidth=l;ctx.strokeStyle=c;ctx.stroke();ctx.setLineDash([]);
    }
    function label(p,t,c=paper,size=13,bg=false,mono=false){
      ctx.font='600 '+size+'px '+(mono?'ui-monospace,Menlo,monospace':'system-ui,sans-serif');
      ctx.textAlign='center';ctx.textBaseline='middle';
      const a=ctx.measureText(t).width/2+6;
      const x=max(a,min(w-a,p[0])),y=max(size*.7,min(h-size*.7,p[1]));
      if(bg){
        ctx.beginPath();ctx.roundRect(x-a,y-size*.5-4,2*a,size+8,6);
        ctx.fillStyle=ink+'ed';ctx.fill();
      }
      ctx.fillStyle=c;ctx.fillText(t,x,y+.5);
    }
    function arrow(p,q,c,l=3){
      const t=Math.atan2(p[1]-q[1],q[0]-p[0]);
      const d=min(3.5*l,.32*hypot(q[0]-p[0],q[1]-p[1]));
      for(const [a,b] of [[ink,l+2.5],[c,l]]){
        stroke([p,q],a,b);
        stroke([dir(q,t+PI-.48,d),q,dir(q,t+PI+.48,d)],a,b);
      }
    }
    function project([x,y,z],o,r,top=false){
      const a=top?0:yaw,b=top?0:tilt;
      const u=sin(a)*x+cos(a)*y;
      return [o[0]+r*(cos(a)*x-sin(a)*y),o[1]-r*(cos(b)*u+z*sin(b)),z*cos(b)-u*sin(b)];
    }
    function outline(points,c,l,dashes){
      for(let i=0;i<4;i++)for(let j=0;j<i;j++)stroke([points[i],points[j]],c,l,dashes);
    }
    // In the pair view the direction being suppressed is the altitude
    // perpendicular to the common tetrahedron. A parallel section at a
    // fraction t of either altitude is a (1-t) copy of that tetrahedron.
    function cells(st){
      const {movie,t,base,locate}=st;
      const height=2*t-1,k=movie?1-Math.abs(height):1;
      const pos=[[-sqrt(3)/2,-.5,-1/sqrt(8)],[sqrt(3)/2,-.5,-1/sqrt(8)],[0,1,-1/sqrt(8)],[0,0,3/sqrt(8)]];
      const r=movie?min(.39*w,.34*h):min(.22*w,.34*h);
      const y=h*.49;
      function body(x,side){
        const o=[x,y],c=side?mint:coral,id=side?base^16:base;
        const points=pos.map(p=>project(p,o,r)),q=points.map(p=>mix([x,y,0],p,k));
        if(movie)outline(points,'#bad9df65',1.35,[4,5]);
        if(k>.005) {
          for(const ids of tetra.slice(1))poly(ids.map(i=>q[i]),(movie?c:blue)+'17');
          poly(q.slice(0,3),gold+'46',gold,2);
          for(let i=0;i<3;i++)stroke([q[i],q[3]],blue,1.8);
        }
        if(!movie)for(const p of q)stroke([o,p],c,1.9,[4,4]);
        if(locate){
          const m=mean(q.slice(0,2)),cut=[m,q[2],q[3],o];
          poly(cut.slice(0,3),mint+'28');
          outline(cut,c,1.6,[]);
          stroke([m,q[2]],ink,5.8);stroke([m,q[2]],paper,3.3);
          circle(m,5,paper,ink,2);
          label([m[0]-6,m[1]+17],'M',paper,12,true);
        }
        if(k>.16)q.forEach((p,i)=>{
          const d=i===3?blue:gold;
          circle(p,small?4:5.5,d,ink,1.8);
          if(!movie||k>.999) {
            const offset=F.unit([p[0]-x,p[1]-y]);
            label(F.add(p,F.scale(offset,small?14:19)),sign(id,i),d,small?10:13,true,true);
          }
        });
        if(!movie||k<.01){
          circle(o,small?7:9,c,ink,2.2);
          label([x,y+22],sign(id,4),c,small?11:14,true,true);
        }
        return q;
      }
      if(!movie){
        const left=body(.248*w,0),right=body(.752*w,1);
        // Join the copies in the margin, leaving the faces legible.
        for(let i=0;i<4;i++){
          const a=left[i],b=right[i],u=.493*w;
          if(a[0]+8<u&&u+8<b[0]){
            stroke([mix(a,b,.035),mix(a,b,.965)],(i===3?blue:gold)+'67',1.3,[2,6]);
          }
        }
        label([w*.25,h*.057],'Cell 1  ·  '+sign(base,4),coral,small?12:15);
        label([w*.75,h*.057],'Cell 2  ·  '+sign(base^16,4),mint,small?12:15);
        label([w*.5,h*.91],locate?'Section M C D E   ·   white segment M C':'Same tetrahedron  A B C D',paper,small?12:15,true);
      } else {
        const side=height>0;
        body(w*.5,side);
        label([w*.5,18],Math.abs(height)<.001?'Shared tetrahedron ABCD':'Slice in cell '+(side?2:1),Math.abs(height)<.001?gold:side?mint:coral,15,true);
        label([w*.5,h-18],'Edge length  '+k.toFixed(3),paper,13,true,true);
      }
    }
    function fan(st) {
      const {ring,top,t,lap}=st,slot=lap%4;
      const o=[w*.5,h*.46],r=min(w*.47,h*.445)/(.83+.44*t);
      const base=-PI/2+ring.gap/2,phase=i=>base+i*ring.sector;
      const spoke=a=>[cos(a)*sqrt(2/3),sin(a)*sqrt(2/3),0];
      const proj=p=>project(p,o,r,top);
      const slices=ring.path.map((step,i)=>{
        const pts=[[0,0,-sqrt(3)/6],[0,0,1/sqrt(3)],spoke(phase(i)),spoke(phase(i+1))];
        const center=mean(pts),ofs=F.scale([center[0],center[1],0],t*1.18);
        return {i,step,p:pts.map(v=>proj(F.add(v,ofs))),mid:proj(F.add(center,ofs))};
      });
      const fills=[['#ad692c','#ffd588'],['#14776c','#97f4cf'],['#265b7d','#9ed7ee']];
      const surf=[];
      for(const {p,i} of slices){
        for(const ids of tetra){
          const q=ids.map(k=>p[k]),z=mean(q);
          const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
          // Cull the back of each convex tetrahedron by comparing its
          // projected face winding with its signed volume.
          const d=p[6-ids[0]-ids[1]-ids[2]];
          const u=F.sub(q[1],q[0]),v=F.sub(q[2],q[0]);
          const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
          if(cross(...q)*F.dot(n,F.sub(d,q[0]))>=0)continue;
          surf.push({q,z,i});
        }
      }
      for(const {q,i} of surf.sort((a,b)=>a.z[2]-b.z[2])){
        const colors=fills[i===slot?0:i===(slot+1)%4?1:2];
        const grad=ctx.createLinearGradient(...q[0].slice(0,2),...q[2].slice(0,2));
        grad.addColorStop(0,colors[0]);grad.addColorStop(1,colors[1]);
        poly(q,grad,ink,1.9);
        targets.push({p:q,id:i});
      }
      const a=proj([0,0,-sqrt(3)/6]),b=proj([0,0,1/sqrt(3)]);
      stroke([a,b],ink,5);stroke([a,b],paper,2.3,[4,4]);
      circle(a,4,paper,ink,1.5);circle(b,5,paper,ink,1.5);
      if(!top&&hypot(a[0]-b[0],a[1]-b[1])>60){
        label([a[0],a[1]+15],'M',gold,12,true);
        label([b[0],b[1]-15],'C',gold,12,true);
      }
      const arcPts=[];
      for(let i=0;i<=50;i++){
        const a=base-ring.gap*i/50;
        arcPts.push(proj([cos(a)*.56,sin(a)*.56,0]));
      }
      stroke(arcPts,ink,5);stroke(arcPts,gold,2.3,[4,4]);
      label([o[0],arcPts[25][1]+20],atext(ring.gap),gold,small?12:14,true,true);
      for(const {i,mid} of slices){
        if(i!==slot)label(mid,String(i+1),paper,small?11:14,true);
        else{
          const a=PI*.5+(lap===4?2*F.angle(ring.pair[0]):0),len=r*.27;
          const delta=t=>F.sub(project([cos(t),sin(t),0],[0,0],len,top),[0,0,0]);
          if(lap===4)stroke([mid,F.add(mid,delta(PI/2))],paper,2.3,[4,4]);
          arrow(mid,F.add(mid,delta(a)),paper,3.5);circle(mid,4.5,ink,paper,1.7);
        }
      }
    }
    function dial(p,r,a,c,kind=0){
      const plane=kind>0;
      circle(p,r,ink+'b0','#82adbc99',1.25);
      const ticks=small?24:48;
      for(let j=0;j<ticks;j++){
        const theta=j*T/ticks;
        stroke([dir(p,theta,r*(j%(ticks/4)===0?.82:.94)),dir(p,theta,r)],sub+'99',1);
      }
      stroke([dir(p,0,.85*r),dir(p,PI,.85*r)],sub+'65',1,[2,4]);
      stroke([dir(p,PI/2,.85*r),dir(p,-PI/2,.85*r)],sub+'65',1,[2,4]);
      if(plane){
        if(kind===1){
          const corners=[0,1,2].map(i=>dir(p,i*T/3+a,r*.8));
          poly(corners,gold+'29',gold+'9f',1.4);
        }
        for(const d of [0,PI/2])stroke([p,dir(p,d,r*.72)],sub,2.4,[3,4]);
        arrow(p,dir(p,a+PI/2,r*.68),kind===1?paper:iris,small?2.2:3.1);
      }
      arc(p,r*.87,0,a,c,3.2);
      arrow(p,dir(p,a,r*.76),c,small?2.6:3.5);
      circle(p,3.3,paper,ink,1.6);
    }
    function quaternionBar(p,q,c,maxW){
      const dx=maxW/4;
      q.forEach((v,i)=>{
        const x=p[0]+(i-1.5)*dx;
        stroke([[x-dx*.41,p[1]],[x+dx*.41,p[1]]],'#395e6e',4);
        stroke([[x,p[1]],[x+dx*.41*v,p[1]]],c,4);
        stroke([[x,p[1]-4],[x,p[1]+4]],paper,1);
        label([x,p[1]+13],'1ijk'[i],sub,10,false,true);
      });
    }
    function rotors(st){
      const split=st.page===2,q=st.pair;
      const a=q.map(F.angle);
      const r=min(.155*h,.17*w),u=r*.78;
      for(let i=0;i<2;i++){
        const x=w*(.255+.49*i),c=i?mint:coral,y=h*.224;
        const signed=split&&st.flip?-a[i]:a[i];
        label([x,h*.044],i?'R   ·   SU(2)':'L   ·   SU(2)',c,small?13:16);
        dial([x,y],u,signed,c);
        label([x,y+u+15],(i?'r = ':'ℓ = ')+atext(signed),c,small?12:15,false,true);
        if(!split)quaternionBar([x,y+u+33],q[i],c,min(w*.37,174));
      }
      const y=h*.503;
      stroke([[w*.09,y],[w*.91,y]],sub+'56',1);
      label([w*.5,y],split?'L  x  R⁻¹':'SO(4)',paper,small?12:15,true,true);
      // Simultaneous negation subtracts pi from each signed hand angle.
      // The sum changes by exactly a full turn, invisible in SO(4).
      const [l,b]=split?st.angles:a;
      for(let i=0;i<2;i++){
        const x=w*(.255+.49*i),c=i?blue:gold;
        const turn=i?l+b:l-b;
        const name=split?(i?'Across ABC':'Along ABC'):(i?'Plane 2':'Plane 1');
        label([x,h*.576],name,c,small?12:15);
        dial([x,h*.772],r,turn,c,split&&!i?1:2);
        const rule=split&&st.flip&&i?'mod 360°   ':i?'ℓ + r   ':'ℓ − r   ';
        label([x,h*.962],rule+atext(turn),c,small?11:14,false,true);
      }
    }
    function gauges(st) {
      const {links,mode,model,ring,slot}=st;
      if(mode){
        const cols=w>h*1.12?8:4,rows=32/cols,dx=w/cols,dy=(h-28)/rows;
        const r=min(dx*.37,dy*.38);
        for(let i=0;i<32;i++){
          const x=dx*(i%cols+.5),y=dy*(Math.floor(i/cols)+.5)+24;
          const j=ring.path.findIndex(p=>p.id===i),c=j===slot?gold:j<0?'#477180':mint;
          circle([x,y],r,'#0a2734',c,j<0?1:2.4);
          for(const k of [0,1])arc([x,y],r*(k?.48:.74),.5*PI,-2*F.angle(model.frames[i][k]),k?mint:coral,3);
          label([x,y],String(i+1),paper,small?10:12,false,true);
        }
        label([w/2,11],'Local frames    L outer  ·  R inner',sub,12);
        return;
      }
      const dx=w*.228,r=min(dx*.40,h*.14);
      for(const i of [0,1,2,3]){
        const x=w*.158+i*dx,j=(i+1)%4,hot=i===slot||j===slot;
        label([x,h*.084],(i+1)+' → '+(j+1),hot?gold:sub,small?12:15,true,true);
        for(const k of [0,1]){
          const y=h*(k?.748:.334),c=k?mint:coral;
          const a=F.angle(links[i][k]);
          dial([x,y],r,a,c);
          label([x,y+r+16],atext(a),c,small?10:13,false,true);
        }
      }
      stroke([[w*.08,h*.54],[w*.92,h*.54]],sub+'42',1);
      for(const k of [0,1])label([w*.045,h*(k?.748:.334)],k?'R':'L',k?mint:coral,14);
      label([w*.5,h*.96],'One column per crossing',paper,12);
    }
    function draw(st){
      if(!w||!h)return;
      ctx.clearRect(0,0,w,h);targets=[];
      if(st.page===0||st.locate)cells(st);
      else if(st.page===1)fan(st);
      if(st.page===2||st.page===3)rotors(st);
      if(st.page===4)gauges(st);
    }
    function pick(x,y){
      for(const {p,id} of targets.slice().reverse()){
        const t=p.map(([a,b],i)=>{
          const [c,d]=p[(i+1)%3];return (x-a)*(d-b)-(y-b)*(c-a);
        });
        if(t.every(v=>v>=0)||t.every(v=>v<=0))return id;
      }
      return -1;
    }
    function gridCell(x,y){
      const cols=w>h*1.12?8:4,dx=w/cols,dy=(h-28)/(32/cols);
      if(y<24||y>h-4)return -1;
      return Math.floor(x/dx)+cols*Math.floor((y-24)/dy);
    }
    return {draw,pick,gridCell,orbit,resize,home};
  }
  return {create,sign,atext};
})();
