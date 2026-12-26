/* A silent local background and independent, opt-in waves. No external player or preconnect. */
(() => {
  'use strict';
  const hero = document.querySelector('[data-signature-film]');
  if (!hero) return;
  const film = hero.querySelector('video');
  const toggle = hero.querySelector('[data-film-toggle]');
  const listen = hero.querySelector('[data-waves-toggle]');
  const notice = hero.querySelector('[data-film-status]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const save = navigator.connection;
  let requested = !motion.matches && !save?.saveData && !/^(slow-)?2g$/.test(save?.effectiveType || '');
  let inView = false;
  let failed = false;
  let attempt = 0;
  let audio = null;
  const show = (button, on) => button.setAttribute('aria-pressed',String(on));
  const setAudio = on => {
    show(listen,on);
    listen.title = on ? '파도 소리 끄기' : '파도 소리 듣기';
  };
  function stopAudio() {
    if (audio) audio.pause();
    setAudio(false);
  }
  function soundError() {
    stopAudio();
    notice.textContent = '파도 소리를 불러오지 못했어요.';
  }
  listen.addEventListener('click', () => {
    notice.textContent = '';
    if (!audio) {
      audio = new Audio('/assets/udo-waves.mp3');
      audio.loop = true;
      audio.volume = .62;
      audio.addEventListener('pause', () => setAudio(false));
      audio.addEventListener('error',soundError);
    }
    if (!audio.paused) { stopAudio(); return; }
    audio.play().then(() => {
      if (!inView || document.hidden) stopAudio();
      else setAudio(!audio.paused);
    },e => { if (e?.name !== 'AbortError') soundError(); });
  });
  const setPlaying = on => {
    show(toggle,on);
    toggle.title = on ? '영상 멈추기' : '영상 재생';
  };
  function sync(user = false) {
    const id = ++attempt;
    if (!inView || document.hidden) stopAudio();
    if (!inView || document.hidden || !requested || failed) {
      if (!film.paused) film.pause();
      setPlaying(false);
      return;
    }
    if (!film.getAttribute('src')) {
      film.src = matchMedia('(max-width: 700px)').matches ? film.dataset.tall : film.dataset.wide;
    }
    film.muted = true;
    const blocked = () => {
      if (id !== attempt || failed) return;
      requested = false;
      setPlaying(false);
      if (user) notice.textContent = '영상 재생이 제한되어 사진으로 보여드려요.';
    };
    try {
      film.play()?.then(() => {
        if (id !== attempt) return;
        setPlaying(!film.paused);
      }, blocked);
    } catch { blocked(); }
  }
  film.addEventListener('playing', () => {
    if (!requested || document.hidden || !inView) { film.pause(); return; }
    hero.classList.add('film-ready');
    setPlaying(true);
  });
  film.addEventListener('pause', () => { if (film.paused) setPlaying(false); });
  film.addEventListener('error', () => {
    failed = true;
    hero.classList.remove('film-ready');
    if (toggle === document.activeElement) listen.focus();
    toggle.hidden = true;
  });
  toggle.addEventListener('click', () => {
    notice.textContent = '';
    requested = film.paused;
    inView = true;
    sync(true);
  });
  toggle.hidden = !film.canPlayType?.('video/mp4');
  listen.hidden = typeof Audio === 'undefined';
  if (toggle.hidden) requested = false;
  const respectPreferences = () => {
    if (motion.matches || save?.saveData || /^(slow-)?2g$/.test(save?.effectiveType || '')) {
      requested = false;
      sync();
    }
  };
  motion.addEventListener?.('change', respectPreferences);
  save?.addEventListener?.('change', respectPreferences);
  document.addEventListener('visibilitychange',()=>sync());
  window.addEventListener('pagehide',()=>{inView=false;sync();});
  function update() {
    const rect=hero.getBoundingClientRect();
    inView=rect.top<window.innerHeight && rect.bottom>0;
    sync();
  }
  window.addEventListener('pageshow', e => {if (e.persisted) update();});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries=>{
      inView=entries[entries.length-1].isIntersecting;
      sync();
    }).observe(hero);
  } else {
    update();
    window.addEventListener('scroll', () => {
      const rect=hero.getBoundingClientRect();
      if ((rect.top < window.innerHeight && rect.bottom>0) !== inView) update();
    },{passive:true});
  }
})();
