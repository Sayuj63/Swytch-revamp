(function(){
  var d=document.documentElement, L=document.getElementById('sw-loader');
  if(!L) return;
  if(!d.classList.contains('sw-loading')){ L.remove(); return; }
  clearTimeout(window.__swlT);
  if('scrollRestoration' in history) history.scrollRestoration='manual';
  scrollTo(0,0);

  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* intro timings mirror loader.css: pieces at 0 / 380 / 760 / 1140ms (900ms each),
     wordmark at 1700ms, intro done at 2800ms. The paper only tears once the intro has
     played AND every asset on the page has loaded (or CAP is hit on a slow network). */
  var WORD_AT=1700, INTRO=reduce?600:2800, CRACK=400, TEAR=1800, CAP=8000;
  var t0=performance.now();
  var brand=L.querySelector('.swl-brand'), mark=L.querySelector('.swl-mark');
  var target=document.querySelector('[data-swl-target]');

  /* preload everything the page shows: every <img> (lazy ones too), CSS background
     images and every declared font face, so nothing pops in after the tear */
  var pending=0, ready={dom:0,load:0,fonts:0};
  function track(el){
    pending++;
    var done=function(){pending--;};
    el.addEventListener('load',done,{once:true});
    el.addEventListener('error',done,{once:true});
  }
  function preloadAll(){
    document.querySelectorAll('img').forEach(function(im){
      if(im.getAttribute('loading')==='lazy') im.loading='eager';
      if(!im.complete) track(im);
    });
    var seen={};
    [].forEach.call(document.styleSheets,function(sh){
      var rules; try{rules=sh.cssRules;}catch(e){return;}
      [].forEach.call(rules||[],function(r){
        var bg=r.style&&r.style.backgroundImage;
        (bg&&bg.match(/url\((['"]?)([^'")]+)\1\)/g)||[]).forEach(function(u){
          u=u.replace(/^url\((['"]?)|(['"]?)\)$/g,'');
          if(u.indexOf('data:')===0||seen[u]) return;
          seen[u]=1; var im=new Image(); track(im); im.src=u;
        });
      });
    });
  }
  function allLoaded(){return ready.dom&&ready.load&&ready.fonts&&pending<=0;}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ready.dom=1;preloadAll();size();});
  else {ready.dom=1;preloadAll();}
  if(document.readyState==='complete') ready.load=1; else addEventListener('load',function(){ready.load=1;});
  if(document.fonts&&document.fonts.ready){
    try{document.fonts.forEach(function(f){f.load().catch(function(){});});}catch(e){}
    document.fonts.ready.then(function(){ready.fonts=1;});
  } else ready.fonts=1;

  /* size the loader brand as k × the header logo, so the flight is a single uniform scale */
  var k=3;
  function size(){
    target=target||document.querySelector('[data-swl-target]');
    var fs=16,fw=800,ls=-0.3,gap=8,mw=24;
    if(target){
      var cs=getComputedStyle(target), m=target.querySelector('svg,img');
      fs=parseFloat(cs.fontSize); fw=cs.fontWeight; ls=parseFloat(cs.letterSpacing)||0;
      gap=parseFloat(cs.columnGap)||0; if(m) mw=m.getBoundingClientRect().width;
      var navW=target.getBoundingClientRect().width||200;
      k=Math.max(1.4,Math.min(3,innerWidth*0.72/navW,innerHeight*0.11/mw));   // fits short landscape screens too
    }
    var s=brand.style;
    s.setProperty('--swl-fs',fs*k+'px'); s.setProperty('--swl-fw',fw);
    s.setProperty('--swl-ls',ls*k+'px'); s.setProperty('--swl-gap',gap*k+'px');
    s.setProperty('--swl-mw',mw*k+'px');
  }
  size();
  /* centre the mark alone until the wordmark arrives, then centre the pair */
  function centre(withWord){
    var w=brand.offsetWidth, h=brand.offsetHeight, m=mark.getBoundingClientRect().width;
    var x=withWord?-w/2:-m/2;
    brand.style.setProperty('--swl-start','translate3d('+x+'px,'+(-h/2)+'px,0) scale(1)');
    brand.style.setProperty('--swl-nudge','translate3d('+x+'px,'+(-h/2-18)+'px,0) scale(1)');
  }
  centre(false);

  /* paper grain: one small noise tile, drawn once */
  try{
    var g=document.createElement('canvas'); g.width=g.height=140;
    var gx=g.getContext('2d'), id=gx.createImageData(140,140);
    for(var i=0;i<id.data.length;i+=4){var v=Math.random()*255|0;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=Math.random()<.5?10:0;}
    gx.putImageData(id,0,0);
    L.style.setProperty('--swl-grain','url('+g.toDataURL()+')');
  }catch(e){}

  /* the tear: one jagged diagonal, shared by both halves, with white fibres along each torn edge */
  function buildTear(){
    var W=innerWidth, H=innerHeight, mob=W<700;
    var yL=H*(mob?.74:.8), yR=H*(mob?.62:.58), n=Math.ceil(W/5), ph=Math.random()*6, walk=0, pts=[];
    for(var i=0;i<=n;i++){
      var t=i/n, x=t*W;
      walk=Math.max(-9,Math.min(9,walk+(Math.random()-.5)*3));
      var tooth=Math.random()<.07?(Math.random()-.5)*14:0;   // the odd sharp snag
      var y=yL+(yR-yL)*t+Math.sin(t*Math.PI*2.4+ph)*H*.035+Math.sin(t*Math.PI*9+ph*2)*H*.006
            +walk+tooth+(Math.random()-.5)*2.6;
      pts.push([x,y]);
    }
    /* fibres: a ragged white band of varying depth (4–18px) along each torn edge */
    function fibre(dir){var w=8;return pts.map(function(p){
      w=Math.max(4,Math.min(18,w+(Math.random()-.5)*5));
      return p[0].toFixed(1)+' '+(p[1]+dir*(w+Math.random()*3)).toFixed(1);});}
    var edge=pts.map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1);}), topF=fibre(1), botF=fibre(-1);
    function poly(top,ln){return top
      ? "path('M0 0L"+W+" 0L"+ln.slice().reverse().join('L')+"Z')"
      : "path('M"+ln.join('L')+"L"+W+" "+H+"L0 "+H+"Z')";}
    var T=L.querySelector('.swl-top'), B=L.querySelector('.swl-bot');
    T.querySelector('.swl-fiber').style.clipPath=poly(true,topF);
    T.querySelector('.swl-sheet').style.clipPath=poly(true,edge);
    B.querySelector('.swl-fiber').style.clipPath=poly(false,botF);
    B.querySelector('.swl-sheet').style.clipPath=poly(false,edge);
    /* far enough to clear the screen even after the peel rotation swings the left end */
    var maxY=Math.max(yL,yR)+H*.05, minY=Math.min(yL,yR)-H*.05, swing=W*Math.tan(4*Math.PI/180);
    L.style.setProperty('--swl-top-out','translate3d(0,'+(-maxY-swing-60)+'px,0) rotate(-4deg)');
    L.style.setProperty('--swl-bot-out','translate3d(0,'+(H-minY+swing+60)+'px,0) rotate(3deg)');
    var cr=L.querySelector('.swl-crack'), cp=cr.querySelector('path');
    cr.setAttribute('viewBox','0 0 '+W+' '+H);
    cp.setAttribute('d','M'+edge.join('L'));
    var len=cp.getTotalLength();
    cp.style.strokeDasharray=len; cp.style.strokeDashoffset=len;
    L.style.setProperty('--swl-crack-ms',CRACK+'ms'); L.style.setProperty('--swl-tear-ms',TEAR+'ms');
  }
  buildTear();

  requestAnimationFrame(function(){requestAnimationFrame(function(){L.classList.add('is-forming');});});
  setTimeout(function(){
    brand.style.transition='transform 900ms cubic-bezier(.16,1,.3,1)';
    L.classList.add('is-word'); centre(true);
  }, reduce?0:WORD_AT);

  var leaving=false, rz;
  addEventListener('resize',function(){
    if(leaving) return;
    clearTimeout(rz);
    rz=setTimeout(function(){
      brand.style.transition='none';
      size(); centre(L.classList.contains('is-word')); buildTear();
      brand.offsetWidth; brand.style.transition='';
    },120);
  });
  function tick(now){
    var el=now-t0;
    if(!leaving&&((el>=INTRO&&allLoaded())||el>=CAP)){leaving=true;setTimeout(leave,140);return;}
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function leave(){
    brand.style.transition='';
    if(target&&!reduce){
      /* map the loader mark's top-left onto the header mark's top-left, scaled by 1/k */
      var tm=(target.querySelector('svg,img')||target).getBoundingClientRect();
      var cx=innerWidth/2, cy=innerHeight/2, s=1/k;
      var markTop=(brand.offsetHeight-mark.getBoundingClientRect().height)/2;
      brand.style.setProperty('--swl-fly','translate3d('+(tm.left-cx)+'px,'+(tm.top-cy-s*markTop)+'px,0) scale('+s+')');
      var tg=target.querySelector('svg g,svg path');
      if(tg) L.style.setProperty('--swl-mark-to',getComputedStyle(tg).fill);
      L.style.setProperty('--swl-text-to',getComputedStyle(target).color);
    } else {
      brand.style.setProperty('--swl-fly',brand.style.getPropertyValue('--swl-start'));
    }
    try{sessionStorage.setItem('sw-seen','1');}catch(e){}
    if(reduce){ d.classList.add('sw-leaving'); d.classList.remove('sw-loading'); return setTimeout(done,320); }
    /* one frame starts everything: the crack runs across during the strain beat (first 22%),
       while the paper and the brand rise together; then the rip and the flight finish together */
    d.classList.add('sw-tearing','sw-leaving');
    d.classList.remove('sw-loading');             // hero rises through the gap
    setTimeout(done, TEAR+40);
  }
  function done(){                                // swap to the real header logo as it lands
    d.classList.remove('sw-leaving','sw-tearing'); L.remove();
    if('scrollRestoration' in history) history.scrollRestoration='auto';
  }
})();
