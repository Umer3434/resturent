import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { AREAS, DEALS, GALLERY, SAMPLE_BLOG, SAMPLE_CHEFS, SAMPLE_MENU, SAMPLE_REVIEWS, fmtDate, loadOrders, notify, rs, saveOrder, supabase, type CartLine, type ContentItem, type Deal, type MenuItem, type Notif, type Order, type Review, type Settings } from './lib'

export type Ctx = { menu: MenuItem[]; cart: CartLine[]; add: (i: MenuItem, size: string, opts?: { unit: number; label: string; qty: number }) => void; openCart: () => void; userEmail: string; setQty: (idx: number, q: number) => void; clear: () => void; deals: Deal[]; content: ContentItem[]; reviews: Review[]; settings: Settings | null }
let ctx: Ctx
export const useCtx = () => ctx

export function CustomerLayout() {
  const [menu, setMenu] = useState<MenuItem[]>(SAMPLE_MENU)
  const [cart, setCart] = useState<CartLine[]>(() => { try { return JSON.parse(localStorage.getItem('shola-cart') || '[]') } catch { return [] } })
  useEffect(() => { localStorage.setItem('shola-cart', JSON.stringify(cart)) }, [cart])
  const [deals, setDeals] = useState<Deal[]>(DEALS.map((d, i) => ({ id: String(i), name: d.name, description: d.text, price: d.price, image: d.image, active: true })))
  const [content, setContent] = useState<ContentItem[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  useEffect(() => { supabase?.from('menu_items').select('*').order('name').then(({ data }) => { if (data?.length) setMenu(data as MenuItem[]) })
    supabase?.from('deals').select('*').eq('active', true).order('sort_order').then(({ data }) => { if (data?.length) setDeals(data as Deal[]) })
    supabase?.from('content_items').select('*').eq('active', true).order('sort_order').then(({ data }) => { if (data?.length) setContent(data as ContentItem[]) })
    supabase?.from('reviews').select('*').eq('status', 'Approved').order('created_at', { ascending: false }).then(({ data }) => { if (data?.length) setReviews(data as Review[]) })
    supabase?.from('shop_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => { if (data) setSettings(data as Settings) }) }, [])
  const [drawer, setDrawer] = useState(false); const [userEmail, setUserEmail] = useState('')
  useEffect(() => { document.title = 'Shola Pizza — Karachi'; const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in') }), { threshold: .08 })
    const scan = () => document.querySelectorAll('section,.card,.feature').forEach(el => { el.classList.add('reveal'); io.observe(el) })
    scan(); const mo = new MutationObserver(scan); mo.observe(document.body, { childList: true, subtree: true }); return () => { io.disconnect(); mo.disconnect() } }, [])
  useEffect(() => { supabase?.auth.getSession().then(({ data }) => setUserEmail(data.session?.user.email || '')) }, [])
  const add = (item: MenuItem, size: string, opts?: { unit: number; label: string; qty: number }) => {
    const mult = size === 'Small' ? 0.7 : size === 'Large' ? 1.35 : 1
    const unit = opts?.unit ?? Math.round(item.price * mult); const qty = opts?.qty ?? 1
    const lineItem = opts ? { ...item, name: item.name + ' — ' + opts.label } : item
    setCart(c => { const i = c.findIndex(l => l.item.name === lineItem.name && l.size === size && l.unit === unit); if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qty: n[i].qty + qty }; return n } return [...c, { item: lineItem, size, qty, unit }] })
    setDrawer(true)
  }
  ctx = { menu, cart, deals, content, reviews, settings, add, openCart: () => setDrawer(true), userEmail, setQty: (idx, q) => setCart(c => q <= 0 ? c.filter((_, i) => i !== idx) : c.map((l, i) => i === idx ? { ...l, qty: q } : l)), clear: () => setCart([]) }
  const count = cart.reduce((s, l) => s + l.qty, 0)
  return <div>
    <div className="topbar"><span>{settings?.address || 'Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi'}</span><span>{settings?.phone || '0300-0000000'} · Open {settings?.opening_hours || '12 PM – 2 AM'}</span><span className="socials"><a href="#" aria-label="Facebook">f</a><a href="#" aria-label="Instagram">◎</a><a href="#" aria-label="TikTok">♪</a></span></div>
    <header className="nav">
      <nav className="navlinks">{[['Home','/customer'],['Menu','/customer/menu'],['Deals','/customer/deals'],['Gallery','/customer/gallery'],['Contact','/customer/contact']].map(([t,p]) => <NavLink key={p} to={p} end={p==='/customer'}>{t}</NavLink>)}</nav>
      <Link to="/customer" className="logo"><span className="flame">🔥</span> SHOLA<em>PIZZA</em></Link>
      <div className="navright"><form className="searchbox" onSubmit={e => { e.preventDefault(); location.href = '/customer/menu?q=' + encodeURIComponent(String(new FormData(e.currentTarget).get('q') || '')) }}><input name="q" placeholder="Search pizza..." /><button className="btn small" type="submit" aria-label="Search">⌕</button></form>
      
      {userEmail ? <Link to="/customer/account">{userEmail.split('@')[0]}</Link> : <Link to="/customer/login">Login</Link>}
      <button className="cartbtn" onClick={() => setDrawer(true)}>Cart ({count})</button><Link to="/customer/menu" className="btn small">ORDER NOW</Link></div>
    </header>
    <Outlet />
    {drawer && <CartDrawer close={() => setDrawer(false)} />}
    <footer className="footer">
      <div><div className="logo">🔥 SHOLA<em>PIZZA</em></div><p>{settings?.address || 'Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi'}<br/>{settings?.phone || '0300-0000000'}</p><span className="socials"><a href="#" aria-label="Facebook">f</a><a href="#" aria-label="Instagram">◎</a><a href="#" aria-label="TikTok">♪</a></span></div>
      <div><h4>Explore</h4><Link to="/customer/menu">Menu</Link><Link to="/customer/deals">Deals</Link><Link to="/customer/gallery">Gallery</Link><Link to="/customer/contact">Contact</Link></div>
      <div><h4>Opening Hours</h4><p>{settings?.opening_hours || '12 PM – 2 AM'}<br/>Every day</p>
      <h4>Policies</h4><details><summary>Privacy Policy</summary><p>We only collect your name, phone and address for your order. Your data is never sold.</p></details>
      <details><summary>Terms</summary><p>Preparation starts after your order is confirmed. Delivery time depends on your area.</p></details>
      <details><summary>Refund Policy</summary><p>For a wrong or poor order, contact us the same day for a replacement or refund.</p></details></div>
      <Newsletter />
    </footer>
  </div>
}
function Newsletter() { const [msg, setMsg] = useState(''); return <form onSubmit={async e => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); if (supabase) await supabase.from('newsletter_subscribers').insert({ email }); setMsg('Subscribed. Thank you!') }}><h4>Newsletter</h4><input name="email" type="email" required placeholder="Your email" /><button className="btn small">Join</button>{msg && <p className="ok">{msg}</p>}</form> }

const Label = ({ children }: { children: string }) => <p className="label">{children}</p>
const TOPPINGS: [string, number][] = [['Extra Cheese', 199], ['Extra Chicken', 249], ['Mushrooms', 149], ['Olives', 129], ['Jalapenos', 99], ['Extra Sauce', 79]]
function ItemPopup({ item, close }: { item: MenuItem; close: () => void }) {
  const { add } = useCtx(); const [size, setSize] = useState('Medium'); const [crust, setCrust] = useState('Classic')
  const [tops, setTops] = useState<string[]>([]); const [qty, setQty] = useState(1); const [note, setNote] = useState('')
  const base = Math.round(item.price * (size === 'Small' ? 0.7 : size === 'Large' ? 1.35 : 1)) + (crust === 'Cheese Stuffed' ? 299 : crust === 'Thin' ? 0 : 0)
  const unit = base + TOPPINGS.filter(([t]) => tops.includes(t)).reduce((sum, [, p]) => sum + p, 0)
  return <div className="modalback" onClick={close}><div className="modal" onClick={e => e.stopPropagation()}>
    <img src={item.image} alt={item.name} /><h3>{item.name}</h3><p>{item.description}</p>
    <p className="label">Size</p><div className="row wrap">{['Small', 'Medium', 'Large'].map(x => <button key={x} className={'tab' + (size === x ? ' active' : '')} onClick={() => setSize(x)}>{x}</button>)}</div>
    <p className="label">Crust</p><div className="row wrap">{['Classic', 'Thin', 'Cheese Stuffed'].map(x => <button key={x} className={'tab' + (crust === x ? ' active' : '')} onClick={() => setCrust(x)}>{x}{x === 'Cheese Stuffed' ? ' +Rs. 299' : ''}</button>)}</div>
    <p className="label">Extra Toppings</p><div className="row wrap">{TOPPINGS.map(([t, price]) => <label key={t}><input type="checkbox" checked={tops.includes(t)} onChange={e => setTops(e.target.checked ? [...tops, t] : tops.filter(x => x !== t))} /> {t} +{rs(price)}</label>)}</div>
    <input placeholder="Special instructions (less spicy, extra cheese...)" value={note} onChange={e => setNote(e.target.value)} style={{ width: '100%' }} />
    <div className="row between"><span className="qty"><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>{qty}<button onClick={() => setQty(qty + 1)}>+</button></span><strong>{rs(unit * qty)}</strong></div>
    <button className="btn big" disabled={!item.available} onClick={() => { add(item, size, { unit, qty, label: crust + (tops.length ? ' + ' + tops.join(', ') : '') + (note ? ' (' + note + ')' : '') }); close() }}>{item.available ? 'Add to Cart — ' + rs(unit * qty) : 'Sold Out'}</button>
    <button className="btn ghost" onClick={close}>Close</button></div></div>
}
function ItemCard({ item }: { item: MenuItem }) {
  const [open, setOpen] = useState(false)
  return <article className="card"><div className="imgwrap"><img src={item.image} alt={item.name} loading="lazy" /></div><h3>{item.name}</h3><p>{item.description}</p>
    <div className="row between"><strong>{rs(item.price)}</strong><span className="note">{item.category}</span></div>
    <button className="btn" disabled={!item.available} onClick={() => setOpen(true)}>{item.available ? 'Customize & Add' : 'Sold Out'}</button>
    {open && <ItemPopup item={item} close={() => setOpen(false)} />}</article>
}
function CartDrawer({ close }: { close: () => void }) {
  const { cart, setQty } = useCtx(); const sub = cart.reduce((sum, l) => sum + l.unit * l.qty, 0)
  return <div className="modalback" onClick={close}><aside className="drawer" onClick={e => e.stopPropagation()}>
    <div className="row between"><h3>Your Cart</h3><button className="btn small ghost" onClick={close}>✕</button></div>
    {!cart.length ? <p className="empty">Your cart is empty.</p> : <>
    {cart.map((l, i) => <div className="line" key={i}><span>{l.item.name} ({l.size})</span><span className="qty"><button onClick={() => setQty(i, l.qty - 1)}>−</button>{l.qty}<button onClick={() => setQty(i, l.qty + 1)}>+</button></span><strong>{rs(l.unit * l.qty)}</strong></div>)}
    <div className="summary"><p>Subtotal <b>{rs(sub)}</b></p><p className="note">Promo code and delivery charge are applied on the cart page.</p></div>
    <Link className="btn big" to="/customer/cart" onClick={close}>View Cart / Promo</Link>
    <Link className="btn big ghost" to="/customer/checkout" onClick={close}>Checkout</Link></>}
  </aside></div>
}

export function Home() {
  const { menu, deals, content, reviews, settings } = useCtx()
  const heroes = content.filter(c => c.type === 'hero'); const ticker = content.find(c => c.type === 'ticker')
  const chefRows = content.filter(c => c.type === 'chef'); const chefs = chefRows.length ? chefRows : SAMPLE_CHEFS; const gallery = content.filter(c => c.type === 'gallery'); const blogRows = content.filter(c => c.type === 'blog'); const blog = blogRows.length ? blogRows : SAMPLE_BLOG
  const [slide, setSlide] = useState(0); const [cat, setCat] = useState('Pizzas'); const [sel, setSel] = useState<MenuItem | null>(null); const [revIdx, setRevIdx] = useState(0)
  const slides = heroes.length ? heroes : [
    { id: 'x1', type: 'hero', title: 'SHOLA HOT. PIZZA PERFECT.', subtitle: 'Karachi · Hot & Fresh', body: 'Hand-tossed dough, smoky tikka, loaded cheese — delivered hot to your door.', image: '', active: true, sort_order: 1 },
    { id: 'x2', type: 'hero', title: 'STONE BAKED. LOADED CHEESE.', subtitle: 'Fresh From The Oven', body: 'Real flame, blistered crust and cheese on every slice, baked to order.', image: '', active: true, sort_order: 2 },
    { id: 'x3', type: 'hero', title: 'HOT DEALS. FREE DELIVERY.', subtitle: 'On Orders Over Rs. 2,500', body: 'Family Feast, Duo Deal and Solo Treat — big taste, honest prices.', image: '', active: true, sort_order: 3 }]
  const hero = slides[slide % slides.length]
  const cats = Array.from(new Set(menu.map(m => m.category)))
  const catItems = menu.filter(m => m.category === cat)
  const shownReviews = reviews.length ? reviews : SAMPLE_REVIEWS
  const rev = shownReviews[revIdx % Math.max(1, shownReviews.length)]
  const areas = settings?.delivery_areas?.map(a => a.name) || Object.keys(AREAS)
  useEffect(() => { const t = setInterval(() => setSlide(v => v + 1), 4500); return () => clearInterval(t) }, [])
  return <main>
    <section className="hero"><div className="herogrid">
      {(gallery.length ? gallery.slice(0, 6).map(g => g.image) : GALLERY).slice(0, 3).map((g, i) => <img key={'l'+i} className={'heroimg hi'+i} src={g} alt="Shola Pizza" />)}
      <div className="herocentre"><Label>{hero.subtitle}</Label><h1>{hero.title}</h1><p>{hero.body}</p>
      <div className="row center"><Link className="btn big" to="/customer/menu">Explore Now</Link></div>
      <div className="dots">{slides.map((h, i) => <button key={h.id} className={i === slide % slides.length ? 'on' : ''} onClick={() => setSlide(i)} aria-label={'Slide ' + (i + 1)} />)}</div></div>
      {(gallery.length ? gallery.slice(0, 6).map(g => g.image) : GALLERY).slice(3, 6).map((g, i) => <img key={'r'+i} className={'heroimg hi'+(i+3)} src={g} alt="Shola Pizza" />)}
      </div></section>
    <div className="ticker"><div className="tickertrack">{[0,1].map(k => <span className="tickerchunk" key={k}>{['Order Online','Hot Deals','Free Delivery','Order Online','Hot Deals','Free Delivery'].map((t,i) => <span className="tickeritem" key={i}><img src={GALLERY[i % GALLERY.length]} alt="" />{t}</span>)}</span>)}</div></div>
    <section className="section center whatwedo"><Label>What We Do</Label>
      <h2 className="bigline">We bake <img className="inlinephoto" src={GALLERY[0]} alt="" /> fresh dough, fire it <img className="inlinephoto" src={GALLERY[1]} alt="" /> hot &amp; deliver <span>fast.</span></h2>
      <Link className="playbtn" to="/customer/gallery" aria-label="Watch our story">▶</Link>
      <div className="grid4">{[['➤','Free Delivery', 'On orders over Rs. 2,500'], ['✚','100% Safe', 'Sealed, hygienic packing'], ['♨','Professional Chefs', 'Trained pizza makers'], ['✦','Perfect Baking', 'Stone-baked every time']].map(([ic,t, d]) => <div className="feature iconfeature" key={t}><div className="featureicon">{ic}</div><h3>{t}</h3><p>{d}</p></div>)}</div></section>
    <section className="section alt center"><Label>Our Iconic Pizzas</Label><h2>Most loved <span>at Shola</span></h2>
      <div className="carousel">{menu.filter(m => m.category === 'Pizzas').slice(0, 3).map(i => <ItemCard key={i.id} item={i} />)}</div>
      <Link className="btn" to="/customer/menu">View More</Link></section>
    <section className="section"><Label>Explore Our Menu</Label><h2>Explore <span>the menu</span></h2>
      <div className="row wrap">{cats.map(c => <button key={c} className={'tab' + (cat === c ? ' active' : '')} onClick={() => { setCat(c); setSel(null) }}>{c}</button>)}</div>
      <div className="menulist"><div>{catItems.map(m => <div className="menurow" key={m.id} onClick={() => setSel(m)}><div><strong>{m.name}</strong><p>{m.description}</p></div><span className="leader" /><strong>{rs(m.price)}</strong></div>)}</div>
      <div className="selecteditem">{(sel || catItems[0]) && <><img className="bigphoto" src={(sel || catItems[0]).image} alt={(sel || catItems[0]).name} /><ItemCard item={sel || catItems[0]} /></>}</div></div></section>
    <section className="section"><div className="band"><Label>Order Now</Label><h2>Delivery or Pickup?</h2>
      <div className="row center wrap"><select id="home-area">{areas.map(a => <option key={a}>{a}</option>)}</select><Link className="btn big ghost" to="/customer/menu">Order from Menu</Link></div></div></section>
    <section className="section alt center"><Label>Meet Our Chefs</Label><h2>Meet the <span>masters</span></h2>
      <div className="grid4">{chefs.slice(0, 4).map(c => <article className="card" key={c.id}><div className="imgwrap"><img src={c.image} alt={c.title} /></div><h3>{c.title}</h3><p className="label">{c.subtitle}</p><p>{c.body}</p></article>)}</div></section>
    <section className="section slate"><div className="slategrid"><div><Label>Why Shola</Label><h2>Fire in <span>every bite</span></h2>
      <div className="grid3">{[['♨ Stone Baked', 'Real flame flavour'], ['◐ Loaded Cheese', 'Loaded on every slice'], ['◷ 35 Min Delivery', 'Hot at your door'], ['✦ Great Value', 'Deals every day']].map(([t, d]) => <div className="feature" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
      <Link className="btn big" to="/customer/menu">View Our Menu</Link></div>
      <img src={gallery[0]?.image || GALLERY[0]} alt="Shola Pizza" /></div></section>
    <section className="section"><div className="menulist"><div className="gallerycollage">{(gallery.length ? gallery.slice(0, 5).map(g => ({ src: g.image, alt: g.title })) : GALLERY.slice(0, 5).map(src => ({ src, alt: 'Shola Pizza' }))).map((g, i) => <img key={i} className={i === 2 ? 'tall' : ''} src={g.src} alt={g.alt} />)}</div>
      <div><Label>Gallery</Label><h2>Fresh from <span>the oven</span></h2><p>Every pizza is made fresh to order. What you see is what you get.</p><Link className="btn" to="/customer/gallery">Full Gallery</Link></div></div></section>
    <section className="section alt center"><Label>Customer Reviews</Label><h2>Karachi <span>loves Shola</span></h2>
      {rev ? <div className="feature reviewcard"><p className="stars">{'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}</p><p>“{rev.body}”</p><strong>{rev.customer_name}</strong>{!reviews.length && <p className="note">Sample review</p>}
        <div className="row center"><button className="revnav" aria-label="Previous review" onClick={() => setRevIdx(revIdx - 1)}>←</button><button className="revnav" aria-label="Next review" onClick={() => setRevIdx(revIdx + 1)}>→</button></div></div>
      : null}</section>
    <section className="section"><Label>Food Blog</Label><h2>From our <span>kitchen</span></h2>
      <div className="grid2">{blog.slice(0, 2).map(c => <article className="card dealbanner" key={c.id}><img src={c.image} alt={c.title} /><div><p className="label">{c.subtitle}</p><h3>{c.title}</h3><p>{c.body}</p></div></article>)}</div></section>
    <section className="section alt center"><Label>Most Popular Deals</Label><h2>Deals that <span>save more</span></h2>
      <div className="grid3">{deals.slice(0, 3).map(d => <article className="card dealbanner" key={d.id}><img src={d.image} alt={d.name} /><div><h3>{d.name}</h3><p>{d.description}</p><strong>{rs(d.price)}</strong></div></article>)}</div>
      <Link className="btn" to="/customer/deals">View All Deals</Link></section>
  </main>
}

export function Menu() {
  const { menu } = useCtx(); const cats = ['All', ...Array.from(new Set(menu.map(m => m.category)))]; const [cat, setCat] = useState('All'); const [q, setQ] = useState(new URLSearchParams(location.search).get('q') || '')
  const list = menu.filter(m => (cat === 'All' || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase()))
  return <main className="section"><Label>Explore Our Menu</Label><h2>Pick your <span>favourite</span></h2>
    <div className="row wrap">{cats.map(c => <button key={c} className={'tab' + (cat===c?' active':'')} onClick={() => setCat(c)}>{c}</button>)}<input placeholder="Search pizza..." value={q} onChange={e => setQ(e.target.value)} /></div>
    {list.length ? <div className="grid3">{list.map(i => <ItemCard key={i.id} item={i} />)}</div> : <p className="empty">No items found.</p>}</main>
}
export function Deals() { const { deals } = useCtx(); return <main className="section"><Label>Hot Deals</Label><h2>Save big, <span>eat bigger</span></h2><div className="grid3">{deals.map(d => <article className="card" key={d.id}><div className="imgwrap"><img src={d.image} alt={d.name} /></div><h3>{d.name}</h3><p>{d.description}</p><strong>{rs(d.price)}</strong><Link className="btn" to="/customer/menu">Order Now</Link></article>)}</div><p className="note">Apply your promo code in the cart — the discount is checked there.</p></main> }
export function Gallery() { const { content } = useCtx(); const pics = content.filter(c => c.type === 'gallery'); return <main className="section"><Label>Gallery</Label><h2>Fresh from <span>the oven</span></h2><div className="gallery">{pics.length ? pics.map(c => <img key={c.id} src={c.image} alt={c.title} loading="lazy" />) : GALLERY.map((g,i) => <img key={i} src={g} alt="Shola Pizza gallery" loading="lazy" />)}</div></main> }
export function Chefs() { const { content } = useCtx(); const chefs = content.filter(c => c.type === 'chef'); return <main className="section"><Label>Meet Our Chefs</Label><h2>Meet the <span>masters</span></h2><div className="grid4">{chefs.map(c => <article className="card" key={c.id}><div className="imgwrap"><img src={c.image} alt={c.title} /></div><h3>{c.title}</h3><p className="label">{c.subtitle}</p><p>{c.body}</p></article>)}</div></main> }
export function Blog() { const { content } = useCtx(); const posts = content.filter(c => c.type === 'blog'); return <main className="section"><Label>Food Blog</Label><h2>From our <span>kitchen</span></h2><div className="grid3">{posts.map(c => <article className="card" key={c.id}><div className="imgwrap"><img src={c.image} alt={c.title} /></div><p className="label">{c.subtitle}</p><h3>{c.title}</h3><p>{c.body}</p></article>)}</div></main> }
export function ReviewsPage() { const { reviews: realReviews } = useCtx(); const reviews = realReviews.length ? realReviews : SAMPLE_REVIEWS; const avg = (reviews.reduce((s,r) => s+r.rating,0)/reviews.length).toFixed(1)
  return <main className="section"><Label>Customer Reviews</Label><h2>{avg} ★ <span>average rating</span></h2><div className="grid3">{reviews.map(r => <div className="feature" key={r.id}><p className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</p><strong>{r.headline}</strong><p>“{r.body}”</p><strong>{r.customer_name}</strong>{r.reply && <p><b>Shop reply:</b> {r.reply}</p>}</div>)}</div>{!realReviews.length && <p className="note">Sample reviews shown until customer reviews are published.</p>}</main> }
export function Notifications() { const [phone, setPhone] = useState(localStorage.getItem('shola-phone') || ''); const [list, setList] = useState<Notif[]>([]); const [msg, setMsg] = useState('')
  const load = async () => { localStorage.setItem('shola-phone', phone); if (!supabase) { setMsg('Updates ke liye Supabase needs to be connected.'); return }
    const { data } = await supabase.rpc('my_notifications', { p_phone: phone.trim() })
    setList((data || []) as Notif[]); setMsg(data?.length ? '' : 'No updates found for this phone.')
    if (data?.length) await supabase.rpc('mark_notifications_read', { p_phone: phone.trim() }) }
  return <main className="section narrow"><Label>Order Updates</Label><h2>Tumhari <span>notifications</span></h2>
    <div className="row"><input placeholder="Your phone number (used for the order)" value={phone} onChange={e => setPhone(e.target.value)} /><button className="btn" onClick={load}>View Updates</button></div>
    {msg && <p className="note">{msg}</p>}{list.map(n => <div className="feature" key={n.id}><strong>{n.title}</strong><p>{n.body}</p><p className="note">{fmtDate(n.created_at)}{n.is_read ? '' : ' · Naya'}</p></div>)}</main> }
export function Contact() {
  const [msg, setMsg] = useState('')
  return <main className="section narrow"><Label>Contact</Label><h2>Talk to <span>Shola</span></h2><p>Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi · 0300-0000000 · 12 PM – 2 AM</p>
    <form className="form" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget); if (supabase) await supabase.from('contact_messages').insert({ name: f.get('name'), phone: f.get('phone'), message: f.get('message') }); setMsg('Message received. We will contact you soon.') }}>
      <input name="name" required placeholder="Your name" /><input name="phone" required placeholder="Phone" /><textarea name="message" required placeholder="Your message" rows={4} /><button className="btn">Send Message</button>{msg && <p className="ok">{msg}</p>}</form></main>
}

function totals(cart: CartLine[], area: string, promo: string, percent = 10) {
  const sub = cart.reduce((s,l) => s + l.unit*l.qty, 0); const discount = promo.trim() ? Math.round(sub*percent/100) : 0
  const delivery = sub === 0 || sub - discount >= 2500 ? 0 : (AREAS[area] ?? 150)
  return { sub, discount, delivery, total: sub - discount + delivery }
}
export function Cart() {
  const { cart, setQty, settings } = useCtx(); const areas = settings?.delivery_areas?.length ? Object.fromEntries(settings.delivery_areas.map(a => [a.name, a.charge])) : AREAS
  const [area, setArea] = useState(Object.keys(areas)[0]); const [promo, setPromo] = useState(localStorage.getItem('shola-promo') || ''); const [percent, setPercent] = useState(0); const [promoMsg, setPromoMsg] = useState('')
  const checkPromo = async (code: string) => { if (!code.trim()) { setPercent(0); setPromoMsg(''); return }
    if (supabase) { const { data } = await supabase.from('promo_codes').select('*').eq('code', code.trim().toUpperCase()).eq('active', true).maybeSingle()
      const sub = cart.reduce((s,l) => s + l.unit*l.qty, 0)
      if (data && (!data.expires_at || new Date(data.expires_at) >= new Date()) && sub >= data.min_order && (!data.usage_limit || data.used_count < data.usage_limit)) { setPercent(data.discount_percent); setPromoMsg(data.code + ' applied: ' + data.discount_percent + '% off ✓'); localStorage.setItem('shola-promo-percent', String(data.discount_percent)); return }
      setPercent(0); setPromoMsg('This promo code is not valid.'); localStorage.removeItem('shola-promo-percent'); return }
    if (code.trim().toUpperCase() === 'SHOLA10') { setPercent(10); setPromoMsg('SHOLA10 applied: 10% off ✓') } else { setPercent(0); setPromoMsg('This promo code is not valid.') } }
  useEffect(() => { if (promo) checkPromo(promo) }, [])
  const t = totals(cart, area, percent ? promo : '', percent)
  return <main className="section narrow"><Label>Your Cart</Label><h2>Review <span>your order</span></h2>
    {!cart.length ? <><p className="empty">Your cart is empty.</p><Link className="btn" to="/customer/menu">View Menu</Link></> : <>
    {cart.map((l,i) => <div className="line" key={i}><span>{l.item.name} ({l.size})</span><span className="qty"><button onClick={() => setQty(i,l.qty-1)}>−</button>{l.qty}<button onClick={() => setQty(i,l.qty+1)}>+</button></span><strong>{rs(l.unit*l.qty)}</strong></div>)}
    <div className="row wrap"><select value={area} onChange={e => setArea(e.target.value)}>{Object.keys(areas).map(a => <option key={a}>{a}</option>)}</select>
    <input placeholder="Promo code" value={promo} onChange={e => { setPromo(e.target.value); localStorage.setItem('shola-promo', e.target.value) }} onBlur={e => checkPromo(e.target.value)} /></div>{promoMsg && <p className={percent ? 'ok' : 'err'}>{promoMsg}</p>}
    <div className="summary"><p>Subtotal <b>{rs(t.sub)}</b></p>{t.discount>0 && <p>Discount <b>−{rs(t.discount)}</b></p>}<p>Delivery <b>{t.delivery===0?'FREE':rs(t.delivery)}</b></p><h3>Total {rs(t.total)}</h3></div>
    <Link className="btn big" to="/customer/checkout">Checkout</Link></>}</main>
}
export function Checkout() {
  const { cart, clear, settings } = useCtx(); const areas = settings?.delivery_areas?.length ? Object.fromEntries(settings.delivery_areas.map(a => [a.name, a.charge])) : AREAS; const nav = useNavigate(); const [done, setDone] = useState<Order | null>(null); const [busy, setBusy] = useState(false)
  const promo = localStorage.getItem('shola-promo') || ''
  if (done) return <main className="section narrow center"><h2>Order received! 🎉</h2><p>Order number: <b>{done.id}</b></p><p>Total: <b>{rs(done.total)}</b> · {done.payment}</p><Link className="btn" to={`/customer/track?id=${done.id}`}>Track Order</Link></main>
  if (!cart.length) return <main className="section narrow"><p className="empty">Your cart is empty.</p><Link className="btn" to="/customer/menu">View Menu</Link></main>
  return <main className="section narrow"><Label>Checkout</Label><h2>Almost <span>there</span></h2>
    <form className="form" onSubmit={async e => { e.preventDefault(); setBusy(true); const f = new FormData(e.currentTarget); const area = String(f.get('area')); const t = totals(cart, area, promo, Number(localStorage.getItem('shola-promo-percent') || 0))
      const order: Order = { id: 'SP-' + Math.floor(1000 + Math.random()*9000), customer: String(f.get('name')), phone: String(f.get('phone')), address: String(f.get('address')) + ', ' + area, total: t.total, status: 'Received', payment: String(f.get('payment')), created_at: new Date().toISOString(), items: cart.map(l => `${l.qty}× ${l.item.name} (${l.size})`).join(', ') }
      if (supabase) { const { error } = await supabase.from('orders').insert({ order_number: order.id, customer_name: order.customer, phone: order.phone, address: order.address, items: order.items, total: order.total, payment_method: order.payment, status: 'Received', email: String(f.get('email') || ''), order_type: String(f.get('order_type') || 'Delivery'), subtotal: t.sub, discount: t.discount, delivery_charge: t.delivery, payment_status: 'Pending' }); if (error) { alert('Order save nahi hua: ' + error.message); setBusy(false); return }
        notify(order.phone, order.id, 'Order received 🎉', `Order ${order.id} has been received. Total ${rs(order.total)}.`) }
      saveOrder(order); clear(); setDone(order) }}>
      <input name="name" required placeholder="Full name" /><input name="phone" required placeholder="Phone (03xx-xxxxxxx)" /><input name="email" type="email" placeholder="Email (optional)" /><input name="address" required placeholder="Full address" />
      <select name="order_type"><option>Delivery</option><option>Pickup</option></select>
      <select name="area">{Object.keys(areas).map(a => <option key={a}>{a}</option>)}</select>
      <select name="payment"><option>Cash on Delivery</option><option>JazzCash</option><option>Easypaisa</option><option>Debit/Credit Card</option></select>
      <p className="note">Online payment (JazzCash/Easypaisa/Card) activates once the gateway is connected. For now the order stays payment-pending — never shown as fake paid. Cash on Delivery works fully.</p>
      <button className="btn big" disabled={busy}>{busy ? 'Placing...' : 'Place Order'}</button></form></main>
}
export function Track() {
  const [id, setId] = useState(new URLSearchParams(location.search).get('id') || ''); const [found, setFound] = useState<Order | null>(null); const [msg, setMsg] = useState('')
  const search = async () => { const local = loadOrders().find(o => o.id.toLowerCase() === id.trim().toLowerCase()); if (local) { setFound(local); setMsg(''); return }
    if (supabase) { const { data } = await supabase.rpc('track_order', { p_order_number: id.trim() }); const row = Array.isArray(data) ? data[0] : data; if (row) { setFound({ id: row.order_number, customer: row.customer_name, phone: '', address: '', total: row.total, status: row.status, payment: row.payment_method, created_at: row.created_at, items: row.items }); setMsg(''); return } }
    setFound(null); setMsg('Order not found. Please check the number.') }
  useEffect(() => { if (id) search() }, [])
  const steps = ['Received','Confirmed','Preparing','Out for Delivery','Delivered']
  return <main className="section narrow"><Label>Track Order</Label><h2>Where is <span>my pizza?</span></h2>
    <div className="row"><input placeholder="Order number (SP-1234)" value={id} onChange={e => setId(e.target.value)} /><button className="btn" onClick={search}>Track</button></div>
    {msg && <p className="err">{msg}</p>}{found && <div className="feature"><h3>{found.id} — {found.status}</h3><p>{found.items}</p><p>Total {rs(found.total)} · {found.payment}</p>
    <div className="steps">{steps.map(s => <span key={s} className={steps.indexOf(s) <= steps.indexOf(found.status) ? 'on' : ''}>{s}</span>)}</div>
    {found.status === 'Delivered' && <ReviewForm order={found} />}</div>}</main>
}

function ReviewForm({ order }: { order: Order }) {
  const [msg, setMsg] = useState('')
  return <form className="form" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget)
    if (supabase) { const { error } = await supabase.from('reviews').insert({ customer_name: order.customer, rating: Number(f.get('rating')), headline: f.get('headline'), body: f.get('body'), order_number: order.id, status: 'Pending' })
      setMsg(error ? error.message : 'Review received, thank you! It will appear once the shop approves it.') }
    else setMsg('Reviews need Supabase connected.') }}>
    <h3>Leave your review ⭐</h3>
    <select name="rating"><option value="5">★★★★★ (5)</option><option value="4">★★★★ (4)</option><option value="3">★★★ (3)</option><option value="2">★★ (2)</option><option value="1">★ (1)</option></select>
    <input name="headline" placeholder="Headline (optional)" /><textarea name="body" required placeholder="How was the pizza?" rows={3} />
    <button className="btn">Submit Review</button>{msg && <p className="ok">{msg}</p>}</form>
}

export function Login() {
  const nav = useNavigate(); const [msg, setMsg] = useState('')
  return <main className="section narrow"><Label>Customer Login</Label><h2>Welcome <span>back</span></h2>
    {!supabase && <p className="note">Accounts need Supabase connected. Guest checkout still works.</p>}
    <form className="form" onSubmit={async e => { e.preventDefault(); if (!supabase) return; const f = new FormData(e.currentTarget)
      const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
      if (error) setMsg('Email or password is incorrect.'); else nav('/customer/account') }}>
      <input name="email" type="email" required placeholder="Email" /><input name="password" type="password" required placeholder="Password" />
      <button className="btn big">Login</button>{msg && <p className="err">{msg}</p>}</form>
    <p>No account yet? <Link to="/customer/signup"><b>Sign Up</b></Link> · <Link to="/customer/forgot-password">Forgot password?</Link></p>
    <p className="note">Google login is not connected yet — it activates once the Google sign-in ID is added. Email/password login works fully.</p></main>
}
export function Signup() {
  const [msg, setMsg] = useState('')
  return <main className="section narrow"><Label>Create Account</Label><h2>Join the <span>Shola family</span></h2>
    <form className="form" onSubmit={async e => { e.preventDefault(); if (!supabase) { setMsg('Supabase needs to be connected.'); return } const f = new FormData(e.currentTarget)
      const { error } = await supabase.auth.signUp({ email: String(f.get('email')), password: String(f.get('password')), options: { data: { name: f.get('name'), phone: f.get('phone') } } })
      setMsg(error ? error.message : 'Account created! If email verification is on, a confirm link will arrive in your inbox — otherwise just log in.') }}>
      <input name="name" required placeholder="Full name" /><input name="phone" placeholder="Phone" />
      <input name="email" type="email" required placeholder="Email" /><input name="password" type="password" required minLength={8} placeholder="Password (8+ characters)" />
      <button className="btn big">Sign Up</button>{msg && <p className="ok">{msg}</p>}</form>
    <p>Already have an account? <Link to="/customer/login"><b>Login</b></Link></p></main>
}
export function ForgotPassword() {
  const [msg, setMsg] = useState('')
  return <main className="section narrow"><Label>Forgot Password</Label><h2>Password <span>reset</span></h2>
    <form className="form" onSubmit={async e => { e.preventDefault(); if (!supabase) return; const email = String(new FormData(e.currentTarget).get('email'))
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/customer/login' })
      setMsg(error ? error.message : 'Reset link sent to your email (once the email service is connected). Check your inbox.') }}>
      <input name="email" type="email" required placeholder="Your email" /><button className="btn big">Reset Link Bhejo</button>{msg && <p className="ok">{msg}</p>}</form></main>
}
export function Account() {
  const { menu, add } = useCtx(); const nav = useNavigate()
  const [user, setUser] = useState<any>(null); const [orders, setOrders] = useState<Order[]>([]); const [addrs, setAddrs] = useState<any[]>([])
  const [favs, setFavs] = useState<string[]>([]); const [myReviews, setMyReviews] = useState<Review[]>([]); const [msg, setMsg] = useState('')
  const load = async () => { if (!supabase) return; const { data: { session } } = await supabase.auth.getSession()
    if (!session) { nav('/customer/login'); return } setUser(session.user)
    const { data: os } = await supabase.from('orders').select('*').eq('email', session.user.email).order('created_at', { ascending: false })
    if (os) setOrders(os.map((d: any) => ({ id: d.order_number, customer: d.customer_name, phone: d.phone, address: d.address, total: d.total, status: d.status, payment: d.payment_method, created_at: d.created_at, items: d.items })))
    const { data: ad } = await supabase.from('customer_addresses').select('*').eq('user_id', session.user.id); if (ad) setAddrs(ad)
    const { data: fv } = await supabase.from('favourites').select('item_name').eq('user_id', session.user.id); if (fv) setFavs(fv.map((x: any) => x.item_name))
    const { data: rv } = await supabase.from('reviews').select('*').order('created_at', { ascending: false })
    if (rv && os) { const mine = new Set(os.map((o: any) => o.order_number)); setMyReviews((rv as Review[]).filter(r => mine.has(r.order_number))) } }
  useEffect(() => { load() }, [])
  if (!user) return <main className="section narrow"><p>Loading account...</p></main>
  const reorder = (o: Order) => { let added = 0; o.items.split(',').forEach(part => { const m = part.trim().match(/^(\d+)×\s*(.+?)(?:\s*—|\s*\(|$)/); const item = m && menu.find(x => x.name === m[2].trim()); if (item && m) { for (let i = 0; i < Number(m[1]); i++) add(item, 'Medium'); added++ } }); setMsg(added ? 'Items added to cart ✓' : 'Those items are no longer on the menu.') }
  const toggleFav = async (name: string) => { if (!supabase) return
    if (favs.includes(name)) await supabase.from('favourites').delete().eq('user_id', user.id).eq('item_name', name)
    else await supabase.from('favourites').insert({ user_id: user.id, item_name: name }); load() }
  return <main className="section narrow"><Label>My Account</Label><h2>{user.user_metadata?.name || user.email}</h2><p>{user.email}</p>{msg && <p className="ok">{msg}</p>}
    <button className="btn ghost" onClick={async () => { await supabase?.auth.signOut(); location.href = '/customer' }}>Logout</button>
    <h3>Saved Addresses</h3>
    {addrs.map(a => <div className="line" key={a.id}><span><b>{a.label}</b> — {a.address}, {a.area} · {a.phone}</span>
      <button className="btn small ghost" onClick={async () => { await supabase!.from('customer_addresses').delete().eq('id', a.id); load() }}>Delete</button></div>)}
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
    <div className="row wrap">{menu.map(m => <button key={m.id} className={'tab' + (favs.includes(m.name) ? ' active' : '')} onClick={() => toggleFav(m.name)}>{favs.includes(m.name) ? '❤️ ' : '🤍 '}{m.name}</button>)}</div>
    <h3>My Reviews</h3>
    {myReviews.map(r => <div className="feature" key={r.id}><p className="stars">{'★'.repeat(r.rating)}</p><p>{r.body}</p><p className="note">{r.status} · Order {r.order_number}</p>{r.reply && <p><b>Shop reply:</b> {r.reply}</p>}</div>)}
    {!myReviews.length && <p className="empty">No reviews yet.</p>}</main>
}
