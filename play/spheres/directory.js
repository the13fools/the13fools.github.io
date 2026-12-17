// Keep each topic reachable by its old fragment, including #knots.
(() => {
  const directory = document.getElementById('demos');
  const links = [...directory.querySelectorAll('.topics a')];
  const panels = links.map(link => document.getElementById(link.hash.slice(1)));

  function select(index) {
    panels.forEach((panel, i) => {
      if (i !== index) {
        panel.querySelectorAll('video').forEach(video => video.pause());
        const play = panel.querySelector('#play');
        if (play && play.textContent.includes('Pause')) play.click();
      }
      panel.hidden = i !== index;
      if (i === index) links[i].setAttribute('aria-current', 'location');
      else links[i].removeAttribute('aria-current');
    });
  }
  function route(initial) {
    const target = document.getElementById(location.hash.slice(1));
    const index = panels.findIndex(panel => panel.contains(target));
    if (index >= 0) {
      select(index);
      directory.scrollIntoView();
    } else if (initial || target === directory) {
      select(0);
      if (target === directory) directory.scrollIntoView();
    }
  }
  links.forEach((link, index) => {
    link.setAttribute('aria-controls', panels[index].id);
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      select(index);
      directory.scrollIntoView();
    });
  });
  window.addEventListener('hashchange', () => route(false));
  route(true);
  // A reload can restore a scroll offset from a shorter topic panel.
  window.addEventListener('pageshow', () => requestAnimationFrame(() => {
    if (location.hash === '#gallery') document.getElementById('gallery').scrollIntoView();
  }));
})();
