// Cut a line segment of a PL map (u,v) on a filling. Adapted from
// Alder's slicer. Use a local coordinate x that decreases from 0 to -0.13
// in the requested direction. The other coordinate vanishes on the line.
(function(){
  'use strict';
  function create(D){
  const STEP=.13, V=D.labels.length;
  const singular=new Set((Array.isArray(D.critical)?D.critical:[]).map(([a,b])=>Math.min(a,b)*V+Math.max(a,b)));
  const packed=Array.isArray(D.packed)?D.packed.map(p=>atob(p)).join(''):atob(D.packed);
  const cells=new Uint16Array(packed.length/2);
  for(let i=0;i<cells.length;i++)cells[i]=packed.charCodeAt(i*2)+256*packed.charCodeAt(i*2+1);
  const XYZ=[0,1,2].map(k=>Float64Array.from(D.z,q=>q[k]/1e4));
  const [ZX,ZY,ZZ]=XYZ;
  const dots=D.dots, find=(x,y)=>dots.findIndex(p=>p[0]===x&&p[1]===y);
  const neighbors=dots.map(([x,y])=>[[1,0],[0,1],[-1,0],[0,-1]].map(([i,j])=>find(x+i,y+j)));
  function route(from,to,line,summaryOnly=false){
    const A=dots[from],B=dots[to];
    let axis,dir,X0,Y0,uv;
    if(line){
      // Move the requested segment onto the slicer's horizontal axis.
      const [[u,v],[x,y]]=line,dx=x-u,dy=y-v,l2=dx*dx+dy*dy;
      if(!(l2>0))throw RangeError('Select distinct endpoints');
      X0=Float64Array.from(D.xy,([a,b])=>-STEP*((a/1e8-u)*dx+(b/1e8-v)*dy)/l2);
      Y0=Float64Array.from(D.xy,([a,b])=>((b/1e8-v)*dx-(a/1e8-u)*dy)/Math.sqrt(l2));
      uv=t=>[u-t/STEP*dx,v-t/STEP*dy];
    }else{
      axis=A[0]===B[0]?1:0;dir=B[axis]-A[axis];
      X0=Float64Array.from(D.xy,p=>(13000000*A[axis]-p[axis])*dir/1e8);
      Y0=Float64Array.from(D.xy,p=>(p[1-axis]-13000000*A[1-axis])/1e8);
      uv=px=>A.slice(0,2).map((v,i)=>v*STEP-(i===axis?px*dir:0));
    }
    const cellIds=[],low=[],high=[],crossings=new Map();
    for(let base=0;base<cells.length;base+=5){
      let lo=Infinity,hi=-Infinity;
      for(let j=1;j<5;j++)for(let k=0;k<j;k++){
        const a=cells[base+k],b=cells[base+j];
        if(Y0[a]*Y0[b]>0 || Y0[a]===Y0[b])continue;
        const x=(X0[a]*Y0[b]-X0[b]*Y0[a])/(Y0[b]-Y0[a]);
        lo=Math.min(lo,x);hi=Math.max(hi,x);
        if(x>-STEP&&x<0)crossings.set(a*V+b,x);
      }
      if(lo<0&&hi>-STEP){cellIds.push(base/5);low.push(lo);high.push(hi)}
    }
    const N=cellIds.length,C_SORT=new Uint16Array(N*5);
    const CELL_LO=Float64Array.from(low),CELL_HI=Float64Array.from(high);
    const ADJ_SORT=new Int32Array(N*5).fill(-1),facets=new Map();
    for(let i=0;i<N;i++){
      const base=5*cellIds[i];
      for(let j=0;j<5;j++){
        const slot=5*i+j;
        C_SORT[slot]=cells[base+j];
        // Four digits in base V can exceed the exact integer range on
        // a refined mesh. Use a tuple key in that case.
        let key=0;
        if(V>9741){
          key='';
          for(let k=0;k<5;k++)if(k!==j)key+=','+cells[base+k];
        }else for(let k=0;k<5;k++)if(k!==j)key=key*V+cells[base+k];
        const other=facets.get(key);
        if(other===undefined)facets.set(key,slot);
        else{ADJ_SORT[slot]=(other/5)|0;ADJ_SORT[other]=i;facets.delete(key)}
      }
    }
    const ordered=[...crossings].sort((p,q)=>q[1]-p[1]),edges=ordered.map(p=>p[1]);
    const eps=Math.min(1e-10,...edges.slice(1).map((x,i)=>(edges[i]-x)/8));
    function safePx(x){
      if(x===0||x===-STEP)return x;
      for(const xc of edges)if(Math.abs(x-xc)<eps)return xc+(x>xc?eps:-eps);
      return x;
    }

    // For a projected edge crossing, the local change of Euler characteristic
    // is the signed count of entering/leaving triangles, tetrahedra and
    // 4-simplices. Each contributes a vertex, edge or face in the fiber.
    const patches=[];
    function changes(){
      const stars=new Map(ordered.map(([key])=>[key,[]]));
      for(let i=0;i<N;i++)for(let j=0;j<5;j++)for(let k=j+1;k<5;k++){
        stars.get(C_SORT[5*i+j]*V+C_SORT[5*i+k])?.push(i);
      }
      const list=[];
      for(let t=0;t<ordered.length;t++){
        const [key,xc]=ordered[t], a=Math.floor(key/V), b=key%V;
        const tri=new Set(),tet=new Set(),star=stars.get(key);
        let delta=0;
        for(const id of star){
          const other=[],sign=[];
          for(let j=0;j<5;j++){
            const v=C_SORT[5*id+j];
            if(v===a||v===b)continue;
            const s=Math.sign(xc-X0[v]+(X0[b]-X0[a])*Y0[v]/(Y0[b]-Y0[a]));
            if(!tri.has(v)){tri.add(v);delta+=s}
            for(let k=0;k<other.length;k++)if(sign[k]===s){
              const pair=other[k]*V+v;
              if(!tet.has(pair)){tet.add(pair);delta-=s}
            }
            other.push(v);sign.push(s);
          }
          if(sign[0]===sign[1]&&sign[1]===sign[2])delta+=sign[0];
        }
        // A regular crossing replaces the part of the fiber carried by
        // one side of the edge link with the part on its other side.
        if(!delta&&!(summaryOnly&&singular.has(key))){
          patches.push({a,b,star,xc});
          continue;
        }
        const w=Y0[a]/(Y0[a]-Y0[b]);
        if(summaryOnly){
          list.push({xc,delta,index:list.length+1,edge:[D.labels[a],D.labels[b]],cells:new Set(star),
            xyz:XYZ.map(q=>q[a]*(1-w)+q[b]*w)});
          continue;
        }
        const before=sliceAt(((edges[t-1]??0)+xc)/2);
        const after=sliceAt(((edges[t+1]??-STEP)+xc)/2);
        const m=after.comps.length-before.comps.length;
        const kind=m>0?(before.comps.some(c=>c.faces.some(f=>star.includes(before.activeCells[f])))?'sphere_pinch':'sphere_birth'):
          m<0?(after.comps.some(c=>c.faces.some(f=>star.includes(after.activeCells[f])))?'sphere_merge':'sphere_death'):
          delta<0?'handle_up':'handle_down';
        const compact=c=>c.comps.map(({g,V,E,F,chi})=>({g,V,E,F,chi}));
        const records=cut=>cut.comps.map((c,k)=>({g:c.g,ids:k?c.faces.map(f=>cut.activeCells[f]):[]}));
        const hit=cut=>!!cut.comps[0]?.faces.some(f=>star.includes(cut.activeCells[f]));
        list.push({left:records(before),right:records(after),leftHit:hit(before),rightHit:hit(after),xc,delta,index:list.length+1,kind,before:compact(before),after:compact(after),
          edge:[D.labels[a],D.labels[b]],cells:new Set(star),xyz:XYZ.map(q=>q[a]*(1-w)+q[b]*w)});
      }
      return list;
    }
    function link({a,b,star,xc}){
      const old=new Set(), fresh=new Set(),triangles=[];
      for(const id of star){
        const tri=[];
        for(let j=0;j<5;j++){
          const v=C_SORT[5*id+j];
          if(v===a||v===b)continue;
          const s=xc-X0[v]+(X0[b]-X0[a])*Y0[v]/(Y0[b]-Y0[a]);
          (s<0?old:fresh).add(v);
          tri.push(v);
        }
        triangles.push(tri);
      }
      return {a,b,old,fresh,triangles};
    }
    // Precompute all 10 triangle combinations of 5 sorted vertices (with 5-bit mask and indices)
    const TRI10 = [];
    for (let a = 0; a < 5; a++) {
      for (let b = a + 1; b < 5; b++) {
        for (let c = b + 1; c < 5; c++) {
          TRI10.push({ a, b, c, mask: (1 << a) | (1 << b) | (1 << c) });
        }
      }
    }
    // For each facet k (opposite vertex k in 0..4), which of the 10 triangles lie in facet k?
    const FACET_TRIS = [0, 1, 2, 3, 4].map((k) => {
      const bit = 1 << k;
      const list = [];
      for (let t = 0; t < 10; t++) {
        if ((TRI10[t].mask & bit) === 0) list.push(t);
      }
      return list;
    });


    // Live exact 4-simplex slicer at (px, 0)
    const X_SHIFT = new Float64Array(V);
    function sliceAt(rawPx) {
      const px = safePx(rawPx);
      for (let i = 0; i < V; i++) X_SHIFT[i] = X0[i] - px;

      // Map canonical triangle key -> slice vertex index
      const triVertMap = new Map();
      const vx = [];
      const vy = [];
      const vz = [];

      function getSliceVertex(va, vb, vc) {
        const key = (va * V + vb) * V + vc;
        const got = triVertMap.get(key);
        if (got !== undefined) return got;
        const xa = X_SHIFT[va];
        const ya = Y0[va];
        const xb = X_SHIFT[vb];
        const yb = Y0[vb];
        const xc = X_SHIFT[vc];
        const yc = Y0[vc];
        const det = xa * (yb - yc) + xb * (yc - ya) + xc * (ya - yb);
        const inv = 1 / det;
        const la = (xb * yc - xc * yb) * inv;
        const lb = (xc * ya - xa * yc) * inv;
        const lc = (xa * yb - xb * ya) * inv;
        const idx = vx.length;
        vx.push(la * ZX[va] + lb * ZX[vb] + lc * ZX[vc]);
        vy.push(la * ZY[va] + lb * ZY[vb] + lc * ZY[vc]);
        vz.push(la * ZZ[va] + lb * ZZ[vb] + lc * ZZ[vc]);
        triVertMap.set(key, idx);
        return idx;
      }

      const activeCells = [];
      const cellToLocal = new Int32Array(N).fill(-1);
      const polyVerts = [];
      const hitMasks = [];

      for (let i = 0; i < N; i++) {
        if (px <= CELL_LO[i] || px >= CELL_HI[i]) continue;
        const base = 5 * i;
        const locTris = [];
        const locMasks = [];
        let fullBit = 0;
        for (let t = 0; t < 10; t++) {
          const T = TRI10[t];
          const va = C_SORT[base + T.a];
          const vb = C_SORT[base + T.b];
          const vc = C_SORT[base + T.c];
          const xa = X_SHIFT[va];
          const ya = Y0[va];
          const xb = X_SHIFT[vb];
          const yb = Y0[vb];
          const xc = X_SHIFT[vc];
          const yc = Y0[vc];
          const c1 = xa * yb - ya * xb;
          const c2 = xb * yc - yb * xc;
          const c3 = xc * ya - yc * xa;
          if ((c1 > 0 && c2 > 0 && c3 > 0) || (c1 < 0 && c2 < 0 && c3 < 0)) {
            locTris.push(getSliceVertex(va, vb, vc));
            locMasks.push(T.mask);
            fullBit |= 1 << t;
          }
        }
        const m = locTris.length;
        if (m < 3) continue;

        // Order polygon vertices cyclically around perimeter:
        // Two 3-subsets of a 5-set share a facet tetrahedron iff (m_p | m_q) !== 31!
        let ordered;
        if (m === 3) {
          ordered = locTris;
        } else if (m === 4) {
          const m0 = locMasks[0];
          let n1 = -1;
          let opp = -1;
          let n2 = -1;
          for (let q = 1; q < 4; q++) {
            if ((m0 | locMasks[q]) === 31) opp = q;
            else if (n1 < 0) n1 = q;
            else n2 = q;
          }
          ordered = [locTris[0], locTris[n1], locTris[opp], locTris[n2]];
        } else {
          ordered = [locTris[0]];
          let prev = -1;
          let cur = 0;
          for (let step = 1; step < m; step++) {
            let nxt = -1;
            for (let q = 0; q < m; q++) {
              if (q !== cur && q !== prev && (locMasks[cur] | locMasks[q]) !== 31) {
                nxt = q;
                break;
              }
            }
            if (nxt < 0) break;
            ordered.push(locTris[nxt]);
            prev = cur;
            cur = nxt;
          }
        }

        const li = activeCells.length;
        activeCells.push(i);
        cellToLocal[i] = li;
        polyVerts.push(ordered);
        hitMasks.push(fullBit);
      }

      // Build slice adjacency across facet tetrahedra
      const F = activeCells.length;
      const adj = Array.from({ length: F }, () => []);
      for (let li = 0; li < F; li++) {
        const cid = activeCells[li];
        const bits = hitMasks[li];
        for (let k = 0; k < 5; k++) {
          const ft = FACET_TRIS[k];
          let hits = 0;
          for (let j = 0; j < 4; j++) if (bits & (1 << ft[j])) hits++;
          if (hits > 0) {
            const nbCell = ADJ_SORT[5 * cid + k];
            if(nbCell<0)throw Error('A polygon meets an unpaired facet');
            if (nbCell >= 0) {
              const nbLoc = cellToLocal[nbCell];
              if(nbLoc<0)throw Error('Missing neighboring polygon');
              adj[li].push(nbLoc);
            }
          }
        }
      }

      // Connected components + exact V, E, F, chi, genus
      const compOf = new Int32Array(F).fill(-1);
      const comps = [];
      let cidComp = 0;
      for (let s = 0; s < F; s++) {
        if (compOf[s] >= 0) continue;
        const q = [s];
        compOf[s] = cidComp;
        const vset = new Set();
        let e2 = 0;
        for (let qi = 0; qi < q.length; qi++) {
          const u = q[qi];
          const pv = polyVerts[u];
          for (let j = 0; j < pv.length; j++) vset.add(pv[j]);
          const nbs = adj[u];
          e2 += nbs.length;
          for (let j = 0; j < nbs.length; j++) {
            const w = nbs[j];
            if (compOf[w] < 0) {
              compOf[w] = cidComp;
              q.push(w);
            }
          }
        }
        const cV = vset.size;
        const cF = q.length;
        const cE = e2 >> 1;
        const chi = cV - cE + cF;
        const g = 1 - chi / 2;
        comps.push({ id: cidComp, g, chi, V: cV, E: cE, F: cF, faces: q });
        cidComp++;
      }


      comps.sort((a,b)=>b.F-a.F);
      const rank = new Int32Array(comps.length);
      comps.forEach((c,i)=>rank[c.id]=i);
      return {
        px, vx, vy, vz, polyVerts, comps, activeCells, triVertMap,
        polyRoleRank: Int32Array.from(compOf,c=>rank[c]),
        totalV: vx.length, totalE: comps.reduce((v,c)=>v+c.E,0),
        totalF:F, totalChi:comps.reduce((v,c)=>v+c.chi,0)
      };
    }

    const events=changes(), end=events.length+1;
    const knots=[0,...events.map(e=>e.xc),-STEP];
    function toX(t){
      if(t<=0)return 0;if(t>=end)return -STEP;
      const k=Math.min(end-1,Math.max(0,Math.floor(t)));
      return knots[k]+(knots[k+1]-knots[k])*(t-k);
    }
    function toTime(x){
      if(x>=0)return 0;if(x<=-STEP)return end;
      const k=Math.max(1,knots.findIndex(v=>v<=Math.max(-STEP,x)));
      return k-1+(x-knots[k-1])/(knots[k]-knots[k-1]);
    }
    return {from,to,A,B,axis,dir,uv,cellIds,edges,events,step:STEP,sliceAt,toX,toTime,end,knots,patches,link};
  }
  // A branch is one secondary component between its appearance and its
  // disappearance. Match sets of 4-cells, never component ranks or colors.
  function track(r){
    const {events,end}=r;
    const groups=c=>c.comps.map((p,k)=>({g:p.g,ids:k?p.faces.map(f=>c.activeCells[f]):[]}));
    function match(left,right){
      const pairs=[];
      for(let i=1;i<left.length;i++){
        const set=new Set(left[i].ids);
        for(let j=1;j<right.length;j++){
          const shared=right[j].ids.filter(id=>set.has(id));
          if(shared.length)pairs.push({i,j,shared});
        }
      }
      return pairs.sort((a,b)=>b.shared.length-a.shared.length);
    }
    const branches=[], intervals=[];
    function branch(p,k,live){
      const slot=[0,1,2,3].find(j=>!live.some(x=>x?.slot===j));
      if(slot===undefined)throw Error('Too many secondary components');
      const item={slot,start:k,end:end+1,source:null,target:null,genus:[{at:k,g:p.g}]};
      branches.push(item);p.item=item;live.push(item);
    }
    const start=groups(r.sliceAt(0)), finish=groups(r.sliceAt(-STEP));
    let last=start;
    const live=[];
    for(const p of start.slice(1))branch(p,-1,live);
    for(let k=0;k<end;k++){
      const e=events[k],next=e?e.left:finish;
      const marks=[];
      for(const {i,j,shared} of match(last,next)){
        if(!last[i].item || next[j].item)throw Error('Ambiguous component across interval');
        next[j].item=last[i].item;
        marks.push({cell:shared[0],item:next[j].item});
      }
      if(marks.length!==next.length-1||marks.length!==last.length-1)throw Error('No common cell across interval');
      intervals.push(marks);
      if(!e)break;
      const right=e.right, pairs=match(next,right), kept=new Set();
      for(const {i,j} of pairs)if(!right[j].item&&!kept.has(i)){
        const cur=right[j],prev=next[i];
        cur.item=prev.item;kept.add(i);
        if(prev.g!==cur.g)cur.item.genus.push({at:e.index,g:cur.g});
      }
      const touched=p=>p.ids.some(id=>e.cells.has(id));
      for(let i=1;i<next.length;i++)if(!kept.has(i)){
        const item=next[i].item;
        item.end=e.index;
        const target=pairs.find(p=>p.i===i);
        item.target=target?right[target.j].item:e.rightHit?'main':null;
      }
      const used=right.map(p=>p.item).filter(Boolean);
      for(let j=1;j<right.length;j++)if(!right[j].item){
        const cur=right[j];
        branch(cur,e.index,used);
        const source=pairs.find(p=>p.j===j);
        cur.item.source=source?next[source.i].item:e.leftHit?'main':null;
      }
      e.secondary=next.slice(1).some(touched)&&right.slice(1).some(touched)&&!e.leftHit&&!e.rightHit;
      last=right;
      delete e.left;delete e.right;
    }
    r.startGenus=start[0].g;
    r.branches=branches;
    r.identify=cut=>{
      // At an exact crossing safePx has already chosen a regular side.
      const marks=intervals[Math.min(Math.floor(r.toTime(cut.px)),intervals.length-1)];
      return cut.comps.map((p,i)=>i?marks.find(m=>p.faces.some(f=>cut.activeCells[f]===m.cell))?.item:null);
    };
    return r;
  }
  const dist=i=>dots[i][0]**2+dots[i][1]**2;
  function select(from,to){
    if(!neighbors[from]?.includes(to)||to<0)throw RangeError('Select adjacent dots');
    if(dist(from)<dist(to))return track(route(from,to));
    // Reverse the same film so the colors, geometry and event positions agree.
    const r=track(route(to,from)), {end}=r;
    const reverse={sphere_birth:'sphere_death',sphere_death:'sphere_birth',sphere_merge:'sphere_pinch',sphere_pinch:'sphere_merge',handle_up:'handle_down',handle_down:'handle_up'};
    const events=r.events.slice().reverse().map(e=>({...e,index:end-e.index,kind:reverse[e.kind],delta:-e.delta,
      xc:-STEP-e.xc,before:e.after,after:e.before,leftHit:e.rightHit,rightHit:e.leftHit}));
    const flip=x=>-STEP-x;
    const branches=r.branches.map(b=>({...b,start:end-b.end,end:end-b.start,source:b.target,target:b.source}));
    return {...r,from,to,A:r.B,B:r.A,dir:-r.dir,events,branches,original:r,
      uv:x=>r.uv(flip(x)),toTime:x=>end-r.toTime(flip(x)),toX:t=>flip(r.toX(end-t)),
      sliceAt:x=>r.sliceAt(flip(x)),
      edges:r.edges.slice().reverse().map(flip),knots:r.knots.slice().reverse().map(flip)};
  }
  const line=(a,b,summaryOnly=false)=>route(-1,-1,[a,b],summaryOnly);
  return {line,route:select,dots,neighbors,find};
  }
  window.createAtlas=create;
  if(window.ATLAS_DATA)window.Atlas=create(window.ATLAS_DATA);
})();
