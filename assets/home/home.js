(function(){
  /* scroll progress: one rAF per scroll burst, transform only */
  var fill=document.getElementById('progress-bar-fill');
  if(fill){
    var max=1, queued=false;
    var measure=function(){ max=Math.max(1,document.documentElement.scrollHeight-innerHeight); };
    measure(); addEventListener('resize',measure,{passive:true}); addEventListener('load',measure);
    addEventListener('scroll',function(){
      if(queued) return; queued=true;
      requestAnimationFrame(function(){ queued=false; fill.style.transform='scaleX('+Math.min(scrollY/max,1).toFixed(4)+')'; });
    },{passive:true});
  }

  /* testimonials rail: buttons page by one card; they disable at either end */
  var rail=document.querySelector('.t-rail'), btns=document.querySelectorAll('.t-btn');
  if(rail&&btns.length){
    var step=function(){ var c=rail.querySelector('.t-card'); return c?c.getBoundingClientRect().width+parseFloat(getComputedStyle(rail).columnGap||0):rail.clientWidth; };
    var sync=function(){
      btns[0].disabled=rail.scrollLeft<4;
      btns[1].disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-4;
    };
    btns.forEach(function(b){ b.addEventListener('click',function(){ rail.scrollBy({left:step()*(+b.dataset.dir),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); }); });
    rail.addEventListener('scroll',function(){ requestAnimationFrame(sync); },{passive:true});
    addEventListener('resize',sync,{passive:true}); sync();
  }

  /* floating dock: the close button hides it for this visit */
  var dock=document.getElementById('floatingDock'), x=dock&&dock.querySelector('.fd-close');
  if(x) x.addEventListener('click',function(){ dock.style.display='none'; });
})();
