(function(){var d=document.documentElement,q=location.search,s;
if(/[?&]loader=0/.test(q)||/bot|crawl|spider|slurp|preview/i.test(navigator.userAgent))return;
try{s=sessionStorage.getItem('sw-seen')}catch(e){}
if(s&&!/[?&]loader=1/.test(q))return;
d.classList.add('sw-loading');
/* failsafe: never hold the page longer than 9s, even if the loader script dies */
window.__swlT=setTimeout(function(){d.classList.remove('sw-loading')},9000);})();
