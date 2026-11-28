'use strict';
(()=>{document.querySelectorAll('img[data-mascot-art]').forEach(img=>{const next=new Image();next.onload=()=>{img.src=img.dataset.mascotArt;img.setAttribute('data-art-ready','')};next.onerror=()=>{};next.src=img.dataset.mascotArt;});})();
