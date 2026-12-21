// Keep each topic reachable by its old fragment, including #knots,
// and provide a lightweight scroll-hide fallback for browsers without CSS scroll-state queries.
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

  // Progressive-enhancement fallback for sticky header auto-hide on scroll-down
  if (!window.CSS || !CSS.supports('container-type', 'scroll-state')) {
    const bar = document.querySelector('.site-header');
    let lastY = window.scrollY;
    window.addEventListener('scroll', () => {
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const y = Math.max(0, Math.min(window.scrollY, maxY));
      if (Math.abs(y - lastY) < 4) return;
      bar?.classList.toggle('is-hidden', y > lastY && y > (bar?.offsetHeight || 60));
      lastY = y;
    }, { passive: true });
  }
})();
