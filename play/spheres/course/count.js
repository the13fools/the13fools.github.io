(()=>{
 const t=document.getElementById('parameter'),plot=document.getElementById('roots');
 const buttons=[...document.querySelectorAll('#count button')];
 let cubic=false;
 function draw(){
  const a=t.value/10;
  document.getElementById('parameterOut').value=a.toFixed(1);
  const x=u=>250+123*u,y=u=>143-69*(u*u-a)*(cubic?u:1);
  const path=Array.from({length:401},(_,i)=>{const u=i/100-2;return x(u)+','+y(u)}).join(' ');
  let svg=`<path d="M0 143H500M250 0V295" stroke="#60919a" stroke-width="1.5"/><polyline points="${path}" stroke="#e7f2e8" stroke-width="4" fill="none"/>`;
  const r=Math.sqrt(Math.max(a,0));
  const roots=a>0?[-r,...(cubic?[0]:[]),r]:cubic||a===0?[0]:[];
  const signs=roots.map(u=>a===0?0:Math.sign(cubic?3*u*u-a:2*u));
  for(const [i,u] of roots.entries()){
   const sign=signs[i],c=sign===0?'white':sign>0?'#65ebcb':'#ffbf69';
   svg+=`<circle cx="${x(u)}" cy="143" r="9" stroke="#123240" stroke-width="2" fill="${c}"/><text x="${x(u)}" y="${sign<0?188:112}" fill="${c}">${sign>0?'+1':sign===0?'?':'−1'}</text>`;
  }
  plot.innerHTML=svg;
  document.getElementById('result').textContent=a===0?'At t = 0 the slope vanishes at the root. The simple sign rule breaks down here. Compare the two sides.':
    `${roots.length} simple ${roots.length===1?'root':'roots'} · signed count ${signs.reduce((s,v)=>s+v,0)}. ${cubic?'The ends have opposite signs.':'Both ends are positive.'}`;
 }
 buttons.forEach((b,i)=>b.onclick=()=>{cubic=i===1;buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
 t.oninput=draw;draw();
})();
