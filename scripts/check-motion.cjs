// The hero must stay readable without a player, without cookies and under data or motion restrictions.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync('assets/home-motion.js','utf8');
const html = fs.readFileSync('docs/index.html','utf8');
assert(!/<iframe|youtube\.com\/embed|iframe_api|<audio/i.test(html));
assert.match(html, /<video[^>]*muted playsinline loop preload="none"[^>]*>/);
assert(!/<video[^>]*\ssrc=/i.test(html));
for (const name of ['wide','tall']) {
  const src='assets/udo-'+name;
  const movie=fs.readFileSync(src+'.mp4');
  assert(movie.length < (name==='wide'?1670000:965000));
  assert(movie.indexOf('moov') > 0 && movie.indexOf('moov') < movie.indexOf('mdat'));
  assert(!movie.includes(Buffer.from('soun')),'silent background only');
  assert(fs.statSync(src+'.webp').size<110000);
}
function test(o={}) {
  const node=()=>({events:{},attrs:{},dataset:{},paused:true,hidden:true,
    setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return k==='src'?this.src:this.attrs[k]},
    addEventListener(k,cb){this.events[k]=cb},send(k,e){this.events[k]?.(e)},
    play(){if(o.blocked)return Promise.reject(Error('blocked'));this.paused=false;this.send('playing');return Promise.resolve()},
    pause(){this.paused=true;this.send('pause')},canPlayType(){return o.unsupported?'':'probably'},
    focus(){this.focused=true}});
  const hero=node(),film=node(),btn=node(),listen=node(),status=node(),pref=node(),network=node(),document=node(),window=node();
  const audio=[];let observer;
  Object.assign(pref,{matches:!!o.reduced});Object.assign(network,{saveData:o.data,effectiveType:o.connection});
  document.hidden=false;document.querySelector=()=>hero;
  film.dataset={tall:'small.mp4',wide:'large.mp4'};
  hero.querySelector=k=>({video:film,'[data-film-toggle]':btn,'[data-waves-toggle]':listen,'[data-film-status]':status})[k];
  hero.classList={add(){hero.ready=true},remove(){hero.ready=false}};
  hero.getBoundingClientRect=()=>({top:0,bottom:520}); window.innerHeight=690;
  window.IntersectionObserver=class{constructor(callback){observer=callback}observe(el){assert.equal(el,hero)}};
  function Audio(src){assert.equal(src,'/assets/udo-waves.mp3');const sound=node();audio.push(sound);return sound}
  vm.runInNewContext(code,{matchMedia:q=>q.includes('width')?{matches:!!o.narrow}:pref,
    navigator:{connection:network},window,document,Audio,IntersectionObserver:window.IntersectionObserver});
  return {hero,film,btn,listen,status,pref,network,document,window,audio,view(value){observer([{isIntersecting:value}])}};
}
(async()=>{
  for(const flag of [{reduced:true},{data:true},{connection:'2g'},{connection:'slow-2g'}]){
    const f=test(flag);f.view(true);
    assert(!f.film.src && f.film.paused);assert(!f.audio.length);
    f.btn.send('click');await Promise.resolve();
    assert.equal(f.film.src,'large.mp4');assert.equal(f.film.muted,true);
    assert.equal(f.btn.attrs['aria-pressed'],'true');
    f.btn.send('click');f.view(false);f.view(true);
    assert(f.film.paused);assert.equal(f.btn.attrs['aria-pressed'],'false');
  }
  const f=test({narrow:true});assert(!f.film.src);f.view(true);
  assert(f.hero.ready);assert.equal(f.film.src,'small.mp4');
  assert.equal(f.audio.length,0);f.listen.send('click');await Promise.resolve();
  assert(f.audio[0].loop);assert(!f.audio[0].paused);
  f.document.hidden=true;f.document.send('visibilitychange');assert(f.film.paused && f.audio[0].paused);
  f.document.hidden=false;f.document.send('visibilitychange');
  assert(!f.film.paused && f.audio[0].paused);
  f.view(false);assert(f.film.paused);f.view(true);assert(!f.film.paused);
  f.pref.matches=true;f.pref.send('change');assert(f.film.paused);
  f.btn.send('click');f.network.saveData=true;f.network.send('change');assert(f.film.paused);
  f.btn.send('click');f.window.send('pagehide');assert(f.film.paused);
  f.window.send('pageshow',{persisted:true});assert(!f.film.paused);
  f.document.activeElement=f.btn;f.film.send('error');assert(!f.hero.ready && f.btn.hidden && f.listen.focused);
  f.listen.send('click');f.audio[0].send('error');assert.equal(f.listen.attrs['aria-pressed'],'false');
  const blocked=test({blocked:true});blocked.view(true);await Promise.resolve();
  assert.equal(blocked.btn.attrs['aria-pressed'],'false');assert(!blocked.hero.ready);
  blocked.btn.send('click');await Promise.resolve();assert(blocked.status.textContent.includes('사진'));
  const unsupported=test({unsupported:true});unsupported.view(true);assert(unsupported.btn.hidden && !unsupported.film.src);
  console.log('PASS: stream budgets, silent video, both layouts, low data, reduced motion, consent for audio, play/pause, scroll, bfcache, visibility, errors.');
})().catch(e=>{console.error(e);process.exitCode=1});
