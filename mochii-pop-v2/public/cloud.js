'use strict';
window.cloud=(()=>{
 const {url,key}=window.MOCHII_CONFIG; const ready=!!(url&&key);
 let session=null; try{session=JSON.parse(sessionStorage.getItem('mochii-admin')||'null')}catch{}
 function store(s){if(s&&!s.expires_at)s.expires_at=Math.floor(Date.now()/1000)+Number(s.expires_in||3600);session=s;try{if(s)sessionStorage.setItem('mochii-admin',JSON.stringify(s));else sessionStorage.removeItem('mochii-admin')}catch{}}
 async function request(path,{method='GET',body,token,headers={}}={}){
  if(!ready)throw Error('Cloud setup is not complete.');
  const response=await fetch(url+path,{method,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(body!==undefined&&!(body instanceof Blob)?{'Content-Type':'application/json'}:{}),...headers},body:body===undefined?undefined:body instanceof Blob?body:JSON.stringify(body),cache:'no-store'});
  const raw=await response.text();let data;try{data=JSON.parse(raw)}catch{data=raw}
  if(!response.ok)throw Error(data?.message||data?.msg||data?.error_description||'Request failed ('+response.status+')');return data;
 }
 let refreshPromise;
 async function token(){if(!session)throw Error('Please sign in.'); if(session.expires_at<=Date.now()/1000+60){refreshPromise??=request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}).then(store).catch(e=>{store(null);throw e}).finally(()=>refreshPromise=null);await refreshPromise;}return session.access_token;}
 return {ready,url,hasSession:()=>!!session,login:async(email,password)=>{store(await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}))},logout:async()=>{try{if(session)await request('/auth/v1/logout',{method:'POST',token:await token()})}finally{store(null)}},get:(path)=>request('/rest/v1/'+path),submitReview:body=>request('/rest/v1/mochii_reviews',{method:'POST',body,headers:{Prefer:'return=minimal'}}),order:body=>request('/rest/v1/rpc/mochii_place_order',{method:'POST',body}),admin:async(path,opts={})=>request('/rest/v1/'+path,{...opts,token:await token()}),upload:async(file)=>{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Choose a JPG, PNG or WebP under 5 MB.');const name=crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type]);await request('/storage/v1/object/mochii-products/'+name,{method:'POST',body:file,token:await token(),headers:{'Content-Type':file.type}});return url+'/storage/v1/object/public/mochii-products/'+name;}};
})();
