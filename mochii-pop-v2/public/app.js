'use strict';
(async()=>{
let online=false;
const products=window.MOCHII_PRODUCTS, WA='94758628197';
if(cloud.ready){try{const rows=await cloud.get('mochii_products?select=*&order=name.asc');products.splice(0,products.length,...rows);online=true;}catch(e){console.error('Catalog unavailable',e);}}
const $=id=>document.getElementById(id);const money=n=>'Rs. '+n.toLocaleString('en-LK');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(key,fallback){try{const v=JSON.parse(localStorage.getItem(key));return Array.isArray(v)?v:fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
let cart=read('mochii-cart-v1',[]).filter(x=>x&&products.some(p=>p.id===x.id&&p.status!=='soldout')&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=99&&typeof x.variant==='string');
let saved=read('mochii-saved-v1',[]).filter(x=>products.some(p=>p.id===x));let filter='all',toastTimer;
const find=id=>products.find(p=>p.id===id);const subtotal=()=>cart.reduce((s,x)=>s+MochiiStyles.price(find(x.id),x)*x.qty,0);
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300)}
function openDialog(id){const d=$(id);if(!d.open)d.showModal();if(id==='cartDialog')requestAnimationFrame(updateRecArrows)}
function setFilter(value){filter=value;document.querySelectorAll('.chip').forEach(b=>{b.classList.toggle('active',b.dataset.filter===value);b.setAttribute('aria-pressed',String(b.dataset.filter===value))});renderProducts()}
function renderProducts(){const q=$('search').value.trim().toLowerCase();let list=products.filter(p=>(filter==='all'||filter==='saved'&&saved.includes(p.id)||p.category===filter)&&[p.name,p.category,p.description].join(' ').toLowerCase().includes(q));const sort=$('sort').value;if(sort==='low')list.sort((a,b)=>a.price-b.price);if(sort==='high')list.sort((a,b)=>b.price-a.price);$('resultCount').textContent=`${list.length} little ${list.length===1?'find':'finds'}`;$('products').innerHTML=list.length?list.map(p=>`<article class="product"><div class="product-media"><button class="product-photo" data-open="${p.id}" aria-label="View ${esc(p.name)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"></button><span class="tag">${esc(p.tag)}</span><button class="wish ${saved.includes(p.id)?'saved':''}" data-wish="${p.id}" aria-pressed="${saved.includes(p.id)}" aria-label="${saved.includes(p.id)?'Remove from':'Add to'} saved items">${saved.includes(p.id)?'♥':'♡'}</button>${p.illustrative!==false?'<span class="illustration">Illustrative preview</span>':''}</div><div class="product-copy"><div class="product-category">${p.category==='cases'?'Phone cases':'Accessories'}</div><h3>${esc(p.name)}</h3><p class="stock">${p.status==='soldout'?'Currently sold out':'Availability confirmed on request'}</p><div class="price-row"><span class="price">${money(p.price)}</span><button class="mini" data-open="${p.id}">${p.status==='soldout'?'Restock info':'Choose options +'}</button></div></div></article>`).join(''):'<div class="empty">No little treasures here yet. Try a different search or category. ♡</div>'}
function isPhoneCase(p){return p.category==='cases'||p.model}
function modelPicker(){return '<fieldset class="mp-model-picker"><legend>Choose your iPhone model</legend><p class="mp-model-help">Select your exact model. Compatibility and stock are confirmed before payment.</p><div class="mp-model-scroll">'+window.MOCHII_IPHONE_GROUPS.map(([group,models])=>'<div class="mp-model-group"><p>'+esc(group)+'</p><div class="mp-model-grid">'+models.map(model=>'<label class="mp-model-option"><input type="radio" name="variant" value="'+esc(model)+'" required><span>'+esc(model)+'</span></label>').join('')+'</div></div>').join('')+'</div><p class="mp-model-selection" aria-live="polite">No model selected</p></fieldset>'}
function stylePicker(p){const styles=MochiiStyles.list(p);if(!styles.length)return '';return '<fieldset class="mp-style-picker"><legend>Choose your style / colour</legend><div class="mp-style-grid">'+styles.map(s=>'<label class="mp-style-option"><input type="radio" name="style_id" value="'+esc(s.id)+'" required '+(s.enabled===true?'':'disabled')+'><span><img src="'+esc(s.image||p.image)+'" alt=""><span>'+esc(s.name)+(s.enabled===true?'':' · Sold out')+'</span></span></label>').join('')+'</div><p class="mp-style-selected" aria-live="polite">Select a style</p></fieldset>'}
function showProduct(id){
 const p=find(id);if(!p)return;
 const sold=p.status==='soldout'||p.stock===0,phone=isPhoneCase(p),styles=MochiiStyles.list(p);
 $('productDetail').innerHTML=`<div class="detail-grid ${phone?'mp-phone-detail':''}"><div><img class="detail-image" src="${esc(p.image)}" alt="${esc(p.name)}${p.illustrative!==false?' illustrative preview':''}">${p.illustrative!==false?'<p class="fine">Illustrative preview — request actual product photos before ordering.</p>':''}</div><div><div class="eyebrow">${esc(p.tag)}</div><h2>${esc(p.name)}</h2><div class="price" id="detailPrice">${money(p.price)}</div><p>${esc(p.description)}</p><form class="detail-form" id="detailForm">${!sold?stylePicker(p):""}${phone?modelPicker():!sold&&p.variant?'<label>Preferred color and size<input name="variant" required maxlength="90" placeholder="e.g. Pink, EU 38"></label>':''}${sold?'<p><strong>Currently sold out.</strong></p>':'<p class="fine">We will confirm the available option with you on WhatsApp.</p>'}<button class="button ${sold?'secondary':'primary'} full" type="submit">${sold?'Ask about restock ↗':'Add to bag ♡'}</button></form></div></div>`;
 const form=$('detailForm');
 form.addEventListener('change',e=>{if(e.target.name==='style_id'){const s=styles.find(s=>s.id===e.target.value);if(!s)return;$('detailPrice').textContent=money(s.price??p.price);$('productDetail').querySelector('.detail-image').src=s.image||p.image;form.querySelector('.mp-style-selected').textContent='Selected: '+s.name;}});
 $('productDialog').classList.toggle('mp-phone-dialog',!!phone);
 if(phone){form.addEventListener('change',e=>{if(e.target.name==='variant'){form.querySelector('.mp-model-selection').textContent='Selected: '+e.target.value;}});}
 form.addEventListener('submit',e=>{
  e.preventDefault();const variant=String(new FormData(form).get('variant')||'').trim();
  if(phone&&!window.MOCHII_IPHONE_MODELS.includes(variant)){toast('Please choose your iPhone model.');return}
  if(sold){window.open('https://wa.me/'+WA+'?text='+encodeURIComponent('Hi Mochii Pop! Is '+p.name+(variant?' for '+variant:'')+' coming back in stock?'),'_blank','noopener,noreferrer');return}
  const style_id=String(new FormData(form).get('style_id')||'');if(!MochiiStyles.valid(p,{style_id})){toast('Please choose an available style.');return}
  if(!phone&&p.variant&&!variant){toast('Please enter your preferred option.');return}
  const existing=cart.find(x=>x.id===id&&(x.style_id||'')===style_id&&x.variant.toLowerCase()===variant.toLowerCase());
  if(existing){if(existing.qty>=99){toast('Maximum 99 per option.');return}existing.qty++}else cart.push({id,variant,qty:1,...(style_id?{style_id}:{})});
  syncCart();$('productDialog').close();openDialog('cartDialog');toast('Added to your little bag ♡')
 });
 window.MochiiDetails.mount($('productDetail'),p);
 openDialog('productDialog')
}
function syncCart(){save('mochii-cart-v1',cart);const count=cart.reduce((n,x)=>n+x.qty,0);$('bagCount').textContent=count;if($('dockCount'))$('dockCount').textContent=count;renderCart()}
function cartMoney(n){return 'LKR '+n.toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2})}
function renderRecommendations(){
 const track=$('cartRecommendations'),wrap=$('cartRecommend');const included=new Set(cart.map(x=>x.id));const picks=products.filter(p=>p.status!=='soldout'&&(p.stock==null||p.stock>0)&&!included.has(p.id)).slice(0,12);
 wrap.hidden=!picks.length;track.innerHTML=picks.map(p=>`<article class="cart-rec-card"><div class="cart-rec-media"><button class="cart-rec-photo" data-rec="${esc(p.id)}" aria-label="View ${esc(p.name)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"></button>${p.illustrative!==false?'<span class="cart-rec-illustration">Illustrative preview</span>':''}<button class="cart-rec-add" data-rec="${esc(p.id)}" aria-label="Choose options for ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg></button></div><h4>${esc(p.name)}</h4><p>${cartMoney(p.price)}</p></article>`).join('');
 updateRecArrows();
 requestAnimationFrame(updateRecArrows)
}
function updateRecArrows(){const t=$('cartRecommendations');$('recPrev').disabled=t.scrollLeft<=1;$('recNext').disabled=t.scrollLeft+t.clientWidth>=t.scrollWidth-2}
function renderCart(){
 const count=cart.reduce((n,x)=>n+x.qty,0);
 $('cartTitleCount').textContent='('+count+')';
 $('cartItems').innerHTML=cart.length?cart.map((x,i)=>{const p=find(x.id);return `<article class="cart-line"><img class="cart-line-photo" src="${esc(MochiiStyles.image(p,x))}" alt="${esc(p.name)}${p.illustrative!==false?' illustrative preview':''}"><div class="cart-line-main"><div class="cart-line-top"><h3>${esc(p.name)}</h3><button class="cart-remove" data-remove="${i}" aria-label="Remove ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button></div><p class="cart-variant">${esc(MochiiStyles.label(p,x)||'Standard option')}</p>${p.illustrative!==false?'<p class="cart-variant">Illustrative preview</p>':''}<div class="cart-line-bottom"><strong>${cartMoney(MochiiStyles.price(p,x)*x.qty)}</strong><div class="qty cart-quantity" aria-label="Quantity"><button type="button" data-qty="${i}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${x.qty}</span><button type="button" data-qty="${i}" data-delta="1" aria-label="Increase quantity" ${x.qty>=99?'disabled':''}>+</button></div></div></div></article>`}).join(''):`<div class="cart-empty"><span aria-hidden="true">♡</span><h3>Your bag is empty</h3><p>Find something that makes you smile.</p><button type="button" data-continue>Explore the collection ↗</button></div>`;
 $('cartSummary').innerHTML=`<div class="cart-total"><span>Subtotal</span><strong>${cartMoney(subtotal())}</strong></div><button id="checkoutBtn" class="cart-checkout" ${cart.length?'':'disabled'}>Checkout <span aria-hidden="true">↗</span></button><p class="cart-delivery">Delivery charges and final total confirmed before payment.</p>`;
 $('checkoutBtn').onclick=()=>{if(!cart.length)return;$('cartDialog').close();location.assign('checkout.html')};
 renderRecommendations();
}
function continueShopping(){$('cartDialog').close();$('resetBtn').click();$('shop').scrollIntoView()}
$('continueCart').addEventListener('click',e=>{e.preventDefault();continueShopping()});
$('cartItems').addEventListener('click',e=>{if(e.target.closest('[data-continue]'))continueShopping()});
$('cartRecommendations').addEventListener('click',e=>{const btn=e.target.closest('[data-rec]');if(!btn)return;$('cartDialog').close();showProduct(btn.dataset.rec)});
$('recPrev').onclick=()=>$('cartRecommendations').scrollBy({left:-$('cartRecommendations').clientWidth*.8,behavior:'auto'});
$('recNext').onclick=()=>$('cartRecommendations').scrollBy({left:$('cartRecommendations').clientWidth*.8,behavior:'auto'});
$('cartRecommendations').addEventListener('scroll',updateRecArrows,{passive:true});
window.addEventListener('resize',updateRecArrows,{passive:true});
$('viewCartBtn').onclick=()=>{const full=$('cartDialog').classList.toggle('cart-expanded');$('viewCartBtn').innerHTML=full?'Back to quick bag <span aria-hidden="true">↙</span>':'View full cart <span aria-hidden="true">↗</span>';$('viewCartBtn').setAttribute('aria-expanded',String(full));requestAnimationFrame(updateRecArrows)};
$('cartDialog').addEventListener('close',()=>{$('cartDialog').classList.remove('cart-expanded');$('viewCartBtn').innerHTML='View full cart <span aria-hidden="true">↗</span>';$('viewCartBtn').setAttribute('aria-expanded','false')});
$('products').addEventListener('click',e=>{const wish=e.target.closest('[data-wish]'),detail=e.target.closest('[data-open]');if(wish){const id=wish.dataset.wish;if(saved.includes(id)){saved=saved.filter(x=>x!==id);toast('Removed from saved items')}else{saved.push(id);toast('Saved to your favorites ♡')}save('mochii-saved-v1',saved);renderProducts();document.querySelector(`[data-wish="${id}"]`)?.focus()}else if(detail)showProduct(detail.dataset.open)});
$('filters').addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(b)setFilter(b.dataset.filter)});$('search').addEventListener('input',renderProducts);$('sort').addEventListener('change',renderProducts);$('resetBtn').onclick=()=>{$('search').value='';$('sort').value='featured';setFilter('all')};$('searchBtn').onclick=()=>{$('shop').scrollIntoView();$('search').focus({preventScroll:true})};$('wishBtn').onclick=()=>{setFilter('saved');$('shop').scrollIntoView()};$('cartBtn').onclick=()=>openDialog('cartDialog');$('privacyBtn').onclick=()=>openDialog('privacyDialog');$('cartItems').addEventListener('click',e=>{const q=e.target.closest('[data-qty]'),r=e.target.closest('[data-remove]');if(q){const i=Number(q.dataset.qty);if(!cart[i])return;cart[i].qty=Math.min(99,cart[i].qty+Number(q.dataset.delta));if(cart[i].qty<=0)cart.splice(i,1);syncCart()}else if(r){cart.splice(Number(r.dataset.remove),1);syncCart()}});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}));document.querySelectorAll('[data-collection]').forEach(b=>b.addEventListener('click',()=>{$('search').value='';$('sort').value='featured';setFilter(b.dataset.collection);$('shop').scrollIntoView()}));$('dockSaved')?.addEventListener('click',()=>$('wishBtn').click());$('dockBag')?.addEventListener('click',()=>$('cartBtn').click());$('year').textContent=new Date().getFullYear();setFilter('all');syncCart();

if(!online){const n=document.createElement("div");n.className="shell";n.textContent="Preview catalogue — online ordering unavailable. Contact us on WhatsApp.";document.querySelector("header").after(n);}
})();
