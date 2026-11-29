'use strict';
window.MochiiStyles={
 list:p=>Array.isArray(p?.styles)?p.styles:[],
 choice:(p,x)=>(Array.isArray(p?.styles)?p.styles:[]).find(s=>s.id===x?.style_id&&s.enabled===true),
 price(p,x){return this.choice(p,x)?.price??p.price},
 image(p,x){return this.choice(p,x)?.image||p.image},
 label(p,x){return [x.variant,this.choice(p,x)?.name].filter(Boolean).join(' · ')},
 valid(p,x){return this.list(p).length?!!this.choice(p,x):!x.style_id}
};