// Open up scroll areas and clamped text, then load lazy images.
(async () => {
  const saved = new Map();
  const set = (e, prop, value) => {
    if (!saved.has(e)) saved.set(e, e.getAttribute('style'));
    e.style.setProperty(prop, value, 'important');
  };
  const open = e => {
    set(e, 'overflow', 'visible');
    set(e, 'height', 'auto');
    set(e, 'max-height', 'none');
  };

  // Text cut off with "..." (line clamp or single-line ellipsis)
  document.querySelectorAll('body *').forEach(e => {
    const s = getComputedStyle(e);
    const clamp = s.getPropertyValue('-webkit-line-clamp');
    if (clamp && clamp !== 'none') {
      set(e, '-webkit-line-clamp', 'unset');
      set(e, 'display', 'block');
      open(e);
    }
    if (s.textOverflow === 'ellipsis') {
      set(e, 'white-space', 'normal');
      set(e, 'text-overflow', 'clip');
      open(e);
    }
  });

  for (let pass = 0; pass < 10; pass++) {
    let changed = false;
    document.querySelectorAll('*').forEach(e => {
      const s = getComputedStyle(e);
      if (e === document.body || e === document.documentElement ||
          (/(auto|scroll|hidden)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 50)) {
        if (s.overflowY !== 'visible' || !saved.has(e)) { open(e); changed = true; }
      }
    });
    if (!changed) break;
  }

  // Floating bars would repeat on every page
  document.querySelectorAll('body *').forEach(e => {
    const position = getComputedStyle(e).position;
    if (position === 'sticky') set(e, 'position', 'static');
    if (position === 'fixed') {
      if (e.offsetHeight < 200) set(e, 'display', 'none');
      else set(e, 'position', 'absolute');
    }
  });

  // Scroll down once so images and late sections load
  const start = window.scrollY;
  for (let y = 0, i = 0; y < document.documentElement.scrollHeight && i < 200; y += 600, i++) {
    window.scrollTo(0, y);
    await new Promise(done => setTimeout(done, 100));
  }
  window.scrollTo(0, start);
  document.querySelectorAll('img[loading=lazy]').forEach(img => (img.loading = 'eager'));
  await Promise.race([
    Promise.all([...document.images].map(img => img.decode().catch(() => {}))),
    new Promise(done => setTimeout(done, 5000)),
  ]);

  window.__scrollPdfRestore = () => {
    saved.forEach((style, e) => style === null ? e.removeAttribute('style') : e.setAttribute('style', style));
    delete window.__scrollPdfRestore;
  };
})();
