(function(){
  var d=document.documentElement, hero=document.getElementById('hero'), head=document.getElementById('site-nav');
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SLIDE=3800;

  /* entrance: plays as the loader's paper tears open, or straight away on repeat visits */
  function enter(){ hero.classList.add('is-in'); countUp(); startSlides(); }
  if(d.classList.contains('sw-loading')){
    var mo=new MutationObserver(function(){ if(!d.classList.contains('sw-loading')){ mo.disconnect(); enter(); } });
    mo.observe(d,{attributes:true,attributeFilter:['class']});
  } else requestAnimationFrame(function(){ requestAnimationFrame(enter); });

  /* header: ink logo over the orange hero, white bar once past it; the dock waits until then too */
  var dock=document.getElementById('floatingDock');
  new IntersectionObserver(function(es){
    var over=es[0].isIntersecting;
    head.classList.toggle('on-hero',over); head.classList.toggle('is-scrolled',!over);
    if(dock) dock.classList.toggle('hx-hide',over);
  },{rootMargin:'-72px 0px 0px 0px'}).observe(hero);

  /* stats count up once, timed with the foot's entrance */
  function countUp(){
    hero.querySelectorAll('.hx-stat [data-to]').forEach(function(el){
      var to=parseFloat(el.dataset.to), dec=+(el.dataset.dec||0);
      if(reduce) return;
      var t0=performance.now()+700, dur=1400;
      el.textContent=(0).toFixed(dec);
      (function step(now){
        var p=Math.min(1,Math.max(0,(now-t0)/dur)), e=1-Math.pow(1-p,3);
        el.textContent=(to*e).toFixed(dec);
        if(p<1) requestAnimationFrame(step);
      })(performance.now());
    });
  }

  /* the work window: full banners, caption + per-slide progress ticks; pauses on hover/focus */
  var work=hero.querySelector('.hx-work'), win=work&&work.querySelector('.hx-window');
  var imgs=win?[].slice.call(win.querySelectorAll('img')):[], ticks=work?[].slice.call(work.querySelectorAll('.hx-ticks i')):[];
  var nameEl=work&&work.querySelector('.hx-cap-name'), idxEl=work&&work.querySelector('.hx-cap-i');
  var i=0, paused=false, timer=null, left=SLIDE, startedAt=0;
  work&&work.style.setProperty('--hx-slide',SLIDE+'ms');
  function show(n){
    imgs[i].classList.remove('is-on'); ticks[i]&&ticks[i].classList.remove('is-on');
    ticks.forEach(function(t,k){ t.classList.toggle('is-done',k<n); });
    i=n; imgs[i].classList.add('is-on');
    if(ticks[i]){ ticks[i].classList.remove('is-on'); void ticks[i].offsetWidth; ticks[i].classList.add('is-on'); }
    var im=imgs[i];
    win.href=nameEl.href=im.dataset.href; nameEl.textContent=im.dataset.name; idxEl.textContent=i+1;
    win.setAttribute('aria-label','See the '+im.dataset.name+' case study');
  }
  function schedule(ms){ clearTimeout(timer); startedAt=performance.now(); left=ms; timer=setTimeout(function(){ show((i+1)%imgs.length); schedule(SLIDE); },ms); }
  function startSlides(){
    if(imgs.length<2||reduce) return;
    if(ticks[0]){ ticks[0].classList.remove('is-on'); void ticks[0].offsetWidth; ticks[0].classList.add('is-on'); }
    schedule(SLIDE);
  }
  function pause(){ if(paused||!timer) return; paused=true; clearTimeout(timer); left-=performance.now()-startedAt; work.classList.add('is-paused'); }
  function resume(){ if(!paused) return; paused=false; work.classList.remove('is-paused'); schedule(Math.max(200,left)); }
  if(work){
    ['mouseenter','focusin'].forEach(function(e){ work.addEventListener(e,pause); });
    ['mouseleave','focusout'].forEach(function(e){ work.addEventListener(e,resume); });
    document.addEventListener('visibilitychange',function(){ document.hidden?pause():resume(); });
  }

  /* menu: paper sheet with a torn edge; Esc or the scrim closes it; focus returns to the button */
  var menu=document.getElementById('hx-menu'), btn=head.querySelector('.hx-menu-btn');
  var tear=menu.querySelector('.hx-tear path');
  if(tear){
    var p='M0 0L1000 0L1000 10', y=10;
    for(var x=1000;x>=0;x-=8){ y=Math.max(3,Math.min(24,y+(Math.random()-.5)*7)); p+='L'+x+' '+y.toFixed(1); }
    tear.setAttribute('d',p+'L0 0Z');
  }
  function open(){
    menu.classList.add('is-open'); menu.setAttribute('aria-hidden','false'); btn.setAttribute('aria-expanded','true');
    d.style.overflow='hidden'; setTimeout(function(){ menu.querySelector('.hx-close').focus(); },60);
  }
  function close(){
    menu.classList.remove('is-open'); menu.setAttribute('aria-hidden','true'); btn.setAttribute('aria-expanded','false');
    d.style.overflow=''; btn.focus();
  }
  btn.addEventListener('click',open);
  menu.querySelectorAll('[data-hx-close]').forEach(function(el){ el.addEventListener('click',close); });
  addEventListener('keydown',function(e){ if(e.key==='Escape'&&menu.classList.contains('is-open')) close(); });
})();
