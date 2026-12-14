(() => {
  // Prototype lives two levels under repo root; built site serves public/ at /.
  const pub = location.pathname.includes('/prototypes/') ? '../../public/' : '/';
  const ICONS = {
    in: '<svg viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.6 6.8v4.6M4.6 4.6v.1M7.4 11.4V6.8m0 2.2c0-1.3.8-2.2 1.9-2.2s1.7.8 1.7 2v2.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    gh: '<svg viewBox="0 0 16 16"><path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cv: '<svg viewBox="0 0 16 16"><path d="M4 1.5h5.5L12.5 4.5v10h-8.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M6 8h4.5M6 10.5h4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    at: '<svg viewBox="0 0 16 16"><rect x="1.5" y="3" width="13" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="m2 4 6 5 6-5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  };
  const LINKS = [
    { key: 'l', label: 'LinkedIn', icon: 'in', href: 'https://www.linkedin.com/in/brandon-randle-link/' },
    { key: 'g', label: 'GitHub', icon: 'gh', href: 'https://github.com/cordialApple' },
    { key: 'r', label: 'Résumé', icon: 'cv', href: pub + 'resume/brandon-randle-resume.pdf' },
    { key: 'c', label: 'Contact', icon: 'at', href: 'mailto:brandon.randle1@lsu.edu' },
  ];

  const bar = document.createElement('div');
  bar.className = 'id-bar';
  bar.innerHTML = `
    <div class="id-plate">
      <span class="id-av"><img src="${pub}assets/headshot.png" alt="" onerror="this.remove()">BR</span>
      <span class="id-txt">
        <span class="id-name">Brandon Randle <i class="id-title">LSU</i> <span class="id-rate">Open · Summer 2027</span></span>
        <span class="id-sub">CS + Math @ LSU · Software Engineer / Data Scientist</span>
      </span>
    </div>
    <nav class="id-links">${LINKS.map(l =>
      `<a href="${l.href}" ${l.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''} aria-label="${l.label}" title="${l.label}">${ICONS[l.icon]}<span>${l.label}</span></a>`).join('')}</nav>`;
  document.body.prepend(bar);

  window.Identity = { LINKS, pub };

  if (window.top === window && location.pathname.startsWith('/play/')) {
    addEventListener('DOMContentLoaded', () => {
      const a = document.querySelector('.top a[href="index.html"]');
      if (a) { a.href = '/'; a.textContent = '‹ arcade'; }
    });
  }

  if (window.top !== window) {
    const back = () => parent.postMessage('arcade:back', '*');
    const a = document.createElement('a');
    a.className = 'id-back';
    a.href = '#';
    a.textContent = '◂ ARCADE';
    a.title = a.ariaLabel = 'Back to the arcade';
    a.addEventListener('click', e => { e.preventDefault(); back(); });
    bar.querySelector('.id-plate').prepend(a);
    document.documentElement.classList.add('in-arcade');
    addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
  }
})();
