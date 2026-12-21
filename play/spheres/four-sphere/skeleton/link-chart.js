// A chart of the underlying space of the Borromean orbifold. Inputs are
// cube coordinates in [-.5,.5]. null is the single point at infinity.
function borromeanChart(p) {
 const a=p.map(v=>2*Math.abs(v)),s=a[0]+a[1]+a[2];
 let q;
 if(s<=1)q=a.slice();
 else if(s>=2){
   if(s>=3)return null;
   q=a.map((_,i)=>2*(1-a[(i+2)%3])/((3-s)*(3-s)));
 }else{
   // Each octant of a level set is a hexagon. In the image it is a
   // triangle with one extra vertex per side. Extend linearly from center.
   const t=s-1,m=s/3;
   const P=[],Q=[];
   for(const i of [0,2,1]){
     const j=(i+1)%3,k=(i+2)%3;
     const A=[0,0,0],B=[0,0,0],C=[0,0,0],D=[0,0,0];
     A[i]=1;A[j]=t; B[i]=1;B[k]=t;
     C[i]=s; D[i]=1-t;D[k]=2*t;
     P.push(A,B);Q.push(C,D);
   }
   const x=a[0]-m,y=a[1]-m;
   for(let l=0;l<6;l++){
     const r=(l+1)%6,X=P[l][0]-m,Y=P[l][1]-m,U=P[r][0]-m,V=P[r][1]-m;
     const det=X*V-Y*U,u=(x*V-y*U)/det,v=(X*y-Y*x)/det;
     if(u>=-1e-10&&v>=-1e-10){
       q=a.map((_,i)=>Math.max(0,m*(1-u-v)+u*Q[l][i]+v*Q[r][i]));
       break;
     }
   }
 }
 // Stretch each ray by a positive factor. In each coordinate plane this
 // sends |long|/2 + |short| = 1 to max(|long|/2, |short|) = 1.
 let weight=0,bump=0;
 for(let i=0;i<3;i++){
   const x=q[i]/2,y=q[(i+1)%3],w=x*y;
   if(w>0){weight+=w;bump+=w*Math.min(x,y)/Math.max(x,y)}
 }
 return q.map((x,i)=>Math.sign(p[i])*x*(weight?1+bump/weight:1));
}
