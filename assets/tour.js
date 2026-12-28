/* Native page scroll drives a real perspective camera. No scroll interception. */
(() => {
  'use strict';
  const tour=document.querySelector('.tour');
  if(!tour || !('inert' in HTMLElement.prototype) || !window.HTMLDialogElement || !window.ResizeObserver)return;
  const all=(q,root=tour)=>Array.from(root.querySelectorAll(q)), get=(q,root=tour)=>root.querySelector(q);
  const stage=get('.stage'), title=get('.opening'), pins=get('.tour-pins'), places=all('.journey-stop');
  const marks=all('.tour-mark'), canvas=get('canvas'), first=get('.start-tour'), nav=get('.tour-progress');
  const trips=document.querySelector('.trip-popup');
  const view=document.querySelector('.album-view'), body=get('.album-body',view), slider=get('.gallery-control',view);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), conn=navigator.connection;
  const eco=()=>conn?.saveData || /^(slow-)?2g$/.test(conn?.effectiveType||'');
  const listen=get('.listen'), motion=get('.motion'), status=get('[role="status"]');
  const clamp=(a,l=0,h=1)=>Math.max(l,Math.min(h,a));
  let dwell=0, current=-1, pos=0, target=0, active=true, world, requested=false, failed=false;
  let px=0,py=0,dx=0,dy=0, time=1,last=0, raf=0, visible=true, busy=false;
  let step=1,origin=0, smooth=0, shown=-1;
  let moving=!reduced.matches&&!eco(), waves=null, foam=null, lastCue=-4000, selectedVideo;
  // Real readable anchors stay on articles without JS. Enhance them to scroll positions.
  marks.forEach((m,i)=>{places[i].removeAttribute('id');m.id=m.dataset.key});
  const tIndex=()=>marks.findIndex(m=>location.hash==='#'+m.id);
  const hashKey=()=> tIndex()>=0||location.hash==='#island';
  const travel=(y,animate=false)=>window.scrollTo({top:y,behavior:animate&&moving&&!reduced.matches?'smooth':'instant'});
  const destination=(i)=>i===0?tour:marks[i-1];
  function go(i,animate){
    const dest=destination(i);
    travel(dest.getBoundingClientRect().top+scrollY,animate);
    measure(!animate);
  }
  function press(button,on){button.setAttribute('aria-pressed',String(on))}
  function silence(){
    waves?.pause();foam?.pause();press(listen,false);
    listen.title='파도 소리 켜기';
  }
  listen.hidden=typeof Audio==='undefined';listen.title='파도 소리 켜기';
  listen.onclick=async()=>{
    if(!waves){
      waves=new Audio('/assets/udo-waves.mp3');waves.loop=true;waves.volume=.59;
      foam=new Audio('/assets/ride/udo-foam.mp3');foam.volume=.64;
      waves.addEventListener('error',()=>{silence();status.textContent='파도 소리를 불러올 수 없어요.'});
    }
    if(!waves.paused){silence();return}
    try{await waves.play();if(!visible||document.hidden)return silence();
      press(listen,true);listen.title='파도 소리 끄기';status.textContent='';
    }catch{status.textContent='파도 소리를 재생할 수 없어요.'}
  };
  function movie(){
    const play=visible&&!trips?.open&&moving&&!busy&&current>0&&(world||view.open)?get('video',view.open?view:places[current-1]):null;
    if(play===selectedVideo)return;
    selectedVideo?.pause();selectedVideo=play;
    if(!play)return;
    if(!play.getAttribute('src'))play.src=play.dataset.film;
    play.muted=true;
    play.play().then(()=>play.classList.add('loaded')).catch(()=>play.classList.remove('loaded'));
  }
  function switchTo(i){
    const was=current;current=i;
    clearTimeout(dwell);
    selectedVideo?.pause();selectedVideo=null;
    dwell=setTimeout(()=>{
      if(!visible||view.open||trips?.open)return;
      if(was>=0&&waves&&!waves.paused&&performance.now()-lastCue>2600&&moving){
        foam.currentTime=0;foam.play().catch(()=>{});lastCue=performance.now()
      }
      movie();
    },210);
    const focus=document.activeElement;
    const refocus=focus===first||pins.contains(focus)||places.some(p=>p.contains(focus))||(!i&&nav.contains(focus));
    first.hidden=i!==0;nav.hidden=i===0;
    [pins,title].forEach(el=>{el.classList.toggle('away',!!i);el.inert=!!i});
    places.forEach((item,n)=>{
      item.style.visibility='';item.classList.toggle('active',n+1===i);item.inert=n+1!==i;
    });
    all('a',nav).forEach((a,n)=>{if(n===i)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
    if(refocus&&!view.open)(i?get('h2',places[i-1]):first).focus({preventScroll:true});
  }
  function show(p){
    if(p===shown)return;
    shown=p;
    const i=Math.round(p);
    if(current!==i)switchTo(i);
    const d=Math.abs(i-p), f=clamp((d-(i?.202:.074))/(i?.205:.354));
    const opacity=1-f*f*(3-2*f);
    if(!i){
      title.style.opacity=pins.style.opacity=opacity;
      pins.inert=opacity<.2;
      title.style.transform='translateY('+(-f*28)+'px)';
    }else{
      const panel=places[i-1];
      panel.style.opacity=opacity;
      panel.style.visibility=opacity<.035?'hidden':'';
      panel.inert=opacity<.2;
      get('.story-letter',panel).style.translate='0 '+((i-p)*f*50)+'px';
    }
  }
  function queue(){if(!raf&&visible)raf=requestAnimationFrame(frame)}
  function stopGraphics(){
    failed=true;tour.classList.remove('is-3d');world?.dispose();world=undefined;
    motion.hidden=true;moving=false;tour.classList.remove('running');movie();measure(true)
  }
  function frame(stamp){
    raf=0;if(!visible)return;
    const dt=clamp((stamp-last)/1000,.001,.068);
    if(trips?.open||view.open)return;
    const cruising=Math.abs(target-pos)<.0001&&Math.abs(dx-px)+Math.abs(dy-py)<.004;
    if(moving&&cruising&&dt<.014)return queue();
    last=stamp;
    if(moving&&!busy&&!view.open)time+=dt;
    // Two cascaded low-pass filters suppress wheel notches. Integrating the
    // response over real frame time avoids any frame-count dependent snapping.
    const decay=Math.exp(-15*dt);
    const next=target+((pos-target)+(smooth-target)*15*dt)*decay;
    // Fast flicks and keyboard jumps need enough intermediate frames for
    // remounting. Longer jumps may cross multiple stores without stopping.
    const stride=dt*(1.30+1.94*Math.abs(target-pos));
    pos+=clamp(next-pos,-stride,stride);
    smooth=pos+clamp(target+(smooth-target)*decay-pos,-.22,.22);
    const speed=1-Math.exp(-8*dt);
    px+=speed*(dx-px);py+=speed*(dy-py);
    if(Math.abs(pos-target)<.0001&&Math.abs(smooth-target)<.0001)pos=smooth=target;
    if(!moving||reduced.matches){pos=smooth=Math.round(target);px=py=0}
    show(pos);
    if(world){
      try{
        world.frame(pos,time,px,py,false,target);
        if(world.ready&&!tour.classList.contains('is-3d'))tour.classList.add('is-3d')
      }catch(e){console.warn('Using the island postcards.',e);stopGraphics();return}
    }
    if((moving&&!busy&&!view.open&&(world||pos!==target))||(world&&!world.ready))queue()
  }
  function measure(force=false){
    const was=visible;
    visible=active&&!document.hidden;
    if(!visible){if(was){silence();movie()}return}
    // Give each storefront a resting area. No delayed scrollTo or wheel
    // interception, so a small reverse movement always retraces the same path.
    const raw=clamp((scrollY-origin)/step,0,4), n=Math.floor(raw);
    const fraction=raw-n, inset=n===0?.02:.103;
    target=n+clamp((fraction-inset)/(1-inset-.103));
    if(!was||force||!moving){
      pos=smooth=moving&&!reduced.matches?target:Math.round(target);
      show(pos);movie()
    }
    if(moving&&!world&&!failed&&!requested)requestWorld();
    queue()
  }
  function layout(){
    // Viewport/chrome changes never change the user's position in the animation.
    origin=scrollY+tour.getBoundingClientRect().top;
    step=Math.max(1,(marks[3].offsetTop-marks[0].offsetTop)/3);
    measure()
  }
  function requestWorld(){
    requested=true;
    const script=document.createElement('script');
    script.src=canvas.dataset.engine;
    script.onload=()=>{
      try{
        world=window.udoBuild(canvas);
        movie();queue()
      }catch{stopGraphics()}
    };
    script.onerror=stopGraphics;
    document.head.appendChild(script)
  }
  canvas.addEventListener('webglcontextlost',stopGraphics);
  function change(on){
    moving=on;tour.classList.toggle('running',on);press(motion,on);
    motion.title=on?'애니메이션 멈추기':'애니메이션 시작';
    if(!on){selectedVideo?.pause();selectedVideo=null;foam?.pause()}
    measure(true);movie();
  }
  motion.hidden=false;motion.onclick=()=>change(!moving);
  reduced.addEventListener('change',()=>change(!reduced.matches&&!eco()));
  conn?.addEventListener('change',()=>{if(eco())change(false)});
  stage.addEventListener('pointermove',e=>{
    if(!moving||e.pointerType!=='mouse'||view.open||!world)return;
    dx=(e.clientX/innerWidth-.5)*.93;dy=(e.clientY/innerHeight-.5)*.85;queue()
  });
  stage.addEventListener('pointerleave',()=>{dx=dy=0;queue()});
  let album,owner,page=0;
  function slide(index){
    const frames=all('figure',album);
    page=(index+frames.length)%frames.length;
    frames.forEach((f,i)=>f.hidden=i!==page);
    get('[role=status]',body).textContent=(page+1)+' / '+frames.length;
    busy=page!==0;movie()
  }
  const [close,prev,next]=all('button',view);
  close.onclick=()=>view.close();
  prev.onclick=()=>slide(page-1);next.onclick=()=>slide(page+1);
  view.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')prev.click();if(e.key==='ArrowRight')next.click()});
  view.addEventListener('click',e=>{if(e.target===view){const r=view.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)view.close()}});
  view.addEventListener('close',()=>{
    body.append(slider);owner.append(album);busy=false;last=0;all('figure',album).forEach(f=>f.hidden=false);movie();measure(true);queue()
  });
  places.forEach(item=>{
    for(const b of all('.see,.glass',item)){
      b.hidden=false;
      b.onclick=()=>{
        owner=item;album=get('.album',item);
        get('h2',view).textContent=get('h2',item).textContent;
        body.prepend(album);get('.frames',album).append(slider);view.showModal();view.scrollTop=0;slide(0);close.focus({preventScroll:true});
      }
    }
  });
  tour.classList.add('on');
  layout();
  let touchStart;
  body.addEventListener('touchstart',e=>{
    const t=e.touches[0];
    touchStart=e.touches.length===1&&e.target.closest('.frames')?[t.clientX,t.clientY]:null;
  },{passive:true});
  body.addEventListener('touchend',e=>{
    if(!touchStart||e.touches.length)return;
    const t=e.changedTouches[0],x=touchStart[0]-t.clientX,y=touchStart[1]-t.clientY;
    touchStart=null;
    if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.7)slide(page+Math.sign(x));
  },{passive:true});
  function follow(){
    if(hashKey())go(tIndex()+1,false);
    else if(location.hash==='#brands')go(1,false);
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    if(a.origin!==location.origin || a.pathname!==location.pathname||a.closest('dialog'))return;
    const idx=marks.findIndex(m=>'#'+m.id===a.hash);
    if(idx<0&&a.hash!=='#island')return;
    e.preventDefault();
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    go(idx+1,true)
  });
  window.addEventListener('hashchange',follow);
  window.addEventListener('scroll',()=>measure(),{passive:true});
  window.addEventListener('resize',layout);
  document.addEventListener('tour:overlay',()=>{movie();last=0;queue()});
  window.addEventListener('pagehide',()=>{active=false;measure()});
  window.addEventListener('pageshow',()=>{active=true;measure(true)});
  document.addEventListener('visibilitychange',()=>measure(true));
  change(moving);follow()
})();
