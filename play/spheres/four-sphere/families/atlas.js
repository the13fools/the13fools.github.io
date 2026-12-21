(()=>{
  const $=id=>document.getElementById(id);
  const all=selector=>[...document.querySelectorAll(selector)];
  const colors=['#00938a','#c46636','#4877ad','#8d5b91'];
  const names=['Y₁','Y₂','Y₃','Y₄'];
  const panels=all('.panels article').map(article=>{
    const canvas=article.querySelector('canvas');
    return {canvas,draw:makeDiagram(canvas),label:article.querySelector('.expression'),
      controls:article.querySelector('.input'),mark:article.querySelector('.mark')};
  });
  let page='',view='joined',factor=0,offset=0;
  let copies=[1,3],recipes=[[1,1,0,0],[0,0,2,0]];
  const titles={
    copies:['Join copies of one sphere','E is one exotic four-sphere. Use + or type a count, then try Topology.'],
    knots:['Which spheres go into the sum?','Use + and − to change the ingredients. Each color is one member of a second family.'],
    topology:['What if the topology really changes?','Compare S⁴ with the product of two ordinary spheres. Both spaces have dimension four.']
  };
  function inputs(){
    panels.forEach(({controls},i)=>{
      const side=i?'B':'A';
      if(page==='topology') {
        controls.onclick=null;
        controls.textContent=i?'H₂ = ℤ ⊕ ℤ':'H₂ = 0';
        return;
      }
      const button=(k,sign,name)=>`<button data-key="${k}" data-dir="${sign}" aria-label="${sign>0?'Add':'Remove'} ${name} ${sign>0?'on':'from'} ${side}">${sign>0?'+':'−'}</button>`;
      controls.innerHTML=page==='copies'
        ?`<div class="stepper">${button(0,-1,'one copy')}<label><input type="number" min="0" max="9999" step="1" inputmode="numeric" aria-label="Copies on ${side}"><span></span></label>${button(0,1,'one copy')}</div>`
        :names.map((name,k)=>`<div class="ingredient" style="--tone:${colors[k]}">${button(k,-1,name)}<span>${name}</span>${button(k,1,name)}</div>`).join('');
      const field=controls.querySelector('input');
      if(field){
        field.oninput=()=>{
          if(!field.validity.valid || !Number.isInteger(field.valueAsNumber))return;
          copies[i]=field.valueAsNumber;
          offset=0;
          update();
        };
        field.onfocus=()=>field.select();
        field.onkeydown=e=>{if(e.key==='Enter')field.blur()};
        field.onblur=()=>{field.value=copies[i]};
      }
      controls.onclick=e=>{
        if(!e.target.matches('button'))return;
        const {key,dir}=e.target.dataset;
        if(page==='copies') copies[i]+=Number(dir);
        else recipes[i][key]+=Number(dir);
        offset=0;
        update();
      };
    });
  }
  function showProof(){
    const [a,b]=[...copies].sort((x,y)=>x-y);
    const gap=b-a,values=Families.progression(a,b,offset);
    $('question').textContent=gap?`Could ${a} and ${b} give the same sphere?`:'Choose two different counts';
    $('assumption').textContent=gap?
      `Suppose a smooth match existed and preserved orientation. Adding ${gap} more ${gap===1?'copy':'copies'} to both sides would preserve that match. Every count below would then give the same smooth type.`:
      'The two recipes agree. Add a copy on just one side to try the argument.';
    $('chain').innerHTML=values.map(v=>`<b>${v}</b>`).join(' → ')+(gap?' → …':'');
    $('extend').textContent=`Add ${gap} again →`;
    $('extend').parentElement.hidden=!gap;
    $('restart').disabled=offset===0;
    $('deduction').textContent=gap?
      'Those are copy counts. The papers assign each count a value using a nonconstant polynomial. It cannot keep giving one value forever, so the proposed smooth match fails.':'';
    $('reverse').textContent=gap?
      `What if the match reverses orientation? Reverse the roles of both orientations too. Combining copies of these two matches gives an orientation-preserving match between ${a}² = ${a*a} and ${b}² = ${b*b} copies. These are different counts, which we just ruled out.`:'';
    $('reverse').parentElement.hidden=!gap;
  }
  function showLabels(){
    $('overlap').innerHTML=recipes.map((list,i)=>`<div class="qty"><span>${i?'B':'A'} uses</span>${list.map((count,k)=>
      `<b style="--tone:${colors[k]}" class="${count&&recipes[1-i][k]?'common':''}">${count?names[k]:'·'}</b>`).join('')}</div>`).join('');
  }
  function update(reset=false) {
    const topology=page==='topology',repeat=page==='copies';
    $('modes').hidden=topology;
    $('factors').hidden=!topology;
    all('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',view===btn.dataset.mode));
    all('[data-factor]').forEach(btn=>btn.setAttribute('aria-pressed',factor===+btn.dataset.factor));
    const anyJoin=repeat?copies.some(n=>n>1):recipes.some(r=>Families.expand(r).length>1);
    $('legend').textContent=topology?
      ['The two gold points together specify one point in the product.','The first sphere varies. The gold point on the second stays fixed.','The second sphere varies. The gold point on the first stays fixed.'][factor]:
      view==='round'?'Both sums have the same topological model. Drag to rotate.':
      view==='open'?(anyJoin?'Gold rims are the boundaries to glue in this lower-dimensional model. Drag to rotate.':'One piece needs no cuts. Add a second copy to see the rims.'):
      'Each # joins two pieces along a gold seam. Drag either diagram to rotate.';
    if(repeat && Math.max(...copies)>6 && view!=='round')
      $('legend').textContent='The number on the middle lobe tells you how many copies of E it represents.';
    panels.forEach(({controls,label,draw,canvas,mark},i)=>{
      mark.classList.remove('grouped');
      mark.textContent=topology&&i?'×':'';
      if(topology){
        label.textContent=i?'S² × S²':'S⁴';
        draw(i?colors.slice(0,2):['#518c98'],i?'product':'round',factor,reset);
        canvas.setAttribute('aria-label',i?'Two independent sphere factors':'Symbol for the four-sphere');
        return;
      }
      const grouped=repeat&&copies[i]>6;
      const list=repeat?Array(grouped?3:copies[i]).fill(0):Families.expand(recipes[i]);
      mark.classList.toggle('grouped',grouped);
      if(grouped && view!=='round')mark.textContent='×'+(copies[i]-2);
      const n=list.length;
      if(repeat){
        const field=controls.querySelector('input');
        if(document.activeElement!==field)field.value=copies[i];
        controls.querySelector('label span').textContent=copies[i]===1?'copy':'copies';
      }else{
        controls.querySelectorAll('.ingredient').forEach((item,k)=>{
          const v=recipes[i][k];
          item.classList.toggle('active',v>0);
          item.querySelector('span').textContent=names[k]+(v>1?'·'+v:'');
        });
      }
      controls.querySelectorAll('button').forEach(btn=>{
        const value=repeat?copies[i]:recipes[i][btn.dataset.key];
        const full=repeat?copies[i]>=9999:n>=6;
        btn.disabled=+btn.dataset.dir<0?value===0:full;
      });
      const sum=list.map(k=>repeat?'E':names[k]).join(' # ');
      label.textContent=grouped?`E # (${copies[i]-2} copies) # E`:n?sum:'Standard S⁴';
      label.style.fontSize=n>=5?'clamp(15px,2.3vw,24px)':'';
      canvas.setAttribute('aria-label',label.textContent+' · '+(view==='round'?'topological sphere':view==='open'?'cut pieces':'connected sum'));
      draw(n?list.map(k=>colors[k]):['#518c98'],view,0,reset);
    });
    const verdict=topology?'different':repeat?(copies[0]===copies[1]?'same':'different'):Families.compare(...recipes);
    $('continuous').textContent=topology?'Different spaces':'Both are S⁴';
    $('smooth').textContent={same:'Same',different:'Different',shared:'Test inconclusive'}[verdict];
    $('smooth').className=verdict==='different'?'different':'';
    let why;
    if(topology){
      why='A homeomorphism would preserve the number of independent ordinary 2-dimensional homology classes. Here the counts are 0 and 2.';
    }else if(verdict==='same'){
      why='The two constructions agree. '+(repeat&&copies[0]===0?'Zero copies means the standard sphere.':'Change one side to test a different pair.');
    }else if(repeat){
      const [a,b]=copies;

      why=a*b===0?'Zero copies gives the standard sphere. Every positive number of copies gives an exotic smooth structure.':
        `Each side is one four-sphere. The different copy counts rule out a smooth match in both directions, called a diffeomorphism.`;
    }else if(verdict==='shared'){
      why='The lists share '+names.filter((_,k)=>recipes[0][k]&&recipes[1][k]).join(', ')+'. This theorem alone cannot decide whether the two sums are diffeomorphic.';
    }else{
      why='The lists have no ingredient in common. The disjoint-support theorem rules out a diffeomorphism, even if we forget orientation.';
    }
    $('reason').textContent=why;
    if(repeat)showProof();
    if(page==='knots')showLabels();
  }
  function loadPage(){
    const hash=location.hash.slice(1);
    if(hash==='references'&&page)return;
    page=Object.hasOwn(titles,hash)?hash:'copies';
    [ $('prompt').textContent,$('instruction').textContent ]=titles[page];
    all('.tabs a').forEach(a=>{
      if(a.hash==='#'+page)a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    all('.lesson').forEach(item=>item.hidden=item.dataset.page!==page);
    view='joined';factor=0;
    inputs(); update(true);
  }
  all('[data-mode]').forEach(b=>b.onclick=()=>{view=b.dataset.mode;update(true)});
  all('[data-factor]').forEach(b=>b.onclick=()=>{factor=+b.dataset.factor;update(true)});
  $('reset').onclick=()=>{view='joined';factor=0;update(true)};
  $('extend').onclick=()=>{offset++;showProof()};
  $('restart').onclick=()=>{offset=0;showProof()};
  function jump(){
    update(true);
    $('viewer').scrollIntoView({block:'nearest'});
  }
  $('standard').onclick=()=>{copies=[0,1];offset=0;view='joined';jump()};
  $('disjoint').onclick=()=>{recipes=[[1,1,0,0],[0,0,2,0]];view='joined';jump()};
  $('shared').onclick=()=>{recipes=[[1,1,0,0],[1,0,1,0]];view='joined';jump()};
  document.querySelector('.lesson a[href="#copies"]').onclick=()=>document.querySelector('.tabs').scrollIntoView();
  window.addEventListener('hashchange',loadPage);
  loadPage();
})();
