(() => {
'use strict';
const standard=Array.from({length:6},(_,i)=>[0,1,2,3,4,5].filter(v=>v!==i));
// A chart is (simplex, winning vertex, four other vertices, local signs).
function atlas(cells){
  const neighbors=cells.map(()=>new Map()), faces=new Map(),key=(i,c)=>5*i+cells[i].indexOf(c);
  cells.forEach((cell,i)=>cell.forEach(v=>{
    const f=cell.filter(t=>t!==v).join(',');
    if(faces.has(f)){
      const [j,w]=faces.get(f);
      if(neighbors[j].has(w))throw Error('Nonmanifold face');
      neighbors[j].set(w,[i,v]);neighbors[i].set(v,[j,w]);
    }else faces.set(f,[i,v]);
  }));
  if(neighbors.some(m=>m.size!==5))throw Error('Unpaired face');
  function start(i=0,k=0){
    const c=cells[i][k];
    return {i,c,axes:cells[i].filter(t=>t!==c),sign:[1,1,1,1],id:key(i,c)};
  }
  function cross(room,d){
    const a=d>>1, axes=room.axes.slice(),sign=room.sign.slice(),v=axes[a];
    let {i,c}=room;
    if((d%2?1:-1)*sign[a]>0){axes[a]=c;c=v}
    else [i,axes[a]]=neighbors[i].get(v);
    sign[a]*=-1;
    return {i,c,axes,sign,id:key(i,c)};
  }
  return {start,cross,size:5*cells.length};
}
window.roomAtlas={atlas,standard};
})();
