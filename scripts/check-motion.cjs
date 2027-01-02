// Exercise the published island, including its no-JS markup and media contracts.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync('docs/'+path, 'utf8');
const html = read('index.html');
const code = read('assets/tour.js');
const keys = ['coconara','dalkom','seomsonai','hundertwasser'];
const stops = JSON.parse(fs.readFileSync('src/island/stops.json','utf8'));
const destinations = stops.map(s=>s.page||s.url);
assert.deepEqual(destinations,[
  'https://coconara.udosignature.com/', 'https://dalkom-aje.udosignature.com/',
  'https://seomsonai.udosignature.com/', 'https://hundertwasser.udosignature.com/'
]);
const ferry = 'https://trip.udosignature.com/?lang=ko';

function anchors(markup, name) {
  return [...markup.matchAll(/<a\b[^>]*>/g)].map(([tag])=>tag)
    .filter(tag=>(tag.match(/\sclass="([^"]*)"/)?.[1]||'').split(/\s+/).includes(name))
    .map(tag=>tag.match(/\shref="([^"]+)"/)?.[1]);
}

// The optional itinerary is separate from the scrolling scenes, even before JS.
assert.doesNotMatch(html,/<iframe|youtube\.com\/embed|iframe_api|<audio|data-signature-film|home-motion\.js|id="(?:coast-film|crossing|brands)"/i);
assert.doesNotMatch(html,/<footer\b|class="(?:album-view|see)"|카톡 상담|가맹점 지원/);
assert.match(html,/<div class="opening">\s*<section class="seller-strip" id="business"/,
  'operator details must be available on arrival, outside the trip dialog');
const sections = [...html.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(m=>m[1]);
assert.deepEqual(sections,['island','business','day','questions']);
assert.match(read('assets/tour.css'),/\.day-sheet:not\(:target\):not\(:has\(:target\)\)\s*\{\s*display:\s*none/);
const panels = [...html.matchAll(/<article\b[^>]*data-stop="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
assert.deepEqual(panels.map(m=>m[1]),keys);
const progress=html.split('<nav class="tour-progress"')[1].split('</nav>')[0];
for(const name of ['store-hit','port-link']) assert.deepEqual(anchors(html,name),destinations,name);
for(const name of ['boat-hit','ferry-link']) assert.deepEqual(anchors(html,name),[ferry],name);
assert.deepEqual(anchors(html,'sun-link'),[]);
assert(html.includes('class="sun-link" type="button" commandfor="signature-intro"'));
assert(html.includes('class="piano"'));
assert(fs.statSync('docs/assets/ride/island-breeze.mp3').size<650000);
for (const [i,key] of keys.entries()) {
  assert(progress.includes('href="#'+key+'"'),'tour progress missing '+key);
  assert.deepEqual(anchors(panels[i][2],'glass'),[destinations[i]],key+' storefront');
  const actions=panels[i][2].match(/<div class="story-links">([\s\S]*?)<\/div>/)?.[1];
  assert(actions,key+' missing product notice');
  const cta=anchors(actions,'action');
  if(i<2){
    assert.deepEqual(cta,[destinations[i]+['reservation/#selection','reservation/#visit-pass'][i]],key+' reservation link');
  }else{
    assert.deepEqual(cta,[],key+' sales are not live');
    assert.doesNotMatch(actions,/<(?:a|button|form)\b|\b(?:href|onclick|tabindex)=/);
    assert.match(actions,/<span class="[^"]*\bcoming\b[^"]*"[^>]*>[\s\S]*?<b>준비 중<\/b>\s*<\/span>/);
    assert(actions.includes(i===2?'밀키트 주문하기':'20% 할인권 구매하기'),key+' wrong product');
  }
}

function poster(name,limit) {
  const path='/assets/ride/'+name+'.webp';
  assert(html.includes(path),path+' missing in fallback');
  const file=fs.readFileSync('docs'+path);
  assert.equal(file.toString('ascii',8,12),'WEBP');
  assert(file.length<limit,path+' size');
}
for(const name of ['mobile','square','wide']) poster(name,380000);
assert.equal((html.match(/<video\b/g)||[]).length,4);
assert.equal(new Set(stops.map(s=>s.movie)).size,4);
for (const [i,{movie:name,photos}] of stops.entries()) {
  const src='/assets/ride/'+name+'.mp4';
  const video=panels[i][2].match(/<video\b[^>]*>/)[0];
  for(const attr of ['muted','playsinline','loop','preload="none"','data-film="'+src+'"']) {
    assert(video.includes(' '+attr),src+' missing '+attr);
  }
  assert.doesNotMatch(video,/\s(?:src=|autoplay\b)/);
  const movie=fs.readFileSync('docs'+src);
  assert(movie.length<3*1024*1024,src+' size');
  assert(movie.indexOf('moov')>0 && movie.indexOf('moov')<movie.indexOf('mdat'),src+' fast start');
  assert(movie.includes('vide') && !movie.includes('soun'),src+' silent video');
  poster(photos[0][0],i<2?110000:315000);
}

// Small DOM stand-ins for independent piano and surf, autoplay and gesture recovery, visibility, play/pause and low-data fallback.
// No renderer, timers or requests are needed to exercise these decisions.
function test({reduced=false,saveData=false,effectiveType='4g',blocked=false,muted=false}={}) {
  function node() {
    const events={},attrs={},children={},classes=new Set();
    return {events,attrs,children,style:{},dataset:{},paused:true,
      showModal(){this.open=true},close(){this.open=false;events.close?.()},focus(){document.activeElement=this},
      matches(q){return q===':focus-visible'&&document.activeElement===this},
      setAttribute(k,v){attrs[k]=v},getAttribute(k){return attrs[k]??null},removeAttribute(k){delete attrs[k]},
      addEventListener(k,cb){events[k]=cb},querySelector(k){return children[k]??=node()},
      querySelectorAll(k){
        return k.split(',').flatMap(selector=>children[selector.trim()]||[]);
      },contains(){return false},
      classList:{
        add(k){classes.add(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)},
        toggle(k,on=!classes.has(k)){if(on) classes.add(k);else classes.delete(k);return on}
      },getBoundingClientRect:()=>({top:0}),
      played:0,play(){this.paused=false;this.played++;return Promise.resolve()},pause(){this.paused=true}};
  }
  const document=node(),window=node(),pref=node(),network=node(),audio=[],scripts=[];
  pref.matches=reduced;Object.assign(network,{saveData,effectiveType});
  window.HTMLDialogElement=window.ResizeObserver=window.HTMLAudioElement=class{};
  document.createElement=node;document.head={appendChild(el){scripts.push(el)}};
  const tour=document.querySelector('.tour');
  tour.children['.tour-mark']=keys.map((key,i)=>({dataset:{key},offsetTop:720*(i+1)}));
  tour.children['.journey-stop']=keys.map((key,i)=>{
    const place=node();
    place.querySelector('.glass').href=destinations[i];
    place.querySelector('video').dataset.film='/assets/ride/'+stops[i].movie+'.mp4';
    return place;
  });
  const pins=tour.querySelector('.tour-pins');
  for(const name of ['.port-link','.store-hit']){
    pins.children[name]=destinations.map(href=>Object.assign(node(),{href}));
    tour.children[name]=pins.children[name];
  }
  for(const name of ['.boat-hit','.ferry-link']){
    const link=pins.querySelector(name);
    link.href=ferry;
    tour.children[name]=link;
  }
  const sun=tour.querySelector('.opening').querySelector('.sun-link');
  tour.children['.sun-link']=sun;
  tour.querySelector('.tour-progress').children.a=Array.from({length:6},node);
  tour.querySelector('canvas').dataset.engine='engine.js';
  const settings=new Map(muted?[['udo-wave-sound','off']]:[]);
  window.localStorage={getItem:key=>settings.get(key)??null,setItem:(key,v)=>{
    assert(['udo-wave-sound','udo-piano-sound'].includes(key));
    settings.set(key,v)
  }};
  function Audio(path){
    const sound=node();sound.src=path;audio.push(sound);
    if(blocked){const play=sound.play;sound.play=function(){this.play=play;return Promise.reject({name:'NotAllowedError'})}}
    return sound;
  }
  const frames=[], pending=[], timers=new Map();
  let stamp=0, id=0;
  const rider={mounted:true};
  window.udoBuild=canvas=>{
    assert.equal(canvas,tour.children.canvas);
    return {
      ready:true,dispose(){},
      get mounted(){return rider.mounted},
      frame(position,time,x,y,force,intent,shade,turn){frames.push({position,time,shade,turn})}
    };
  };
  const scope={document,window,HTMLElement:{prototype:{inert:false}},scrollY:0,
    location:{hash:''},Audio,matchMedia:()=>pref,navigator:{connection:network},
    requestAnimationFrame(fn){pending.push(fn);return ++id},
    performance:{now:()=>stamp},setTimeout(fn,ms){timers.set(++id,{fn,due:stamp+ms});return id},
    clearTimeout(key){timers.delete(key)}};
  window.scrollTo=({top})=>{scope.scrollY=top;window.events.scroll()};
  vm.runInNewContext(code,scope);
  function tick(count){
    const before=frames.length;
    for(let i=0;i<count;i++){
      stamp+=1000/120;
      for(const [key,timer] of timers)if(timer.due<=stamp){timers.delete(key);timer.fn()}
      for(const fn of pending.splice(0))fn(stamp);
    }
    return frames.slice(before);
  }
  function scroll(page){
    scope.scrollY=page*720;
    window.events.scroll();
  }
  return {document,window,audio,scripts,tick,scroll,frames,rider,tour,motion:tour.children['.motion'],listen:tour.children['.listen']};
}

// A 3D turn passes through a front view before travelling the other way.
// Test the real scheduler with the rider temporarily off the scooter.
{
  const f=test();f.scripts[0].onload();f.tick(2);
  f.scroll(2);f.tick(240);
  f.rider.mounted=false;
  f.scroll(1.5);
  assert(f.tick(40).every(v=>v.position===2&&v.turn===0),'board before turning');
  f.rider.mounted=true;
  const path=f.tick(250), pivot=path.filter(v=>v.turn>0&&v.turn<1);
  assert(pivot.length>=30&&pivot.every((v,i)=>v.position===2&&(!i||v.turn>pivot[i-1].turn)),'smooth turn in place');
  assert(path.every(v=>v.position===2||v.turn===1),'leftward travel must face left');
  assert.equal(path.at(-1).position,1.5);
  for(const j of [1.502,1.499,1.503,1.499]){
    f.scroll(j);assert(f.tick(20).every(v=>v.turn===1),'ignore tiny corrections');
  }
  f.scroll(2);
  const partial=f.tick(18).at(-1);
  assert(partial.turn>0&&partial.turn<1);
  f.scroll(1);
  const recovery=f.tick(240);
  assert(recovery[0].turn>partial.turn&&recovery[0].position===partial.position,'reverse a turn in place');
  assert(recovery.some(v=>v.turn===1&&v.position<1.45));
  assert(recovery.at(-1).turn===0&&recovery.at(-1).position===1,'park facing the original way');
  f.scroll(2);
  assert(f.tick(200).every(v=>v.turn===0),'rightward travel must face right');
}

// Direct manipulation cancels the guided trip. The last stop catches sunset.
{
  const f=test();
  f.scripts[0].onload();f.tick(2);
  const auto=f.tour.children['.ride-through'], sky=f.tour.children['.golden'];
  assert.equal(auto.hidden,false);
  sky.onclick();
  let path=f.tick(180);
  assert(path[0].shade>0&&path[0].shade<.1&&path.at(-1).shade>.99);
  sky.onclick();f.tick(250);
  auto.onclick();f.tick(120);f.window.events.wheel();
  assert.equal(auto.attrs['aria-pressed'],'false');
  f.scroll(0);f.tick(180);
  auto.onclick();path=f.tick(120*28);
  assert.equal(path.at(-1).position,4);
  assert.equal(auto.attrs['aria-pressed'],'false');
  assert.equal(path.at(-1).shade,0,'manual daytime choice persists');
  const g=test();
  g.scripts[0].onload();g.tick(2);g.tour.children['.ride-through'].onclick();
  path=g.tick(120*28);
  for(const stop of [1,2,3,4])assert(path.filter(p=>p.position===stop).length>180);
  assert.equal(path.at(-1).shade,1);
}
// Count calls to the actual scheduler. This checks the dispatch rate, not GPU throughput.
function checkResponse(){
  const f=test();
  for(const panel of f.tour.children['.journey-stop']){
    assert.equal(panel.querySelector('.glass').onclick,undefined,'storefront must follow the link');
  }
  f.scripts[0].onload();
  f.tick(2);
  const idle=f.tick(120);
  assert.equal(idle.length,120,'a 120 Hz display should receive every animation callback');
  assert(idle.every(({position})=>position===0));
  assert(idle.every(({time},i)=>!i||time>idle[i-1].time));
  for(const end of [1,2,3,4,0]){
    const start=f.frames.at(-1).position, direction=Math.sign(end-start);
    f.scroll(end);
    const path=f.tick(360).map(frame=>frame.position);
    assert.equal(path.length,360,'a scroll should keep rendering at 120 Hz');
    assert(path.every((p,i)=>p>=0&&p<=4&&direction*(p-(i?path[i-1]:start))>=-1e-7),'unexpected reversal');
    assert(path.filter(p=>p!==start&&p!==end).length>15,'should interpolate across intermediate positions');
    assert(Math.abs(path.at(-1)-end)<.001,'failed to settle on stop '+end);
  }
  f.motion.onclick();
  f.tick(2);
  assert.equal(f.tick(12).length,0,'pause should stop animation callbacks');
  f.scroll(2);
  assert.equal(f.tick(1)[0].position,2,'paused tour can navigate without moving');
  f.motion.onclick();
  assert.equal(f.tick(24).length,24,'resume should restart animation');
}

(async()=>{
  for(const flag of [{reduced:true},{saveData:true},{effectiveType:'2g'},{effectiveType:'slow-2g'}]){
    const f=test(flag);
    assert.equal(f.scripts.length,0);assert.equal(f.audio.length,flag.reduced ? 3 : 0);
    assert.equal(f.motion.attrs['aria-pressed'],'false');
    if(!flag.reduced){
      await f.listen.onclick();
      f.tour.children['.port-link'][0].events.pointerenter({pointerType:'mouse'});
      assert(!f.audio.some(s=>s.src.includes('port-pop-')),'save data avoids fetching sound effects');
    }
    f.motion.onclick();assert.equal(f.scripts[0].src,'engine.js');
    f.motion.onclick();assert.equal(f.motion.attrs['aria-pressed'],'false');
  }
  checkResponse();
  const screens=test();
  const films=screens.tour.children['.journey-stop'].map(place=>place.querySelector('video'));
  const playing=()=>films.map(f=>!f.paused);
  assert(films.every(f=>!f.src));
  screens.scripts[0].onload();
  screens.tick(16);
  assert(films.every(f=>!f.src),'poster first');
  screens.tick(180);
  assert(playing().every(Boolean),'overview has four films');
  const about=screens.document.querySelector('.sun-card[aria-labelledby="sun-name"]');
  const inquiry=screens.document.querySelector('.join-card');
  const identity=about.querySelector('.identity');
  identity.offsetTop=470;
  for(const [trigger,dialog] of [[screens.tour.querySelector('.open-info'),about],
       [screens.tour.querySelector('.sun-link'),about],[screens.document.querySelector('.join-link'),inquiry]]){
    assert.equal(trigger.attrs['aria-haspopup'],'dialog');
    trigger.events.click({button:0,ctrlKey:true,preventDefault:()=>assert.fail('modified click must work')});
    assert(!dialog.open);
    let intercepted=false;
    trigger.events.click({button:0,preventDefault(){intercepted=true}});
    assert(intercepted&&dialog.open);
    if(trigger===screens.tour.children['.open-info']){
      assert.equal(screens.document.activeElement,identity);
      assert(dialog.scrollTop>0&&dialog.scrollTop<=identity.offsetTop);
    }else assert.equal(dialog.scrollTop,0);
    assert(films.every(f=>f.paused));
    assert.equal(screens.tick(60).length,0,'the island rests behind dialogs');
    dialog.querySelector('button').onclick();
    assert(!dialog.open);
    assert(screens.tick(180).length>0&&playing().every(Boolean),'resume tour after dialog');
  }
  for(const [i,stop] of stops.entries()){
    screens.scroll(i+1);screens.tick(250);
    assert.deepEqual(playing(),films.map((_,j)=>j===i),'only focused film '+i);
    assert.equal(films[i].src,'/assets/ride/'+stop.movie+'.mp4');
    assert(films[i].muted);
  }
  screens.motion.onclick();assert(films.every(f=>f.paused));
  screens.motion.onclick();assert(!films[3].paused);
  screens.window.events.pagehide();assert(films.every(f=>f.paused));
  const slower=test({effectiveType:'3g'});
  slower.scripts[0].onload();slower.tick(200);
  assert(slower.tour.children['.journey-stop'].every(place=>!place.querySelector('video').src));
  const f=test();
  await new Promise(setImmediate);
  assert.equal(f.scripts.length,1);
  assert(f.audio[0].loop && !f.audio[0].paused);
  assert.equal(f.listen.attrs['aria-pressed'],'true');
  const tune=f.tour.children['.piano'];
  assert.equal(tune.attrs['aria-pressed'],'true');
  assert(f.audio[2].loop && f.audio[2].src.endsWith('island-breeze.mp3'));
  // Each marker and its store share one sound. Moving the pointer between
  // the two must not layer repeated pops. Keyboard and touch still work.
  const markers=f.tour.children['.port-link'], stores=f.tour.children['.store-hit'];
  const pops=f.audio.slice(3);
  assert.deepEqual(pops.map(s=>s.src),[1,2,3,4].map(i=>'/assets/ride/port-pop-'+i+'.mp3'));
  assert(pops.every(s=>s.paused&&!s.loop));
  markers[0].events.pointerenter({pointerType:'touch'});
  assert.equal(pops[0].played,0);
  markers[0].events.pointerenter({pointerType:'mouse'});
  stores[0].events.pointerenter({pointerType:'mouse'});
  markers[1].events.pointerenter({pointerType:'mouse'});
  assert.deepEqual(pops.map(s=>s.played),[1,0,0,0]);
  f.tick(24);
  markers[0].events.pointerenter({pointerType:'mouse'});
  assert.equal(pops[0].played,1,'a quick return to the same stop stays silent');
  stores[1].events.pointerenter({pointerType:'mouse'});
  assert(pops[0].paused&&!pops[1].paused);
  f.tick(24);
  markers[2].focus();markers[2].events.focus();
  f.tick(24);
  markers[3].events.click({defaultPrevented:true});
  assert.equal(pops[3].played,0);
  markers[3].events.click({});
  assert.deepEqual(pops.map(s=>s.played),[1,1,1,1]);
  assert.deepEqual(pops.map(s=>s.paused),[true,true,true,false]);
  await tune.onclick();assert(f.audio[2].paused&&!f.audio[0].paused);
  assert.equal(f.window.localStorage.getItem('udo-piano-sound'),'off');
  assert.equal(f.window.localStorage.getItem('udo-wave-sound'),null);
  f.document.hidden=true;f.document.events.visibilitychange();assert(f.audio[0].paused&&pops.every(s=>s.paused));
  f.document.hidden=false;f.document.events.visibilitychange();await new Promise(setImmediate);assert(!f.audio[0].paused);
  assert(f.audio[2].paused);
  await tune.onclick();
  await f.listen.onclick();assert(f.audio[0].paused&&!f.audio[2].paused);
  f.tick(90);markers[0].events.pointerenter({pointerType:'mouse'});
  assert.equal(pops[0].played,1,'muted surf also mutes the pops');
  f.window.events.pagehide();assert(f.audio[2].paused);
  f.window.events.pagehide();f.window.events.pageshow();assert(f.audio[0].paused);
  assert.equal(f.scripts.length,1);
  const refused=test({blocked:true});await new Promise(setImmediate);
  assert.equal(refused.audio.length,3,'wait for playback before fetching pop sounds');
  assert.equal(refused.listen.attrs['aria-pressed'],'false');
  refused.window.events.click({target:refused.tour});await new Promise(setImmediate);
  assert.equal(refused.listen.attrs['aria-pressed'],'true');
  assert.equal(refused.tour.children['.piano'].attrs['aria-pressed'],'true');
  assert.equal(refused.audio.length,7);
  await refused.listen.onclick();refused.window.events.click({target:refused.tour});
  assert(refused.audio[0].paused);
  const quiet=test({muted:true});assert.equal(quiet.audio.length,0);
  await quiet.listen.onclick();assert(!quiet.audio[0].paused);
  quiet.window.events.pagehide();assert(quiet.audio[0].paused);
  const fallback=test();
  fallback.scripts[0].onerror();
  const play2d=()=>fallback.tour.children['.journey-stop'].map(item=>!item.querySelector('video').paused);
  assert(!fallback.motion.hidden);
  assert(!play2d().some(Boolean));
  for(let i=1;i<=4;i++){
    fallback.scroll(i);fallback.tick(60);
    assert.deepEqual(play2d(),stops.map((_,j)=>i===j+1),'flat view plays selected film');
  }
  fallback.motion.onclick();assert(!play2d().some(Boolean));
  fallback.scroll(2);fallback.tick(60);assert(!play2d().some(Boolean));
  fallback.motion.onclick();assert.deepEqual(play2d(),[false,true,false,false]);
  fallback.window.events.pagehide();assert(!play2d().some(Boolean));
  console.log('PASS: 4 stops, reservation and upcoming product notices, partner and ferry links, introduction, operator and inquiry dialogs, simulated 120 Hz scroll and pause, 4 silent fast-start videos, 7 posters, low data, reduced motion, independent piano and surf, mouse, keyboard and touch cues, autoplay and gesture recovery, bfcache and fallback.');
})().catch(e=>{console.error(e);process.exitCode=1});
