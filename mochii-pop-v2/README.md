# Mochii Pop V2 — Cloud store

The original static storefront, upgraded to Supabase + Cloudflare Pages. No npm dependencies. Node 20+ for building. The catalogue is fetched on page load; staff dashboard refreshes every minute or on demand. Guest cart and wishlist remain local to each browser. Separate staff accounts share orders and products.

## 1. Supabase (use a new dedicated project)
1. Create a project at https://supabase.com/dashboard . Choose a region near your customers.
2. SQL Editor > New query. Paste all of `supabase/setup.sql` and Run **once**. This creates tables, RLS, the order RPC and public product-image bucket. Do not run on an existing production database without review.
3. Authentication > Users > Add user > Create new user. Create one email/password account for each trusted staff member, auto-confirm email if appropriate. Disable public signups in Authentication settings (no customer accounts needed).
4. In SQL Editor, replace the two example emails with your exact staff emails, then run:
```sql
insert into public.mochii_admins(user_id)
select id from auth.users where email in ('owner@example.com','staff@example.com')
on conflict do nothing;
select a.user_id,u.email from public.mochii_admins a join auth.users u on u.id=a.user_id;
```
5. Copy the Project URL (https://...supabase.co) and publishable key (`sb_publishable_...`) from Connect / project API keys. **Never expose the secret or service_role key.** Only the publishable key goes into this frontend.

## 2. GitHub
Create a private repository `mochii-pop` at https://github.com/new . Upload the contents of this folder (not the ZIP or outer folder). Ensure `public/`, `supabase/`, `build.mjs` and this README are at repo root. Or use Git in the extracted folder:
```
git init
git add .
git commit -m "Mochii Pop cloud store V2"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/mochii-pop.git
git push -u origin main
```
Do not upload `dist` or any secret credentials.

## 3. Cloudflare Pages
Dashboard https://dash.cloudflare.com/ > Workers & Pages > Create application > Pages > Connect to Git (or Import an existing Git repository). Authorize GitHub, choose the repo.
- Project name: `mochii-pop` (if available)
- Production branch: `main`
- Framework preset: None
- Build command: `node build.mjs`
- Build output directory: `dist`
- Root directory: repository root (blank)
- Environment variables (Production; optionally Preview):
  - `SUPABASE_URL` = project URL
  - `SUPABASE_PUBLISHABLE_KEY` = publishable key
Save and deploy. The generated `*.pages.dev` address is your public website. Use `/admin.html` for staff. Use a custom domain later if desired. Every main-branch code push triggers deployment; product/order changes in Supabase require no rebuild.

## 4. Local build on Windows PowerShell (optional)
```
$env:SUPABASE_URL='https://YOUR_PROJECT.supabase.co'
$env:SUPABASE_PUBLISHABLE_KEY='sb_publishable_YOUR_KEY'
node build.mjs
python -m http.server 8000 --directory dist
```
Open http://localhost:8000 and http://localhost:8000/admin.html. `public/index.html` alone is a preview only, not a working cloud store. Do not share staff passwords or tokens.

## 5. Verify before public launch
- Sign in as both authorized staff on different devices. Test a non-allowlisted user cannot read orders or edit products.
- Change a product price or stock in admin, reload the storefront on the other device. Test photo upload.
- Submit a test order; check its reference and server-calculated total in admin; verify status updates on the second device after Refresh. Test sold-out rejection and failed-network checkout. Clean up test requests in SQL Editor.
- Check actual photos, prices, stock, contact information, delivery and privacy terms. Seed data is illustrative; replace with verified values.
- Order requests are not confirmed purchases; stock is NOT automatically reserved or decremented. Staff should confirm and update stock manually. No payment gateway, customer accounts, or cross-device cart sync. Dashboard shows latest 100 requests. Staff changes to the same record may overwrite one another; coordinate edits.
- Public order RPC validates data and recomputes price, but does not include bot protection or idempotency. Before advertising widely, add rate limiting / CAPTCHA via a trusted server endpoint and restrict public RPC access. If a network response is lost, verify the order before retrying to avoid duplicates. Keep the database and backups private, define a customer-data retention policy, and monitor free-tier limits.
- Build and JavaScript syntax checks were performed with dummy configuration; no real Supabase project or Cloudflare account was connected, so live database/permissions/hosting must be verified in your project.

Official docs: https://developers.cloudflare.com/pages/get-started/git-integration/ and https://supabase.com/docs/guides/database/postgres/row-level-security .
