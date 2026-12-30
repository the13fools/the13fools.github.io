const TetraDraw=(()=>{
  'use strict';
  const {sin,cos,abs,min,max,hypot,atan2,PI}=Math,T=2*PI;
  const F=FourMesh,L=TetraLab;
  const ink='#0b2633',ivory='#f2f6ee',grey='#aac6ce',gold='#ffc869',coral='#ff947d',mint='#73ebca',blue='#92d5ff',iris='#d1afff';
  const colors=[coral,mint],at=(x,y)=>[x,y];
  const cells=['D+ E+','D+ E−','D− E−','D− E+'];
  const join=['D+','E−','D−','E+'],tips=[['E+','E−'],['D+','D−'],['E−','E+'],['D−','D+']];
  function create(canvas){
    let w,h,small,yaw,pitch,hits=[];
    const g=canvas.getContext('2d');
    function resize(){
      w=canvas.clientWidth;h=canvas.clientHeight;small=w<535;
      const ratio=min(2,devicePixelRatio||1);
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);g.setTransform(ratio,0,0,ratio,0,0);
      g.lineCap=g.lineJoin='round';
    }
    function home(){yaw=.22;pitch=.235;}
    function orbit(x,y){yaw+=x*.013;pitch+=y*.013;}
    function target(x,y,a,b,key,n){hits.push({x,y,a,b,key,n});}
    function hit(x,y){return hits.find(p=>abs(x-p.x)<p.a&&abs(y-p.y)<p.b);}
    function label(x,y,t,c=ivory,size=13,tag=false,mono=false){
      g.font='600 '+size+'px '+(mono?'ui-monospace,Menlo,monospace':'system-ui,sans-serif');
      g.textAlign='center';g.textBaseline='middle';
      const m=g.measureText(t).width/2+4;
      x=max(m+1,min(w-m-1,x));y=max(size/2+3,min(h-size/2-3,y));
      if(tag)box(x-m,y-size*.5-3,2*m,size+6,ink+'ed');
      g.fillStyle=c;g.fillText(t,x,y+.5);
    }
    function dot(p,r,c,b,l=1.5){
      g.beginPath();g.arc(p[0],p[1],r,0,T);g.fillStyle=c;g.fill();
      if(b){g.strokeStyle=b;g.lineWidth=l;g.stroke();}
    }
    function box(x,y,u,v,c,b){
      g.beginPath();g.roundRect(x,y,u,v,min(u*.45,v*.45,7));g.fillStyle=c;g.fill();
      if(b){g.strokeStyle=b;g.lineWidth=1.35;g.stroke();}
    }
    function line(p,q,c,l=1,dash=[]){
      g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.lineWidth=l;
      g.strokeStyle=c;g.setLineDash(dash);g.stroke();g.setLineDash([]);
    }
    function polygon(ps,c,b,l=1.3){
      g.beginPath();for(const p of ps)g.lineTo(p[0],p[1]);g.closePath();
      g.fillStyle=c;g.fill();g.strokeStyle=b;g.lineWidth=l;g.stroke();
    }
    function proj([x,y,z],cx,cy,r){
      const u=x*cos(yaw)+z*sin(yaw),v=z*cos(yaw)-x*sin(yaw);
      return [cx+u*r,cy-r*(y*cos(pitch)+v*sin(pitch)),v*cos(pitch)-y*sin(pitch)];
    }
    const mean=p=>F.scale(p.reduce(F.add),1/p.length);
    function edgeMark(p,t,c,size=12){
      dot(p,small?4:5,c,ink);
      label(p[0],p[1]-16,t,c,size,true,true);
    }
    function pairScene(st){
      const walk=st.page===1,idx=walk?st.step%4:0;
      const gap=walk?st.pull:st.open,ky=walk?.50:.636;
      const r=min(w/(2*(.90+.65*gap)),h*ky/1.35);
      const cy=h*ky*.54,x=w/2;
      const vertices=L.pair(walk?1.04:st.tilt,0,walk?0:st.twist,gap);
      const sides=vertices.map(pts=>pts.map(p=>proj(p,x,cy,r)));
      const letters=walk?['A','B','C',join[idx]]:['A','B','C','D'];
      for(let i=0;i<4;i++)line(sides[0][i],sides[1][i],gold+'85',1.2,[3,5]);
      for(const [i,v] of sides.entries()){
        for(let a=0;a<4;a++)line(v[a],v[4],colors[i]+'dc',small?1.4:2.1);
        if(!i||gap>.001||(!walk&&st.twist)){
          for(let k=0;k<4;k++)polygon(v.slice(0,4).filter((_,j)=>j!==k),gold+'18',gold+'d9',small?1.3:2);
          if(walk)polygon(v.slice(0,3),gold+'57',gold,1.7);
        }
      }
      for(const [i,v] of sides.entries()){
        if(!i||gap>.18||(!walk&&abs(st.twist)>.55))for(let j=0;j<4;j++)edgeMark(v[j],letters[j],gold,small?10:13);
        edgeMark(v[4],tips[idx][i],colors[i],small?11:14);
      }
      if(walk){
        label(w*.21,h*.065,'Cell '+(idx+1),coral,small?12:15,true);
        label(w*.79,h*.065,'Cell '+((idx+1)%4+1),mint,small?12:15,true);
      }
    }
    function slice(st,cx,cy,span,alt,big){
      const r=span*.62;
      const p=L.pair(st.tilt).map(pts=>L.slice(pts,alt));
      const faces=[];
      for(const [i,part] of p.entries()){
        if(part.entire&&i===1)continue;
        for(const {p:points,shared} of part.polys){
          if(!part.entire&&shared&&i===1)continue;
          const poly=points.map(q=>proj(q,cx,cy,r)),c=mean(poly);
          poly.sort((a,b)=>atan2(a[1]-c[1],a[0]-c[0])-atan2(b[1]-c[1],b[0]-c[0]));
          faces.push({poly,c,col:shared?gold:colors[i],shared});
        }
        if(part.vertices.length===1)dot(proj(part.vertices[0].point,cx,cy,r),3,colors[i]);
      }
      faces.sort((a,b)=>a.c[2]-b.c[2]);
      for(const f of faces){
        const fill=f.col+(f.shared?'88':f.c[2]>0?'62':'37');
        polygon(f.poly,fill,f.col+'cb',big?1.85:1.1);
      }
      if(big&&p[0].shared.length>=3&&!p[0].entire){
        const q=faces.find(t=>t.shared);if(q)polygon(q.poly,gold+'60',gold,2.5);
      }
      if(big&&!faces.length&&!p.some(a=>a.vertices.length))label(cx,cy,'Beyond both tips',grey);
    }
    function cuts(st){
      const ds=w*.192,r=min(ds*.95,h*.26),b=h*.65;
      if(st.cut)slice(st,w/2,h*.34,min(w*.93,h*.82),st.height,true);
      else pairScene(st);
      line([15,b],[w-15,b],'#628a9473');
      label(w/2,b,st.gallery?'Joined · five tilts':'Joined · five heights',ivory,small?11:13,true);
      const cap=max(.354*abs(sin(st.tilt)),L.height*abs(cos(st.tilt)));
      for(let i=0;i<5;i++){
        const x=w/2+ds*(i-2),y=h*.805;
        const level=st.gallery?st.height:(i-2)*.345*cap;
        const a=st.gallery?(i-2)*PI/5:st.tilt;
        const active=st.gallery?abs(a-st.tilt)<.012:st.cut&&abs(st.height-level)<.004;
        box(x-ds*.47,b+16,ds*.94,h-b-22,active?'#285360':'#07212d99',active?mint:'#62859255');
        slice({tilt:a},x,y,r,level,false);
        label(x,h-19,st.gallery?Math.round(a*180/PI)+'°':level.toFixed(2),active?mint:grey,small?10:12,false,true);
        target(x,h*.83,ds*.5,h*.15,st.gallery?'tilt':'height',st.gallery?a:level);
      }
    }
    function square(st){
      pairScene(st);
      const i=st.step%4,dx=min(.28*w,163),dy=h*.119,cy=h*.743;
      const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>at(w/2+a*dx,cy+b*dy));
      for(let j=0;j<4;j++){
        const p=q[j],b=q[(j+1)%4],c=mean([p,b]),color=j===i?gold:grey;
        const u=F.unit(F.sub(b,p)),d=[u[1],-u[0]];
        line(p,b,color,j===i?3:1.6);
        const end=F.add(c,F.scale(u,10));
        polygon([end,F.add(c,F.scale(d,4)),F.add(c,F.scale(d,-4))],color,color);
        const z=F.add(c,F.scale(d,small?15:19));
        label(...z,'ABC'+join[j],color,small?10:13,true,true);
      }
      for(const [j,p] of q.entries()){
        const c=j===i?coral:j===(i+1)%4?mint:grey;
        box(p[0]-34,p[1]-20,68,40,ink,c);
        label(p[0],p[1]-8,'Cell '+(j+1),c,11);label(p[0],p[1]+8,cells[j],ivory,12,false,true);
        target(...p,36,22,'cell',j);
      }
      label(w/2,cy,'A B C',gold,small?13:17,true,true);
    }
    function hodge(st){
      const p=st.decomp,cols=[ivory,blue,mint],data=[p.all,p.exact,p.coexact],deg=x=>Math.round(10*x*180/PI)/10+'°';
      if(st.all){
        for(let j=0;j<3;j++){
          const cy=(j+.5)*h/3;
          label(w/2,cy-h*.12,['All 80 crossings','Exact part','Coexact part'][j],cols[j],13);
          for(let k=0;k<80;k++){
            const x=w*.06+(k+.5)*w*.88/80,dy=-data[j][k]*h*.048;
            line([x,cy],[x,cy+dy],cols[j],max(1,w*.007));
          }
          line([w*.06,cy],[w*.94,cy],grey+'80');
          label(w/2,cy+h*.10,'Norm   '+L.mag(data[j]).toFixed(3),cols[j],12,false,true);
        }
        return;
      }
      for(let j=0;j<3;j++){
        const cy=h*(.198+.32*j),c=cols[j],dx=w*.225;
        label(w*.50,cy-h*.137,['Four crossings','Exact  ·  clock settings','Coexact  ·  circulation'][j],c,small?12:15);
        for(const [i,s] of L.path.entries()){
          const x=w*.164+dx*i,val=L.value(data[j],s.id,s.k);
          const d=-val*h*.038;
          box(x-dx*.456,cy-h*.095,dx*.912,h*.194,'#082331a8','#49667477');
          line([x-dx*.34,cy],[x+dx*.34,cy],grey+'5f');
          if(abs(d)>.01)line([x,cy],[x,cy+d],c,small?4:6);
          label(x,cy-h*.066,(i+1)+' → '+((i+1)%4+1),grey,small?10:12);
          label(x,cy+h*.066,deg(val),c,small?11:14,false,true);
        }
        label(w/2,cy+h*.138,'Loop   '+deg(L.around(data[j])),c,small?11:13,false,true);
      }
    }
    function dial(x,y,r,p,k,c,ghost){
      const vec=q=>[x+q[2*k]*r*.84,y-q[2*k+1]*r*.84*(k?-1:1)];
      dot([x,y],r,'#08212f','#6a96a5',1.2);
      for(let j=0;j<12;j++){
        const a=j*T/12,u=cos(a)*r,v=sin(a)*r;
        line([x+u*.84,y+v*.84],[x+u,y+v],grey+'9a');
      }
      if(ghost)line([x,y],vec(ghost),ivory,1.8,[2,3]);
      line([x,y],vec(p),c,r>30?3:2);dot(vec(p),min(4,r*.11),c);
      dot([x,y],2,ivory);
    }
    function spin(st){
      if(st.allSpins){
        const cols=w>540?8:4,dx=w*.96/cols,dy=h*.93/(32/cols);
        L.ids.forEach((id,i)=>{
          const x=w*.5+(i%cols-(cols-1)/2)*dx,y=h*.50+(Math.floor(i/cols)+.5-16/cols)*dy;
          box(x-.47*dx,y-.465*dy,.94*dx,.93*dy,ink,st.selected===id?gold:i<4?grey:'#315360');
          label(x,y-dy*.292,String(i+1),st.selected===id?gold:grey,small?10:12);
          for(let k=0;k<2;k++)dial(x+(2*k-1)*dx*.216,y+dy*.118,min(dx*.19,dy*.273),st.psi[id],k,colors[k]);
          target(x,y,dx/2,dy/2,'selected',id);
        });
        return;
      }
      const dx=w*.19,r=min(dx*.405,h*.147);
      for(let j=0;j<5;j++){
        const x=w/2+(j-2)*dx,col=j===st.travel?gold:grey;
        if(j>st.travel&&st.touring)g.globalAlpha=.3;
        if(j===st.travel)box(x-dx*.48,h*.055,dx*.96,.89*h,'#ffbd5710','#f8bb568a');
        label(x,h*.116,j===4?'Return':'Cell '+(j+1),col,small?11:14);
        for(const k of [0,1]){
          const cy=h*(k?.735:.344),c=k?mint:coral,p=st.clocks[j];
          dial(x,cy,r,p,k,c,j===4?st.clocks[0]:null);
          const m=hypot(p[k*2],p[k*2+1]),a=atan2((k?-1:1)*p[k*2+1],p[k*2]);
          label(x,cy+r+16,m<1e-8?'zero':(a*180/PI).toFixed(1)+'°',c,small?10:13,false,true);
        }
        g.globalAlpha=1;
        target(x,h/2,dx*.5,h*.45,'travel',j);
      }
    }
    function grid(st){
      const res=st.res,selected=st.selected,cols=w>520?8:4,rows=32/cols,dx=w*.945/cols,dy=h*.64/rows;
      const nbr=L.edges.filter(e=>e.id===selected||e.to===selected).map(e=>e.id===selected?e.to:e.id);
      label(w*.275,h*.055,'Dirac error',coral,small?12:15);
      label(w*.715,h*.055,'Curvature error',mint,small?12:15);
      for(const [i,id] of L.ids.entries()){
        const b=res[id];
        const x=w*.5+(i%cols-(cols-1)/2)*dx,y=h*.10+(Math.floor(i/cols)+.5)*dy;
        const hot=selected===id;
        box(x-.46*dx,y-.445*dy,.92*dx,.89*dy,hot?'#3b4440':ink,hot?gold:nbr.includes(id)?'#e9dabc8c':'#315360');
        label(x,y-dy*.185,String(i+1),hot?gold:grey,small?10:13,false,true);
        for(let k=0;k<2;k++){
          const value=k?b.second:b.first;
          const px=x+(2*k-1)*dx*.17,py=y+dy*.16;
          dot([px,py],min(dx*.14,dy*.19)*Math.sqrt(min(1,value/(k?3:8)))+.8,colors[k]);
        }
        target(x,y,dx*.5,dy*.5,'selected',id);
      }
      const {f,q}=res[selected];
      label(w/2,h*.785,'Cell '+(L.ids.indexOf(selected)+1)+'   ·   three components',gold,small?11:13);
      [f,q].forEach((v,k)=>{
        const y=h*(.863+k*.083);
        label(.20*w,y,k?'Spinor pair':'Curvature',k?iris:mint,small?11:13);
        for(let j=0;j<3;j++)label((.43+.21*j)*w,y,(abs(v[j])<.005?0:v[j]).toFixed(2),k?iris:mint,small?11:14,false,true);
      });
    }
    function draw(st){
      if(!w||!h)return;
      hits=[];g.clearRect(0,0,w,h);
      [cuts,square,hodge,spin,grid][st.page](st);
    }
    home();return {resize,home,orbit,draw,hit};
  }
  return {create,join};
})();
