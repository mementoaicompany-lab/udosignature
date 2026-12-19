(() => {
  'use strict';
  const {routes, locations, map, ferry, timing} = JSON.parse(document.querySelector('#trip-data').textContent);
  const controls = document.querySelector('.choices');
  const buttons = [...controls.querySelectorAll('button')];
  const panels = [...document.querySelectorAll('[data-journey]')];
  function select(key) {
    const route = routes.find(item=>item.key===key);
    if (!route) throw new Error('Choose east, biyang or coast.');
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plan===key)));
    panels.forEach(p=>{p.hidden=p.dataset.journey!==key;});
    return route;
  }
  const hasTrip = () => routes.some(item=>'#'+item.key===location.hash);
  controls.hidden=false;
  select(hasTrip() ? location.hash.slice(1) : routes[0].key);
  window.addEventListener('hashchange',()=>{
    if (hasTrip()) {
      select(location.hash.slice(1));
      document.getElementById('day').scrollIntoView();
    }
  });
  buttons.forEach(b=>b.addEventListener('click',()=>{
    select(b.dataset.plan);
    history.replaceState(null,'','#'+b.dataset.plan);
  }));
  window.islandTool?.({
    name:'show_udo_day_trip',
    description:'Select an example Udo itinerary starting and ending at Coconara. Times exclude waiting for ferries and the rental process. Returns local stops, booking link and ferry guide without reserving anything.',
    inputSchema:{type:'object',properties:{route:{type:'string',enum:routes.map(r=>r.key),description:'east: 2-3 hours. biyang: half day. coast: 5-6 hours.'}},required:['route'],additionalProperties:false},
    async execute(args) {
      if (!args || Object.keys(args).some(k=>k!=='route')) throw new Error('Unexpected fields');
      const {key,title,time,stops,description}=select(args.route);
      document.getElementById('day').scrollIntoView({block:'start'});
      return {title,time,stops,description,timing,locations,ferry,map,link:'https://udosignature.com/#'+key};
    }
  });
})();
