// Orthographic camera looking into the stereographic ball. All locations
// (including the paths on the transparent sheets) are first computed on S³.
const S3Room=(()=>{
  'use strict';
  const {Vector3:V, Quaternion:Q, Matrix4:M}=THREE;
  const S=S3Transport, [X,Y,Z]=S.axes;
  const {sin,cos,PI,abs,min,max,hypot}=Math;
  const dark='#071f2d',white='#f8f7ea',outer='#6befd7',inner='#d3b0ff';
  const paint=['#ffc055','#62edb9','#cca5ff'];
  const cross=(a,b)=>new V().crossVectors(a,b);
  const clamp=(v,a,b)=>max(a,min(b,v));
  function create(canvas){
    const ctx=canvas.getContext('2d');
    const bg=document.createElement('canvas');
    let width,height,radius,pose,model,points,locations,ratio,dirty=true,extraSpace=false;
    const right=new V(),up=new V(),front=new V();
    function position(look,vertical) {
      const f=look.normalize(),h=cross(vertical,f).normalize();
      pose=new Q().setFromRotationMatrix(new M().makeBasis(h,cross(f,h),f));
      updateBasis();
    }
    function updateBasis(){
      right.copy(X).applyQuaternion(pose);up.copy(Y).applyQuaternion(pose);front.copy(Z).applyQuaternion(pose);
      dirty=true;
    }
    function along(axis,tracking) {
      extraSpace=true;
      if(!tracking) {
        const horizontal=abs(axis.x)>.94?Y:X;
        position(axis.clone(),cross(axis,horizontal));
      } else {
        // Follow a changing axis without flipping the camera's up vector.
        pose.premultiply(new Q().setFromUnitVectors(front,axis)).normalize();
        updateBasis();
      }
    }
    function center(part,side) {
      extraSpace=side;
      if(side)position(new V(-.55,1,.26),Z);
      else if(part===0)position(new V(1,1,1),Z);
      else if(part===1)position(new V(.83,.73,.66),Z);
      else position(new V(.98,.79,1.34),Z);
    }
    function orbit(dx,dy){
      pose.multiply(new Q().setFromAxisAngle(Y,-dx/radius));
      pose.multiply(new Q().setFromAxisAngle(X,-dy/radius)).normalize();
      updateBasis();
    }
    function resize() {
      width=canvas.clientWidth;height=canvas.clientHeight;
      if(!width||!height)return;
      ratio=min(devicePixelRatio||1,2);
      canvas.width=bg.width=Math.round(width*ratio);
      canvas.height=bg.height=Math.round(height*ratio);
      radius=min(width*.43,height*.435);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      dirty=true;
    }
    function project(p){
      return {x:width/2+radius*p.dot(right),y:height/2-radius*p.dot(up),z:p.dot(front)};
    }
    function line(ps,color,w,dash=[],fill=null) {
      ctx.setLineDash(dash);ctx.beginPath();
      for(const p of ps)ctx.lineTo(p.x,p.y);
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
      if(w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();}
      ctx.setLineDash([]);
    }
    function dot(p,r,c,edge,w=1.5) {
      ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*PI);ctx.fillStyle=c;ctx.fill();
      if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.stroke();}
    }
    function text(p,value,color,size=12) {
      ctx.font='600 '+size+'px system-ui,sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=color;ctx.fillText(value,p.x,p.y+.25);
    }
    function grid() {
      const x=width/2,y=height/2,r=radius;
      const grad=ctx.createRadialGradient(x-r*.36,y-r*.6,r*.05,x,y,r);
      grad.addColorStop(0,'#2b6177');grad.addColorStop(.52,'#193e55');grad.addColorStop(.91,'#143346');grad.addColorStop(1,'#29586b');
      dot({x,y},r,grad,'#8ac7d3a8',1.2);
      // Separate near and far lines so the ball reads as a volume.
      function circle(origin,u,v,strong) {
        let ps=[],back;
        function finish(){
          if(ps.length<2)return;
          line(ps,back?'#9dced537':strong?'#b1e8ed78':'#8ed1dc54',strong?1.25:.8,back?[2,4]:[]);
        }
        for(let i=0;i<=144;i++) {
          const a=i*PI/72,p=project(origin.clone().addScaledVector(u,cos(a)).addScaledVector(v,sin(a)));
          if(back!==(p.z<-.001)){finish();ps=[];back=p.z<-.001;}
          ps.push(p);
        }
        finish();
      }
      for(let i=-4;i<=4;i++){
        const lat=i*PI/10;
        circle(Z.clone().multiplyScalar(sin(lat)),X.clone().multiplyScalar(cos(lat)),Y.clone().multiplyScalar(cos(lat)),i===0);
      }
      for(let i=0;i<10;i++)circle(new V(),new V(cos(i*PI/10),sin(i*PI/10),0),Z,i===0||i===5);
    }
    function curve(p,q,steps=52) {
      const d=S.angle(p,q),ps=[];
      for(let k=0;k<=steps;k++)ps.push(project(S.project(S.arc(p,q,k/steps,d))));
      return ps;
    }
    function sheet(i,color) {
      const [a,b,c]=[points[0],points[1],points[i]];
      const area=curve(a,b).concat(curve(b,c),curve(c,a));
      const isOuter=i===2;
      const grad=ctx.createLinearGradient(0,height*.2,0,height*.84);
      grad.addColorStop(0,isOuter?'#40e6c458':'#c5a4ff77');
      grad.addColorStop(1,isOuter?'#14a69c4d':'#8f6ec988');
      line(area,color,0,[],grad);
      // Geodesic rulings on the great two-sphere containing this triangle.
      for(let j=1;j<6;j++) {
        const onAB=S.arc(a,b,j/6);
        if(abs(S.dot(c,onAB))<.99999)line(curve(c,onAB,28),color+'38',.85);
        const p=S.arc(a,c,j/6),q=S.arc(b,c,j/6);
        if(abs(S.dot(p,q))<.99999)line(curve(p,q,28),color+'38',.85);
      }
    }
    function fixed() {
      // Reserve space at the limb for outward-pointing arrows in axis view.
      // Keep the projection scale fixed while a handle is being dragged.
      radius=extraSpace?min(width,height)*.37:min(width*.43,height*.435);
      locations=points.map(p=>project(S.project(p)));
      ctx.clearRect(0,0,width,height);ctx.lineJoin='round';ctx.lineCap='round';
      grid();
      sheet(2,outer);
      if(points.length===4)sheet(3,inner);
      const sides=points.length===4?[[1,2,outer],[2,0,outer],[1,3,inner],[3,0,inner],[0,1,white]]:
        [[1,2,outer],[2,0,outer],[0,1,outer]];
      for(const [i,j,col] of sides){
        const ps=curve(points[i],points[j]);
        line(ps,dark,5.6);line(ps,col,3.2);
      }
      const cache=bg.getContext('2d');
      cache.clearRect(0,0,bg.width,bg.height);cache.drawImage(canvas,0,0);
      dirty=false;
    }
    function triad(origin,q) {
      const size=clamp(66/radius,.29,.44);
      const list=S.axes.map((v,i)=>{
        const dir=v.clone().applyQuaternion(q);
        const p=project(origin.clone().addScaledVector(dir,size)),a=project(origin);
        const scale=min(1,(width/2-10-abs(a.x-width/2))/max(.01,abs(p.x-a.x)),(height/2-10-abs(a.y-height/2))/max(.01,abs(p.y-a.y)));
        // Limit only arrows pointing off the near edge of the view.
        if(p.x<10||p.x>width-10||p.y<10||p.y>height-10) {
          p.x=a.x+(p.x-a.x)*scale;p.y=a.y+(p.y-a.y)*scale;
        }
        return {i,dir,p};
      });
      const a=project(origin);
      for(const {i,p} of list.sort((a,b)=>a.p.z-b.p.z)){
        const dx=p.x-a.x,dy=p.y-a.y,l=hypot(dx,dy);
        if(l<5){dot(a,16,paint[i],dark);continue;}
        const k=min(.32,10/l);
        for(const [w,c] of [[7.4,dark],[4,paint[i]]]) {
          line([a,p],c,w);
          for(const s of [-.55,.55])line([p,{x:p.x-k*(dx+s*dy),y:p.y-k*(dy-s*dx)}],c,w);
        }
      }
      dot(a,5,white,dark,2);
    }
    function render(travel,selected,depthDirection) {
      if(!model||!width||!height)return;
      if(dirty)fixed();
      ctx.clearRect(0,0,width,height);ctx.drawImage(bg,0,0,width,height);
      if(selected>=0&&points[selected].w>.001) {
        const anchor=project(depthDirection);
        line([locations[selected],anchor],'#e5f4edb0',1.6,[3,4]);
        dot(anchor,4,dark,white);
      }
      const state=model.at(travel),start=Math.floor(state.i/3)*3;
      const trail=[];
      for(let i=start;i<=state.i;i++){
        const e=model.legs[i], amount=i===state.i?state.s:1;
        for(let j=0;j<=48;j++) {
          const v=S.arc(e.p,e.q,j/48*amount,e.length);
          trail.push(project(S.project(v)));
        }
      }
      if(trail.length) {line(trail,dark,5.8);line(trail,paint[0],3);}
      const anchor=S.project(state.p);
      triad(anchor,state.q);
      for(let i=0;i<locations.length;i++) {
        const p=locations[i],r=width<380?9.5:11;
        if(i===selected)dot(p,r+4,'#ffbe4640',paint[0],1.6);
        dot(p,r,i===3?inner:i===2?outer:white,dark,2);
        text(p,'ABCD'[i],dark);
      }
    }
    function pick(p) {
      let d=24,best=-1;
      locations.forEach((q,i)=>{
        const distance=hypot(p.x-q.x,p.y-q.y);
        if(distance<d){best=i;d=distance;}
      });
      return best;
    }
    function direction(x,y,r,side) {
      let u=(x-width/2)/(r*radius),v=(height/2-y)/(r*radius);
      const a=max(1,hypot(u,v));u/=a;v/=a;
      return right.clone().multiplyScalar(u).addScaledVector(up,v)
        .addScaledVector(front,side*sqrtPositive(1-u*u-v*v)).normalize();
    }
    const sqrtPositive=n=>Math.sqrt(max(0,n));
    function nudge(p,dx,dy) {
      return p.clone().applyAxisAngle(up,dx).applyAxisAngle(right,dy).normalize();
    }
    function change(next){model=next;points=next.points;dirty=true;}
    const screen=v=>[v.dot(right),-v.dot(up)];
    return {change,render,pick,direction,nudge,center,along,orbit,resize,project,screen,location:i=>locations[i]};
  }
  return {create};
})();
