import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const supabaseConfigured = Boolean(url && anon && !url.includes('your-project'))
export const supabase: SupabaseClient | null = supabaseConfigured ? createClient(url!, anon!) : null

export type MenuItem = { id: string; name: string; description: string; price: number; category: string; image: string; available: boolean }
export type CartLine = { item: MenuItem; size: string; qty: number; unit: number }
export type Order = { id: string; customer: string; phone: string; address: string; total: number; status: string; payment: string; created_at: string; items: string }

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`
export const SAMPLE_MENU: MenuItem[] = [
  { id: '1', name: 'Chicken Tikka', description: 'Smoky tikka chicken, onions, green chillies, mozzarella.', price: 1199, category: 'Pizzas', image: img('photo-1565299624946-b28f40a0ae38'), available: true },
  { id: '2', name: 'Chicken Fajita', description: 'Fajita chicken, capsicum, onions, fajita sauce.', price: 1249, category: 'Pizzas', image: img('photo-1574071318508-1cdbab80d002'), available: true },
  { id: '3', name: 'Pepperoni Feast', description: 'Double pepperoni, mozzarella, oregano dust.', price: 1499, category: 'Pizzas', image: img('photo-1628840042765-356cda07504e'), available: true },
  { id: '4', name: 'Veggie Supreme', description: 'Mushrooms, olives, capsicum, sweet corn, onions.', price: 999, category: 'Pizzas', image: img('photo-1511689660979-10d2b1aada49'), available: true },
  { id: '5', name: 'BBQ Ranch', description: 'BBQ chicken, ranch drizzle, red onions.', price: 1349, category: 'Pizzas', image: img('photo-1604382354936-07c5d9983bd3'), available: true },
  { id: '6', name: 'Cheese Lovers', description: 'Mozzarella, cheddar, parmesan, creamy base.', price: 1099, category: 'Pizzas', image: img('photo-1548365328-8c6db3220e4c'), available: true },
  { id: '7', name: 'Garlic Bread', description: 'Buttery garlic bread with herbs.', price: 349, category: 'Sides', image: img('photo-1573140247632-f8fd74997d5c'), available: true },
  { id: '8', name: 'Chicken Wings', description: '6 wings, smoky BBQ glaze.', price: 549, category: 'Sides', image: img('photo-1608039755401-742074f0548d'), available: true },
  { id: '9', name: 'Loaded Fries', description: 'Cheese sauce, chicken chunks, jalapenos.', price: 499, category: 'Sides', image: img('photo-1573080496219-bb080dd4f877'), available: true },
  { id: '10', name: 'Mint Margarita', description: 'Fresh mint, lemon, soda. 500ml.', price: 249, category: 'Drinks', image: img('photo-1551538827-9c037cb4f32a'), available: true },
  { id: '11', name: 'Cold Drink 1.5L', description: 'Chilled soft drink bottle.', price: 220, category: 'Drinks', image: img('photo-1581636625402-29b2a704ef13'), available: true },
  { id: '12', name: 'Choco Lava Cake', description: 'Warm chocolate cake, molten centre.', price: 399, category: 'Desserts', image: img('photo-1606313564200-e75d5e30476c'), available: true },
]
export const DEALS = [
  { name: 'Family Feast', text: '2 Large pizzas + garlic bread + 1.5L drink', price: 2799, image: img('photo-1513104890138-7c749659a591') },
  { name: 'Duo Deal', text: '2 Medium pizzas + loaded fries', price: 1999, image: img('photo-1571407970349-bc81e7e96d47') },
  { name: 'Solo Treat', text: '1 Small pizza + drink + lava cake', price: 899, image: img('photo-1593560708920-61dd98c46a4e') },
]
export const SAMPLE_CHEFS = [
  { id: 'sc1', type: 'chef', title: 'Chef Ahmed Raza', subtitle: 'Head Pizza Chef', body: 'Fifteen years at the stone oven, famous for the smoky tikka crust.', image: img('photo-1577219491135-ce391730fb2c'), active: true, sort_order: 1 },
  { id: 'sc2', type: 'chef', title: 'Chef Bilal Khan', subtitle: 'Dough Master', body: 'Hand-tosses every base fresh and proofs the dough overnight.', image: img('photo-1583394293214-28ded15ee548'), active: true, sort_order: 2 },
  { id: 'sc3', type: 'chef', title: 'Chef Sara Malik', subtitle: 'Sauce & Toppings', body: 'Builds the signature sauces and keeps every topping loaded.', image: img('photo-1595475207225-428b62bda831'), active: true, sort_order: 3 },
  { id: 'sc4', type: 'chef', title: 'Chef Usman Tariq', subtitle: 'Oven Specialist', body: 'Watches the flame so every pizza leaves blistered and perfect.', image: img('photo-1607631568010-a87245c0daf8'), active: true, sort_order: 4 },
]
export const SAMPLE_BLOG = [
  { id: 'sb1', type: 'blog', title: 'Why stone-baked tastes better', subtitle: 'From our kitchen', body: 'A real stone oven gives the crust its blister, smoke and crunch. Here is how we fire every Shola pizza.', image: img('photo-1513104890138-7c749659a591'), active: true, sort_order: 1 },
  { id: 'sb2', type: 'blog', title: 'The secret of our tikka sauce', subtitle: 'From our kitchen', body: 'Smoky, spicy and creamy — the sauce Karachi keeps coming back for, and how we make it fresh daily.', image: img('photo-1574071318508-1cdbab80d002'), active: true, sort_order: 2 },
]
export const SAMPLE_REVIEWS = [
  { id: 'sr1', customer_name: 'Ali from Gulshan', rating: 5, headline: 'Best tikka pizza in Karachi', body: 'Crust was hot and smoky, cheese loaded, and it reached in 30 minutes. This is our family pizza now.', order_number: 'sample', status: 'Approved', reply: '', created_at: '2026-12-20T12:00:00Z' },
  { id: 'sr2', customer_name: 'Fatima from PECHS', rating: 5, headline: 'Family Feast is great value', body: 'Two large pizzas, garlic bread and drink — everything fresh and the kids loved the lava cake.', order_number: 'sample', status: 'Approved', reply: '', created_at: '2026-12-21T12:00:00Z' },
  { id: 'sr3', customer_name: 'Hassan from Clifton', rating: 5, headline: 'Stone-baked difference is real', body: 'You can taste the flame in every bite. Pepperoni Feast with extra cheese is my order every Friday.', order_number: 'sample', status: 'Approved', reply: '', created_at: '2026-12-22T12:00:00Z' },
]
export const GALLERY = ['photo-1565299624946-b28f40a0ae38','photo-1574071318508-1cdbab80d002','photo-1513104890138-7c749659a591','photo-1604382354936-07c5d9983bd3','photo-1593560708920-61dd98c46a4e','photo-1571407970349-bc81e7e96d47'].map(img)
export const rs = (n: number) => 'Rs. ' + n.toLocaleString('en-PK')
export const AREAS: Record<string, number> = { 'Gulshan-e-Iqbal': 150, 'Gulistan-e-Johar': 180, 'North Nazimabad': 200, 'PECHS': 170, 'Clifton': 250 }
export function loadOrders(): Order[] { try { return JSON.parse(localStorage.getItem('shola-orders') || '[]') } catch { return [] } }
export function saveOrder(o: Order) { const all = [o, ...loadOrders()]; localStorage.setItem('shola-orders', JSON.stringify(all)) }

export type Deal = { id: string; name: string; description: string; price: number; image: string; active: boolean; sort_order?: number }
export type Promo = { id: string; code: string; discount_percent: number; min_order: number; usage_limit: number | null; used_count: number; expires_at: string | null; active: boolean }
export type Review = { id: string; customer_name: string; rating: number; headline: string; body: string; order_number: string; status: string; reply: string; created_at: string }
export type ContentItem = { id: string; type: string; title: string; subtitle: string; body: string; image: string; active: boolean; sort_order: number }
export type Notif = { id: string; phone: string; order_number: string; title: string; body: string; is_read: boolean; created_at: string }
export type Settings = { shop_name: string; phone: string; address: string; opening_hours: string; open_time?: string; close_time?: string; free_delivery_over?: number; delivery_areas?: { name: string; charge: number }[]; payments?: Record<string, boolean>; social?: Record<string, string> }
export const ORDER_STATUSES = ['Received', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled']
export async function audit(actor: string, action: string, detail = '') {
  if (supabase) await supabase.from('audit_log').insert({ actor, action, detail })
}
export async function notify(phone: string, orderNumber: string, title: string, body = '') {
  if (supabase) await supabase.from('notifications').insert({ phone, order_number: orderNumber, title, body })
}
export const fmtDate = (iso: string) => new Date(iso).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' })
