/* The photographs are real links and a native scroll strip until enhancement. */
(() => {
  const gallery = document.querySelector('.stop-gallery');
  if (!gallery) return;
  const dialog = gallery.querySelector('dialog');
  if (typeof dialog?.showModal !== 'function') return;
  const strip = gallery.querySelector('.stop-photos');
  const photos = Array.from(strip.querySelectorAll('a'));
  if (!photos.length) return;
  const full = gallery.querySelector('.stop-full');
  const caption = gallery.querySelector('.stop-caption');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let opener;
  let pending = 0;
  let suppressTap = false;

  function frame() {
    const chosen = photos[index];
    photos.forEach(item => {
      item.toggleAttribute('inert', item !== chosen);
      if (item === chosen) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    for (const count of gallery.querySelectorAll('.stop-count')) {
      count.textContent = (index + 1) + ' / ' + photos.length;
    }
    if (!dialog.open) return chosen;
    caption.textContent = chosen.dataset.caption;
    const image = chosen.querySelector('img').cloneNode(false);
    image.loading = 'eager';
    full.replaceChildren(image);
    return image;
  }

  async function step(by) {
    index = (index + by + photos.length) % photos.length;
    const version = ++pending;
    const image = photos[index].querySelector('img');
    image.loading = 'eager';
    // A quick second swipe wins, even if the previous image decodes later.
    try { await image.decode(); } catch { /* native alt text remains available */ }
    if (version !== pending) return;
    const hadFocus = strip.contains(document.activeElement);
    const target = frame();
    if (hadFocus && !dialog.open) target.focus({preventScroll: true});
    if (motion.matches || !target.animate) return;
    target.animate([
      {opacity: .65, transform: 'translateX(' + (by * 18) + 'px) scale(1.015)'},
      {opacity: 1, transform: 'none'}
    ], {duration: 340, easing: 'cubic-bezier(.18,.8,.2,1)'});
  }

  function expand(trigger) {
    ++pending;
    index = photos.findIndex(item => item.hasAttribute('aria-current'));
    opener = trigger;
    dialog.showModal();
    frame();
  }
  strip.addEventListener('click', event => {
    const photo = event.target.closest('a');
    if (!photo || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (!suppressTap || event.detail === 0) expand(photo);
  });
  gallery.querySelector('.stop-zoom').addEventListener('click', event => expand(event.currentTarget));
  gallery.querySelector('.stop-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    ++pending;
    index = photos.findIndex(item => item.hasAttribute('aria-current'));
    full.replaceChildren();
    const back = strip.contains(opener) ? photos[index] : opener;
    back?.focus({preventScroll: true});
  });
  for (const button of gallery.querySelectorAll('[data-shift]')) {
    button.addEventListener('click', () => step(Number(button.dataset.shift)));
  }
  gallery.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  });

  // Allow normal page scrolling and pinch zoom on both the cover and the full photo.
  for (const area of [strip, full]) {
    let start;
    area.addEventListener('pointerdown', event => {
      suppressTap = false;
      start = event.isPrimary && event.button === 0 ? event : null;
    });
    area.addEventListener('pointercancel', () => { start = null; });
    area.addEventListener('pointerup', event => {
      if (!start || event.pointerId !== start.pointerId) return;
      const dx = event.clientX - start.clientX;
      const dy = event.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      suppressTap = true;
      step(dx < 0 ? 1 : -1);
    });
  }
  frame();
  gallery.classList.add('stop-ready');
  gallery.querySelector('.stop-photo-controls').hidden = false;
})();
