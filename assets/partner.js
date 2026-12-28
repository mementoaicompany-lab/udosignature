// All shop categories are anchors. Home only clears the fragment.
window.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
      event.shiftKey || event.altKey || location.pathname !== '/') return;
  const link = event.target.closest?.('a[href]');
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
  const url = new URL(link.href,location.href);
  if (url.origin !== location.origin || url.pathname !== '/' || url.hash || url.search) return;
  event.preventDefault();
  const oldURL = location.href;
  if (url.href !== oldURL) {
    history.pushState(null,'',url);
    window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:url.href}));
  }
  window.scrollTo({top:0,behavior:'instant'});
  document.querySelector('main')?.focus({preventScroll:true});
});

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

/* The calculator has no order endpoint or persistent state. */
(() => {
  const menu = document.querySelector('.stop-menu');
  if (!menu) return;
  const rows = Array.from(menu.querySelectorAll('[data-price]'));
  const summary = document.querySelector('.meal-total');
  const output = summary.querySelector('output');
  const reset = summary.querySelector('button');
  const qty = rows.map(() => 0);
  const format = new Intl.NumberFormat('ko-KR');
  const max = 99;
  function update() {
    let cost = 0;
    rows.forEach((row,i) => {
      cost += qty[i] * Number(row.dataset.price);
      const number = row.querySelector('.meal-quantity span');
      if (number.textContent !== String(qty[i])) number.textContent = String(qty[i]);
      row.querySelector('[data-by="-1"]').disabled = qty[i] === 0;
      row.querySelector('[data-by="1"]').disabled = qty[i] === max;
    });
    reset.disabled = cost === 0;
    output.textContent = format.format(cost) + '원';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      output.animate?.([{transform:'translateY(3px)', opacity:.65}, {transform:'none', opacity:1}],
                      {duration:230, easing:'ease-out'});
    }
  }
  rows.forEach((row,i) => {
    const controls = row.querySelector('.meal-quantity');
    for (const button of controls.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        qty[i] = Math.max(0,Math.min(max,qty[i] + Number(button.dataset.by)));
        const keyboard = button.matches(':focus-visible');
        update();
        if (keyboard && button.disabled) controls.querySelector('button:enabled').focus({preventScroll:true});
      });
    }
    controls.hidden = false;
  });
  reset.addEventListener('click', () => {
    const keyboard = reset.matches(':focus-visible');
    qty.fill(0);
    update();
    if (keyboard) menu.querySelector('button:enabled').focus();
  });
  summary.hidden = false;
  document.querySelector('.meal-tip').hidden = false;
})();

/* Keep a complete, readable itinerary without JavaScript. Each stop pairs with
   a view of the exterior. Captions identify the photos independently. */
(() => {
  const walk = document.querySelector('.stop-walk');
  if (!walk) return;
  const rows = Array.from(walk.querySelectorAll('li'));
  const scenes = document.querySelector('.walk-scenes');
  const photos = Array.from(scenes.querySelectorAll('figure'));
  const buttons = rows.map(row => {
    const heading = row.querySelector('h3');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = heading.textContent;
    button.setAttribute('aria-controls', row.querySelector('p').id);
    heading.replaceChildren(button);
    return button;
  });
  function show(selected) {
    buttons.forEach((button,i) => {
      const active = i === selected;
      button.setAttribute('aria-expanded',String(active));
      button.setAttribute('aria-disabled',String(active));
      rows[i].querySelector('p').hidden = !active;
      photos[i].hidden = !active;
    });
    scenes.dataset.scene = String(selected);
  }
  buttons.forEach((button,i) => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-expanded') === 'true') return;
      show(i);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      photos[i].animate?.([{opacity:.55,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
                         {duration:420,easing:'cubic-bezier(.17,.71,.2,1)'});
      rows[i].querySelector('p').animate?.([{opacity:.16,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],
                                         {duration:260,easing:'ease-out'});
    });
  });
  show(0);
})();

(() => {
  const button = document.querySelector('.copy-address');
  if (!button || !navigator.clipboard?.writeText) return;
  const address = document.querySelector('.store-address > span');
  const title = button.querySelector('span');
  let timer;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      title.textContent = '복사 완료';
    } catch {
      const selected = window.getSelection();
      selected?.selectAllChildren(address);
      title.textContent = '직접 복사해 주세요';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { title.textContent = '주소 복사'; }, 2400);
  });
})();

/* Preview only. A store has its own origin and its own versioned key. Never
   persist an address, a picked visit date, a price or an issued ticket. */
(() => {
  const shelf = document.querySelector('.shop-shelf');
  const basket = document.querySelector('.shop-basket');
  if (!shelf || typeof basket?.showModal !== 'function') return;

  const key = 'udo.' + shelf.dataset.shop + '.cart.preview.v1';
  const lines = Array.from(basket.querySelectorAll('[data-sku]'));
  const counters = document.querySelectorAll('.basket-open [data-count]');
  const summary = basket.querySelector('.basket-summary');
  const info = basket.querySelector('.basket-info');
  const note = basket.querySelector('.basket-saved');
  const close = basket.querySelector('.basket-close');
  const back = basket.querySelector('.basket-back');
  const max = 99;
  let persistent = true;
  let opener;
  let cart = {};

  function load() {
    if (!persistent) return;
    let raw;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      persistent = false;
      return;
    }
    let data;
    try { data = JSON.parse(raw); } catch { data = null; }
    cart = {};
    for (const line of lines) {
      const sku = line.dataset.sku;
      const n = data?.[sku];
      if (Number.isInteger(n) && n > 0 && n <= max) cart[sku] = n;
    }
  }

  function paint(message = '') {
    const total = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
    for (const count of counters) count.textContent = String(total);
    for (const line of lines) {
      const n = cart[line.dataset.sku] || 0;
      line.hidden = n === 0;
      line.querySelector('[data-quantity]').textContent = String(n);
      line.querySelector('[data-minus]').disabled = n <= 1;
      line.querySelector('[data-plus]').disabled = n >= max;
    }
    info.hidden = total === 0;
    summary.textContent = message + (total
      ? '총 ' + total + shelf.dataset.unit + ' · 판매 준비 중'
      : '장바구니가 비어 있어요.');
    note.textContent = (persistent ? '이 브라우저에 상품과 수량만 저장해요.' : '지금은 이 화면에서만 담아 둘 수 있어요.')
      + (total ? ' 주문이나 결제는 진행되지 않아요.' : '');
    // Restore a useful focus target after removing a line or reaching a limit.
    const focused = document.activeElement;
    if (basket.open && focused?.closest?.('[data-sku]') && (focused.disabled || focused.closest('[data-sku]').hidden)) {
      (basket.querySelector('[data-sku]:not([hidden]) [data-plus]:enabled') || back).focus();
    }
  }

  function change(sku, by) {
    const previous = cart[sku] || 0;
    const n = by ? Math.min(max, Math.max(1, previous + by)) : 0;
    if (n) cart[sku] = n;
    else delete cart[sku];
    if (persistent) {
      try {
        if (Object.keys(cart).length) window.localStorage.setItem(key, JSON.stringify(cart));
        else window.localStorage.removeItem(key);
      } catch {
        persistent = false;
      }
    }
    paint(previous === max && by > 0 ? '한 상품은 99' + shelf.dataset.unit + '까지 담을 수 있어요. ' : '');
  }

  // Region is an in-page delivery preview only. Never store an address or a zone.
  const zones = info.querySelectorAll('.parcel-options button');
  for (const button of zones) {
    button.addEventListener('click', () => {
      for (const choice of zones) choice.setAttribute('aria-pressed', String(choice === button));
      info.querySelector('.parcel-note').textContent = button.dataset.note;
    });
  }

  function openCart(trigger) {
    opener = trigger;
    load();
    if (trigger.dataset.add) change(trigger.dataset.add, 1);
    else paint();
    basket.showModal();
    basket.scrollTop = 0;
  }

  for (const line of lines) {
    const sku = line.dataset.sku;
    const less = line.querySelector('[data-minus]');
    const more = line.querySelector('[data-plus]');
    for (const [button, amount] of [[less,-1], [more,1], [line.querySelector('[data-remove]'),0]]) {
      button.addEventListener('click', () => {
        change(sku, amount);
        if (!amount) {
          const next = basket.querySelector('[data-sku]:not([hidden]) [data-remove]');
          (next || back).focus();
        } else if (button.disabled) {
          (amount === -1 ? more : less).focus();
        }
      });
    }
  }
  for (const button of document.querySelectorAll('.basket-open, .shelf-add')) {
    button.addEventListener('click', () => openCart(button));
    button.hidden = false;
  }
  close.addEventListener('click', () => basket.close());
  back.addEventListener('click', () => {
    opener = null;
    basket.close();
  });
  basket.addEventListener('click', event => {
    if (event.target !== basket) return;
    const rect = basket.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) basket.close();
  });
  basket.addEventListener('close', () => opener?.focus({preventScroll:true}));
  window.addEventListener('storage', event => {
    if (persistent && (event.key === key || event.key === null)) { load(); paint(); }
  });
  window.addEventListener('pageshow', () => { load(); paint(); });
  shelf.querySelector('.shelf-foot').hidden = false;
  load();
  paint();
})();
