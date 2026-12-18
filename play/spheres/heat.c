// zig cc -target wasm32-freestanding -O3 -Wl,--strip-all -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,--export=storage -Wl,--export=step heat.c -o heat.wasm
// Symmetric, positive definite A = I + tau (D - adjacency).
// CSR rows omit the diagonal, since the valence gives it for free.
enum { N=4098 };
static struct {
  double heat[N], residual, r[N], p[N], ap[N];
  int row[N+1], col[6*N];
} s;
void *storage(void){return &s;}
static double dot(int n, double *x, double *y){
  double a=0;
  for(int i=0;i<n;i++)a+=x[i]*y[i];
  return a;
}
static void apply(int n,double tau,double *p,double *out){
  for(int i=0;i<n;i++){
    double d=0;
    for(int j=s.row[i];j<s.row[i+1];j++) d+=p[i]-p[s.col[j]];
    out[i]=p[i]+tau*d;
  }
}
int step(int n,double tau){
  if(n<1||n>N||tau<=0)return -1;
  // Initial guess is the previous field. Preserve b for a true residual check.
  double b[N];
  apply(n,tau,s.heat,s.ap);
  for(int i=0;i<n;i++){
    b[i]=s.heat[i];
    s.p[i]=s.r[i]=b[i]-s.ap[i];
  }
  double bb=dot(n,b,b),rr=dot(n,s.r,s.r);
  int k=0;
  for(;k<256 && rr>1e-20*bb;k++){
    apply(n,tau,s.p,s.ap);
    double alpha=rr/dot(n,s.p,s.ap);
    for(int i=0;i<n;i++){
      s.heat[i]+=alpha*s.p[i];
      s.r[i]-=alpha*s.ap[i];
    }
    double next=dot(n,s.r,s.r);
    for(int i=0;i<n;i++) s.p[i]=s.r[i]+(next/rr)*s.p[i];
    rr=next;
  }
  apply(n,tau,s.heat,s.ap);
  for(int i=0;i<n;i++)s.r[i]=b[i]-s.ap[i];
  s.residual=bb?__builtin_sqrt(dot(n,s.r,s.r)/bb):0;
  return k;
}
