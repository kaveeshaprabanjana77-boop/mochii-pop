'use strict';
(()=>{const v=document.getElementById('xmasAboutFilm'),b=document.getElementById('xmasAboutToggle');if(!v||!b)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)');let started=false,visible=false,manualPause=false,failed=false;v.muted=true;v.defaultMuted=true;
function sync(){b.textContent=v.paused?'Play animation':'Pause animation';b.setAttribute('aria-label',b.textContent+' — Christmas gift box');}
function start(){if(failed)return;if(!started){started=true;v.src=v.dataset.src;v.load()}v.play().catch(sync)}
function auto(){if(visible&&!document.hidden&&!manualPause&&!reduced.matches)start();else v.pause()}
v.addEventListener('loadeddata',()=>{v.hidden=false;b.hidden=false;sync()});v.addEventListener('playing',()=>{v.hidden=false;b.hidden=false;sync()});v.addEventListener('pause',sync);v.addEventListener('play',sync);v.addEventListener('error',()=>{failed=true;v.hidden=true;b.hidden=true});
b.addEventListener('click',()=>{if(v.paused){manualPause=false;start()}else{manualPause=true;v.pause()}});
if('IntersectionObserver'in window){new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&reduced.matches&&!started&&!failed){b.hidden=false;sync()}auto()},{threshold:.15}).observe(v.parentElement)}else{visible=true;if(reduced.matches){b.hidden=false;sync()}auto()}
document.addEventListener('visibilitychange',auto);reduced.addEventListener?.('change',auto);
})();