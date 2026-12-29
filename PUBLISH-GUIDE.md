# Shola Pizza — Publish / Update Guide (Roman Urdu)

## ⭐ UPDATE v3 — UI wapas original jaisi (sirf 1 kaam)
Ye update sirf design/UI ka hai. **SQL dobara chalane ki zaroorat nahi.**
1. **GitHub** par apni usi repository (`resturent`) mein **Add file → Upload files** se nayi zip ki saari files upload karke purani files **replace** kar do → **Commit changes**.
2. Bas. **Vercel khud dobara deploy kar dega.** Login, password, two-step, data — sab waisa hi rahega.

---

## Pehli dafa publish karna ho to
- `tumhari-site.vercel.app/customer` → **Customer panel**
- `tumhari-site.vercel.app/admin` → **Admin panel** (`customer` hata kar `admin` likho)
- Customer side par admin ka koi link/button nahi hai.

### Step 1 — GitHub par code dalo
1. GitHub → **New repository** → naam `shola-pizza` → **Create repository**
2. Zip extract karke andar ki saari files upload karo → **Commit changes**

### Step 2 — Supabase (database + admin login)
1. https://supabase.com → organization banao (Personal, Free) → **New project** → naam `shola-pizza`, strong database password → **Create**
2. **SQL Editor → New query** → `supabase/schema.sql` poora paste → **Run**
3. Owner pehle se bana hua hai to seedha website ke `/admin` par login karein. Naye team member ke liye Owner website ke Team & Roles page se invite link bana kar bhejega; member usi link se apna password aur authenticator set karega.
4. SQL Editor mein ye query apni email se run karo (Owner banne ke liye):
   ```sql
   insert into public.team_members (user_id, email, role, active)
   select id, email, 'Owner', true from auth.users where email = 'tumhari@email.com'
   on conflict (user_id) do update set role = 'Owner', active = true;
   ```
5. Upar **Connect** button se **Project URL** aur **publishable key** note karo (service_role key kabhi mat lena)

### Step 3 — Vercel par publish
1. Vercel → **Add New → Project** → GitHub repo **Import** (Framework khud Vite detect hoga)
2. **Environment Variables** mein do cheezain add karo:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = publishable key
3. **Deploy** dabao, 1–2 minute mein link mil jayega

> Keys kabhi GitHub ya chat/WhatsApp mein mat dalna. Sirf Vercel ke Environment Variables mein.

### Step 4 — Test
- `/customer` → customer panel, menu, cart, checkout, track
- `/admin` → admin login → email/password → **authenticator QR scan** (two-step lazmi hai)
- Customer side se test order karo, admin **Orders** mein dekho

## Admin panel mein kya kya hai
Dashboard (aaj ke orders/sales, pending, best sellers, 7 din ka chart) · Orders (live, search/filter, status, rider, receipt print) · Menu (add/edit/delete, price, photo, stock) · Deals & Promo Codes · Sales Report (daily/weekly/monthly/custom + CSV) · Customers (history, total spent) · Reviews (approve/hide/reply) · Content (hero, ticker, chefs, gallery, blog) · Settings (shop info, hours, delivery areas, payment methods — sirf Owner) · Team (roles, suspend/remove — sirf Owner) · Activity Log (sirf Owner).

**Roles:** Owner sab kuch · Manager dashboard/orders/menu/deals/reports/customers/reviews/content (settings/team nahi) · Order Staff orders + stock · Content Editor sirf content.

## Customer panel mein kya kya hai
15-section home page · item popup (size/crust/toppings/quantity/instructions) · cart drawer + promo code + area delivery · guest checkout · order tracking · notifications inbox · customer account (signup/login, saved addresses, order history, reorder, favourites, my reviews) · review sirf delivered order par.

## Honest limits
- JazzCash/Easypaisa/Card: gateway keys server par lagne par active honge. Tab tak koi order fake "Paid" nahi dikhega. Cash on Delivery fully working hai.
- Google login aur email verification/reset: Google ID / email service connect hone par. Email/password account working hai.
- Supabase connect na ho to customer panel sample data se chalta hai, `/admin` par setup notice ata hai.

## Security
- Koi default admin password nahi. Owner tum khud banate ho, har member ka apna password + two-step lazmi hai.
- Team member nikalna ho: Team page se Remove, ya Active OFF kar do — foran access band.
