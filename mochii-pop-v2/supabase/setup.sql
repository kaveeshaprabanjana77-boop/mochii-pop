-- Run once in a NEW Supabase project, as postgres via SQL Editor.
begin;
create table public.mochii_admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table public.mochii_products (
 id text primary key check(id ~ '^[a-z0-9-]{1,80}$'), name text not null check(length(name) between 1 and 120),
 category text not null check(category in ('cases','accessories')), price integer not null check(price between 1 and 1000000),
 image text not null default '', tone text not null default 'pink', tag text not null default '', status text not null check(status in ('request','soldout')),
 stock integer check(stock>=0), model boolean not null default false, variant boolean not null default false, description text not null default '', illustrative boolean not null default true,
 check(stock is null or stock>0 or status='soldout')
);
create table public.mochii_orders (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 name text not null, phone text not null, address text not null, city text not null, postal text not null, notes text not null,
 items jsonb not null, subtotal integer not null, status text not null default 'pending' check(status in ('pending','confirmed','packed','shipped','delivered','cancelled'))
);
alter table public.mochii_admins enable row level security;
alter table public.mochii_products enable row level security;
alter table public.mochii_orders enable row level security;
revoke all on public.mochii_admins,public.mochii_products,public.mochii_orders from anon, authenticated;
create policy admin_self on public.mochii_admins for select to authenticated using(user_id=(select auth.uid()));
grant select on public.mochii_admins to authenticated;
create policy catalog_read on public.mochii_products for select to anon, authenticated using(true);
grant select on public.mochii_products to anon,authenticated;
create policy catalog_admin on public.mochii_products for all to authenticated using(exists(select 1 from public.mochii_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.mochii_admins where user_id=(select auth.uid())));
grant insert,update,delete on public.mochii_products to authenticated;
create policy orders_admin_read on public.mochii_orders for select to authenticated using(exists(select 1 from public.mochii_admins where user_id=(select auth.uid())));
create policy orders_admin_update on public.mochii_orders for update to authenticated using(exists(select 1 from public.mochii_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.mochii_admins where user_id=(select auth.uid())));
grant select,update(status) on public.mochii_orders to authenticated;
-- Public RPC: never accepts client prices, writes validated pending request only.
create function public.mochii_place_order(customer jsonb, cart jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item jsonb; p public.mochii_products%rowtype; quantity integer; total integer:=0; result_items jsonb:='[]'; order_id uuid; opt text; begin
 if jsonb_typeof(customer) is distinct from 'object' or jsonb_typeof(cart) is distinct from 'array' then raise exception 'Invalid order'; end if;
 if jsonb_array_length(cart) not between 1 and 20 then raise exception 'Invalid cart size'; end if;
 if length(trim(coalesce(customer->>'name',''))) not between 1 and 100 or length(trim(coalesce(customer->>'address',''))) not between 1 and 350 or length(trim(coalesce(customer->>'city',''))) not between 1 and 80 or coalesce(customer->>'phone','') !~ '^[0-9+() -]{7,20}$' or length(regexp_replace(coalesce(customer->>'phone',''),'[^0-9]','','g'))<7 or length(coalesce(customer->>'postal',''))>12 or length(coalesce(customer->>'notes',''))>300 then raise exception 'Invalid delivery details'; end if;
 for item in select value from jsonb_array_elements(cart) loop
  if coalesce(item->>'qty','') !~ '^[0-9]{1,2}$' then raise exception 'Invalid quantity'; end if;
  quantity:=(item->>'qty')::integer; opt:=trim(coalesce(item->>'variant',''));
  select * into p from public.mochii_products where id=item->>'id';
  if not found or p.status='soldout' or quantity not between 1 and 99 or length(opt)>90 or ((p.model or p.variant) and opt='') then raise exception 'Product or option unavailable'; end if;
  if p.stock is not null and (select sum((x->>'qty')::integer) from jsonb_array_elements(cart) x where x->>'id'=p.id)>p.stock then raise exception 'Not enough stock'; end if;
  total:=total+p.price*quantity;
  result_items:=result_items||jsonb_build_array(jsonb_build_object('id',p.id,'name',p.name,'price',p.price,'qty',quantity,'variant',opt));
 end loop;
 insert into public.mochii_orders(name,phone,address,city,postal,notes,items,subtotal) values(trim(customer->>'name'),customer->>'phone',trim(customer->>'address'),trim(customer->>'city'),coalesce(customer->>'postal',''),coalesce(customer->>'notes',''),result_items,total) returning id into order_id;
 return jsonb_build_object('id',order_id,'subtotal',total,'items',result_items);
end $$;
revoke all on function public.mochii_place_order(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.mochii_place_order(jsonb,jsonb) to anon,authenticated;
insert into public.mochii_products(id,name,category,price,image,tone,tag,status,stock,model,variant,description) values
('piggy','Little Piggy Case','cases',750,'assets/piggy.svg','pink','Cute pick','request',null,true,false,'A playful piggy-inspired phone cover. Tell us your exact phone model.'),
('garfield','Garfield Case','cases',850,'assets/garfield.svg','peach','Sold out','soldout',0,true,false,'Ask about our next restock.'),
('bunny-slippers','Mochi Bunny Slippers','accessories',1500,'assets/slippers.svg','lilac','Cozy find','request',null,false,true,'Tell us your preferred color and size.');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('mochii-products','mochii-products',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy mochii_upload_admin on storage.objects for insert to authenticated with check(bucket_id='mochii-products' and exists(select 1 from public.mochii_admins where user_id=(select auth.uid())));
commit;
