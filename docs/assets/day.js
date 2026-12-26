(() => {
  'use strict';
  const {routes, locations, map, ferry, timing, url} = JSON.parse(document.querySelector('#trip-data').textContent);
  const controls = document.querySelector('.choices');
  const buttons = [...controls.querySelectorAll('button')];
  const panels = [...document.querySelectorAll('[data-journey]')];
  const link = key => url + '#' + key;
  const fromLink = () => routes.find(item => '#' + item.key === location.hash);
  let version = 0;
  function select(key, updateLink = false) {
    const route = routes.find(item => item.key === key);
    if (!route) throw new Error('Choose east, biyang or coast.');
    version++;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.plan === key)));
    panels.forEach(panel => {
      panel.hidden = panel.dataset.journey !== key;
      panel.querySelector('[role="status"]').textContent = '';
      panel.querySelector('textarea').hidden = true;
    });
    if (updateLink) window.islandReveal?.(document.getElementById(key));
    if (updateLink) history.replaceState(history.state, '', '#' + key);
    return route;
  }
  controls.hidden = false;
  select((fromLink() || routes[0]).key);
  const jump = key => {
    select(key);
    document.getElementById('day').focus({preventScroll:true});
    controls.scrollIntoView({block:'start'});
    window.islandReveal?.(document.getElementById(key));
  };
  for (const link of document.querySelectorAll('.time-links a')) {
    link.addEventListener('click', e => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      if (location.hash !== link.hash) history.pushState(null,'',link.hash);
      jump(link.hash.slice(1));
    });
  }
  // Keep the duration controls above the photo when a hidden itinerary is targeted.
  window.addEventListener('hashchange', () => {
    const route = fromLink();
    if (!route) return;
    jump(route.key);
  });
  buttons.forEach(b => b.addEventListener('click', () => select(b.dataset.plan, true)));

  for (const panel of panels) {
    const route = routes.find(item => item.key === panel.dataset.journey);
    const button = panel.querySelector('button.copy');
    const status = panel.querySelector('[role="status"]');
    const manual = panel.querySelector('textarea');
    const message = [
      '우도 시그니처 · ' + route.title + ' (' + route.time + ')',
      route.stops.join(' → '), '', route.description, timing, '',
      '우도 배시간 ' + ferry, '이 코스 다시 보기 ' + link(route.key)
    ].join('\n');
    button.hidden = false;
    button.addEventListener('click', async () => {
      const request = ++version;
      try {
        await navigator.clipboard.writeText(message);
        if (request !== version) return;
        manual.hidden = true;
        status.textContent = '일정과 링크를 복사했어요. 일행과 공유해 보세요.';
      } catch {
        if (request !== version) return;
        manual.value = message;
        manual.hidden = false;
        status.textContent = '아래 내용을 선택해 복사해 주세요.';
        manual.focus();
        manual.select();
      }
    });
  }
  window.islandTool?.({
    name:'show_udo_day_trip',
    description:'Select an example Udo itinerary starting and ending at Coconara. Times exclude waiting for ferries and the rental process. Returns local stops, booking link and ferry guide without reserving anything.',
    inputSchema:{type:'object',properties:{route:{type:'string',enum:routes.map(r=>r.key),description:'east: 2-3 hours. biyang: half day. coast: 5-6 hours.'}},required:['route'],additionalProperties:false},
    async execute(args) {
      if (!args || Object.keys(args).some(k=>k!=='route')) throw new Error('Unexpected fields');
      const {key,title,time,stops,description}=select(args.route, true);
      controls.scrollIntoView({block:'start'});
      return {title,time,stops,description,timing,locations,ferry,map,link:link(key)};
    }
  });
})();
