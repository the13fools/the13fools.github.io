// The two separation results in M-intro have different hypotheses.
// In particular a shared summand cannot simply be cancelled.
const Families = (()=>{
  const expand=counts=>counts.flatMap((n,i)=>Array(n).fill(i));
  function compare(a,b) {
    if(a.every((n,i)=>n===b[i]))return 'same';
    if(a.some((n,i)=>n>0 && b[i]>0))return 'shared';
    return 'different';
  }
  function progression(a,b,start=0) {
    const first=Math.min(a,b),gap=Math.abs(a-b);
    return gap?Array.from({length:4},(_,i)=>first+gap*(i+start)):[first];
  }
  return {expand,compare,progression};
})();
if(typeof module!=='undefined')module.exports=Families;
