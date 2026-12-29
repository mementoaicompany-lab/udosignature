const {JSDOM}=require('jsdom');
const axe=require('axe-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const dir=process.argv[2]||path.join(__dirname,'..','dist');
function page(store,contents,mode='normal') {
  const folder=dir+'/'+store;
  const html=fs.readFileSync(folder+'/index.html','utf-8');
  const {window}=new JSDOM(html,{runScripts:'outside-only',url:'https://'+store+'.udosignature.com/'});
  const d=window.document,q=s=>d.querySelector(s), qa=s=>Array.from(d.querySelectorAll(s));
  window.matchMedia=()=>({matches:false});
  window.HTMLDialogElement.prototype.showModal=function(){this.open=true;this.querySelector('[autofocus]').focus()};
  window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new window.Event('close'))};
  window.HTMLCanvasElement.prototype.getContext=()=>null;
  const key='udo.'+store+'.cart.preview.v1';
  if (contents!==undefined) window.localStorage.setItem(key,contents);
  if(mode==='disabled')Object.defineProperty(window,'localStorage',{get(){throw Error('no storage')}});
  if(mode==='full')window.Storage.prototype.setItem=()=>{throw Error('no space')};
  window.eval(fs.readFileSync(folder+'/assets/partner.js','utf-8'));
  return {window,d,q,qa,key,raw:()=>window.localStorage.getItem(key),total:()=>Number(q('.basket-open [data-count]').textContent)};
}
// Exercise the animated layers through the same controls as the real visitor.
// Nothing in the gallery, walk, or dine-in estimate may alter the preview cart.
async function checkShowcase(store) {
 const {window:w,d,q,qa,raw}=page(store);
 const frame=()=>new Promise(resolve=>setImmediate(resolve));
 const toggle=q('.udo-motion');
 const event=key=>new w.KeyboardEvent('keydown',{key,bubbles:true});
 const next=q('[data-shift="1"]'), strip=q('.stop-gallery');
 const copy = q('#visit [data-copy]'), status = q('#directions-status');
 const address = d.getElementById(copy.dataset.copy).textContent;
 assert(!copy.hidden && copy.getAttribute('aria-describedby')===status.id);
 assert.equal(status.getAttribute('role'),'status');
 copy.focus();
 copy.click(); await frame();
 assert.equal(w.getSelection().toString(), address);
 assert.match(status.textContent,/직접 복사/);
 let copied;
 w.navigator.clipboard={writeText:async value=>{copied=value}};
 copy.click(); await frame();
 assert.equal(copied,address);
 assert.equal(d.activeElement,copy);
 assert.match(status.textContent,/복사했어요/);
 w.navigator.clipboard.writeText=async()=>{throw Error('denied')};
 copy.click(); await frame();
 assert.match(status.textContent,/직접 복사/);
 assert.equal(q('.stop-count').textContent,'1 / 3');
 toggle.classList.add('udo-start');
 await frame();
 assert.equal(q('.stop-guide').dataset.motion,'off');
 if(store==='seomsonai'){
   assert.equal(qa('.som-strand').length,6);
   assert.equal(q('.som-sticks').getAttribute('transform'),'translate(0 0)');
   next.click();
   await frame();
   assert.equal(q('.lead-line:last-child').textContent,'해물 우짬');
   strip.dispatchEvent(event('ArrowRight'));
   await frame();
   assert.equal(strip.dataset.serving,'2');
   assert.equal(q('.lead-line:last-child').textContent,'소섬피자');
   const tastes=qa('.som-taster');
   assert.equal(tastes.length,4);
   for (const button of tastes){
     button.click();
     assert.equal(qa('.som-note:not([hidden])').length,1);
     assert(!d.getElementById(button.getAttribute('aria-controls')).hidden);
   }
   q('[data-by="1"]').click();
   tastes[3].click();
   assert.equal(qa('.som-note:not([hidden])').length,0);
   assert.equal(q('.meal-total output').textContent,'16,000원');
 }else{
   const lens=q('.park-lens'), note=q('.park-observation');
   assert(!lens.hidden);
   lens.click();assert(!note.hidden);
   assert.equal(strip.dataset.close,'true');
   d.dispatchEvent(event('Escape'));
   assert(note.hidden);
   assert.equal(d.activeElement,lens);
   lens.click();
   next.click();await frame();
   assert(note.hidden);assert.equal(strip.dataset.close,'false');
   assert(lens.textContent.includes('금빛 돔'));
   strip.dispatchEvent(event('ArrowRight'));await frame();
   assert(lens.textContent.includes('해 질 녘'));
   qa('.stop-walk button')[2].click();
   assert.equal(q('.stop-journal').dataset.step,'2');
   assert.equal(q('.walk-scenes').dataset.scene,'2');
 }
 assert.equal(q('.stop-count').textContent,'3 / 3');
 q('.stop-zoom').click();
 q('.stop-lightbox [data-shift="1"]').click();
 await frame();
 assert.equal(q('.stop-full img').src,q('.stop-photos [aria-current] img').src);
 q('.stop-close').click();
 assert.equal(q('.stop-count').textContent,'1 / 3');
 assert.equal(d.activeElement,q('.stop-zoom'));
 toggle.classList.remove('udo-start');
 await frame();
 assert.equal(q('.stop-guide').dataset.motion,'on');
 assert.equal(raw(),null);
 w.close();
 console.log(store+' showcase: gallery, motion switch, focus, details and cart isolation OK');
}
(async()=>{
for(const store of ['seomsonai','hundertwasser']){
 await checkShowcase(store);
 const meal=store==='seomsonai';
 const {window:w,d,q,qa,raw,total,key}=page(store);
 const cart=q('#basket'),open=q('.basket-open'), close=q('.basket-close');
 const adds=qa('[data-add]'),lines=qa('[data-sku]'), ids=adds.map(a=>a.dataset.add);
 assert.equal(q('.stop-home').href,w.location.href);
 assert.equal(q('.stop-home').textContent,'홈');
 assert(!q('form,input,textarea'));
 assert.equal(adds.length,meal?3:1);
 assert.equal(total(),0);assert(!open.hidden);assert(!q('.shelf-foot').hidden);
 open.click();assert(cart.open);assert(q('.basket-info').hidden);assert(q('.basket-summary').textContent.includes('비어'));
 close.click();assert(!cart.open);assert.equal(d.activeElement,open);
 for(const [idx,add] of adds.entries()) {
   assert(!add.hidden);add.click();assert(cart.open);
   assert.equal(total(),idx+1);assert.equal(qa('[data-count]')[1].textContent,String(idx+1));
   assert.equal(qa('[data-sku]:not([hidden])').length,idx+1);
   assert(!q('.basket-info').hidden);assert(q('.basket-info').textContent.includes(meal?'택배':'환불 예정'));
   assert(q('.basket-foot button').disabled);assert(q('.preview-shop button').disabled);
   close.click();assert.equal(d.activeElement,add);
 }
 const plus=lines[0].querySelector('[data-plus]'),minus=lines[0].querySelector('[data-minus]');
 open.click();assert(minus.disabled);plus.click();plus.click();plus.click();minus.click();
 assert.equal(total(),adds.length+2);assert.equal(lines[0].querySelector('[data-quantity]').textContent,'3');
 if(meal){
   assert.equal(qa('.parcel-options button').length,2);
   q('.parcel-options button:last-child').click();
   assert.equal(q('.parcel-options button:first-child').getAttribute('aria-pressed'),'false');
   assert(q('.parcel-note').textContent.includes('추가 운임'));
   q('.parcel-options button:first-child').click();
   assert(q('.parcel-note').textContent.includes('보관 방법'));
   q('[data-by="1"]').click();assert.equal(q('output').textContent,'16,000원');assert.equal(total(),5);
   assert(!q('#store').textContent.includes('16,000원'));assert(!cart.textContent.includes('16,000원'));
 }else{
   assert(!q('.parcel-options'));assert(cart.textContent.includes('기간 미정'));assert(d.body.textContent.includes('방문일 미지정'));
 }
 const persisted=raw();assert.equal(w.localStorage.length,1);
 assert.deepEqual(JSON.parse(persisted),Object.fromEntries(ids.map((id,i)=>[id,i===0?3:1])));
 const second=page(store,persisted);
 assert.equal(second.total(),total());second.q('.basket-open').click();assert.equal(second.q('[data-quantity]').textContent,'3');
 second.window.close();
 for(let i=0;i<101;i++)plus.click();
 assert(plus.disabled);assert.equal(total(),98+adds.length);
 for(const remove of qa('[data-remove]'))remove.click();
 assert.equal(raw(),null);assert.equal(total(),0);assert(q('.basket-info').hidden);
 assert.equal(d.activeElement,q('.basket-back'));close.click();
 w.localStorage.setItem(key,persisted); w.dispatchEvent(new w.StorageEvent('storage',{key}));assert.equal(total(),adds.length+2);
 w.localStorage.clear();w.dispatchEvent(new w.StorageEvent('storage',{key:null}));assert.equal(total(),0);
 adds[0].click();
 w.eval(axe.source);
 const result=await w.axe.run(d,{rules:{'color-contrast':{enabled:false},region:{enabled:false}}});
 assert.deepEqual(Array.from(result.violations,v=>v.id),[]);
 w.close();
 for(const corrupt of ['{',null,'{"x":3}','[]','{"constructor":7,"__proto__":2}',...["false",'"2"','-3','100','1.6'].map(n=>"{\""+ids[0]+"\":"+n+"}")] ){
  const bad=page(store,corrupt);assert.equal(bad.total(),0);bad.window.close();
 }
 for(const mode of ['disabled','full']){
  const ram=page(store,undefined,mode);
  ram.q('[data-add]').click();ram.q('[data-plus]').click();ram.q('.basket-close').click();ram.q('.basket-open').click();
  assert.equal(ram.total(),2);assert(ram.q('.basket-saved').textContent.includes('화면에서만'));ram.window.close();
 }
 console.log(store+' preview: list, quantity, deletion, modal focus, no checkout, no PII, storage recovery, persistence, cross-tab, axe OK');
}
})().catch(e=>{console.error(e);process.exitCode=1});
