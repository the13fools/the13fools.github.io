// A replay of the fixed validation cohort. Each method saw the same 64 bases.
(() => {
 const methods={
   exp:['Matrix exponential','Rank edges by cosine similarity of rows of the exponential of the scaled signed adjacency matrix.'],
   signed2:['Signed two-step','Count shared edges and shared nonedges positively. Disagreement counts negatively. This is the off-diagonal entry of B².'],
   common:['Common neighbors','Rank edges by the number of neighbors their endpoints share. This score changes with vertex degree.'],
   eig32:['Top 32 eigenvectors','Embed each vertex by its row in the leading 32 eigenvectors of signed adjacency, normalize and compare by cosine.'],
   degree:['Degree sum','Try edges whose endpoints have the largest combined degree first.'],
   random:['Random edges','Use a fixed random order independent of the graph generator. Keep the same local search.'],
   no_updates:['No count updates','Use the exponential ranking and the local power steps. Omit all ten rounds of updates by neighbor count.'],
   direct:['Similarity only','For each exponential-ranked edge take the common neighbors with highest summed similarity to its endpoints. Skip the local power steps and count updates.']
 };
 let law='ordinary',arm='exp',limit=1024,seed=23000;
 const val=id=>document.getElementById(id);
 const byLaw=()=>results[law][arm];
 const reached=r=>r[0]>0&&r[0]<=limit;
 const state=r=>!reached(r)?0:(r[val('polish').checked?2:1]?2:1);
 const outcome=['No answer','Different clique','Exact recovery'];
 const choice=val('graphChoice');
 for(let i=23000;i<23064;i++)choice.add(new Option(i,i));
 function inspect(){
   const r=byLaw()[seed-23000],hit=state(r);
   const size=hit?r[val('polish').checked?4:3]:0;
   const caption=hit?'Verified on edge '+r[0]+'. Returned '+size+' vertices.':'No clique passed verification in the first '+limit.toLocaleString('en-US')+' edges.';
   val('caseResult').textContent=methods[arm][0]+' · '+outcome[hit]+'. '+caption;
   val('nextMiss').disabled=byLaw().every(row=>state(row)===2);
 }
 function draw(){
   const bars=val('bars');
   bars.replaceChildren();
   for(const [key,[name,note]] of Object.entries(methods)){
     const m=[0,0,0];
     for(const r of results[law][key])m[state(r)]++;
     const b=document.createElement('button');
     b.className='bar';b.setAttribute('aria-pressed',String(key===arm));
     b.setAttribute('aria-label',name+', '+m[2]+' exact, '+m[1]+' other cliques, '+m[0]+' abstentions');
     b.innerHTML='<span>'+name+'</span><span class="track"><i style="width:'+m[2]*100/64+'%"></i><i style="width:'+m[1]*100/64+'%"></i></span><b>'+m[2]+'/64</b>';
     b.onclick=()=>{arm=key;draw();bars.querySelector('[aria-pressed="true"]').focus({preventScroll:true})};
     bars.append(b);
     if(key!==arm)continue;
     val('armName').textContent=name;
     val('armNote').textContent=note;
     val('armStats').innerHTML=[2,1,0].map(i=>'<div class="rate"><span>'+outcome[i]+'</span><b>'+m[i]+'</b></div>').join('');
     val('armResult').textContent=val('polish').checked?'Repair can replace up to three conflicting members per pass. Every accepted change makes the clique larger.':'Showing the first verified clique after greedy extension, before local repair.';
   }
   inspect();
 }
 function controls(id,key,fn){
   const buttons=val(id).querySelectorAll('button');
   for(const button of buttons)button.onclick=()=>{for(const other of buttons)other.setAttribute('aria-pressed',String(other===button));fn(button.dataset[key]);draw()};
 }
 controls('searchLaw','plant',x=>law=x);
 controls('tries','limit',x=>limit=Number(x));
 choice.onchange=()=>{seed=Number(choice.value);inspect()};
 val('nextMiss').onclick=()=>{for(let j=1;j<=64;j++){const i=(seed-23000+j)%64;if(state(byLaw()[i])!==2){seed=i+23000;choice.value=String(seed);inspect();break}}};
 val('polish').onchange=draw;draw();
})();
