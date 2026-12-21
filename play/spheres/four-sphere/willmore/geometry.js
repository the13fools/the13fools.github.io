// Curves of revolution in R^(n+1). H is the trace, not the average.
const Bending=(()=>{
  const {sin,cos,PI,hypot,abs,log}=Math;
  const area=[2,2*PI,4*PI,2*PI**2,8*PI**2/3];
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  function profile(t,n,a,b){
    const s=sin(t),c=cos(t),u=1-b*s**6;
    const x=a*c, r=s*u, dx=-a*s,dr=c*(1-7*b*s**6);
    const ddx=-a*c,ddr=-s*(1-7*b*s**6)-42*b*c*c*s**5;
    const speed=hypot(dx,dr);
    const meridian=(dx*ddr-dr*ddx)/speed**3;
    const parallel=a/(u*speed); // -dx/(r*speed), also valid at both poles
    return {x,r,speed,nx:dr/speed,nr:-dx/speed,H:meridian+(n-1)*parallel};
  }
  function round(n,p=n,R=1){return area[n]*n**p*R**(n-p)}
  function integral(n,a,b,N=384){
    let sum=0;
    for(let i=0;i<=N;i++){
      const {r,speed,H}=profile(i*PI/N,n,a,b);
      sum+=(i===0||i===N?1:i%2?4:2)*abs(H)**n*speed*r**(n-1);
    }
    return sum*area[n-1]*PI/(3*N);
  }
  // Projected descent on log energy, with a decreasing step until accepted.
  // This is restricted optimization in two parameters, not a general Willmore flow.
  function step(n,a,b){
    const h=1e-5,f=(x,y)=>log(integral(n,x,y)),start=f(a,b);
    const da=(f(a+h,b)-f(a-h,b))/(2*h),db=(f(a,b+h)-f(a,b-h))/(2*h);
    const g=hypot(da,db);
    if(g<1e-7)return null;
    let rate=Math.min(.18,.047/g);
    for(let i=0;i<26;i++,rate*=.5){
      const x=clamp(a-rate*da,.65,1.6),y=clamp(b-rate*db,0,.68);
      if(f(x,y)<start-1e-12)return {a:x,b:y};
    }
    return null;
  }
  // Intersection of a tetrahedron with a linear level set. Order the
  // crossing edges cyclically so that quadrilaterals split without a bow tie.
  function slice(T,dist,point,emit){
    const pos=[],neg=[];
    for(let i=0;i<T.length;i+=4){
      pos.length=neg.length=0;
      for(let j=i;j<i+4;j++)(dist[T[j]]>0?pos:neg).push(T[j]);
      if(!pos.length||!neg.length)continue;
      function cross(a,b){return point(a,b,dist[a]/(dist[a]-dist[b]))}
      if(pos.length===2){
        const [a,b]=pos,[c,d]=neg;
        emit([cross(a,c),cross(a,d),cross(b,d),cross(b,c)],i/4);
      }else{
        const [one,three]=pos.length===1?[pos,neg]:[neg,pos];
        emit(three.map(k=>cross(one[0],k)),i/4);
      }
    }
  }
  return {profile,round,integral,step,slice};
})();
if(typeof module!=='undefined')module.exports=Bending;
