(() => {
  'use strict';
  const {routes, locations, map, ferry, timing, url} = JSON.parse(document.querySelector('#trip-data').textContent);
  const controls = document.querySelector('.choices');
  const buttons = [...controls.querySelectorAll('button')];
  const panels = [...document.querySelectorAll('[data-journey]')];
  const link = key => url + '#' + key;
  const fromLink = () => routes.find(item => '#' + item.key === location.hash);
  let version = 0;
  const sheet = document.getElementById('day');
  const popup = document.createElement('dialog');
  popup.className = 'trip-popup';
  popup.setAttribute('aria-labelledby','day-heading');
  const modal = typeof popup.showModal === 'function';
  let restore = '', previous;
  if (modal) {
    document.body.append(popup);
    popup.append(sheet);
  }
  function display(key, remember=false) {
    if (!modal) return;
    if (!popup.open) {
      previous=document.activeElement;
      restore=remember ? location.hash : '';
      popup.showModal();
      popup.scrollTop=0;
      document.dispatchEvent(new Event('tour:overlay'));
    }
    if (key && key!=='day') select(key);
  }
  if (modal) {
    document.addEventListener('click',event=>{
      const a=event.target.closest('a');
      if (!a || event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey || a.origin!==location.origin || a.pathname!==location.pathname) return;
      if (a.hash!=='#day' && !routes.some(r=>'#'+r.key===a.hash)) return;
      event.preventDefault();
      display(a.hash.slice(1),true);
      history.replaceState(history.state,'',a.hash);
    });
    sheet.querySelector('.sheet-close').onclick = e=>{e.preventDefault();popup.close()};
    popup.addEventListener('click',e=>{
      if(e.target!==popup)return;
      const r=popup.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close();
    });
    popup.addEventListener('close',()=>{
      if(fromLink() || location.hash==='#day')history.replaceState(history.state,'',location.pathname+location.search+restore);
      if(previous?.isConnected && !previous.hidden)previous.focus({preventScroll:true});
      document.dispatchEvent(new Event('tour:overlay'));
    });
  }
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
  if (location.hash==='#day'||fromLink()) display(fromLink()?.key);
  window.addEventListener('hashchange', () => {
    const route = fromLink();
    if (route || location.hash==='#day') {
      display(route?.key);
      if (route) select(route.key);
      controls.scrollIntoView({block:'nearest'});
    } else if (popup.open) popup.close();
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
    description:'Select an example Udo itinerary starting and ending at Coconara. Times exclude waiting for ferries and the rental process. Returns local stops, store information and ferry guide without reserving anything.',
    inputSchema:{type:'object',properties:{route:{type:'string',enum:routes.map(r=>r.key),description:'east: 2-3 hours. biyang: half day. coast: 5-6 hours.'}},required:['route'],additionalProperties:false},
    async execute(args) {
      if (!args || Object.keys(args).some(k=>k!=='route')) throw new Error('Unexpected fields');
      if (!routes.some(r=>r.key===args.route))throw new Error('Unknown itinerary');
      display(args.route,true);
      const {key,title,time,stops,description}=select(args.route,true);
      controls.scrollIntoView({block:'nearest'});
      return {title,time,stops,description,timing,locations,ferry,map,link:link(key)};
    }
  });
})();
