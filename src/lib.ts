import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const supabaseConfigured = Boolean(url && anon && !url.includes('your-project'))
export const supabase: SupabaseClient | null = supabaseConfigured ? createClient(url!, anon!) : null

export type MenuItem = { id: string; name: string; description: string; price: number; category: string; image: string; available: boolean }
export type CartLine = { item: MenuItem; size: string; qty: number; unit: number }
export type Order = { id: string; customer: string; phone: string; address: string; total: number; status: string; payment: string; created_at: string; items: string }

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&q=70`
const pex = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=640`
// Rewrite Unsplash/Pexels URLs (incl. huge DB/admin-pasted originals) to the size actually displayed.
export function optimizeImage(url: string, width = 640): string {
  if (!url) return url
  try {
    const u = new URL(url)
    if (u.hostname === 'images.unsplash.com') { u.searchParams.set('auto', 'format'); u.searchParams.set('fit', 'crop'); u.searchParams.set('w', String(width)); u.searchParams.set('q', '70'); u.searchParams.delete('h'); return u.toString() }
    if (u.hostname === 'images.pexels.com') { u.searchParams.set('auto', 'compress'); u.searchParams.set('cs', 'tinysrgb'); u.searchParams.set('w', String(width)); u.searchParams.delete('h'); u.searchParams.delete('dpr'); return u.toString() }
  } catch { /* keep original */ }
  return url
}
export const imageSrcSet = (url: string, width: number) => url && /images\.(unsplash|pexels)\.com/.test(url)
  ? `${optimizeImage(url, width)} ${width}w, ${optimizeImage(url, Math.min(width * 2, 1280))} ${Math.min(width * 2, 1280)}w` : undefined
// Saved profile name / Google name — check every place Supabase puts it.
// user_metadata can lose the Google name after a profile save, but
// identities[].identity_data keeps the original Google name, so check both.
function pickName(user: any, o: any): string {
  if (!o) return ''
  const prefix = (user?.email || '').split('@')[0].toLowerCase()
  const joined = [o.given_name, o.family_name].filter(Boolean).join(' ')
  for (const v of [o.full_name, o.name, o.display_name, joined]) {
    const t = typeof v === 'string' ? v.trim() : ''
    // Ignore a value that is just the email prefix (not a real name).
    if (t && t.toLowerCase() !== prefix) return t
  }
  return ''
}
// Name saved on the profile (synced from Google, see CustomerLayout).
export function savedName(user: any): string { return user ? pickName(user, user.user_metadata) : '' }
// Name fetched from the linked Google identity itself.
export function googleName(user: any): string {
  if (!user) return ''
  for (const id of user.identities || []) {
    if (id?.provider !== 'google') continue
    const n = pickName(user, id.identity_data)
    if (n) return n
  }
  return ''
}
export const hasGoogleIdentity = (user: any): boolean =>
  Boolean(user?.identities?.some((id: any) => id?.provider === 'google'))
export function profileName(user: any): string {
  if (!user) return ''
  // Google name first: it is the source of truth, not editable on the site.
  const fromGoogle = googleName(user)
  if (fromGoogle) return fromGoogle
  const fromMeta = savedName(user)
  if (fromMeta) return fromMeta
  for (const id of user.identities || []) {
    const n = pickName(user, id?.identity_data)
    if (n) return n
  }
  return pickName(user, user.app_metadata)
}
// 'umer.siddiqui5772@x.com' -> 'Umer Siddiqui' (digits/separators hata kar)
export function cleanEmailName(email: string): string {
  const parts = (email || '').split('@')[0].replace(/\d+/g, ' ').split(/[._\-\s]+/).filter(Boolean)
  return parts.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || 'Team'
}
export function displayName(user: any): string {
  return profileName(user) || cleanEmailName(user?.email || '')
}
// Verified-correct photos (checked visually 2026-12-29): gender/name-matched chefs + name-matched menu items.
// Only replaces the known wrong stock IDs below, so a photo the admin sets later is never overridden.
export const CHEF_IMAGES: Record<string, string> = {
  'chef bilal ahmed': pex(8629122),   // male chef, white coat, arms crossed
  'chef areeba khan': pex(31065398),  // female chef, apron, smiling with spoon
  'chef daniyal sheikh': pex(4253302),// male chef cooking at a pan
  'chef mahnoor fatima': pex(4920541),// female chef in kitchen with apron
}
const WRONG_CHEF_IDS = ['photo-1577219491135-ce391730fb2c', 'photo-1595475207225-428b62bda831', 'photo-1583394293214-28ded15ee548', 'photo-1607631568010-a87245c0daf8']
export function fixChefImage(title: string, image: string) {
  const good = CHEF_IMAGES[title.trim().toLowerCase()]
  return good && (!image || WRONG_CHEF_IDS.some(id => image.includes(id))) ? good : image
}
const MENU_FIXES: Record<string, { bad: string[]; good: string }> = {
  'cheesy garlic bread': { bad: ['photo-1573140247632-f8fd74997d5c'], good: pex(6170675) },
  'garlic bread': { bad: ['photo-1573140247632-f8fd74997d5c'], good: pex(6170675) },
  'bbq chicken': { bad: ['photo-1574071318508-1cdbab80d002', 'photo-1604382354936-07c5d9983bd3'], good: pex(29839587) },
  'classic margherita': { bad: ['photo-1604382354936-07c5d9983bd3'], good: pex(19102880) },
  'shola special': { bad: ['photo-1548365328-8c6db3220e4c'], good: pex(4042014) },
  'chicken alfredo pasta': { bad: ['photo-1621996346565-e3dbc646d9a9'], good: pex(5175578) },
  'tikka masala pasta': { bad: ['photo-1563379926898-05f4575a45d8'], good: img('photo-1621996346565-e3dbc646d9a9') },
}
export function fixMenuImage(name: string, image: string) {
  const fix = MENU_FIXES[name.trim().toLowerCase()]
  return fix && (!image || fix.bad.some(id => image.includes(id))) ? fix.good : image
}
export const SAMPLE_MENU: MenuItem[] = [
  { id: '1', name: 'Chicken Tikka', description: 'Smoky tikka chicken, onions, green chillies, mozzarella.', price: 1199, category: 'Pizzas', image: img('photo-1565299624946-b28f40a0ae38'), available: true },
  { id: '2', name: 'BBQ Chicken', description: 'Char-grilled BBQ chicken, red onions, smoky sauce.', price: 1249, category: 'Pizzas', image: pex(29839587), available: true },
  { id: '3', name: 'Pepperoni Blast', description: 'Double pepperoni, mozzarella, oregano dust.', price: 1399, category: 'Pizzas', image: img('photo-1628840042765-356cda07504e'), available: true },
  { id: '4', name: 'Veggie Supreme', description: 'Mushrooms, olives, capsicum, sweet corn, onions.', price: 1049, category: 'Pizzas', image: img('photo-1511689660979-10d2b1aada49'), available: true },
  { id: '5', name: 'Classic Margherita', description: 'San Marzano tomato, fresh mozzarella, basil.', price: 899, category: 'Pizzas', image: pex(19102880), available: true },
  { id: '6', name: 'Shola Special', description: 'Tikka, fajita, olives, jalapenos, double cheese.', price: 1499, category: 'Pizzas', image: pex(4042014), available: true },
  { id: '13', name: 'Chicken Alfredo Pasta', description: 'Creamy white sauce, grilled chicken, parmesan.', price: 949, category: 'Pastas', image: pex(5175578), available: true },
  { id: '14', name: 'Tikka Masala Pasta', description: 'Desi tikka masala pasta, mozzarella bake.', price: 899, category: 'Pastas', image: img('photo-1621996346565-e3dbc646d9a9'), available: true },
  { id: '7', name: 'Cheesy Garlic Bread', description: 'Buttery garlic bread with herbs.', price: 449, category: 'Sides', image: pex(6170675), available: true },
  { id: '8', name: 'Flame Hot Wings (6 pc)', description: '6 wings, smoky BBQ glaze.', price: 649, category: 'Sides', image: img('photo-1608039755401-742074f0548d'), available: true },
  { id: '9', name: 'Loaded Cheese Fries', description: 'Cheese sauce, chicken chunks, jalapenos.', price: 549, category: 'Sides', image: img('photo-1573080496219-bb080dd4f877'), available: true },
  { id: '10', name: 'Mint Margarita', description: 'Fresh mint, lemon, soda. 500ml.', price: 249, category: 'Drinks', image: img('photo-1551538827-9c037cb4f32a'), available: true },
  { id: '11', name: 'Cold Drink 1.5L', description: 'Chilled soft drink bottle.', price: 220, category: 'Drinks', image: img('photo-1581636625402-29b2a704ef13'), available: true },
  { id: '12', name: 'Choco Lava Cake', description: 'Warm chocolate cake, molten centre.', price: 399, category: 'Desserts', image: img('photo-1606313564200-e75d5e30476c'), available: true },
]
export const DEALS = [
  { name: 'Duo Deal', text: '2 Medium pizzas + loaded fries — perfect for two.', price: 2199, image: img('photo-1574071318508-1cdbab80d002') },
  { name: 'Family Feast', text: '2 Large pizzas + garlic bread + 1.5L drink for the whole family.', price: 3499, image: img('photo-1513104890138-7c749659a591') },
  { name: 'Lunch Rush', text: '1 Small pizza + drink, every day from 12 to 4.', price: 799, image: img('photo-1571407970349-bc81e7e96d47') },
]
export const SAMPLE_CHEFS = [
  { id: 'sc1', type: 'chef', title: 'Chef Bilal Ahmed', subtitle: 'Head Pizza Chef', body: '', image: pex(8629122), active: true, sort_order: 1 },
  { id: 'sc2', type: 'chef', title: 'Chef Areeba Khan', subtitle: 'Dough & Fermentation', body: '', image: pex(31065398), active: true, sort_order: 2 },
  { id: 'sc3', type: 'chef', title: 'Chef Daniyal Sheikh', subtitle: 'Grill & Tikka Specialist', body: '', image: pex(4253302), active: true, sort_order: 3 },
  { id: 'sc4', type: 'chef', title: 'Chef Mahnoor Fatima', subtitle: 'Pastas & Sides', body: '', image: pex(4920541), active: true, sort_order: 4 },
]
export const SAMPLE_BLOG = [
  { id: 'sb1', type: 'blog', title: 'Why our dough rests for 24 hours', subtitle: 'December 18, 2026', body: 'Slow fermentation is the secret behind our light, blistered crust. Here is what happens in those 24 hours.', image: img('photo-1513104890138-7c749659a591'), active: true, sort_order: 1 },
  { id: 'sb2', type: 'blog', title: "Chicken Tikka pizza: Karachi's own classic", subtitle: 'December 10, 2026', body: 'Smoky tikka, green chillies and loaded cheese — how Karachi made this pizza its own.', image: img('photo-1565299624946-b28f40a0ae38'), active: true, sort_order: 2 },
]
export const SAMPLE_REVIEWS = [
  { id: 'sr1', customer_name: 'Hira Shahid', rating: 5, headline: 'Best tikka pizza in Karachi', body: 'Crust was hot and smoky, cheese loaded, and it reached in 30 minutes. This is our family pizza now.', order_number: 'sample', status: 'Approved', reply: '', created_at: '2026-12-22T12:00:00Z' },
  { id: 'sr2', customer_name: 'Usman Tariq', rating: 5, headline: 'Family Feast is great value', body: 'Two large pizzas, garlic bread and drink — everything fresh and the kids loved it.', order_number: 'sample', status: 'Approved', reply: '', created_at: '2026-12-21T12:00:00Z' },
  { id: 'sr3', customer_name: 'Fatima Noor', rating: 5, headline: 'Stone-baked difference is real', body: 'You can taste the flame in every bite. Chicken Tikka with extra cheese is my order every Friday.', order_number: 'sample', status: 'Approved', reply: '', created_at: '2026-12-20T12:00:00Z' },
  { id: 'sr4', customer_name: 'Ahmed Raza', rating: 4, headline: 'Hot and loaded', body: 'Chicken Tikka was smoky and loaded. Delivery in 35 minutes, will order again.', order_number: 'sample', status: 'Approved', reply: '', created_at: '2026-12-19T12:00:00Z' },
]
export const GALLERY = ['photo-1565299624946-b28f40a0ae38','photo-1574071318508-1cdbab80d002','photo-1513104890138-7c749659a591','photo-1604382354936-07c5d9983bd3','photo-1593560708920-61dd98c46a4e','photo-1571407970349-bc81e7e96d47'].map(img)
export const rs = (n: number) => 'Rs. ' + n.toLocaleString('en-PK')
export const AREAS: Record<string, number> = { 'Gulshan-e-Iqbal': 150, 'Gulistan-e-Johar': 200, 'PECHS': 250, 'North Nazimabad': 250, 'Clifton/DHA': 350 }
export function loadOrders(): Order[] { try { return JSON.parse(localStorage.getItem('shola-orders') || '[]') } catch { return [] } }
export function saveOrder(o: Order) { const all = [o, ...loadOrders()]; localStorage.setItem('shola-orders', JSON.stringify(all)) }

export type Deal = { id: string; name: string; description: string; price: number; image: string; active: boolean; sort_order?: number; tag?: string; old_price?: number }
export type Promo = { id: string; code: string; discount_percent: number; min_order: number; usage_limit: number | null; used_count: number; expires_at: string | null; active: boolean }
export type Review = { id: string; customer_name: string; rating: number; headline: string; body: string; order_number: string; status: string; reply: string; created_at: string }
export type ContentItem = { id: string; type: string; title: string; subtitle: string; body: string; image: string; active: boolean; sort_order: number }
export type Notif = { id: string; phone: string; order_number: string; title: string; body: string; is_read: boolean; created_at: string }
export type Settings = { shop_name: string; phone: string; address: string; opening_hours: string; open_time?: string; close_time?: string; free_delivery_over?: number; delivery_areas?: { name: string; charge: number }[]; payments?: Record<string, boolean>; social?: Record<string, string> }
export const ORDER_STATUSES = ['Received', 'Confirmed', 'Preparing', 'Out for Delivery', 'Ready for Pickup', 'Delivered', 'Picked Up', 'Cancelled']
export const statusSteps = (orderType = 'Delivery') => orderType === 'Pickup'
  ? ['Received', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Picked Up']
  : ['Received', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered']
export function calcTotals(cart: CartLine[], deliveryCharge: number, percent = 0, freeOver = 2500, orderType = 'Delivery') {
  const sub = cart.reduce((s, l) => s + l.unit * l.qty, 0)
  const discount = percent > 0 ? Math.round(sub * percent / 100) : 0
  const delivery = sub === 0 || orderType === 'Pickup' || sub - discount >= freeOver ? 0 : deliveryCharge
  return { sub, discount, delivery, total: sub - discount + delivery }
}
export async function validatePromo(code: string, subtotal: number): Promise<{ percent: number; message: string }> {
  const c = code.trim().toUpperCase()
  if (!c) return { percent: 0, message: '' }
  if (!supabase) return c === 'SHOLA10' ? { percent: 10, message: 'SHOLA10 applied: 10% off ✓' } : { percent: 0, message: 'This promo code is not valid.' }
  const { data, error } = await supabase.from('promo_codes').select('*').eq('code', c).eq('active', true).maybeSingle()
  if (error || !data) return { percent: 0, message: 'This promo code is not valid.' }
  if (data.expires_at && new Date(data.expires_at + 'T23:59:59') < new Date()) return { percent: 0, message: 'This promo code has expired.' }
  if (subtotal < (data.min_order || 0)) return { percent: 0, message: `This code needs a minimum order of ${rs(data.min_order)}.` }
  if (data.usage_limit && data.used_count >= data.usage_limit) return { percent: 0, message: 'This promo code has reached its usage limit.' }
  return { percent: data.discount_percent, message: `${c} applied: ${data.discount_percent}% off ✓` }
}
export async function audit(actor: string, action: string, detail = '') {
  if (supabase) await supabase.from('audit_log').insert({ actor, action, detail })
}
export async function notify(phone: string, orderNumber: string, title: string, body = '') {
  if (supabase) await supabase.from('notifications').insert({ phone, order_number: orderNumber, title, body })
}
export const fmtDate = (iso: string) => new Date(iso).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' })
