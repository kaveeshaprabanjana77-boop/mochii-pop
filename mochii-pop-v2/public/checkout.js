'use strict';
(()=>{
 const $=id=>document.getElementById(id), key='mochii-cart-v1', WA='94758628197';
 const format=n=>Number(n).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2}), money=n=>'LKR '+format(n);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let cart=[],catalog=new Map(),busy=false,loading=false,ambiguous=false;
 function read(){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v:[]}catch{return []}}
 function state(id){for(const n of ['loading','unavailable','checkoutLayout','success'])$(n).hidden=n!==id}
 function unavailable(title,message,retry=false){$('unavailableTitle').textContent=title;$('unavailableMessage').textContent=message;$('retryLoad').hidden=!retry;state('unavailable')}
 function error(msg){$('formError').textContent=msg;$('formError').hidden=false;$('formError').scrollIntoView({block:'nearest'})}
 async function load(){
  if(loading||busy)return;loading=true;state('loading');
  try{
   const raw=read();if(!raw.length){unavailable('Your bag is empty','Find something cute in the shop first.');return}
   if(!window.cloud?.ready)throw Error('Online checkout is not configured.');
   const rows=await cloud.get('mochii_products?select=*&order=name.asc');if(!Array.isArray(rows))throw Error('Could not load catalogue.');
   catalog=new Map(rows.map(p=>[p.id,p]));
   cart=raw.filter(x=>x&&typeof x.id==='string'&&typeof x.variant==='string'&&x.variant.length<=90&&Number.isInteger(x.qty)&&x.qty>=1&&x.qty<=99);
   const counts=new Map();for(const x of cart)counts.set(x.id,(counts.get(x.id)||0)+x.qty);
   const invalid=cart.length!==raw.length||cart.length>20||cart.some(x=>{const p=catalog.get(x.id);return !p||!MochiiStyles.valid(p,x)||!MochiiSizes.valid(p,x.variant)||p.status==='soldout'||(p.stock!=null&&counts.get(x.id)>p.stock)||((p.category==='cases'||p.model)&&!window.MOCHII_IPHONE_MODELS.includes(x.variant))||((p.variant)&&!x.variant.trim())});
   if(invalid){unavailable('Your bag needs a quick update','One or more items or quantities are no longer available. Return to the shop and check your bag before continuing.');return}
   $('summaryItems').innerHTML=cart.map(x=>{const p=catalog.get(x.id);return `<article class="co-item"><div class="co-img"><img src="${esc(MochiiStyles.image(p,x))}" alt="${esc(p.name)}"><b>${x.qty}</b></div><div><h3>${esc(p.name)}</h3><p>${esc(MochiiStyles.label(p,x)||'Standard option')}</p>${x.gift?`<p class="gift-line">♡ Gift box ${esc(String(x.gift.id||'').slice(-6))} · ${esc(x.gift.wrap)}</p>`:''}${p.illustrative!==false?'<p>Illustrative preview</p>':''}</div><strong>${money(MochiiStyles.price(p,x)*x.qty)}</strong></article>`}).join('');
   const gifts=Array.from(new Map(cart.filter(x=>x.gift).map(x=>[x.gift.id,x.gift])).values());
   $('giftSummary').hidden=!gifts.length;$('giftSummary').innerHTML=gifts.map(g=>'<div><strong>Gift box '+esc(String(g.id).slice(-6))+' · '+esc(g.occasion)+'</strong><p>Wrapping: '+esc(g.wrap)+'</p>'+(g.message?'<p>Card: '+esc(g.message)+'</p>':'')+'</div>').join('')+(gifts.length?'<p>Packaging charge to be confirmed before payment.</p>':'');
   const count=cart.reduce((s,x)=>s+x.qty,0),total=cart.reduce((s,x)=>s+MochiiStyles.price(catalog.get(x.id),x)*x.qty,0);
   $('summaryCount').textContent=count+' '+(count===1?'item':'items');$('subtotal').textContent=money(total);$('grandTotal').textContent=format(total);$('formError').hidden=true;state('checkoutLayout');
  }catch(e){unavailable('Checkout is temporarily unavailable','We could not check your shopping bag. Please try again or contact us on WhatsApp.',true)}finally{loading=false}
 }
 $('retryLoad').addEventListener('click',load);
 window.addEventListener('storage',e=>{if(e.key===key&&!busy&&!ambiguous&&$('success').hidden)load()});
 $('checkoutForm').addEventListener('submit',async e=>{
  e.preventDefault();if(busy||ambiguous||!cart.length)return;
  const f=new FormData(e.currentTarget),g=k=>String(f.get(k)||'').trim(),name=(g('firstName')+' '+g('lastName')).trim(),phone=g('phone');
  if(!g('firstName')||!g('lastName')||name.length>100||!/^[0-9+() -]{7,20}$/.test(phone)||phone.replace(/[^0-9]/g,'').length<7||!g('address')||!g('city')){error('Please enter valid contact and delivery details.');return}
  if(JSON.stringify(read())!==JSON.stringify(cart)){error('Your bag changed. Please refresh this page before placing your request.');return}
  busy=true;const btn=$('placeOrder');btn.disabled=true;btn.textContent='Saving your request…';$('formError').hidden=true;
  try{
   const submitted=JSON.stringify(cart);
   const r=await cloud.order({customer:{name,phone,address:g('address'),city:g('city'),postal:g('postal'),notes:g('notes')},cart:cart.map(({id,qty,variant,style_id,gift})=>({id,qty,variant,style_id,gift}))});
   if(!r||typeof r.id!=='string'||!Number.isFinite(Number(r.subtotal)))throw Error('Order response could not be verified.');
   try{if(JSON.stringify(read())===submitted)localStorage.removeItem(key)}catch{}
   e.currentTarget.reset();$('orderReference').textContent=r.id;$('confirmedSubtotal').textContent='Products subtotal: '+money(r.subtotal)+' + delivery to be confirmed';
   $('confirmWhatsApp').href='https://wa.me/'+WA+'?text='+encodeURIComponent('Hi Mochii Pop! ♡ My order request reference is '+r.id+'. Please confirm stock, delivery and payment.');
   cart=[];state('success');window.scrollTo({top:0,behavior:'instant'});
  }catch(err){
   const msg=String(err?.message||'');
   if(/^(Invalid order|Invalid cart size|Invalid delivery details|Invalid quantity|Product or option unavailable|Not enough stock|Invalid gift box)(?: \(HTTP \d+\))?$/.test(msg)){error(msg+'. Please check your details or return to the shop.')}
   else{ambiguous=true;error('We could not verify whether your request was saved. Please contact Mochii Pop on WhatsApp before trying again, to avoid duplicate orders.')}
  }finally{busy=false;btn.disabled=ambiguous;btn.textContent=ambiguous?'Contact us before retrying':'Place order request ↗'}
 });
 load();
})();