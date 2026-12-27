import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { AREAS, DEALS, GALLERY, SAMPLE_MENU, loadOrders, rs, saveOrder, supabase, type CartLine, type MenuItem, type Order } from './lib'

export type Ctx = { menu: MenuItem[]; cart: CartLine[]; add: (i: MenuItem, size: string) => void; setQty: (idx: number, q: number) => void; clear: () => void }
let ctx: Ctx
export const useCtx = () => ctx

export function CustomerLayout() {
  const [menu, setMenu] = useState<MenuItem[]>(SAMPLE_MENU)
  const [cart, setCart] = useState<CartLine[]>(() => { try { return JSON.parse(localStorage.getItem('shola-cart') || '[]') } catch { return [] } })
  useEffect(() => { localStorage.setItem('shola-cart', JSON.stringify(cart)) }, [cart])
  useEffect(() => { supabase?.from('menu_items').select('*').order('name').then(({ data }) => { if (data?.length) setMenu(data as MenuItem[]) }) }, [])
  const add = (item: MenuItem, size: string) => {
    const mult = size === 'Small' ? 0.7 : size === 'Large' ? 1.35 : 1
    const unit = Math.round(item.price * mult)
    setCart(c => { const i = c.findIndex(l => l.item.id === item.id && l.size === size); if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qty: n[i].qty + 1 }; return n } return [...c, { item, size, qty: 1, unit }] })
  }
  ctx = { menu, cart, add, setQty: (idx, q) => setCart(c => q <= 0 ? c.filter((_, i) => i !== idx) : c.map((l, i) => i === idx ? { ...l, qty: q } : l)), clear: () => setCart([]) }
  const count = cart.reduce((s, l) => s + l.qty, 0)
  return <div>
    <div className="topbar"><span>Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi</span><span>0300-0000000 · Open 12 PM – 2 AM</span></div>
    <header className="nav">
      <nav className="navlinks">{[['Home','/customer'],['Menu','/customer/menu'],['Deals','/customer/deals'],['Gallery','/customer/gallery'],['Contact','/customer/contact']].map(([t,p]) => <NavLink key={p} to={p} end={p==='/customer'}>{t}</NavLink>)}</nav>
      <Link to="/customer" className="logo"><span className="flame">🔥</span> SHOLA<em>PIZZA</em></Link>
      <div className="navright"><Link to="/customer/track">Track Order</Link><Link to="/customer/cart" className="cartbtn">Cart ({count})</Link><Link to="/customer/menu" className="btn small">ORDER NOW</Link></div>
    </header>
    <Outlet />
    <footer className="footer">
      <div><div className="logo">🔥 SHOLA<em>PIZZA</em></div><p>Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi<br/>0300-0000000 · 12 PM – 2 AM daily</p></div>
      <div><h4>Explore</h4><Link to="/customer/menu">Menu</Link><Link to="/customer/deals">Deals</Link><Link to="/customer/gallery">Gallery</Link><Link to="/customer/contact">Contact</Link></div>
      <Newsletter />
    </footer>
  </div>
}
function Newsletter() { const [msg, setMsg] = useState(''); return <form onSubmit={async e => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); if (supabase) await supabase.from('newsletter_subscribers').insert({ email }); setMsg('Subscribed. Shukriya!') }}><h4>Newsletter</h4><input name="email" type="email" required placeholder="Your email" /><button className="btn small">Join</button>{msg && <p className="ok">{msg}</p>}</form> }

const Label = ({ children }: { children: string }) => <p className="label">{children}</p>
function ItemCard({ item }: { item: MenuItem }) {
  const { add } = useCtx(); const [size, setSize] = useState('Medium'); const [done, setDone] = useState(false)
  return <article className="card"><div className="imgwrap"><img src={item.image} alt={item.name} loading="lazy" /></div><h3>{item.name}</h3><p>{item.description}</p>
    <div className="row"><select value={size} onChange={e => setSize(e.target.value)}><option>Small</option><option>Medium</option><option>Large</option></select><strong>{rs(Math.round(item.price * (size==='Small'?0.7:size==='Large'?1.35:1)))}</strong></div>
    <button className="btn" disabled={!item.available} onClick={() => { add(item, size); setDone(true); setTimeout(() => setDone(false), 1200) }}>{item.available ? (done ? 'Added ✓' : 'Add to Cart') : 'Sold Out'}</button></article>
}

export function Home() {
  const { menu } = useCtx()
  return <main>
    <section className="hero"><Label>Karachi · Hot & Fresh</Label><h1>SHOLA HOT.<br/><span>PIZZA PERFECT.</span></h1><p>Hand-tossed dough, smoky tikka, loaded cheese — delivered hot to your door.</p><div className="row center"><Link className="btn big" to="/customer/menu">Explore Menu</Link><Link className="btn ghost big" to="/customer/deals">Hot Deals</Link></div>
      <div className="collage">{GALLERY.slice(0,4).map((g,i) => <img key={i} src={g} alt="Shola Pizza" />)}</div></section>
    <div className="ticker">ORDER ONLINE ✦ HOT DEALS ✦ FREE DELIVERY OVER RS. 2,500 ✦ ORDER ONLINE ✦ HOT DEALS ✦ FREE DELIVERY OVER RS. 2,500 ✦</div>
    <section className="section"><Label>What We Do</Label><h2>Fresh dough. Real fire. <span>Fast delivery.</span></h2>
      <div className="grid4">{[['Free Delivery','On orders over Rs. 2,500'],['100% Safe','Sealed, hygienic packing'],['Professional Chefs','Trained pizza makers'],['Perfect Baking','Stone-baked every time']].map(([t,d]) => <div className="feature" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div></section>
    <section className="section alt"><Label>Our Iconic Pizzas</Label><h2>Most loved <span>at Shola</span></h2><div className="grid3">{menu.slice(0,3).map(i => <ItemCard key={i.id} item={i} />)}</div><Link className="btn" to="/customer/menu">View More</Link></section>
    <section className="section"><Label>Most Popular Deals</Label><h2>Deals that <span>save more</span></h2><div className="grid3">{DEALS.map(d => <article className="card" key={d.name}><div className="imgwrap"><img src={d.image} alt={d.name} /></div><h3>{d.name}</h3><p>{d.text}</p><strong>{rs(d.price)}</strong></article>)}</div><Link className="btn" to="/customer/deals">View All Deals</Link></section>
    <section className="section alt"><Label>Customer Reviews</Label><h2>Karachi <span>loves Shola</span></h2><div className="grid3">{[['Ahmed R.','Chicken Tikka was smoky and loaded. Delivery in 35 minutes!'],['Fatima S.','Best crust in Gulshan. Cheese pull was unreal.'],['Bilal K.','Family Feast deal is full paisa vasool.']].map(([n,t]) => <div className="feature" key={n}><p className="stars">★★★★★</p><p>“{t}”</p><strong>{n}</strong></div>)}</div></section>
  </main>
}

export function Menu() {
  const { menu } = useCtx(); const cats = ['All', ...Array.from(new Set(menu.map(m => m.category)))]; const [cat, setCat] = useState('All'); const [q, setQ] = useState('')
  const list = menu.filter(m => (cat === 'All' || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase()))
  return <main className="section"><Label>Explore Our Menu</Label><h2>Pick your <span>favourite</span></h2>
    <div className="row wrap">{cats.map(c => <button key={c} className={'tab' + (cat===c?' active':'')} onClick={() => setCat(c)}>{c}</button>)}<input placeholder="Search pizza..." value={q} onChange={e => setQ(e.target.value)} /></div>
    {list.length ? <div className="grid3">{list.map(i => <ItemCard key={i.id} item={i} />)}</div> : <p className="empty">No items found.</p>}</main>
}
export function Deals() { return <main className="section"><Label>Hot Deals</Label><h2>Save big, <span>eat bigger</span></h2><div className="grid3">{DEALS.map(d => <article className="card" key={d.name}><div className="imgwrap"><img src={d.image} alt={d.name} /></div><h3>{d.name}</h3><p>{d.text}</p><strong>{rs(d.price)}</strong><Link className="btn" to="/customer/menu">Order Now</Link></article>)}</div><p className="note">Promo code <b>SHOLA10</b> = 10% off in cart.</p></main> }
export function Gallery() { return <main className="section"><Label>Gallery</Label><h2>Fresh from <span>the oven</span></h2><div className="gallery">{GALLERY.map((g,i) => <img key={i} src={g} alt="Shola Pizza gallery" loading="lazy" />)}</div></main> }
export function Contact() {
  const [msg, setMsg] = useState('')
  return <main className="section narrow"><Label>Contact</Label><h2>Talk to <span>Shola</span></h2><p>Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi · 0300-0000000 · 12 PM – 2 AM</p>
    <form className="form" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget); if (supabase) await supabase.from('contact_messages').insert({ name: f.get('name'), phone: f.get('phone'), message: f.get('message') }); setMsg('Message mil gaya. Hum jald rabta karenge.') }}>
      <input name="name" required placeholder="Your name" /><input name="phone" required placeholder="Phone" /><textarea name="message" required placeholder="Your message" rows={4} /><button className="btn">Send Message</button>{msg && <p className="ok">{msg}</p>}</form></main>
}

function totals(cart: CartLine[], area: string, promo: string) {
  const sub = cart.reduce((s,l) => s + l.unit*l.qty, 0); const discount = promo.trim().toUpperCase() === 'SHOLA10' ? Math.round(sub*0.1) : 0
  const delivery = sub === 0 || sub - discount >= 2500 ? 0 : (AREAS[area] ?? 150)
  return { sub, discount, delivery, total: sub - discount + delivery }
}
export function Cart() {
  const { cart, setQty } = useCtx(); const [area, setArea] = useState('Gulshan-e-Iqbal'); const [promo, setPromo] = useState(localStorage.getItem('shola-promo') || '')
  const t = totals(cart, area, promo)
  return <main className="section narrow"><Label>Your Cart</Label><h2>Review <span>your order</span></h2>
    {!cart.length ? <><p className="empty">Cart khali hai.</p><Link className="btn" to="/customer/menu">Menu Dekho</Link></> : <>
    {cart.map((l,i) => <div className="line" key={i}><span>{l.item.name} ({l.size})</span><span className="qty"><button onClick={() => setQty(i,l.qty-1)}>−</button>{l.qty}<button onClick={() => setQty(i,l.qty+1)}>+</button></span><strong>{rs(l.unit*l.qty)}</strong></div>)}
    <div className="row wrap"><select value={area} onChange={e => setArea(e.target.value)}>{Object.keys(AREAS).map(a => <option key={a}>{a}</option>)}</select>
    <input placeholder="Promo code (SHOLA10)" value={promo} onChange={e => { setPromo(e.target.value); localStorage.setItem('shola-promo', e.target.value) }} /></div>
    <div className="summary"><p>Subtotal <b>{rs(t.sub)}</b></p>{t.discount>0 && <p>Discount <b>−{rs(t.discount)}</b></p>}<p>Delivery <b>{t.delivery===0?'FREE':rs(t.delivery)}</b></p><h3>Total {rs(t.total)}</h3></div>
    <Link className="btn big" to="/customer/checkout">Checkout</Link></>}</main>
}
export function Checkout() {
  const { cart, clear } = useCtx(); const nav = useNavigate(); const [done, setDone] = useState<Order | null>(null); const [busy, setBusy] = useState(false)
  const promo = localStorage.getItem('shola-promo') || ''
  if (done) return <main className="section narrow center"><h2>Order mil gaya! 🎉</h2><p>Order number: <b>{done.id}</b></p><p>Total: <b>{rs(done.total)}</b> · {done.payment}</p><Link className="btn" to={`/customer/track?id=${done.id}`}>Track Order</Link></main>
  if (!cart.length) return <main className="section narrow"><p className="empty">Cart khali hai.</p><Link className="btn" to="/customer/menu">Menu Dekho</Link></main>
  return <main className="section narrow"><Label>Checkout</Label><h2>Almost <span>there</span></h2>
    <form className="form" onSubmit={async e => { e.preventDefault(); setBusy(true); const f = new FormData(e.currentTarget); const area = String(f.get('area')); const t = totals(cart, area, promo)
      const order: Order = { id: 'SP-' + Math.floor(1000 + Math.random()*9000), customer: String(f.get('name')), phone: String(f.get('phone')), address: String(f.get('address')) + ', ' + area, total: t.total, status: 'Received', payment: String(f.get('payment')), created_at: new Date().toISOString(), items: cart.map(l => `${l.qty}× ${l.item.name} (${l.size})`).join(', ') }
      if (supabase) { const { error } = await supabase.from('orders').insert({ order_number: order.id, customer_name: order.customer, phone: order.phone, address: order.address, items: order.items, total: order.total, payment_method: order.payment, status: 'Received' }); if (error) { alert('Order save nahi hua: ' + error.message); setBusy(false); return } }
      saveOrder(order); clear(); setDone(order) }}>
      <input name="name" required placeholder="Full name" /><input name="phone" required placeholder="Phone (03xx-xxxxxxx)" /><input name="address" required placeholder="Full address" />
      <select name="area">{Object.keys(AREAS).map(a => <option key={a}>{a}</option>)}</select>
      <select name="payment"><option>Cash on Delivery</option><option>JazzCash</option><option>Easypaisa</option><option>Debit/Credit Card</option></select>
      <p className="note">Online payment (JazzCash/Easypaisa/Card) gateway connect hone par active hoga. Abhi order "payment pending" rahega — koi fake paid nahi dikhaya jayega. Cash on Delivery fully working hai.</p>
      <button className="btn big" disabled={busy}>{busy ? 'Placing...' : 'Place Order'}</button></form></main>
}
export function Track() {
  const [id, setId] = useState(new URLSearchParams(location.search).get('id') || ''); const [found, setFound] = useState<Order | null>(null); const [msg, setMsg] = useState('')
  const search = async () => { const local = loadOrders().find(o => o.id.toLowerCase() === id.trim().toLowerCase()); if (local) { setFound(local); setMsg(''); return }
    if (supabase) { const { data } = await supabase.from('orders').select('*').eq('order_number', id.trim().toUpperCase()).maybeSingle(); if (data) { setFound({ id: data.order_number, customer: data.customer_name, phone: data.phone, address: data.address, total: data.total, status: data.status, payment: data.payment_method, created_at: data.created_at, items: data.items }); setMsg(''); return } }
    setFound(null); setMsg('Order nahi mila. Number check karo.') }
  useEffect(() => { if (id) search() }, [])
  const steps = ['Received','Confirmed','Preparing','Out for Delivery','Delivered']
  return <main className="section narrow"><Label>Track Order</Label><h2>Where is <span>my pizza?</span></h2>
    <div className="row"><input placeholder="Order number (SP-1234)" value={id} onChange={e => setId(e.target.value)} /><button className="btn" onClick={search}>Track</button></div>
    {msg && <p className="err">{msg}</p>}{found && <div className="feature"><h3>{found.id} — {found.status}</h3><p>{found.items}</p><p>Total {rs(found.total)} · {found.payment}</p>
    <div className="steps">{steps.map(s => <span key={s} className={steps.indexOf(s) <= steps.indexOf(found.status) ? 'on' : ''}>{s}</span>)}</div></div>}</main>
}
