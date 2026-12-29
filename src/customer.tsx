import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { AREAS, displayName, profileName, googleName, savedName, hasGoogleIdentity, imageSrcSet, optimizeImage, calcTotals, DEALS, statusSteps, validatePromo, GALLERY, SAMPLE_BLOG, SAMPLE_CHEFS, SAMPLE_MENU, SAMPLE_REVIEWS, fixChefImage, fixMenuImage, fmtDate, loadOrders, notify, rs, saveOrder, supabase, type CartLine, type ContentItem, type Deal, type MenuItem, type Notif, type Order, type Review, type Settings } from './lib'

export type Ctx = { menu: MenuItem[]; cart: CartLine[]; add: (i: MenuItem, size: string, opts?: { unit: number; label: string; qty: number }) => void; openCart: () => void; userEmail: string; userName: string; profile: { name: string; phone: string; address: string; area: string }; setQty: (idx: number, q: number) => void; clear: () => void; deals: Deal[]; content: ContentItem[]; reviews: Review[]; settings: Settings | null }
let ctx: Ctx
export const useCtx = () => ctx

const Ico = ({ d, size = 20 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
const Flame = ({ size = 22 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 3-1 4.5-2.2 6C8.6 9.4 8 10.6 8 12a4 4 0 0 0 8 0c0-1-.4-1.9-1-2.8-.3 1-.9 1.7-1.8 2.1C13.7 8.6 14.5 5 12 2zm0 20a7 7 0 0 1-7-7c0-2.4 1.1-4.3 2.4-6C8.9 7 10.4 5.2 10.8 2.6c2.9 1.7 4.6 4.4 4.9 7.2.5-.5.9-1.1 1.2-1.9 1.2 1.5 2.1 3.4 2.1 5.6a7 7 0 0 1-7 7.5z" /></svg>
const Logo = () => <Link to="/customer" className="x-logo"><span className="x-logocircle"><Flame /></span><span className="x-logotext">SHOLA<em>PIZZA</em></span></Link>
// Optimized image: right-sized Unsplash/Pexels URL + srcSet, lazy unless hero/eager.
export function FastImg({ src, w = 640, eager = false, ...rest }: { src: string; w?: number; eager?: boolean } & React.ImgHTMLAttributes<HTMLImageElement>) {
  return <img {...rest} src={optimizeImage(src, w)} srcSet={imageSrcSet(src, w)} sizes={rest.sizes || `(max-width: 640px) 90vw, ${w}px`}
    loading={eager ? 'eager' : 'lazy'} decoding="async" width={rest.width || w} height={rest.height || Math.round(w * 0.75)}
    ref={el => { if (el && eager) el.setAttribute('fetchpriority', 'high') }} />
}
const Socials = ({ social }: { social?: Record<string,string> } = {}) => <span className="x-socials">
  <a href={social?.facebook || '#'} target={social?.facebook ? '_blank' : undefined} rel="noreferrer" aria-label="Facebook"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M14 9h3l-.5 3H14v10h-3.5V12H8V9h2.5V7c0-2.5 1.5-4 4-4H17v3h-1.8c-1 0-1.2.4-1.2 1.2V9z" /></svg></a>
  <a href={social?.instagram || '#'} target={social?.instagram ? '_blank' : undefined} rel="noreferrer" aria-label="Instagram"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" /></svg></a>
  <a href={social?.twitter || '#'} target={social?.twitter ? '_blank' : undefined} rel="noreferrer" aria-label="Twitter"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M22 5.9c-.7.3-1.5.6-2.3.7a4 4 0 0 0 1.8-2.2c-.8.5-1.7.8-2.6 1a4.1 4.1 0 0 0-7 3.7A11.6 11.6 0 0 1 3.4 4.7a4.1 4.1 0 0 0 1.3 5.5c-.7 0-1.3-.2-1.9-.5v.1a4.1 4.1 0 0 0 3.3 4 4.2 4.2 0 0 1-1.9.1 4.1 4.1 0 0 0 3.8 2.8A8.3 8.3 0 0 1 2 18.4a11.7 11.7 0 0 0 6.3 1.8c7.5 0 11.7-6.3 11.7-11.7v-.5c.8-.6 1.5-1.3 2-2.1z" /></svg></a>
  <a href={social?.youtube || '#'} target={social?.youtube ? '_blank' : undefined} rel="noreferrer" aria-label="YouTube"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M22 8.2a2.8 2.8 0 0 0-2-2C18.3 5.8 12 5.8 12 5.8s-6.3 0-8 .4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1.6 12 29 29 0 0 0 2 15.8a2.8 2.8 0 0 0 2 2c1.7.4 8 .4 8 .4s6.3 0 8-.4a2.8 2.8 0 0 0 2-2 29 29 0 0 0 .4-3.8 29 29 0 0 0-.4-3.8zM9.8 15.5v-7l6 3.5-6 3.5z" /></svg></a>
</span>

export function CustomerLayout() {
  const [menu, setMenu] = useState<MenuItem[]>(SAMPLE_MENU)
  const [cart, setCart] = useState<CartLine[]>(() => { try { return JSON.parse(localStorage.getItem('shola-cart') || '[]') } catch { return [] } })
  useEffect(() => { localStorage.setItem('shola-cart', JSON.stringify(cart)) }, [cart])
  const [deals, setDeals] = useState<Deal[]>(DEALS.map((d, i) => ({ id: String(i), name: d.name, description: d.text, price: d.price, image: d.image, active: true })))
  const [content, setContent] = useState<ContentItem[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  useEffect(() => { supabase?.from('menu_items').select('*').order('name').then(({ data }) => { if (data?.length) setMenu((data as MenuItem[]).map(m => ({ ...m, image: fixMenuImage(m.name, m.image) }))) })
    supabase?.from('deals').select('*').eq('active', true).order('sort_order').then(({ data }) => { if (data?.length) setDeals(data as Deal[]) })
    supabase?.from('content_items').select('*').eq('active', true).order('sort_order').then(({ data }) => { if (data?.length) setContent((data as ContentItem[]).map(c => c.type === 'chef' ? { ...c, image: fixChefImage(c.title, c.image) } : c)) })
    supabase?.from('reviews').select('*').eq('status', 'Approved').order('created_at', { ascending: false }).then(({ data }) => { if (data?.length) setReviews(data as Review[]) })
    supabase?.from('shop_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => { if (data) setSettings(data as Settings) }) }, [])
  const [drawer, setDrawer] = useState(false); const [userEmail, setUserEmail] = useState(''); const [userName, setUserName] = useState(''); const [profile, setProfile] = useState({ name: '', phone: '', address: '', area: '' }); const [mobileOpen, setMobileOpen] = useState(false)
  useEffect(() => { document.title = 'Shola Pizza — Karachi'; const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in') }), { threshold: .08 })
    const scan = () => document.querySelectorAll('section,.card,.feature').forEach(el => { if (!el.classList.contains('reveal')) { el.classList.add('reveal'); io.observe(el) } })
    scan(); const mo = new MutationObserver(scan); mo.observe(document.body, { childList: true, subtree: true }); return () => { io.disconnect(); mo.disconnect() } }, [])
  useEffect(() => { let refreshed = false; let syncing = ''
    const apply = (user: any) => { setUserEmail(user?.email || ''); setUserName(user ? displayName(user) : '')
      const m = user?.user_metadata || {}; setProfile({ name: profileName(user), phone: m.phone || '', address: m.address || '', area: m.area || '' })
      if (!user || !supabase) return
      // Session copy can miss identities/Google name; fetch the fresh user once.
      if (!profileName(user) && !refreshed) { refreshed = true; supabase.auth.getUser().then(({ data }) => { if (data.user) apply(data.user) }); return }
      // Google se fetched naam profile mein save kar do, taake har jagah wahi dikhe.
      const gName = googleName(user)
      if (gName && savedName(user) !== gName && syncing !== user.id + gName) { syncing = user.id + gName
        supabase.auth.updateUser({ data: { full_name: gName, name: gName, display_name: gName } })
          .then(({ data }) => { if (data.user) apply(data.user) }) } }
    supabase?.auth.getSession().then(({ data }) => apply(data.session?.user))
    const { data: sub } = supabase?.auth.onAuthStateChange((_e, session) => apply(session?.user)) || { data: null }; return () => sub?.subscription.unsubscribe() }, [])
  const add = (item: MenuItem, size: string, opts?: { unit: number; label: string; qty: number }) => {
    const mult = size === 'Small' ? 0.7 : size === 'Large' ? 1.35 : 1
    const unit = opts?.unit ?? Math.round(item.price * mult); const qty = opts?.qty ?? 1
    const lineItem = opts ? { ...item, name: item.name + ' — ' + opts.label } : item
    setCart(c => { const i = c.findIndex(l => l.item.name === lineItem.name && l.size === size && l.unit === unit); if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qty: n[i].qty + qty }; return n } return [...c, { item: lineItem, size, qty, unit }] })
    setDrawer(true)
  }
  ctx = { menu, cart, deals, content, reviews, settings, add, openCart: () => setDrawer(true), userEmail, userName, profile, setQty: (idx, q) => setCart(c => q <= 0 ? c.filter((_, i) => i !== idx) : c.map((l, i) => i === idx ? { ...l, qty: q } : l)), clear: () => setCart([]) }
  const count = cart.reduce((s, l) => s + l.qty, 0)
  const links: [string, string][] = [['Home', '/customer'], ['Menu', '/customer/menu'], ['Deals', '/customer/deals'], ['Gallery', '/customer/gallery'], ['Contact', '/customer/contact']]
  return <div>
    <div className="x-topbar"><div className="x-wrap x-topbarin">
      <span className="x-topaddr">{settings?.address || 'Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi'}</span>
      <span className="x-open"><i />Open now</span>
      <span className="x-topright"><a href={'tel:' + (settings?.phone || '0300-0000000')}>{settings?.phone || '0300-0000000'}</a><Socials social={settings?.social} /></span>
    </div></div>
    <header className="x-nav"><div className="x-wrap x-navin">
      <button className="x-burger" aria-label="Menu" onClick={() => setMobileOpen(!mobileOpen)}><Ico d="M4 7h16M4 12h16M4 17h16" /></button>
      <nav className="x-navlinks">{links.map(([t, p]) => <NavLink key={p} to={p} end={p === '/customer'}>{t}</NavLink>)}</nav>
      <Logo />
      <div className="x-navright">
        <Link to="/customer/menu" aria-label="Search" className="x-iconbtn"><Ico d="M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm4.5 10.5L21 21" /></Link>
        {userEmail ? <Link to="/customer/profile" className="x-login" aria-label={userName}><Ico d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8c1-3.5 3.8-5 7-5s6 1.5 7 5" size={18} /><span className="x-loginlabel">{userName}</span></Link>
          : <Link to="/customer/login" className="x-login"><Ico d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8c1-3.5 3.8-5 7-5s6 1.5 7 5" size={18} /><span className="x-loginlabel">LOGIN</span></Link>}
        <button className="x-iconbtn x-cart" aria-label="Cart" onClick={() => setDrawer(true)}><Ico d="M3 4h2l2.4 12.2A2 2 0 0 0 9.4 18h8.4a2 2 0 0 0 2-1.6L21 8H6m3 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" />{count > 0 && <span className="x-badge">{count}</span>}</button>
        <Link to="/customer/menu" className="x-ordernow">ORDER NOW</Link>
      </div>
    </div>
    {mobileOpen && <nav className="x-mobilemenu">
      {links.map(([t, p]) => <NavLink key={p} to={p} end={p === '/customer'} onClick={() => setMobileOpen(false)}>{t}</NavLink>)}
      {userEmail ? <Link to="/customer/profile" onClick={() => setMobileOpen(false)}>{userName}</Link> : <Link to="/customer/login" onClick={() => setMobileOpen(false)}>Login</Link>}
      <Link to="/customer/track" onClick={() => setMobileOpen(false)}>Track Order</Link>
      <Link to="/customer/menu" className="x-ordernow x-full" onClick={() => setMobileOpen(false)}>ORDER NOW</Link>
    </nav>}
    </header>
    <Outlet />
    {drawer && <CartDrawer close={() => setDrawer(false)} />}
    <footer className="x-footer"><div className="x-wrap">
      <div className="x-footgrid">
        <div><Logo /><p>Stone-baked pizzas with a desi soul, fired fresh in Gulshan-e-Iqbal and delivered blazing hot across Karachi.</p><Socials social={settings?.social} /></div>
        <div><h4>VISIT US</h4><p>{settings?.address || 'Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi'}<br />{settings?.phone || '0300-0000000'}</p>
          <nav className="x-footlinks">{links.map(([t, p]) => <Link key={p} to={p}>{t}</Link>)}<Link to="/customer/track">Track Order</Link><Link to="/customer/profile">{userEmail ? userName : 'My Account'}</Link></nav></div>
        <div><h4>WORKING HOURS</h4>
          {[['Monday–Thursday', '12:00 PM–12:00 AM'], ['Friday–Saturday', '12:00 PM–2:00 AM'], ['Sunday', '1:00 PM–12:00 AM']].map(([d, h]) => <p className="x-hours" key={d}><span>{d}</span><i /><span>{h}</span></p>)}
          <p className="x-open"><i />Open now</p></div>
        <Newsletter />
      </div>
      <div className="x-footbottom"><span>© 2026 Shola Pizza, Karachi. Sample menu &amp; prices — order online, pay cash on delivery.</span>
        <span className="x-policies">
          <details><summary>Privacy Policy</summary><p>We only collect your name, phone and address for your order. Your data is never sold.</p></details>
          <details><summary>Terms of Service</summary><p>Preparation starts after your order is confirmed. Delivery time depends on your area.</p></details>
          <details><summary>Refund Policy</summary><p>For a wrong or poor order, contact us the same day for a replacement or refund.</p></details>
        </span></div>
    </div></footer>
  </div>
}
function Newsletter() { const [msg, setMsg] = useState(''); return <form className="x-news" onSubmit={async e => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); if (supabase) { const { error } = await supabase.from('newsletter_subscribers').insert({ email }); setMsg(error ? (error.message.includes('duplicate') ? 'Already subscribed. Thank you!' : error.message) : 'Subscribed. Thank you!') } else setMsg('Subscribed. Thank you!') }}>
  <h4>HOT DEALS, FIRST</h4><p>Join the list and get new deals and secret menu drops before anyone else. No spam, only pizza.</p>
  <div className="x-newsrow"><input name="email" type="email" required placeholder="Your email address" /><button type="submit">JOIN</button></div>{msg && <p className="ok">{msg}</p>}</form> }

const Label = ({ children }: { children: string }) => <p className="label">{children}</p>
const TOPPINGS: [string, number][] = [['Extra Cheese', 199], ['Extra Chicken', 249], ['Jalapenos', 99], ['Mushrooms', 149], ['Olives', 149]]
function ItemPopup({ item, close }: { item: MenuItem; close: () => void }) {
  const { add } = useCtx(); const [size, setSize] = useState('Medium'); const [crust, setCrust] = useState('Classic Hand-Tossed')
  const [tops, setTops] = useState<string[]>([]); const [qty, setQty] = useState(1); const [note, setNote] = useState('')
  const base = Math.round(item.price * (size === 'Small' ? 0.7 : size === 'Large' ? 1.35 : 1)) + (crust === 'Cheese-Stuffed' ? 299 : 0)
  const unit = base + TOPPINGS.filter(([t]) => tops.includes(t)).reduce((sum, [, p]) => sum + p, 0)
  return <div className="modalback" onClick={close}><div className="modal" onClick={e => e.stopPropagation()}>
    <FastImg w={800} src={item.image} alt={item.name} /><h3>{item.name}</h3><p>{item.description}</p>
    <p className="label">SIZE</p><div className="row wrap">{['Small', 'Medium', 'Large'].map(x => <button key={x} className={'tab' + (size === x ? ' active' : '')} onClick={() => setSize(x)}>{x}</button>)}</div>
    <p className="label">CRUST</p><div className="row wrap">{['Classic Hand-Tossed', 'Thin & Crispy', 'Cheese-Stuffed', 'Garlic Butter Edge'].map(x => <button key={x} className={'tab' + (crust === x ? ' active' : '')} onClick={() => setCrust(x)}>{x}{x === 'Cheese-Stuffed' ? ' +Rs. 299' : ''}</button>)}</div>
    <p className="label">EXTRA TOPPINGS</p><div className="row wrap">{TOPPINGS.map(([t, price]) => <label key={t}><input type="checkbox" checked={tops.includes(t)} onChange={e => setTops(e.target.checked ? [...tops, t] : tops.filter(x => x !== t))} /> {t} +{rs(price)}</label>)}</div>
    <input placeholder="SPECIAL INSTRUCTIONS" value={note} onChange={e => setNote(e.target.value)} style={{ width: '100%' }} />
    <div className="row between"><span className="qty"><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>{qty}<button onClick={() => setQty(Math.min(20, qty + 1))}>+</button></span><strong>{rs(unit * qty)}</strong></div>
    <button className="btn big" disabled={!item.available} onClick={() => { add(item, size, { unit, qty, label: crust + (tops.length ? ' + ' + tops.join(', ') : '') + (note ? ' (' + note + ')' : '') }); close() }}>{item.available ? 'ADD · ' + rs(unit * qty) : 'Sold Out'}</button>
    <button className="btn ghost" onClick={close}>Close</button></div></div>
}
function ItemCard({ item }: { item: MenuItem }) {
  const [open, setOpen] = useState(false)
  return <article className="card"><div className="imgwrap"><FastImg w={640} src={item.image} alt={item.name} /></div><h3>{item.name}</h3><p>{item.description}</p>
    <div className="row between"><strong>{rs(item.price)}</strong><span className="note">{item.category}</span></div>
    <button className="btn" disabled={!item.available} onClick={() => setOpen(true)}>{item.available ? 'ADD TO CART' : 'Sold Out'}</button>
    {open && <ItemPopup item={item} close={() => setOpen(false)} />}</article>
}
function CartDrawer({ close }: { close: () => void }) {
  const { cart, setQty } = useCtx(); const { areas, freeOver } = useAreas(); const [percent, setPercent] = useState(0)
  const sub = cart.reduce((sum, l) => sum + l.unit * l.qty, 0); const t = calcTotals(cart, Object.values(areas)[0] ?? 150, percent, freeOver)
  return <div className="modalback" onClick={close}><aside className="drawer" onClick={e => e.stopPropagation()}>
    <div className="row between"><h3>YOUR CART ({cart.reduce((s,l)=>s+l.qty,0)})</h3><button className="btn small ghost" onClick={close}>✕</button></div>
    {!cart.length ? <p className="empty">Your cart is empty.</p> : <>
    {cart.map((l, i) => <div className="line" key={i}><span>{l.item.name} ({l.size})</span><span className="qty"><button onClick={() => setQty(i, l.qty - 1)}>−</button>{l.qty}<button onClick={() => setQty(i, l.qty + 1)}>+</button></span><strong>{rs(l.unit * l.qty)}</strong></div>)}
    <PromoBox subtotal={sub} onApplied={p => setPercent(p)} />
    <div className="summary"><p>Subtotal <b>{rs(t.sub)}</b></p>{t.discount > 0 && <p>Promo discount <b>−{rs(t.discount)}</b></p>}<p>Delivery <b>{t.delivery === 0 ? 'FREE' : rs(t.delivery)}</b></p><h3>TOTAL {rs(t.total)}</h3></div>
    <Link className="btn big" to="/customer/checkout" onClick={close}>PROCEED TO CHECKOUT</Link>
    <Link className="btn big ghost" to="/customer/cart" onClick={close}>Open full cart page</Link></>}
  </aside></div>
}

const Head = ({ label, children }: { label: string; children: any }) => <div className="x-head"><p className="x-label">{label}</p><h2 className="x-h2">{children}</h2></div>
const Stars = ({ n = 5 }: { n?: number }) => { const r = Math.max(0, Math.min(5, Math.round(n || 0))); return <span className="x-stars">{'★'.repeat(r)}{'☆'.repeat(5 - r)}</span> }

export function Home() {
  const { menu, content, reviews, deals: ctxDeals, add } = useCtx()
  const [slide, setSlide] = useState(0); const [cat, setCat] = useState('Pizzas'); const [selName, setSelName] = useState('Chicken Tikka')
  const [orderType, setOrderType] = useState('Delivery'); const [area, setArea] = useState('Gulshan-e-Iqbal')
  const [iconicIdx, setIconicIdx] = useState(1); const [revQ, setRevQ] = useState(''); const [revSort, setRevSort] = useState('new'); const [helped, setHelped] = useState<Record<string, number>>({})
  const heroDb = content.filter(x => x.type === 'hero')
  const slides = heroDb.length >= 3 ? heroDb.map(x => ({ eyebrow: x.subtitle, l1: x.title, l2: x.body })) : [
    { eyebrow: "KARACHI'S STONE-BAKED FAVOURITE", l1: 'TASTE THE FIRE,', l2: 'LOVE EVERY SLICE' },
    { eyebrow: '24-Hour Fermented Dough', l1: 'Real Smoke.', l2: 'Real Shola.' },
    { eyebrow: 'Hot Deals Every Day', l1: 'Family Feast', l2: 'From Rs. 3,499' }]
  useEffect(() => { setSlide(0); if (slides.length < 2) return; const t = setInterval(() => setSlide(v => (v + 1) % slides.length), 5000); return () => clearInterval(t) }, [slides.length])
  const s = slides[slide % slides.length] || slides[0]
  const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&q=70`
  const P = { tikka: img('photo-1565299624946-b28f40a0ae38'), cheesepull: img('photo-1574071318508-1cdbab80d002'), margherita: img('photo-1571407970349-bc81e7e96d47'), bbq: 'https://images.pexels.com/photos/29839587/pexels-photo-29839587.jpeg?auto=compress&cs=tinysrgb&w=640', wings: img('photo-1608039755401-742074f0548d'), veggie: img('photo-1511689660979-10d2b1aada49'), oven: img('photo-1513104890138-7c749659a591'), pepperoni: img('photo-1628840042765-356cda07504e'), special: img('photo-1593560708920-61dd98c46a4e') }
  const find = (name: string, price: number, image: string, description = ''): MenuItem => menu.find(m => m.name === name) || { id: name, name, description, price, category: 'Pizzas', image, available: true }
  const iconic = [
    { item: find('Shola Special', 1499, P.special, 'Our signature — tikka, fajita, olives, jalapenos and double cheese.'), badge: 'Spicy Fire', old: 1699, desc: 'Our signature — tikka, fajita, olives, jalapenos and double cheese.' },
    { item: find('Chicken Tikka', 1199, P.tikka, 'Smoky tikka chicken, onions, green chillies, mozzarella.'), badge: 'Bestseller', old: 1399, desc: 'Smoky tikka chicken, onions, green chillies, mozzarella.' },
    { item: find('BBQ Chicken', 1249, P.bbq, 'Char-grilled BBQ chicken, red onions, smoky sauce.'), badge: '', old: 0, desc: 'Char-grilled BBQ chicken, red onions, smoky sauce.' }]
  const order3 = [iconic[(iconicIdx + 2) % 3], iconic[iconicIdx % 3], iconic[(iconicIdx + 1) % 3]]
  const explore: Record<string, { name: string; desc: string; price: number; image: string }[]> = {
    Pizzas: [
      { name: 'Chicken Tikka', desc: 'Smoky tikka chicken, onions, green chillies, mozzarella.', price: 1199, image: P.tikka },
      { name: 'BBQ Chicken', desc: 'Char-grilled BBQ chicken, red onions, smoky sauce.', price: 1249, image: P.bbq },
      { name: 'Pepperoni Blast', desc: 'Double pepperoni, mozzarella, oregano dust.', price: 1399, image: P.pepperoni },
      { name: 'Classic Margherita', desc: 'San Marzano tomato, fresh mozzarella, basil.', price: 899, image: 'https://images.pexels.com/photos/19102880/pexels-photo-19102880.jpeg?auto=compress&cs=tinysrgb&w=640' },
      { name: 'Veggie Supreme', desc: 'Mushrooms, olives, capsicum, sweet corn, onions.', price: 1049, image: P.veggie },
      { name: 'Shola Special', desc: 'Tikka, fajita, olives, jalapenos, double cheese.', price: 1499, image: 'https://images.pexels.com/photos/4042014/pexels-photo-4042014.jpeg?auto=compress&cs=tinysrgb&w=640' }],
    Sides: [
      { name: 'Cheesy Garlic Bread', desc: 'Buttery garlic bread with herbs.', price: 449, image: 'https://images.pexels.com/photos/6170675/pexels-photo-6170675.jpeg?auto=compress&cs=tinysrgb&w=640' },
      { name: 'Flame Hot Wings (6 pc)', desc: '6 wings, smoky BBQ glaze.', price: 649, image: P.wings },
      { name: 'Loaded Cheese Fries', desc: 'Cheese sauce, chicken chunks, jalapenos.', price: 549, image: img('photo-1573080496219-bb080dd4f877') }],
    Pastas: [
      { name: 'Chicken Alfredo Pasta', desc: 'Creamy white sauce, grilled chicken, parmesan.', price: 949, image: 'https://images.pexels.com/photos/5175578/pexels-photo-5175578.jpeg?auto=compress&cs=tinysrgb&w=640' },
      { name: 'Tikka Masala Pasta', desc: 'Tikka chicken tossed in spicy creamy sauce.', price: 899, image: img('photo-1621996346565-e3dbc646d9a9') }],
    Deals: [
      { name: 'Duo Deal', desc: '2 Medium pizzas + loaded fries.', price: 2199, image: P.cheesepull },
      { name: 'Family Feast', desc: '2 Large pizzas + garlic bread + 1.5L drink.', price: 3499, image: P.oven },
      { name: 'Lunch Rush', desc: '1 Small pizza + drink, 12–4 PM.', price: 799, image: P.margherita }] }
  const dbExplore: Record<string, { name: string; desc: string; price: number; image: string }[]> = {}
  for (const m of menu) { const key = m.category === 'Pizzas' ? 'Pizzas' : m.category === 'Sides' ? 'Sides' : m.category === 'Pastas' ? 'Pastas' : null; if (key && m.available) (dbExplore[key] ||= []).push({ name: m.name, desc: m.description, price: m.price, image: m.image }) }
  if (ctxDeals.length) dbExplore.Deals = ctxDeals.map(d => ({ name: d.name, desc: d.description, price: d.price, image: d.image }))
  const exploreShown = { ...explore, ...Object.fromEntries(Object.entries(dbExplore).filter(([, v]) => v.length)) }
  const sel = exploreShown[cat].find(x => x.name === selName) || exploreShown[cat][0]
  const dbChefs = content.filter(x => x.type === 'chef')
  const chefs = dbChefs.length ? dbChefs.slice(0, 4).map(x => ({ name: x.title, role: x.subtitle, image: x.image })) : SAMPLE_CHEFS.map(x => ({ name: x.title, role: x.subtitle, image: x.image }))
  const shownReviews = (reviews.length ? reviews : SAMPLE_REVIEWS)
    .filter(r => (r.customer_name + r.body + (r.headline || '')).toLowerCase().includes(revQ.toLowerCase()))
    .sort((a, b) => revSort === 'high' ? b.rating - a.rating : revSort === 'low' ? a.rating - b.rating : revSort === 'helpful' ? (helped[b.id]||0) - (helped[a.id]||0) : +new Date(b.created_at) - +new Date(a.created_at))
  const allReviews = reviews.length ? reviews : SAMPLE_REVIEWS
  const cardDeals = [
    { name: 'Duo Deal', tag: 'Save Rs. 700', old: 2899, price: 2199, desc: '2 Medium pizzas + loaded fries — perfect for two.', image: P.cheesepull },
    { name: 'Family Feast', tag: 'Most Popular', old: 4599, price: 3499, desc: '2 Large pizzas + garlic bread + 1.5L drink for the whole family.', image: P.oven },
    { name: 'Lunch Rush', tag: '12–4 PM', old: 1099, price: 799, desc: '1 Small pizza + drink, every day from 12 to 4.', image: P.margherita }]
  const deals3 = ctxDeals.length ? ctxDeals.slice(0, 3).map((d, i) => ({ name: d.name, tag: d.tag || cardDeals[i]?.tag || 'Hot Deal', old: d.old_price || cardDeals.find(x => x.name === d.name)?.old || 0, price: d.price, desc: d.description, image: d.image || cardDeals[i]?.image })) : cardDeals
  const dbGallery = content.filter(x => x.type === 'gallery' && x.image).map(x => x.image)
  const galleryPics = dbGallery.length >= 5 ? dbGallery.slice(0, 5) : [P.tikka, P.wings, P.cheesepull, P.bbq, P.margherita]
  return <main>
    <section className="x-hero"><div className="x-wrap x-herogrid">
      <div className="x-collage x-col-l">
        <FastImg eager w={480} className="x-h36 x-tilt-l" src={P.tikka} alt="Chicken Tikka pizza" /><span />
        <FastImg eager w={480} className="x-wide x-h44" src={P.cheesepull} alt="Cheese pull pizza" />
        <FastImg eager w={480} className="x-h36 x-tilt-r" src={P.margherita} alt="Margherita pizza" /><span />
      </div>
      <div className="x-herocentre">
        <p className="x-label">{s.eyebrow}</p>
        <h1 className="x-h1"><span className="x-white">{s.l1}</span><span className="x-bright">{s.l2}</span></h1>
        <p className="x-heropara">Hand-stretched dough, charcoal-grilled tikka and a stone oven that never cools — delivered hot across Karachi.</p>
        <div className="x-herobtns"><Link className="x-btn" to="/customer/menu">EXPLORE NOW <span>→</span></Link><Link className="x-btn x-outline" to="/customer/deals">HOT DEALS</Link></div>
        <div className="x-dots">{slides.map((_, i) => <button key={i} className={i === slide ? 'on' : ''} onClick={() => setSlide(i)} aria-label={'Slide ' + (i + 1)} />)}</div>
      </div>
      <div className="x-collage x-col-r">
        <FastImg eager w={480} className="x-wide x-h44" src={P.bbq} alt="BBQ Chicken pizza" />
        <FastImg eager w={480} className="x-h36 x-tilt-r" src={P.wings} alt="Chicken wings" />
        <FastImg eager w={480} className="x-h36 x-tilt-l" src={P.veggie} alt="Veggie pizza" />
      </div>
      <div className="x-heromobile"><FastImg eager w={480} src={P.tikka} alt="Chicken Tikka pizza" /><FastImg eager w={480} src={P.cheesepull} alt="Cheese pull pizza" /><FastImg eager w={480} src={P.margherita} alt="Margherita pizza" /></div>
    </div></section>

    <div className="x-ticker"><div className="x-tickertrack">{[0, 1].map(k => <span className="x-tickerchunk" key={k}>
      {(content.filter(x => x.type === 'ticker').length ? content.filter(x => x.type === 'ticker').map(x => x.title.toUpperCase()) : ['ORDER ONLINE', 'HOT DEALS', 'FREE DELIVERY OVER RS. 2,500', 'STONE-BAKED FRESH', 'OPEN TILL LATE']).map((t, i) =>
        <span className="x-tickeritem" key={i}>{t}<FastImg w={160} src={galleryPics[i % galleryPics.length]} alt="" /></span>)}
    </span>)}</div></div>

    <section className="x-section"><div className="x-wrap x-center">
      <p className="x-label">What We Do</p>
      <h2 className="x-bigline">WE FIRE <FastImg w={240} className="x-pill" src={P.oven} alt="" /> STONE-BAKED PIZZAS WITH DESI SOUL <FastImg w={240} className="x-pill" src={P.tikka} alt="" /> AND DELIVER THEM BLAZING HOT <FastImg w={240} className="x-pill" src={P.cheesepull} alt="" /> TO YOUR DOOR.</h2>
      <Link className="x-play" to="/customer/gallery" aria-label="Watch our story"><span className="x-playcircle">▶</span><span className="x-playlabel"><span>WATCH</span><span>OUR STORY</span></span></Link>
      <div className="x-grid4 x-stagger">
        {[['M3 7h11v10H3zM14 10h4l3 3v4h-7zM7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'Free Delivery', 'Free on orders over Rs. 2,500 within our delivery areas.'],
          ['M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3zm-3 9l2 2 4-4', '100% Safe', 'Sealed boxes, hygienic kitchen, contactless drop-off.'],
          ['M7 13a5 5 0 1 1 3-9.4A5 5 0 0 1 17 8a5 5 0 0 1-3 5v7H7v-7z', 'Professional Chefs', 'A trained pizza team that ferments, stretches and fires by hand.'],
          ['M12 3c1 3-1 4.5-2.2 6C8.6 10.4 8 11.6 8 13a4 4 0 0 0 8 0c0-1-.4-1.9-1-2.8-.3 1-.9 1.7-1.8 2.1C13.7 9.6 14.5 6 12 3z', 'Perfect Baking', 'Stone oven at full flame for a blistered, airy crust every time.']]
          .map(([d, t, text]) => <div className="x-feature" key={t}><span className="x-ficon"><Ico d={d} size={26} /></span><h3>{t}</h3><p>{text}</p></div>)}
      </div>
    </div></section>

    <section className="x-section x-alt"><div className="x-wrap x-center">
      <Head label="Shola Signatures">Our Iconic Pizzas</Head>
      <div className="x-carousel">
        <button className="x-arrow" aria-label="Previous" onClick={() => setIconicIdx((iconicIdx + 2) % 3)}>←</button>
        <div className="x-iconicgrid">{order3.map((c, i) => <article className={'x-iconic' + (i === 1 ? ' centre' : ' side')} key={c.item.name}>
          {c.badge && <span className="x-badge2">{c.badge}</span>}
          <FastImg w={400} src={c.item.image} alt={c.item.name} />
          <h3>{c.item.name}</h3><Stars /><p>{c.desc}</p>
          <p className="x-price">{c.old > 0 && <s>{rs(c.old)}</s>}{rs(c.item.price)}</p>
          <button className="x-btn x-full" onClick={() => add(c.item, 'Medium')}>ADD TO CART</button>
        </article>)}</div>
        <button className="x-arrow" aria-label="Next" onClick={() => setIconicIdx((iconicIdx + 1) % 3)}>→</button>
      </div>
      <Link className="x-btn" to="/customer/menu">VIEW MORE</Link>
    </div></section>

    <section className="x-section"><div className="x-wrap">
      <Head label="Fresh From The Oven">Explore Our Menu</Head>
      <div className="x-tabs">{Object.keys(explore).map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => { setCat(c); setSelName((exploreShown[c] || explore[c])[0].name) }}>{c}</button>)}</div>
      <div className="x-explore">
        <div>{exploreShown[cat].map(m => <div className={'x-menurow' + (sel.name === m.name ? ' on' : '')} key={m.name} onClick={() => setSelName(m.name)}>
          <div><strong>{m.name}</strong><p>{m.desc}</p></div><span className="x-leader" /><span className="x-rowprice">{rs(m.price)}</span>
          <button className="x-addsmall" onClick={e => { e.stopPropagation(); add(find(m.name, m.price, m.image, m.desc), 'Medium') }}>ADD TO CART</button>
        </div>)}</div>
        <div className="x-selphoto"><FastImg w={800} src={sel.image} alt={sel.name} /><div className="x-seloverlay">
          <h3>{sel.name}</h3><p>{sel.desc}</p><div className="x-rowbetween"><span className="x-price">{rs(sel.price)}</span><Stars /></div>
        </div></div>
      </div>
    </div></section>

    <section className="x-orderband"><div className="x-wrap x-ordergrid">
      <div>
        <p className="x-label x-label-light">Hungry?</p><h2 className="x-h2">Order Now</h2>
        <p className="x-bandtext">Hot at your door in about 35–45 minutes, or ready for pickup in 20.</p>
      </div>
      <div className="x-ordercontrols">
        <p className="x-label x-label-light">DELIVERY OR PICKUP</p><div className="x-toggle">{['Delivery', 'Pickup'].map(t => <button key={t} className={orderType === t ? 'on' : ''} onClick={() => setOrderType(t)}>{t}</button>)}</div>
        {orderType === 'Delivery' && <label className="x-area">YOUR AREA
          <select value={area} onChange={e => setArea(e.target.value)}>
            <option value="Gulshan-e-Iqbal">Gulshan-e-Iqbal — Rs. 150</option>
            <option value="Gulistan-e-Johar">Gulistan-e-Johar — Rs. 200</option>
            <option value="PECHS">PECHS — Rs. 250</option>
            <option value="North Nazimabad">North Nazimabad — Rs. 250</option>
            <option value="Clifton/DHA">Clifton/DHA — Rs. 350</option>
          </select></label>}
        <div><Link className="x-btn x-black" to="/customer/menu">SEE MENU</Link></div>
      </div>
    </div></section>

    <section className="x-section"><div className="x-wrap x-center">
      <Head label="The Fire Keepers">Meet Our Chefs</Head>
      <div className="x-grid4 x-stagger2">{chefs.map(c => <article className="x-chef" key={c.name}>
        <FastImg w={560} src={c.image} alt={c.name} /><h3>{c.name}</h3><p className="x-label">{c.role}</p></article>)}</div>
    </div></section>

    <section className="x-section x-slate"><div className="x-wrap x-slategrid">
      <div>
        <p className="x-label">Why Shola</p>
        <h2 className="x-h2 x-left">BAKED ON STONE.<br />BUILT ON FIRE.</h2>
        <div className="x-whygrid">
          {[['M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', '35-Minute Delivery', 'Hot at your door, or the next one is on us to make right.'],
            ['M12 3c1 3-1 4.5-2.2 6C8.6 10.4 8 11.6 8 13a4 4 0 0 0 8 0c0-1-.4-1.9-1-2.8-.3 1-.9 1.7-1.8 2.1C13.7 9.6 14.5 6 12 3z', 'Stone Oven Full Flame', 'Real fire, real smoke, blistered crust in every bake.'],
            ['M12 21c-4 0-7-3-7-8V5h8c5 0 6 3 6 8 0 5-3 8-7 8zM5 21c0-6 4-10 9-12', 'Fresh Never Frozen', 'Dough proofed daily, toppings cut fresh every morning.'],
            ['M12 2v20M17 6.5c-.8-1.2-2.6-2-5-2-3 0-5 1.3-5 3.2 0 4.6 10 2.4 10 6.6 0 1.9-2.2 3.2-5 3.2-2.6 0-4.5-1-5.3-2.4', 'Honest Karachi Prices', 'Big taste, fair prices, deals that actually save you money.']]
            .map(([d, t, text]) => <div className="x-why" key={t}><span className="x-ficon"><Ico d={d} size={24} /></span><h3>{t}</h3><p>{text}</p></div>)}
        </div>
        <Link className="x-btn" to="/customer/menu">VIEW OUR MENU</Link>
      </div>
      <FastImg w={800} className="x-slatephoto" src={P.oven} alt="Stone oven pizza" />
    </div></section>

    <section className="x-section"><div className="x-wrap x-gallerygrid">
      <div>
        <p className="x-label">From Our Kitchen</p>
        <h2 className="x-h2 x-left">FIRE, CHEESE<br />&amp; HAPPY FACES</h2>
        <p>Every plate that leaves our kitchen is photographed by hunger first — fire, cheese and happy faces, straight from our stone oven.</p>
        <Link className="x-btn" to="/customer/gallery">VIEW GALLERY</Link>
      </div>
      <div className="x-mosaic">{galleryPics.map((g, i) => <FastImg w={480} key={i} className={i === 2 ? 'tall' : ''} src={g} alt="Shola Pizza gallery" />)}</div>
    </div></section>

    <section className="x-section x-alt"><div className="x-wrap">
      <Head label="Karachi Says">Customer Reviews</Head>
      <div className="x-revsummary">
        <div className="x-revleft"><p className="x-revavg">4.8</p><Stars /><p>{allReviews.length} reviews</p></div>
        <div className="x-revbars">
          {[5, 4, 3, 2, 1].map(n => { const c = allReviews.filter(r => r.rating === n).length; const pct = allReviews.length ? Math.round(c / allReviews.length * 100) : 0
            return <div className="x-bar-row" key={n}><span>{n}★</span><span className="x-bar"><i style={{ width: pct + '%' }} /></span><span>{c}</span></div> })}
        </div>
      </div>
      <div className="x-revtools">
        <input placeholder="Search reviews — tikka, delivery, crust…" value={revQ} onChange={e => setRevQ(e.target.value)} />
        <select value={revSort} onChange={e => setRevSort(e.target.value)}>
          <option value="new">Most recent</option><option value="high">Highest rated</option><option value="low">Lowest rated</option><option value="helpful">Most helpful</option>
        </select>
      </div>
      <WriteReview />
      <div className="x-revcards">{shownReviews.map(r => <article className="x-review" key={r.id}>
        <Stars n={r.rating} />{r.headline && <h3>{r.headline}</h3>}<p>{r.body}</p>
        <div className="x-rowbetween"><strong>{r.customer_name}</strong>
        <button className="x-helpful" onClick={() => setHelped(h => ({ ...h, [r.id]: (h[r.id] || 0) + 1 }))}>HELPFUL{helped[r.id] ? ' (' + helped[r.id] + ')' : ''}</button></div>
      </article>)}{!shownReviews.length && <p className="empty">No reviews found.</p>}</div>
    </div></section>

    <section className="x-section"><div className="x-wrap">
      <Head label="From The Shola Journal">Food Blog</Head>
      <div className="x-bloggrid">
        {(content.filter(x => x.type === 'blog').length ? content.filter(x => x.type === 'blog').slice(0, 2).map(x => ({ date: x.subtitle, title: x.title, body: x.body, image: x.image })) : SAMPLE_BLOG.map(x => ({ date: x.subtitle, title: x.title, body: x.body, image: x.image })))
          .map(b => <article className="x-blog" key={b.title}><FastImg w={640} src={b.image} alt={b.title} />
            <div><p className="x-label">{b.date}</p><h3>{b.title}</h3><p>{b.body}</p><Link className="x-readmore" to="/customer/blog">READ MORE →</Link></div></article>)}
      </div>
    </div></section>

    <section className="x-section x-alt"><div className="x-wrap x-center">
      <Head label="Save Big, Eat Bigger">Most Popular Deals</Head>
      <div className="x-grid3">{deals3.map(d => <article className="x-deal" key={d.name}>
        <FastImg w={640} src={d.image} alt={d.name} /><span className="x-dealtag">{d.tag}</span>
        <div className="x-dealbody"><h3>{d.name}</h3><p>{d.desc}</p>
          <p className="x-price">{d.old > 0 && <s>{rs(d.old)}</s>}{rs(d.price)}</p>
          <button className="x-btn x-full" onClick={() => add(find(d.name, d.price, d.image, d.desc), 'Medium')}>ADD DEAL</button>
        </div></article>)}</div>
      <Link className="x-btn" to="/customer/deals">VIEW ALL DEALS</Link>
    </div></section>
  </main>
}

export function Menu() {
  const { menu, deals } = useCtx(); const allMenu = [...menu, ...deals.map(d => ({ id: 'deal-' + d.id, name: d.name, description: d.description, price: d.price, category: 'Deals', image: d.image, available: true } as MenuItem))]; const cats = ['All', 'Pizzas', 'Sides', 'Pastas', 'Deals']; const [cat, setCat] = useState('All'); const [q, setQ] = useState(new URLSearchParams(location.search).get('q') || '')
  const inCat = (m: MenuItem) => cat === 'All' || m.category === cat || (cat === 'Sides' && ['Drinks', 'Desserts'].includes(m.category))
  const list = allMenu.filter(m => inCat(m) && (m.name + ' ' + m.description).toLowerCase().includes(q.toLowerCase()))
  return <main className="section"><Label>Stone-Baked &amp; Fresh</Label><h2>Our <span>Menu</span></h2>
    <div className="row wrap">{cats.map(c => <button key={c} className={'tab' + (cat===c?' active':'')} onClick={() => setCat(c)}>{c}</button>)}<input placeholder="Search tikka, wings, pasta…" value={q} onChange={e => setQ(e.target.value)} /></div>
    {list.length ? <div className="grid3">{list.map(i => <ItemCard key={i.id} item={i} />)}</div> : <p className="empty">No items found.</p>}</main>
}
export function Deals() { const { deals, add } = useCtx(); return <main className="section"><Label>Hot Deals</Label><h2>Save big, <span>eat bigger</span></h2><div className="grid3">{deals.map(d => <article className="card" key={d.id}><div className="imgwrap"><FastImg w={640} src={d.image} alt={d.name} /></div><h3>{d.name}</h3><p>{d.description}</p><strong>{rs(d.price)}</strong><button className="btn" onClick={() => add({ id: d.id, name: d.name, description: d.description, price: d.price, category: 'Deals', image: d.image, available: true }, 'Medium')}>ADD DEAL</button></article>)}</div><p className="note">Promo code? Add a deal, then enter your code and tap APPLY in the cart or checkout.</p></main> }
export function Gallery() { const { content } = useCtx(); const pics = content.filter(c => c.type === 'gallery'); const [big, setBig] = useState('')
  const srcs = pics.length ? pics.map(c => c.image) : GALLERY
  return <main className="section"><Label>From Our Kitchen</Label><h2>Fire, Cheese <span>&amp; Happy Faces</span></h2>
  <div className="gallery">{srcs.map((g,i) => <FastImg w={640} key={i} src={g} alt="Shola Pizza gallery" onClick={() => setBig(g)} style={{cursor:'pointer'}} />)}</div>
  {big && <div className="modalback" onClick={() => setBig('')}><div className="modal" onClick={e => e.stopPropagation()}><FastImg w={1000} src={big} alt="Shola Pizza" /><button className="btn ghost" onClick={() => setBig('')}>Close</button></div></div>}</main> }
export function Chefs() { const { content } = useCtx(); const chefs = content.filter(c => c.type === 'chef').length ? content.filter(c => c.type === 'chef') : SAMPLE_CHEFS; return <main className="section"><Label>The Fire Keepers</Label><h2>Meet Our <span>Chefs</span></h2><div className="grid4">{chefs.map(c => <article className="card" key={c.id}><div className="imgwrap"><FastImg w={560} src={c.image} alt={c.title} /></div><h3>{c.title}</h3><p className="label">{c.subtitle}</p><p>{c.body}</p></article>)}</div></main> }
export function Blog() { const { content } = useCtx(); const posts = content.filter(c => c.type === 'blog').length ? content.filter(c => c.type === 'blog') : SAMPLE_BLOG; return <main className="section"><Label>From The Shola Journal</Label><h2>Food <span>Blog</span></h2><div className="grid3">{posts.map(c => <article className="card" key={c.id}><div className="imgwrap"><FastImg w={560} src={c.image} alt={c.title} /></div><p className="label">{c.subtitle}</p><h3>{c.title}</h3><p>{c.body}</p></article>)}</div></main> }
export function ReviewsPage() { const { reviews: realReviews } = useCtx(); const reviews = realReviews.length ? realReviews : SAMPLE_REVIEWS; const avg = (reviews.reduce((s,r) => s+r.rating,0)/reviews.length).toFixed(1)
  return <main className="section"><Label>Customer Reviews</Label><h2>{avg} ★ <span>average rating</span></h2><div className="grid3">{reviews.map(r => <div className="feature" key={r.id}><p className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</p><strong>{r.headline}</strong><p>“{r.body}”</p><strong>{r.customer_name}</strong>{r.reply && <p><b>Shop reply:</b> {r.reply}</p>}</div>)}</div>{!realReviews.length && <p className="note">Sample reviews shown until customer reviews are published.</p>}<WriteReview /></main> }
export function Notifications() { const [phone, setPhone] = useState(localStorage.getItem('shola-phone') || ''); const [list, setList] = useState<Notif[]>([]); const [msg, setMsg] = useState('')
  const load = async () => { localStorage.setItem('shola-phone', phone); if (!supabase) { setMsg('Supabase needs to be connected for order updates.'); return }
    const { data } = await supabase.rpc('my_notifications', { p_phone: phone.trim() })
    setList((data || []) as Notif[]); setMsg(data?.length ? '' : 'No updates found for this phone.')
    if (data?.length) await supabase.rpc('mark_notifications_read', { p_phone: phone.trim() }) }
  return <main className="section narrow"><Label>Order Updates</Label><h2>Your <span>notifications</span></h2>
    <div className="row"><input placeholder="Your phone number (used for the order)" value={phone} onChange={e => setPhone(e.target.value)} /><button className="btn" onClick={load}>View Updates</button></div>
    {msg && <p className="note">{msg}</p>}{list.map(n => <div className="feature" key={n.id}><strong>{n.title}</strong><p>{n.body}</p><p className="note">{fmtDate(n.created_at)}{n.is_read ? '' : ' · New'}</p></div>)}</main> }
export function Contact() {
  const { settings } = useCtx(); const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const address = settings?.address || 'Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi'
  const phone = settings?.phone || '0300-0000000'
  return <main className="section"><Label>Talk To Us</Label><h2>Contact <span>Shola</span></h2>
    <div className="x-contactgrid">
      <div className="feature"><h3>VISIT US</h3><p>{address}</p></div>
      <div className="feature"><h3>CALL TO ORDER</h3><p><a href={'tel:' + phone}>{phone}</a></p></div>
      <div className="feature"><h3>OPENING HOURS</h3>
        {[['Monday–Thursday', '12:00 PM–12:00 AM'], ['Friday–Saturday', '12:00 PM–2:00 AM'], ['Sunday', '1:00 PM–12:00 AM']].map(([d, h]) => <p className="x-hours" key={d}><span>{d}</span><i /><span>{h}</span></p>)}
        <p className="x-open"><i />Open now</p></div>
    </div>
    <div className="feature x-contactform"><h3>SEND A MESSAGE</h3>
    <form className="form" onSubmit={async e => { e.preventDefault(); setErr(''); const f = new FormData(e.currentTarget)
      if (!supabase) { setErr('Messages need Supabase connected. Please call the shop.'); return }
      const { error } = await supabase.from('contact_messages').insert({ name: f.get('name'), phone: f.get('phone'), message: f.get('message') })
      if (error) setErr(error.message); else { setMsg('Message received. We will contact you soon.'); e.currentTarget.reset() } }}>
      <label>Your name<input name="name" required placeholder="Your name" /></label>
      <label>Phone<input name="phone" required placeholder="Phone (03xx-xxxxxxx)" /></label>
      <label>Message<textarea name="message" required placeholder="Your message" rows={4} /></label>
      <button className="btn">SEND MESSAGE</button>{msg && <p className="ok">{msg}</p>}{err && <p className="err">{err}</p>}</form></div></main>
}

export function PromoBox({ subtotal, onApplied }: { subtotal: number; onApplied: (percent: number, code: string) => void }) {
  const [code, setCode] = useState(localStorage.getItem('shola-promo') || '')
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  const apply = async () => {
    setBusy(true)
    const r = await validatePromo(code, subtotal)
    setBusy(false); setMsg(r.message)
    if (r.percent > 0) { localStorage.setItem('shola-promo', code.trim().toUpperCase()); localStorage.setItem('shola-promo-percent', String(r.percent)); onApplied(r.percent, code.trim().toUpperCase()) }
    else { localStorage.removeItem('shola-promo-percent'); onApplied(0, '') }
  }
  const remove = () => { setCode(''); setMsg(''); localStorage.removeItem('shola-promo'); localStorage.removeItem('shola-promo-percent'); onApplied(0, '') }
  return <div className="x-promobox">
    <label className="label" htmlFor="promo-code">Promo code</label>
    <div className="row x-promorow">
      <input id="promo-code" placeholder="Try SHOLA10" value={code}
        onChange={e => setCode(e.target.value.toUpperCase())}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); apply() } }} />
      <button type="button" className="btn x-apply" disabled={busy || !code.trim()} onClick={apply}>{busy ? 'Checking...' : 'Apply'}</button>
      {msg.includes('applied') && <button type="button" className="btn ghost" onClick={remove}>Remove</button>}
    </div>
    {msg && <p className={msg.includes('applied') ? 'ok' : 'err'}>{msg}</p>}
  </div>
}
function useAreas() {
  const { settings } = useCtx()
  const areas = settings?.delivery_areas?.length ? Object.fromEntries(settings.delivery_areas.filter(a => a.name).map(a => [a.name, a.charge])) : AREAS
  return { areas, freeOver: settings?.free_delivery_over ?? 2500 }
}
export function Cart() {
  const { cart, setQty, clear } = useCtx(); const { areas, freeOver } = useAreas()
  const [area, setArea] = useState(Object.keys(areas)[0]); const [percent, setPercent] = useState(0)
  const sub = cart.reduce((s, l) => s + l.unit * l.qty, 0)
  const t = calcTotals(cart, areas[area] ?? 150, percent, freeOver)
  return <main className="section narrow"><Label>Your Cart</Label><h2>Almost <span>There</span></h2>
    {!cart.length ? <div className="x-emptycart"><h3>YOUR CART IS HUNGRY</h3><p>Add a hot, stone-baked pizza to get started.</p><Link className="btn big" to="/customer/menu">EXPLORE MENU</Link></div> : <>
    {cart.map((l, i) => <div className="line" key={i}><span>{l.item.name} ({l.size})<br /><small>{rs(l.unit)} each</small></span><span className="qty x-qtypill"><button aria-label="Decrease" onClick={() => setQty(i, l.qty - 1)}>−</button>{l.qty}<button aria-label="Increase" onClick={() => setQty(i, l.qty + 1)}>+</button></span><strong>{rs(l.unit * l.qty)}</strong></div>)}
    <div className="row between"><button type="button" className="btn ghost" onClick={clear}>Clear cart</button>
    <label>Delivery area <select value={area} onChange={e => setArea(e.target.value)}>{Object.entries(areas).map(([a, ch]) => <option key={a} value={a}>{a} — {rs(ch as number)}</option>)}</select></label></div>
    <PromoBox subtotal={sub} onApplied={p => setPercent(p)} />
    <div className="summary"><p>Subtotal <b>{rs(t.sub)}</b></p>{t.discount > 0 && <p>Promo discount <b>−{rs(t.discount)}</b></p>}<p>Delivery <b>{t.delivery === 0 ? 'FREE' : rs(t.delivery)}</b></p>{t.delivery > 0 && <p className="note">Add {rs(Math.max(0, freeOver - (t.sub - t.discount)))} more for free delivery (orders over {rs(freeOver)}).</p>}<h3>TOTAL {rs(t.total)}</h3></div>
    <Link className="btn big" to="/customer/checkout">PROCEED TO CHECKOUT</Link></>}</main>
}
export function Checkout() {
  const { cart, clear, userEmail, profile } = useCtx(); const { areas, freeOver } = useAreas()
  const [savedAddrs, setSavedAddrs] = useState<any[]>([]); const [pickedAddr, setPickedAddr] = useState('')
  useEffect(() => { if (!userEmail || !supabase) return; supabase.auth.getSession().then(async ({ data }) => { const uid = data.session?.user.id; if (!uid) return; const { data: ad } = await supabase!.from('customer_addresses').select('*').eq('user_id', uid); if (ad?.length) setSavedAddrs(ad) }) }, [userEmail])
  useEffect(() => { if (profile.area && areas[profile.area] !== undefined) setArea(profile.area) }, [profile.area])
  const picked = savedAddrs.find(a => String(a.id) === pickedAddr)
  const prefill = { name: profile.name, phone: picked?.phone || profile.phone, address: picked?.address || profile.address }
  const [done, setDone] = useState<Order | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const [orderType, setOrderType] = useState('Delivery'); const [area, setArea] = useState(Object.keys(areas)[0])
  const [payment, setPayment] = useState('Cash on Delivery')
  const [percent, setPercent] = useState(Number(localStorage.getItem('shola-promo-percent') || 0)); const [promoCode, setPromoCode] = useState(localStorage.getItem('shola-promo') || '')
  const sub = cart.reduce((s, l) => s + l.unit * l.qty, 0)
  const t = calcTotals(cart, areas[area] ?? 150, percent, freeOver, orderType)
  if (done) return <main className="section narrow center"><Label>Order Confirmed</Label><h2>Shukriya!</h2><p>ORDER NUMBER</p><h3>{done.id}</h3><p>Status: <b>{done.status}</b></p><p>Total: <b>{rs(done.total)}</b> · {done.payment}</p><p className="note">We will call {done.phone} to confirm.</p><Link className="btn big" to={`/customer/track?id=${done.id}`}>TRACK MY ORDER</Link> <Link className="btn big ghost" to="/customer/menu">CONTINUE SHOPPING</Link></main>
  if (!cart.length) return <main className="section narrow"><Label>Checkout</Label><div className="x-emptycart"><h3>YOUR CART IS HUNGRY</h3><Link className="btn big" to="/customer/menu">EXPLORE MENU</Link></div></main>
  const payOptions: [string, string][] = orderType === 'Pickup'
    ? [['Cash on Pickup', 'Pay cash when you collect your order.'], ['JazzCash', 'Mobile wallet payment.'], ['Easypaisa', 'Mobile wallet payment.'], ['Debit/Credit Card', 'Pay securely by card.']]
    : [['Cash on Delivery', 'Pay cash when your order arrives.'], ['JazzCash', 'Mobile wallet payment.'], ['Easypaisa', 'Mobile wallet payment.'], ['Debit/Credit Card', 'Pay securely by card.']]
  return <main className="section"><Label>CHECKOUT</Label><h2>Checkout</h2>
    <p className="note">{userEmail ? `Ordering as ${profile.name || userEmail}.` : 'Checkout as guest — no account needed. Add your email to save this order to an account later.'}</p>
    <form className="x-checkoutgrid" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); const f = new FormData(e.currentTarget)
      let pct = percent
      if (promoCode) { const r = await validatePromo(promoCode, sub); pct = r.percent; if (!pct) { setPercent(0); setErr(r.message); setBusy(false); return } }
      const tt = calcTotals(cart, areas[area] ?? 150, pct, freeOver, orderType)
      const order: Order = { id: 'SP-' + String(Date.now() % 100000).padStart(4, '0'), customer: String(f.get('name')), phone: String(f.get('phone')), address: orderType === 'Pickup' ? 'Pickup from shop' : String(f.get('address')) + ', ' + area, total: tt.total, status: 'Received', payment, created_at: new Date().toISOString(), items: cart.map(l => `${l.qty}× ${l.item.name} (${l.size})`).join(', ') }
      if (supabase) {
        const { error } = await supabase.from('orders').insert({ order_number: order.id, customer_name: order.customer, phone: order.phone, address: order.address, items: order.items, total: order.total, payment_method: order.payment, status: 'Received', email: String(f.get('email') || ''), order_type: orderType, subtotal: tt.sub, discount: tt.discount, delivery_charge: tt.delivery, payment_status: 'Pending' })
        if (error) { setErr('Order could not be saved: ' + error.message); setBusy(false); return }
        if (promoCode && pct > 0) await supabase.rpc('use_promo', { p_code: promoCode })
        notify(order.phone, order.id, 'Order received 🎉', `Order ${order.id} has been received. Total ${rs(order.total)}.`)
      }
      saveOrder(order); localStorage.setItem('shola-phone', order.phone); clear(); setDone(order) }}>
      <div className="x-checkleft">
        <section className="feature"><h3>YOUR DETAILS</h3><div className="form">
          {savedAddrs.length > 0 && orderType === 'Delivery' && <label>Saved address<select value={pickedAddr} onChange={e => { setPickedAddr(e.target.value); const a = savedAddrs.find(x => String(x.id) === e.target.value); if (a?.area && areas[a.area] !== undefined) setArea(a.area) }}>
            <option value="">Use my profile address</option>{savedAddrs.map(a => <option key={a.id} value={a.id}>{a.label || 'Address'} — {a.address}{a.area ? ', ' + a.area : ''}</option>)}</select></label>}
          <label>Full name<input key={'n' + prefill.name} name="name" required placeholder="Full name" defaultValue={prefill.name} /></label>
          <label>Phone<input key={'p' + prefill.phone} name="phone" required placeholder="Phone (03xx-xxxxxxx)" defaultValue={prefill.phone} /></label>
          {orderType === 'Delivery' && <label>Delivery address<input key={'a' + prefill.address} name="address" required placeholder="Delivery address" defaultValue={prefill.address} /></label>}
          <label>Email (optional)<input name="email" type="email" placeholder="Email (optional)" defaultValue={userEmail} /></label>
        </div></section>
        <section className="feature"><h3>PAYMENT</h3>
          <div className="x-paygrid">{payOptions.map(([name, desc]) => <button type="button" key={name} className={'x-paycard' + (payment === name ? ' on' : '')} onClick={() => setPayment(name)} aria-pressed={payment === name}><strong>{name}</strong><span>{desc}</span></button>)}</div>
          <p className="note">Online payment (JazzCash/Easypaisa/Card) activates once the gateway is connected. For now the order stays payment-pending — never shown as fake paid. Cash works fully.</p>
        </section>
        {err && <p className="err">{err}</p>}
        <button className="btn big x-placeorder" disabled={busy}>{busy ? 'Placing...' : 'Place Order · ' + rs(t.total)}</button>
        <p className="note">Your total is confirmed by the shop server when the order is placed. Please keep your phone nearby — we may call to confirm.</p>
      </div>
      <aside className="feature x-summarycard"><h3>ORDER SUMMARY</h3>
        {cart.map((l, i) => <div className="line" key={i}><span>{l.qty}× {l.item.name} ({l.size})</span><strong>{rs(l.unit * l.qty)}</strong></div>)}
        <p className="label">Delivery or Pickup</p>
        <div className="x-toggle">{['Delivery', 'Pickup'].map(x => <button type="button" key={x} className={orderType === x ? 'on' : ''} onClick={() => { setOrderType(x); setPayment(x === 'Pickup' ? 'Cash on Pickup' : 'Cash on Delivery') }}>{x}</button>)}</div>
        {orderType === 'Delivery' && <label>Delivery area<select value={area} onChange={e => setArea(e.target.value)}>{Object.entries(areas).map(([a, ch]) => <option key={a} value={a}>{a} — {rs(ch as number)}</option>)}</select></label>}
        <PromoBox subtotal={sub} onApplied={(p, code) => { setPercent(p); setPromoCode(code) }} />
        <div className="summary"><p>Subtotal <b>{rs(t.sub)}</b></p>{t.discount > 0 && <p>Promo discount ({promoCode}) <b>−{rs(t.discount)}</b></p>}<p>Delivery <b>{orderType === 'Pickup' ? 'Pickup — FREE' : t.delivery === 0 ? 'FREE' : rs(t.delivery)}</b></p>
        {orderType === 'Delivery' && t.delivery > 0 && <p className="note">Add {rs(Math.max(0, freeOver - (t.sub - t.discount)))} more for free delivery (orders over {rs(freeOver)}).</p>}
        <h3>TOTAL {rs(t.total)}</h3></div>
      </aside>
    </form></main>
}
export function Track() {
  const [id, setId] = useState(new URLSearchParams(location.search).get('id') || ''); const [phone, setPhone] = useState(localStorage.getItem('shola-phone') || '')
  const [found, setFound] = useState<(Order & { order_type?: string; rider_name?: string; rider_phone?: string }) | null>(null)
  const [msg, setMsg] = useState(''); const [checking, setChecking] = useState(false)
  const search = async (orderId = id) => {
    const key = orderId.trim().toUpperCase(); if (!key) return
    setChecking(true)
    // Live database FIRST — admin status changes must show here. Local cache is only a fallback.
    if (supabase) {
      const { data, error } = await supabase.rpc('track_order', { p_order_number: key })
      const row = Array.isArray(data) ? data[0] : data
      if (!error && row) {
        const o = { id: row.order_number, customer: row.customer_name, phone: '', address: '', total: row.total, status: row.status, payment: row.payment_method, created_at: row.created_at, items: row.items, order_type: row.order_type, rider_name: row.rider_name, rider_phone: row.rider_phone }
        setFound(o); setMsg('')
        const rest = loadOrders().filter(x => x.id !== o.id); localStorage.setItem('shola-orders', JSON.stringify([{ ...o }, ...rest]))
        setChecking(false); return
      }
    }
    const local = loadOrders().find(o => o.id.toUpperCase() === key)
    if (local) { setFound(local); setMsg(supabase ? 'Showing last saved status — could not reach live tracking.' : '') }
    else { setFound(null); setMsg('Order not found. Please check the number.') }
    setChecking(false)
  }
  useEffect(() => { if (!found) return; const t = setInterval(() => search(found.id), 5000); return () => clearInterval(t) }, [found?.id])
  useEffect(() => { if (id) search(id) }, [])
  const steps = statusSteps(found?.order_type || 'Delivery')
  const stepIdx = found ? steps.indexOf(found.status) : -1
  return <main className="section narrow"><Label>Live Status</Label><h2>Track Your <span>Order</span></h2>
    <div className="form"><label>Order number<input placeholder="Order number (SP-1234)" value={id} onChange={e => setId(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') search() }} /></label><label>Phone<input placeholder="Phone (03xx-xxxxxxx)" value={phone} onChange={e => setPhone(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') search() }} /></label><button className="btn big" onClick={() => search()}>TRACK ORDER</button></div>
    {checking && <p className="note">Checking live status...</p>}
    {msg && <p className="err">{msg}</p>}
    {found && <div className="feature"><h3>{found.id} — {found.status}</h3><p>{found.items}</p><p>Total {rs(found.total)} · {found.payment}</p>
    {found.rider_name && <p>Rider: <b>{found.rider_name}</b>{found.rider_phone ? ' · ' + found.rider_phone : ''}</p>}
    <p className="note">{found.order_type === 'Pickup' ? 'Estimated ready time: about 20 minutes from confirmation.' : 'Estimated delivery: about 35–45 minutes from confirmation.'}</p>
    {found.status === 'Cancelled' ? <p className="err">This order was cancelled. Please call the shop if this is a mistake.</p>
      : <div className="steps">{steps.map((s, i) => <span key={s} className={i <= stepIdx ? 'on' : ''}>{s}</span>)}</div>}
    <p className="note">Status updates automatically every 5 seconds.</p>
    {(found.status === 'Delivered' || found.status === 'Picked Up') && <ReviewForm order={found} phone={phone} />}</div>}</main>
}

type PendingReview = { customer_name: string; rating: number; headline: string; body: string; order_number: string; created_at: string }
const loadPendingReviews = (): PendingReview[] => { try { return JSON.parse(localStorage.getItem('shola-my-reviews') || '[]') } catch { return [] } }
function savePendingReview(r: PendingReview) {
  const all = [r, ...loadPendingReviews().filter(x => x.order_number !== r.order_number)]
  localStorage.setItem('shola-my-reviews', JSON.stringify(all))
}
async function submitReview(orderNumber: string, phone: string, name: string, rating: number, headline: string, body: string): Promise<{ ok: boolean; message: string }> {
  if (!supabase) return { ok: false, message: 'Reviews need Supabase connected.' }
  const { error } = await supabase.rpc('submit_review', { p_order_number: orderNumber.trim().toUpperCase(), p_phone: phone, p_name: name, p_rating: rating, p_headline: headline, p_body: body })
  if (!error) {
    savePendingReview({ customer_name: name, rating, headline, body, order_number: orderNumber.trim().toUpperCase(), created_at: new Date().toISOString() })
    return { ok: true, message: 'Review submitted ✓ It is now Pending — the shop will approve it, then it will show publicly here. You can see your review below with a Pending badge until then.' }
  }
  if (/submit_review|function/i.test(error.message)) return { ok: false, message: 'Review system is being updated — please try again shortly.' }
  return { ok: false, message: error.message }
}
function MyPendingReviews() {
  const { reviews } = useCtx(); const [mine] = useState<PendingReview[]>(loadPendingReviews)
  const pending = mine.filter(r => !reviews.some(a => a.order_number === r.order_number))
  if (!pending.length) return null
  return <div className="x-mypending">{pending.map(r => <article className="x-review x-pendingreview" key={r.order_number}>
    <span className="x-pendingbadge">⏳ Pending shop approval</span>
    <Stars n={r.rating} />{r.headline && <h3>{r.headline}</h3>}<p>{r.body}</p>
    <div className="x-rowbetween"><strong>{r.customer_name} (you)</strong><span className="note">Order {r.order_number}</span></div>
    <p className="note">Only you can see this right now. Once the shop approves it in the admin panel, it will show publicly with the other reviews.</p>
  </article>)}</div>
}
function RatingSelect() { return <select name="rating"><option value="5">★★★★★ (5)</option><option value="4">★★★★ (4)</option><option value="3">★★★ (3)</option><option value="2">★★ (2)</option><option value="1">★ (1)</option></select> }
export function WriteReview() {
  const [open, setOpen] = useState(false); const [msg, setMsg] = useState(''); const [done, setDone] = useState(0)
  if (!open) return <div className="x-center" style={{ marginBottom: 28 }}><button className="x-btn" onClick={() => setOpen(true)}>WRITE A REVIEW</button><p className="note">Ordered from us? Review with your order number — it shows publicly after shop approval.</p><MyPendingReviews key={done} /></div>
  return <><form className="form x-reviewform" onSubmit={async e => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form)
    const r = await submitReview(String(f.get('order_number')), String(f.get('phone')), String(f.get('name')), Number(f.get('rating')), String(f.get('headline') || ''), String(f.get('body')))
    setMsg(r.message); if (r.ok) { form.reset(); setDone(d => d + 1); setOpen(false) } }}>
    <h3>Write a Review ⭐</h3>
    <input name="name" required placeholder="Your name" />
    <input name="order_number" required placeholder="Order number (SP-1234)" />
    <input name="phone" required placeholder="Phone used on the order (03xx-xxxxxxx)" />
    <RatingSelect />
    <input name="headline" placeholder="Headline (optional)" /><textarea name="body" required placeholder="How was the pizza?" rows={3} />
    <button className="btn">Submit Review</button>{msg && <p className="ok">{msg}</p>}</form><MyPendingReviews key={done} /></>
}
function ReviewForm({ order, phone }: { order: Order; phone: string }) {
  const [msg, setMsg] = useState(''); const [done, setDone] = useState(0)
  return <><form className="form" onSubmit={async e => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form)
    const r = await submitReview(order.id, String(f.get('phone') || phone), order.customer, Number(f.get('rating')), String(f.get('headline') || ''), String(f.get('body')))
    setMsg(r.message); if (r.ok) { form.reset(); setDone(d => d + 1) } }}>
    <h3>Leave your review ⭐</h3>
    {!phone && <input name="phone" required placeholder="Phone used on the order" />}
    <RatingSelect />
    <input name="headline" placeholder="Headline (optional)" /><textarea name="body" required placeholder="How was the pizza?" rows={3} />
    <button className="btn">Submit Review</button>{msg && <p className="ok">{msg}</p>}</form><MyPendingReviews key={done} /></>
}
function authError(message: string, provider?: string) {
  if (/provider.*not enabled|unsupported provider|provider is not enabled|validation_failed/i.test(message))
    return `${provider || 'This login'} is not enabled yet. Please enable it in the Supabase dashboard (Authentication > Providers), then try again.`
  if (/manual.*linking|linking.*disabled/i.test(message)) return 'Google connect karne ke liye Supabase dashboard mein Authentication > Sign In / Providers mein "Enable Manual Linking" on karein, phir dobara try karein.'
  if (/already linked|identity.*exists/i.test(message)) return 'Ye Google account pehle se kisi account se linked hai. Logout karke "Continue with Google" se login karein, naam Google se aa jayega.'
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Please wait a few minutes and try again.'
  if (/expired|invalid.*token|token.*invalid|otp/i.test(message)) return 'That code is wrong or expired. Please request a new code.'
  if (/email.*not.*enabled|signups? not allowed|email provider/i.test(message)) return 'Email login is not enabled yet in the Supabase dashboard (Authentication > Providers > Email).'
  return message
}
function PasswordlessAuth() {
  const nav = useNavigate()
  const [email, setEmail] = useState(''); const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const sendCode = async (e: any) => { e.preventDefault(); setErr(''); setMsg('')
    if (!supabase) { setErr('Accounts need Supabase connected. Guest checkout still works.'); return }
    setBusy('otp')
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo: location.origin + '/customer' } })
    setBusy('')
    if (error) setErr(authError(error.message, 'Email'))
    else { setStep('otp'); setMsg(`We sent a 6-digit code to ${email.trim()}. Enter it below — no password needed.`) } }
  const verifyCode = async (e: any) => { e.preventDefault(); setErr(''); if (!supabase) return
    setBusy('verify')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy('')
    if (error) setErr(authError(error.message, 'Email')); else nav('/customer/account') }
  const oauth = async (provider: 'google') => { setErr(''); setMsg('')
    if (!supabase) { setErr('Accounts need Supabase connected. Guest checkout still works.'); return }
    setBusy(provider)
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + '/customer/profile?google=connected',
      scopes: 'openid email profile', queryParams: { prompt: 'select_account' } } })
    if (error) { setBusy(''); setErr(authError(error.message, 'Google')) } }
  return <main className="section narrow x-authpage"><Label>Customer Login</Label><h2>Welcome <span>back</span></h2>
    <p className="note">No password needed. Continue with Google, or enter your email and we will send you a one-time code.</p>
    {!supabase && <p className="note">Accounts need Supabase connected. Guest checkout still works.</p>}
    <div className="x-oauthrow">
      <button type="button" className="x-oauthbtn" disabled={!!busy} onClick={() => oauth('google')}><span className="x-googleg" aria-hidden="true">G</span>{busy === 'google' ? 'Opening Google...' : 'Continue with Google'}</button>
    </div>
    <p className="x-ordivider"><span>or with email code</span></p>
    {step === 'email'
      ? <form className="form" onSubmit={sendCode}>
          <label>Email<input name="email" type="email" required autoComplete="email" placeholder="Your email address" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <button className="btn big" disabled={!!busy}>{busy === 'otp' ? 'Sending code...' : 'Email me a code'}</button>
        </form>
      : <form className="form" onSubmit={verifyCode}>
          <label>6-digit code<input name="otp" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="Enter 6-digit code" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} /></label>
          <button className="btn big" disabled={!!busy || code.length !== 6}>{busy === 'verify' ? 'Checking...' : 'Verify code & login'}</button>
          <button type="button" className="btn ghost" disabled={!!busy} onClick={() => { setStep('email'); setCode(''); setMsg('') }}>Use a different email / resend code</button>
        </form>}
    {msg && <p className="ok">{msg}</p>}{err && <p className="err">{err}</p>}
    <p className="note">New here? The same login creates your account automatically — no password to create or remember.</p></main>
}
export function Login() { return <PasswordlessAuth /> }
export function Signup() { return <PasswordlessAuth /> }
export function ForgotPassword() { return <PasswordlessAuth /> }
export function Account() {
  const { menu, add } = useCtx(); const nav = useNavigate()
  const [user, setUser] = useState<any>(null); const [orders, setOrders] = useState<Order[]>([]); const [addrs, setAddrs] = useState<any[]>([])
  const [favs, setFavs] = useState<string[]>([]); const [myReviews, setMyReviews] = useState<Review[]>([]); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const load = async () => { if (!supabase) return; const { data: { session } } = await supabase.auth.getSession()
    if (!session) { nav('/customer/login'); return }
    // Fresh user: identities (Google naam) session copy mein aksar nahi hote.
    const { data: fresh } = await supabase.auth.getUser()
    let me: any = fresh.user || session.user
    const gName = googleName(me)
    if (gName && savedName(me) !== gName) {
      const { data: upd } = await supabase.auth.updateUser({ data: { full_name: gName, name: gName, display_name: gName } })
      if (upd.user) me = upd.user }
    setUser(me)
    const q = new URLSearchParams(location.search)
    if (q.get('error') || q.get('error_description')) setErr(authError(q.get('error_description') || q.get('error') || '', 'Google'))
    else if (q.get('google')) setMsg(gName ? `Google connected ✓ Naam Google se le liya: ${gName}` : 'Google connected ✓')
    if (q.get('google') || q.get('error')) history.replaceState(null, '', location.pathname)
    const { data: os } = await supabase.from('orders').select('*').eq('email', me.email).order('created_at', { ascending: false })
    if (os) setOrders(os.map((d: any) => ({ id: d.order_number, customer: d.customer_name, phone: d.phone, address: d.address, total: d.total, status: d.status, payment: d.payment_method, created_at: d.created_at, items: d.items })))
    const { data: ad } = await supabase.from('customer_addresses').select('*').eq('user_id', me.id); if (ad) setAddrs(ad)
    const { data: fv } = await supabase.from('favourites').select('item_name').eq('user_id', me.id); if (fv) setFavs(fv.map((x: any) => x.item_name))
    const { data: rv } = await supabase.from('reviews').select('*').order('created_at', { ascending: false })
    if (rv && os) { const mine = new Set(os.map((o: any) => o.order_number)); setMyReviews((rv as Review[]).filter(r => mine.has(r.order_number))) } }
  useEffect(() => { load() }, [])
  if (!user) return <main className="section narrow"><p>Loading account...</p></main>
  const reorder = (o: Order) => { let added = 0; o.items.split(',').forEach(part => { const m = part.trim().match(/^(\d+)×\s*(.+?)(?:\s*—|\s*\(|$)/); const item = m && menu.find(x => x.name === m[2].trim()); if (item && m) { for (let i = 0; i < Number(m[1]); i++) add(item, 'Medium'); added++ } }); setMsg(added ? 'Items added to cart ✓' : 'Those items are no longer on the menu.') }
  const toggleFav = async (name: string) => { if (!supabase) return
    if (favs.includes(name)) await supabase.from('favourites').delete().eq('user_id', user.id).eq('item_name', name)
    else await supabase.from('favourites').insert({ user_id: user.id, item_name: name }); load() }
  const connectGoogle = async () => { if (!supabase) return; setErr(''); setMsg(''); setBusy(true)
    // Existing email account mein Google identity jodo, taake naam Google se fetch ho.
    const { error } = await supabase.auth.linkIdentity({ provider: 'google', options: {
      redirectTo: location.origin + '/customer/profile?google=linked',
      scopes: 'openid email profile', queryParams: { prompt: 'select_account' } } })
    if (error) { setBusy(false); setErr(authError(error.message, 'Google')) } }
  const refreshGoogleName = async () => { if (!supabase) return; setErr(''); setBusy(true)
    const { data } = await supabase.auth.getUser(); let me: any = data.user
    const gName = googleName(me)
    if (me && gName && savedName(me) !== gName) {
      const { data: upd } = await supabase.auth.updateUser({ data: { full_name: gName, name: gName, display_name: gName } })
      if (upd.user) me = upd.user }
    setBusy(false); if (me) setUser(me)
    setMsg(gName ? `Naam Google se le liya: ${gName}` : 'Google account mein naam nahi mila. Google account mein naam set karke dobara try karein.') }
  const m = user.user_metadata || {}
  return <main className="section narrow"><Label>My Profile</Label><h2>{displayName(user)}</h2><p>{user.email}</p>{msg && <p className="ok">{msg}</p>}{err && <p className="err">{err}</p>}
    {hasGoogleIdentity(user)
      ? <p className="note">Google connected ✓ — naam Google se liya jata hai.{!googleName(user) && <> <button type="button" className="btn small ghost" disabled={busy} onClick={refreshGoogleName}>{busy ? 'Google se le raha hai...' : 'Google se naam refresh karein'}</button></>}</p>
      : <div className="feature"><p className="note">Naam Google se lene ke liye apna Google account connect karein. Naam type nahi karna parega.</p>
        <button type="button" className="x-oauthbtn" disabled={busy} onClick={connectGoogle}><span className="x-googleg" aria-hidden="true">G</span>{busy ? 'Opening Google...' : 'Connect Google — naam Google se lein'}</button></div>}
    <h3>Profile Details</h3>
    <form className="form feature" key={profileName(user) + m.phone + m.address} onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget)
      const gName = profileName(user)
      const data = { ...(gName ? { display_name: gName, full_name: gName, name: gName } : {}), phone: String(f.get('phone') || '').trim(), address: String(f.get('address') || '').trim(), area: String(f.get('area') || '').trim() }
      const { data: upd, error } = await supabase!.auth.updateUser({ data })
      if (error) setMsg(error.message); else { setUser(upd.user); setMsg('Profile saved ✓ Phone and address will fill in at checkout.') } }}>
      <label>Full name (Google se)<input name="full_name" readOnly aria-readonly="true" placeholder="Connect Google to fetch your name" value={profileName(user)} /></label>
      <label>Phone<input name="phone" placeholder="Phone (03xx-xxxxxxx)" defaultValue={m.phone || ''} /></label>
      <label>Default delivery address<input name="address" placeholder="House, street, block" defaultValue={m.address || ''} /></label>
      <label>Area<input name="area" placeholder="Area (e.g. Gulshan-e-Iqbal)" defaultValue={m.area || ''} /></label>
      <button className="btn">Save Profile</button></form>
    <button className="btn ghost" onClick={async () => { await supabase?.auth.signOut(); location.href = '/customer' }}>Logout</button>
    <h3>Saved Addresses</h3><p className="note">Saved addresses appear at checkout so you do not type them again.</p>
    {addrs.map(a => <form className="form feature" key={a.id} onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget)
        const { error } = await supabase!.from('customer_addresses').update({ label: f.get('label'), address: f.get('address'), area: f.get('area'), phone: f.get('phone') }).eq('id', a.id)
        setMsg(error ? error.message : 'Address saved ✓'); load() }}>
      <input name="label" placeholder="Label (Home/Office)" defaultValue={a.label || ''} />
      <input name="address" required placeholder="Full address" defaultValue={a.address || ''} />
      <input name="area" placeholder="Area" defaultValue={a.area || ''} />
      <input name="phone" placeholder="Phone" defaultValue={a.phone || ''} />
      <div className="row wrap"><button className="btn small">Save</button>
      <button type="button" className="btn small ghost" onClick={async () => { await supabase!.from('customer_addresses').delete().eq('id', a.id); load() }}>Delete</button></div></form>)}
    <form className="form feature" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget)
      await supabase!.from('customer_addresses').insert({ user_id: user.id, label: f.get('label'), address: f.get('address'), area: f.get('area'), phone: f.get('phone') }); load(); e.currentTarget.reset() }}>
      <input name="label" placeholder="Label (Home/Office)" /><input name="address" required placeholder="Full address" />
      <input name="area" placeholder="Area" /><input name="phone" placeholder="Phone" /><button className="btn">Save Address</button></form>
    <h3>Order History</h3>
    {orders.map(o => <div className="feature" key={o.id}><div className="row between"><strong>{o.id}</strong><strong>{rs(o.total)}</strong></div>
      <p>{o.items}</p><p>{o.status} · {fmtDate(o.created_at)}</p>
      <div className="row wrap"><button className="btn small" onClick={() => reorder(o)}>Reorder</button>
      <Link className="btn small ghost" to={`/customer/track?id=${o.id}`}>Track / Review</Link></div></div>)}
    {!orders.length && <p className="empty">No orders with this email yet. Use this email at checkout and your history will appear here.</p>}
    <h3>Favourite Items</h3>
    {favs.length ? <div className="row wrap">{favs.map(name => <button key={name} className="tab active" onClick={() => toggleFav(name)}>{'❤️ '}{name}</button>)}</div>
      : <p className="empty">No favourite items yet.</p>}
    <h3>My Reviews</h3>
    {myReviews.map(r => <div className="feature" key={r.id}><p className="stars">{'★'.repeat(r.rating)}</p><p>{r.body}</p><p className="note">{r.status === 'Pending' ? '⏳ Pending shop approval' : r.status} · Order {r.order_number}</p>{r.reply && <p><b>Shop reply:</b> {r.reply}</p>}</div>)}
    {!myReviews.length && <p className="empty">No reviews yet.</p>}</main>
}
