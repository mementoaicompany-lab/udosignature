// Exercise the published island, including its no-JS markup and media contracts.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync('docs/'+path, 'utf8');
const html = read('index.html');
const code = read('assets/tour.js');
const keys = ['coconara','dalkom','seomsonai','hundertwasser'];
const links = [
  JSON.parse(fs.readFileSync('site.config.json','utf8')).bookingUrl,
  'https://dalkom-aje.udosignature.com/',
  'https://map.naver.com/p/search/우도 섬소나이',
  'https://map.naver.com/p/search/우도 훈데르트바서파크'
];

// The optional itinerary is separate from the scrolling scenes, even before JS.
assert.doesNotMatch(html,/<iframe|youtube\.com\/embed|iframe_api|<audio|<footer|data-signature-film|home-motion\.js|id="(?:coast-film|crossing|brands)"/i);
const sections = [...html.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(m=>m[1]);
assert.deepEqual(sections,['island','day','questions']);
assert.match(read('assets/tour.css'),/\.day-sheet:not\(:target\):not\(:has\(:target\)\)\s*\{\s*display:\s*none/);
const panels = [...html.matchAll(/<article\b[^>]*data-stop="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
assert.deepEqual(panels.map(m=>m[1]),keys);
for (const [i,key] of keys.entries()) {
  for (const name of ['tour-pins','tour-progress']) {
    const nav=html.split('<nav class="'+name+'"')[1].split('</nav>')[0];
    assert(nav.includes('href="#'+key+'"'),name+' missing '+key);
  }
  const cta=panels[i][2].match(/<a\b[^>]*\bclass="action\b[^>]*>/)[0];
  const dest=cta.match(/href="([^"]+)"/)[1].split('?')[0];
  assert.equal(decodeURI(dest),links[i],key+' destination');
}

function poster(name,limit) {
  const path='/assets/ride/'+name+'.webp';
  assert(html.includes(path),path+' missing in fallback');
  const file=fs.readFileSync('docs'+path);
  assert.equal(file.toString('ascii',8,12),'WEBP');
  assert(file.length<limit,path+' size');
}
for(const name of ['mobile','square','wide']) poster(name,380000);
assert.equal((html.match(/<video\b/g)||[]).length,2);
for (const [i,name] of ['car','cafe'].entries()) {
  const src='/assets/ride/'+name+'.mp4';
  const video=panels[i][2].match(/<video\b[^>]*>/)[0];
  for(const attr of ['muted','playsinline','loop','preload="none"','data-film="'+src+'"']) {
    assert(video.includes(' '+attr),src+' missing '+attr);
  }
  assert.doesNotMatch(video,/\s(?:src=|autoplay\b)/);
  const movie=fs.readFileSync('docs'+src);
  assert(movie.length<650000,src+' size');
  assert(movie.indexOf('moov')>0 && movie.indexOf('moov')<movie.indexOf('mdat'),src+' fast start');
  assert(movie.includes('vide') && !movie.includes('soun'),src+' silent video');
  poster(name,110000);
}

// Small DOM stand-ins for opt-in audio, visibility, play/pause and low-data fallback.
// No renderer, timers or requests are needed to exercise these decisions.
function test({reduced=false,saveData=false,effectiveType='4g'}={}) {
  function node() {
    const events={},attrs={},children={};
    return {events,attrs,children,style:{},dataset:{},paused:true,
      setAttribute(k,v){attrs[k]=v},removeAttribute(k){delete attrs[k]},
      addEventListener(k,cb){events[k]=cb},querySelector(k){return children[k]??=node()},
      querySelectorAll(k){return children[k]||[]},contains(){return false},
      classList:{add(){},toggle(){},remove(){}},getBoundingClientRect:()=>({top:0}),
      play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
  }
  const document=node(),window=node(),pref=node(),network=node(),audio=[],scripts=[];
  pref.matches=reduced;Object.assign(network,{saveData,effectiveType});
  window.HTMLDialogElement=window.ResizeObserver=class{};
  document.createElement=node;document.head={appendChild(el){scripts.push(el)}};
  const tour=document.querySelector('.tour');
  tour.children['.tour-mark']=keys.map((key,i)=>({dataset:{key},offsetTop:720*(i+1)}));
  tour.children['.journey-stop']=keys.map(node);
  tour.querySelector('.tour-progress').children.a=Array.from({length:6},node);
  tour.querySelector('canvas').dataset.engine='engine.js';
  document.querySelector('.album-view').children.button=[node(),node(),node()];
  function Audio(path){const sound=node();sound.src=path;audio.push(sound);return sound}
  vm.runInNewContext(code,{document,window,HTMLElement:{prototype:{inert:false}},scrollY:0,
    location:{hash:''},Audio,matchMedia:()=>pref,navigator:{connection:network},
    requestAnimationFrame:()=>1,setTimeout:()=>1,clearTimeout(){}});
  return {document,window,audio,scripts,motion:tour.children['.motion'],listen:tour.children['.listen']};
}
(async()=>{
  for(const flag of [{reduced:true},{saveData:true},{effectiveType:'2g'},{effectiveType:'slow-2g'}]){
    const f=test(flag);
    assert.equal(f.scripts.length,0);assert.equal(f.audio.length,0);
    assert.equal(f.motion.attrs['aria-pressed'],'false');
    f.motion.onclick();assert.equal(f.scripts[0].src,'engine.js');
    f.motion.onclick();assert.equal(f.motion.attrs['aria-pressed'],'false');
  }
  const f=test();
  assert.equal(f.scripts.length,1);assert.equal(f.audio.length,0);
  await f.listen.onclick();assert(f.audio[0].loop && !f.audio[0].paused);
  f.document.hidden=true;f.document.events.visibilitychange();assert(f.audio[0].paused);
  f.document.hidden=false;f.document.events.visibilitychange();assert(f.audio[0].paused);
  await f.listen.onclick();f.window.events.pagehide();assert(f.audio[0].paused);
  f.window.events.pageshow();assert.equal(f.scripts.length,1);
  f.scripts[0].onerror();assert(f.motion.hidden);
  console.log('PASS: island only, 4 stops and links, 2 silent fast-start videos, 5 posters, low data, reduced motion, opt-in audio, bfcache and fallback.');
})().catch(e=>{console.error(e);process.exitCode=1});
