/* Native page scroll drives a real perspective camera. No scroll interception. */
(() => {
  'use strict';
  const tour=document.querySelector('.tour');
  if(!tour || !('inert' in HTMLElement.prototype) || !window.HTMLDialogElement || !window.ResizeObserver)return;
  const all=(q,root=tour)=>Array.from(root.querySelectorAll(q)), get=(q,root=tour)=>root.querySelector(q);
  const stage=get('.stage'), title=get('.opening'), pins=get('.tour-pins'), places=all('.journey-stop');
  const marks=all('.tour-mark'), canvas=get('canvas'), first=get('.start-tour'), nav=get('.tour-progress');
  const trips=document.querySelector('.trip-popup'), about=document.querySelector('.sun-card[aria-labelledby="sun-name"]'), sun=get('.sun-link');
  const inquiry=document.querySelector('.join-card'), join=document.querySelector('.join-link');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), conn=navigator.connection;
  const eco=()=>conn?.saveData || /^(slow-)?2g$/.test(conn?.effectiveType||'');
  const listen=get('.listen'), motion=get('.motion'), status=get('[role="status"]');
  const ride=get('.ride-through'), golden=get('.golden'), rideLabel=get('b',ride), lightLabel=get('span',golden);
  const clamp=(a,l=0,h=1)=>Math.max(l,Math.min(h,a));
  let dwell=0, current=-1, pos=0, target=0, active=true, world, requested=false, failed=false;
  let px=0,py=0,dx=0,dy=0, time=1,last=0, raf=0, visible=true;
  let step=1,origin=0, velocity=0, shown=-1;
  let turn=0, reverse=false;
  let moving=!reduced.matches&&!eco(), waves=null, foam=null, lastCue=-4000;
  let leg=null, shade=0, chosen=null, sunset=false;
  // Drive the actual scroll position. A wheel, swipe or key can take over
  // where the camera is without toggling scroll snap or locking the body.
  function rideState(){
    const running=!!leg;
    press(ride,running);
    rideLabel.textContent=running?'여행 멈춤':current===4?'다시 여행':'자동 여행';
    ride.title=running?'자동 여행 멈추기':'네 곳을 차례로 둘러보기';
    ride.hidden=!world?.ready||!moving||reduced.matches;
  }
  function cancel(){
    if(!leg)return;
    leg=null;rideState()
  }
  function journey(from){
    return {from,to:from>=3.90?0:Math.floor(from+.1)+1,elapsed:0}
  }
  ride.onclick=()=>{
    if(leg)return cancel();
    if(ride.hidden)return;
    // Discard a previous chapter anchor before native history restoration.
    if(hashKey()&&location.hash)history.replaceState(history.state,'',location.pathname+location.search);
    leg=journey(clamp((scrollY-origin)/step,0,4));
    rideState();queue()
  };
  function advance(dt){
    const {from,to}=leg;
    leg.elapsed+=dt;
    const duration=to===0?4.45:Math.max(.9,(to-from)*2.58);
    const f=clamp(leg.elapsed/duration);
    const distance=from+(to-from)*f*f*(3-2*f);
    const top=origin+distance*step;
    if(Math.abs(top-scrollY)>.51){travel(top);measure()}
    if(leg.elapsed>duration+(to===0?1.05:to===4?.85:4.9)){
      if(to===4)cancel();
      else leg=journey(to)
    }
  }
  window.addEventListener('wheel',cancel,{passive:true});
  window.addEventListener('touchmove',cancel,{passive:true});
  window.addEventListener('pointerdown',e=>{
    if(leg&&!e.target.closest('.ride-through,.tour-tools'))cancel()
  },{passive:true});
  document.addEventListener('keydown',e=>{
    if(['Escape','ArrowUp','ArrowDown','PageUp','PageDown','Home','End','Tab'].includes(e.key)||e.key===' '&&e.target!==ride)cancel();
  });
  golden.onclick=()=>{
    chosen=sunset?0:1;
    updateLight(0);queue()
  };
  function updateLight(dt){
    const u=clamp((pos-2.76)/1.18);
    const target=chosen??(u*u*(3-2*u));
    if(sunset!==(target>=.5)){
      sunset=target>=.5;
      press(golden,sunset);
      lightLabel.textContent=sunset?'낮 보기':'노을 보기';
      golden.title=lightLabel.textContent;
      tour.classList.toggle('sunset',sunset);
    }
    shade+=moving&&!reduced.matches?(target-shade)*(1-Math.exp(-dt*3.7)):target-shade;
    if(Math.abs(target-shade)<.0008)shade=target
  }
  // Real readable anchors stay on articles without JS. Enhance them to scroll positions.
  marks.forEach((m,i)=>{places[i].removeAttribute('id');m.id=m.dataset.key});
  const tIndex=()=>marks.findIndex(m=>location.hash==='#'+m.id);
  const hashKey=()=> tIndex()>=0||location.hash==='#island';
  const travel=(y,animate=false)=>window.scrollTo({top:y,behavior:animate&&moving&&!reduced.matches?'smooth':'instant'});
  const destination=(i)=>i===0?tour:marks[i-1];
  function go(i,animate){
    cancel();
    const dest=destination(i);
    travel(dest.getBoundingClientRect().top+scrollY,animate);
    measure(!animate);
  }
  function press(button,on){button.setAttribute('aria-pressed',String(on))}
  // Separate visitor choices. An earlier mute also silences the new music
  // on the first visit, until the visitor explicitly enables that track.
  function preference(key,initial){
    try{
      const value=window.localStorage.getItem(key);
      return value===null?initial:value==='on';
    }catch{return initial}
  }
  const waveKey='udo-wave-sound',musicKey='udo-piano-sound';
  const wavesDefault=preference(waveKey,true);
  // Earshot v1.0.0, rendered locally: one short water pop per map stop.
  // Preload only after the surf actually starts, never on a blocked request.
  const bubbles=[];
  let lastBubble=-1000,lastBrand=-1,activeBubble;
  function loadBubbles(){
    if(bubbles.length||eco()||!window.HTMLAudioElement)return;
    for(let i=1;i<=4;i++){
      const sound=new Audio('/assets/ride/port-pop-'+i+'.mp3');
      sound.preload='auto';sound.volume=.72;
      bubbles.push(sound)
    }
  }
  function quietBubbles(){
    activeBubble?.pause();activeBubble=null
  }
  function bubble(i){
    if(!visible||document.hidden||pins.inert||!waves||waves.paused||eco())return;
    const now=performance.now();
    if(now-lastBubble<(i===lastBrand?470:175))return;
    loadBubbles();
    const sound=bubbles[i];
    if(!sound||sound.error)return;
    lastBubble=now;lastBrand=i;
    quietBubbles();activeBubble=sound;
    try{
      sound.currentTime=0;
      sound.play().catch(()=>{})
    }catch{/* A missing cue must never interrupt navigation. */}
  }
  for(const selector of ['.port-link','.store-hit']){
    all(selector,pins).forEach((link,i)=>{
      link.addEventListener('pointerenter',e=>{
        if(e.pointerType!=='touch')bubble(i)
      },{passive:true});
      link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))bubble(i)});
      // A tap is confirmed on click, not when the user starts scrolling.
      link.addEventListener('click',e=>{if(!e.defaultPrevented)bubble(i)},{passive:true})
    })
  }
  listen.setAttribute('aria-description','파도 소리와 여행지에 마우스를 올리거나 탭할 때 나는 효과음을 함께 켜거나 끕니다.');

  function track(button,key,label,url,volume,initial){
    let enabled=!eco()&&initial, audio, pending=false, retry=false, playing=false;
    const show=on=>{
      playing=on;
      press(button,on);
      button.title=retry?label+' 자동 재생이 차단됐어요. 눌러서 켜세요.':label+(on?' 끄기':' 켜기');
    };
    function stop(){
      audio?.pause();
      if(button===listen){foam?.pause();quietBubbles()}
      show(false)
    }
    function error(){
      retry=enabled=false;
      stop();
      status.textContent=label+' 재생에 실패했어요. 버튼을 눌러 다시 시도해 주세요.'
    }
    async function start(){
      if(!enabled||button.hidden||pending||playing||!visible||document.hidden)return;
      pending=true;
      retry=false;
      try{
        if(!audio||audio.error){
          const source=new Audio(url);
          audio=source;audio.loop=true;audio.volume=volume;
          if(button===listen){
            waves=audio;
            foam=new Audio('/assets/ride/udo-foam.mp3');foam.volume=.26;
          }
          source.addEventListener('error',()=>{if(audio===source)error()});
          source.addEventListener('pause',()=>{if(audio===source&&source.paused)show(false)});
        }
        await audio.play();
        if(!enabled||!visible||document.hidden)return stop();
        show(!audio.paused);
        if(button===listen&&!audio.paused)loadBubbles();
        status.textContent='';
      }catch(e){
        retry=enabled&&e.name==='NotAllowedError';
        show(false);
        if(retry)status.textContent='브라우저에서 자동 재생을 막았어요. 화면을 누르면 소리가 시작됩니다.';
        else if(e.name!=='AbortError')error();
      }finally{pending=false}
    }
    button.hidden=typeof Audio==='undefined';
    button.onclick=()=>{
      enabled=!playing&&!pending;
      try{window.localStorage.setItem(key,enabled?'on':'off')}catch{}
      if(!enabled){retry=false;stop();return}
      return start()
    };
    show(false);
    return {start,stop,unlock(){if(retry)start()}}
  }
  const piano=get('.piano');
  const soundscape=[
    track(listen,waveKey,'파도 소리와 효과음','/assets/udo-waves.mp3',.32,wavesDefault),
    track(piano,musicKey,'배경 음악','/assets/ride/island-breeze.mp3',.37,preference(musicKey,wavesDefault))
  ];
  function startSound(){soundscape.forEach(track=>track.start())}
  function silence(){soundscape.forEach(track=>track.stop())}
  function unlock(e){
    // A tap on one audio control should never activate the other.
    if(listen===e.target||listen.contains(e.target)||piano===e.target||piano.contains(e.target))return;
    if(e.type==='keydown'&&(e.ctrlKey||e.metaKey||e.altKey||e.repeat||['Shift','Control','Alt','Meta','Escape'].includes(e.key)))return;
    soundscape.forEach(track=>track.unlock())
  }
  // Media permission differs by browser: mouse on press, touch on release.
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)unlock(e)},{capture:true,passive:true});
  window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')unlock(e)},{capture:true,passive:true});
  window.addEventListener('click',unlock,true);
  window.addEventListener('touchend',unlock,{capture:true,passive:true});
  window.addEventListener('keydown',unlock,true);
  startSound();
  // Load each storefront film after
  // the posters, stagger the overview, and pause everything off camera.
  const films=places.map(place=>get('video',place));
  const pending=new Map();
  function halt(film){
    clearTimeout(pending.get(film));
    pending.delete(film);
    if(!film.paused)film.pause();
  }
  function startFilm(film){
    pending.delete(film);
    if(!film.paused||film.error)return;
    film.muted=true;
    if(!film.getAttribute('src'))film.src=film.dataset.film;
    film.play().then(()=>film.classList.add('loaded')).catch(()=>{
      if(film.paused)film.classList.remove('loaded');
    });
  }
  function movie(){
    const active=visible&&!about.open&&!inquiry.open&&!trips?.open&&moving&&
      (world?.ready||(failed&&current>0));
    // Limit parallel 1440px decodes on constrained devices. Each stop still
    // gets the original full-resolution clip when it comes into focus.
    const wide=active&&current===0&&!eco()&&
      !/3g/.test(conn?.effectiveType||'')&&!(navigator.deviceMemory<=4)&&
      !(navigator.hardwareConcurrency<=4);
    films.forEach((film,i)=>{
      if(!film)return;
      if(!active||(!wide&&i!==current-1))return halt(film);
      if(wide){
        if(!pending.has(film)&&film.paused)
          pending.set(film,setTimeout(()=>startFilm(film),350+i*325));
      }else{
        clearTimeout(pending.get(film));
        startFilm(film);
      }
    });
  }
  function switchTo(i){
    const was=current;current=i;
    clearTimeout(dwell);
    films.forEach((film,index)=>{
      if(film&&index!==i-1)halt(film);
    });
    dwell=setTimeout(()=>{
      if(!visible||about.open||inquiry.open||trips?.open)return;
      if(was>=0&&waves&&!waves.paused&&performance.now()-lastCue>2600&&moving){
        foam.currentTime=0;foam.play().catch(()=>{});lastCue=performance.now()
      }
      movie();
    },210);
    const focus=document.activeElement;
    const refocus=focus===first||title.contains(focus)||pins.contains(focus)||places.some(p=>p.contains(focus))||(!i&&nav.contains(focus));
    first.hidden=i!==0;nav.hidden=i===0;
    tour.classList.toggle('at-stop',i!==0);
    rideState();
    [pins,title].forEach(el=>{el.classList.toggle('away',!!i);el.inert=!!i});
    places.forEach((item,n)=>{
      item.style.visibility='';item.classList.toggle('active',n+1===i);item.inert=n+1!==i;
    });
    all('a',nav).forEach((a,n)=>{if(n===i)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
    if(refocus)(i?get('h2',places[i-1]):first).focus({preventScroll:true});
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
      title.inert=pins.inert=opacity<.2;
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
    // A WebGL failure still leaves a usable video player at each stop.
    cancel();ride.hidden=golden.hidden=true;measure(true)
  }
  function frame(stamp){
    raf=0;if(!visible)return;
    if(trips?.open||about.open||inquiry.open){cancel();return}
    // Consume every display callback, including 120/144 Hz. Only the initial
    // frame after a suspended tab uses a nominal time step.
    const dt=last?clamp((stamp-last)/1000,0,.06):1/120;
    last=stamp;
    if(leg)advance(dt);
    if(moving)time+=dt;
    // Analytic critically damped spring. Bound the velocity, not the target,
    // so rapid wheel events can be reversed without jumping to another stop.
    const error=pos-target, rate=12.5, decay=Math.exp(-rate*dt);
    const impulse=velocity+rate*error;
    const next=target+(error+impulse*dt)*decay;
    const limit=1.25+Math.min(1.7,Math.abs(error)*.67);
    const stride=clamp(next-pos,-limit*dt,limit*dt);
    // Decide from the spring, not from individual wheel events. A small
    // correction while settling mustn't send the scooter into another U-turn.
    const stop=Math.round(pos), delta=Math.abs(pos-stop), intent=Math.abs(target-stop);
    const parking=delta<.147 && intent<.147;
    const onFoot=world?.mounted===false;
    const approaching=delta<.035 && intent<.035;
    const correction=Math.abs(error)<.009;
    if(!world||!moving||reduced.matches){
      turn=0;reverse=false;
    }else if(!onFoot){
      if(parking && (approaching||correction)) reverse=false;
      else if(!correction && stride*error<0) reverse=stride<0;
      // Turn through the camera-facing side of the path. Reversing the
      // request mid-pivot retraces the same arc without snapping the pose.
      turn=clamp(turn+(reverse?1:-1)*dt/.34);
    }
    // Let the camera finish settling over the flat end of the path while
    // parking. Never rotate the furniture or drag a diner away from a table.
    const boarding=onFoot && intent>.185;
    const turning=turn>0 && turn<1 && !approaching;
    const jitter=!onFoot && !parking && correction && (reverse?stride>0:stride<0);
    if(boarding || turning || jitter){
      velocity=0;
    }else{
      velocity=clamp((velocity-impulse*rate*dt)*decay,-limit,limit);
      pos=clamp(pos+stride,0,4);
    }
    const speed=1-Math.exp(-8*dt);
    px+=speed*(dx-px);py+=speed*(dy-py);
    if(Math.abs(pos-target)<.00005&&Math.abs(velocity)<.001){pos=target;velocity=0}
    if(failed||!moving||reduced.matches){pos=Math.round(target);velocity=px=py=0}
    show(pos);
    if(world){
      try{
        updateLight(dt);
        world.frame(pos,time,px,py,false,target,shade,turn*turn*(3-2*turn));
        if(world.ready&&!tour.classList.contains('is-3d')){
          tour.classList.add('is-3d');
          golden.hidden=false;golden.title=lightLabel.textContent;rideState();movie()
        }
      }catch(e){console.warn('Using the island postcards.',e);stopGraphics();return}
    }
    if(world&&(moving||!world.ready))queue()
  }
  function measure(force=false){
    const was=visible;
    visible=active&&!document.hidden;
    if(!visible){cancel();if(was){silence();movie()}return}
    if(!was)startSound();
    // Give each storefront a resting area. No delayed scrollTo or wheel
    // interception, so a small reverse movement always retraces the same path.
    const raw=clamp((scrollY-origin)/step,0,4), n=Math.floor(raw);
    const fraction=raw-n, inset=n===0?.02:.103;
    target=n+clamp((fraction-inset)/(1-inset-.103));
    if(!was||force||!moving||failed){
      turn=0;reverse=false;
      velocity=last=0;pos=moving&&!reduced.matches&&!failed?target:Math.round(target);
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
        world=window.udoBuild(canvas,queue);
        queue()
      }catch{stopGraphics()}
    };
    script.onerror=stopGraphics;
    document.head.appendChild(script)
  }
  canvas.addEventListener('webglcontextlost',stopGraphics);
  function change(on){
    cancel();moving=on;rideState();tour.classList.toggle('running',on);press(motion,on);
    motion.title=on?'애니메이션 멈추기':'애니메이션 시작';
    if(!on)foam?.pause();
    measure(true);movie();
  }
  motion.hidden=false;motion.onclick=()=>change(!moving);
  reduced.addEventListener('change',()=>change(!reduced.matches&&!eco()));
  conn?.addEventListener('change',()=>{if(eco())change(false)});
  stage.addEventListener('pointermove',e=>{
    if(!moving||e.pointerType!=='mouse'||!world)return;
    dx=(e.clientX/innerWidth-.5)*.93;dy=(e.clientY/innerHeight-.5)*.85;queue()
  });
  stage.addEventListener('pointerleave',()=>{dx=dy=0;queue()});
  sun.setAttribute('aria-haspopup','dialog');
  sun.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    e.preventDefault();about.showModal();about.scrollTop=0;movie();
  });
  get('button',about).onclick=()=>about.close();
  about.addEventListener('click',e=>{
    if(e.target!==about)return;
    const r=about.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)about.close();
  });
  about.addEventListener('close',()=>{last=0;movie();queue()});
  join.setAttribute('aria-haspopup','dialog');
  join.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    e.preventDefault();inquiry.showModal();inquiry.scrollTop=0;movie();
  });
  get('button',inquiry).onclick=()=>inquiry.close();
  inquiry.addEventListener('click',e=>{
    if(e.target!==inquiry)return;
    const r=inquiry.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)inquiry.close();
  });
  inquiry.addEventListener('close',()=>{last=0;movie();queue()});
  // Font loading, device rotation and larger text can change the notice height.
  const notice=get('.seller-strip');
  if(notice && window.ResizeObserver.prototype.observe){
    const fitNotice=()=>tour.style.setProperty('--strip-height',notice.offsetHeight+'px');
    new window.ResizeObserver(fitNotice).observe(notice,{box:'border-box'});
    fitNotice()
  }
  // The native summary works by tap or keyboard even without hover support.
  const help=get('.seller-disclosure');
  if(help && 'open' in help){
    const summary=get('summary',help);
    let timer;
    const dismiss=()=>{
      clearTimeout(timer);
      help.open=false;
    };
    notice.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='mouse')return;
      clearTimeout(timer);
      timer=setTimeout(()=>{if(!title.inert)help.open=true},160);
    });
    notice.addEventListener('pointerleave',e=>{
      if(e.pointerType!=='mouse')return;
      clearTimeout(timer);
      if(!help.contains(document.activeElement))timer=setTimeout(dismiss,140);
    });
    summary.addEventListener('click',()=>clearTimeout(timer));
    help.addEventListener('focusin',()=>clearTimeout(timer));
    help.addEventListener('focusout',e=>{
      if(!help.contains(e.relatedTarget))dismiss();
    });
    document.addEventListener('pointerdown',e=>{
      if(!notice.contains(e.target))dismiss();
    });
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||!help.open)return;
      if(help.contains(document.activeElement))summary.focus({preventScroll:true});
      dismiss();
    });
    window.addEventListener('scroll',dismiss,{passive:true});
  }
  const ferry=get('.ferry-link');
  if(ferry && window.ResizeObserver?.prototype.observe){
    new ResizeObserver(()=>{
      ferry.style.setProperty('--half-bubble',ferry.offsetWidth/2+'px');
    }).observe(ferry,{box:'border-box'});
  }
  tour.classList.add('on');
  layout();
  function follow(){
    if(hashKey())go(tIndex()+1,false);
    else if(location.hash==='#brands')go(1,false);
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(a)cancel();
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
  document.addEventListener('tour:overlay',()=>{cancel();movie();last=0;queue()});
  window.addEventListener('pagehide',()=>{active=false;measure()});
  window.addEventListener('pageshow',()=>{active=true;measure(true)});
  document.addEventListener('visibilitychange',()=>measure(true));
  change(moving);follow()
})();
