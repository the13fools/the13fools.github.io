// Two azimuthal equidistant maps of a round sphere. A point is (x,v)
// with x along the polar axis. On the equator both maps give the SAME v.
const Hemispheres=(()=>{
  'use strict';
  const {PI,cos,sin,abs,min,max,hypot,atan2,sqrt}=Math;
  const TAU=2*PI,ink='#0b2633',gold='#ffd06d',colors=['#84eed2','#c0b0ff'];
  const times=(v,a)=>v.map(x=>x*a);
  const unit=v=>times(v,1/(hypot(...v)||1));
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  function split(x,v){
    const n=hypot(...v),r=hypot(n,x);
    if(r<1e-9)return null; // The entire slice has shrunk to a pole of S⁴.
    const side=abs(x)<1e-7*r?0:Math.sign(x);
    const radius=side?2*atan2(n,abs(x))/PI:1;
    return {side,radius,v:n?times(v,radius/n):[0,0,0]};
  }
  function join(side,v){
    const r=hypot(...v),a=r*PI/2;
    return [side*cos(a),...times(v,r?sin(a)/r:0)];
  }
  function fromS4([x,y,z,b]){
    return split(x,[-b,y,z]);
  }
  function toS4(side,v,lat){
    const [x,minusB,y,z]=join(side,v);
    return [...times([x,y,z,-minusB],cos(lat)),sin(lat)];
  }
  // Tilt one axis of the great circle into the extra coordinate on S⁴.
  // Keeping the two axes orthonormal gives unit speed on the closed sphere.
  const orbitHeight=.72;
  function orbit(t,d,e,moving){
    const tilt=moving?orbitHeight:0,h=tilt*sin(t),r=sqrt(1-h*h);
    const x=-sqrt(.75)*cos(t);
    const u=d.map((a,i)=>a*sqrt(1-tilt*tilt)*sin(t)+e[i]*.5*cos(t));
    return {x,u,h,r,...split(x,u)};
  }
  function camera(yaw,pitch){
    const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch);
    const turn=([x,y,z])=>[a*x+b*z,c*y-d*(a*z-b*x),d*y+c*(a*z-b*x)];
    turn.undo=([x,y,z])=>[a*x-b*(c*z-d*y),c*y+d*z,b*x+a*(c*z-d*y)];
    return turn;
  }
  function pen(ctx){
    function line(ps,color,w=1,dash=[]){
      if(ps.length<2)return;
      ctx.beginPath();ctx.setLineDash(dash);ctx.lineWidth=w;ctx.strokeStyle=color;
      for(const p of ps)ctx.lineTo(p[0],p[1]);
      ctx.stroke();
    }
    function disc([x,y],r,fill,stroke,w=1){
      if(!(r>0))return;
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.setLineDash([]);
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke()}
    }
    function label([x,y],text,color,size=12){
      ctx.font='600 '+size+'px system-ui,sans-serif';ctx.textAlign='center';
      ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(text,x,y);
    }
    function bead(p,r=8){
      disc(p,r+6,'#ffd57931');disc(p,r,gold,ink,2);
      disc([p[0]-r*.24,p[1]-r*.29],r*.23,'#fffce0');
    }
    function curve(fn,n=84){
      return Array.from({length:n+1},(_,i)=>fn(TAU*i/n));
    }
    function wire(ps,color){
      let start=0;
      for(let i=1;i<ps.length;i++){
        if(i===ps.length-1||(ps[i][2]<0)!==(ps[start][2]<0)){
          const far=ps[start][2]<0;
          line(ps.slice(start,i+1),color+(far?'3d':'80'),1,far?[2,4]:[]);
          start=i;
        }
      }
    }
    // Maps use the same camera so corresponding marks align, even when
    // turning the pair. The whole sphere is a seam, including the far side.
    function map(center,r,turn,side,flat=false,active=true){
      const [cx,cy]=center;
      const at=v=>{
        const [x,y,z]=turn(v);
        return [cx+r*x,cy-r*y,z];
      };
      const col=colors[(side+1)/2];
      const grad=ctx.createRadialGradient(cx-r*.32,cy-r*.47,0,cx,cy,r);
      grad.addColorStop(0,col+(active?'57':'36'));grad.addColorStop(.8,col+(active?'23':'14'));
      grad.addColorStop(1,col+'32');
      disc(center,r,grad,col,active?2.1:1.35);
      if(flat){
        for(const k of [1/3,2/3])disc(center,r*k,null,col+'60',1);
        for(let i=0;i<6;i++){
          const a=i*PI/6,u=[cos(a),sin(a),0];
          line([at(u),at(times(u,-1))],col+'48');
        }
      }else{
        for(let i=0;i<5;i++){
          const a=i*PI/5;
          wire(curve(t=>at([sin(t)*cos(a),cos(t),sin(t)*sin(a)])),col);
        }
        for(const f of [-.75,-.42,0,.42,.75]){
          const k=sqrt(1-f*f);
          wire(curve(t=>at([k*cos(t),f,k*sin(t)])),col);
        }
        disc(center,r*.5,null,col+'35',1);
        wire(curve(t=>at([.5*cos(t),0,.5*sin(t)])),col);
      }
      disc(center,r>95?3:2,col,ink,1);
      return at;
    }
    function link(a,b){
      line([a,b],ink+'92',3.5);
      line([a,b],gold,1.7,[3,6]);
    }
    return {line,disc,label,bead,curve,wire,map,link};
  }
  return {split,join,fromS4,toS4,orbit,orbitHeight,camera,pen,colors,gold,ink,times,unit,cross,dot};
})();
