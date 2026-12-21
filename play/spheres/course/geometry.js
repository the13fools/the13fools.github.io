(()=>{
 const frame=document.getElementById('geometryFrame');
 let observer;
 function connect(){
  const doc=frame.contentDocument;
  const tabs=doc?.querySelector('.tabs');
  if(!tabs)return;
  const link=document.getElementById('openGeometry');
  function sync(){
   const scene=tabs.querySelector('[aria-current]')?.hash;
   if(scene)link.hash=scene;
   frame.style.height=Math.ceil(doc.body.getBoundingClientRect().height+4)+'px';
  }
  observer?.disconnect();
  observer=new ResizeObserver(sync);
  observer.observe(doc.body);
  frame.contentWindow.addEventListener('hashchange',sync);
  sync();
 }
 frame.addEventListener('load',connect);
 // A cached frame can finish loading before this deferred script executes.
 if(frame.contentDocument?.readyState==='complete')connect();
})();
