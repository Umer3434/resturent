# Shola Pizza — Publish Guide (Roman Urdu)

Bhai, ye poora project hai. Isay GitHub par dalo, Vercel se publish karo, Supabase connect karo. Phir link aisa hoga:

- `tumhari-site.vercel.app/customer` → **Customer panel**
- `tumhari-site.vercel.app/admin` → **Admin panel**

Bas `customer` hata kar `admin` likho, admin khulega. Customer side par admin ka koi link/button nahi hai.

---

## Step 1 — GitHub par code dalo
1. GitHub kholo → **New repository** → naam `shola-pizza` → **Create repository**
2. Is folder ki saari files upload karo (zip extract karke andar ki files, `node_modules` nahi hoga, fikar na karo)
3. **Commit changes** kar do

## Step 2 — Supabase project banao (database + admin login)
1. https://supabase.com par jao → **New project** → naam `shola-pizza` → strong database password rakho → **Create**
2. Left side **SQL Editor** → **New query**
3. Is project ki file `supabase/schema.sql` kholo, poora copy karke paste karo → **Run**
4. Left side **Project Settings → API** → ye do cheezain note karo:
   - **Project URL**
   - **anon public key**
5. **Authentication → Users → Add user** → apni email + strong password (12+ characters), **Auto Confirm ON** → user banao
6. Us user ki **UUID** copy karo, phir SQL Editor mein ye run karo (UUID aur email apni dalna):
   ```sql
   insert into public.team_members (user_id, email, role)
   values ('YAHAN-USER-UUID', 'tumhari@email.com', 'Owner');
   ```

## Step 3 — Vercel par publish karo
1. Vercel kholo (tum login ho) → **Add New → Project**
2. GitHub repo `shola-pizza` **Import** karo
3. Framework khud **Vite** detect ho jayega. Kuch change mat karo
4. **Environment Variables** mein ye do add karo (values Supabase Step 2 se):
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon public key
5. **Deploy** dabao. 1–2 minute mein link mil jayega

> Keys kabhi GitHub ya chat/WhatsApp mein mat dalna. Sirf Vercel ke Environment Variables mein.

## Step 4 — Test karo
- `tumhari-site.vercel.app/customer` → customer panel, menu, cart, checkout
- `tumhari-site.vercel.app/admin` → admin login
- Admin mein apni email/password se login karo → **authenticator QR scan** karo (Google Authenticator app) → 6-digit code dalo. Ye two-step verification lazmi hai, baghair is ke admin nahi khulega
- Ek test order customer side se karo, phir admin **Orders** mein dekho

## Agar Supabase connect na karo to?
Website phir bhi khulegi: customer panel sample menu ke sath chalega, cart/checkout chalega (order browser mein save hoga), aur `/admin` par setup notice ayega. Asli orders aur admin login ke liye Supabase lazmi hai.

## Baad mein changes kese?
Code mein change karke GitHub par push karo — Vercel khud dobara deploy kar dega.

## Security yaad rakho
- Koi default admin password nahi hai. Owner tum khud banate ho
- Har admin ko apna password + two-step verification lazmi hai
- Team member add karna ho: pehle Supabase Authentication mein user banao, phir `team_members` mein role dalo (Manager / Order Staff / Content Editor)
- Kisi ko nikalna ho: `team_members` mein us ki `active = false` kar do, foran access band
