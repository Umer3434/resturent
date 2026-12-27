import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ORDER_STATUSES, SAMPLE_MENU, audit, fmtDate, loadOrders, notify, rs, supabase, supabaseConfigured, type ContentItem, type Deal, type MenuItem, type Order, type Promo, type Review } from './lib'

type Team = { user_id: string; email: string; role: string; active?: boolean }
let team: Team | null = null
export const myRole = () => team?.role || ''
const PAGES: [string, string, string[]][] = [
  ['Dashboard', '/admin', ['Owner', 'Manager']],
  ['Orders', '/admin/orders', ['Owner', 'Manager', 'Order Staff']],
  ['Menu', '/admin/menu', ['Owner', 'Manager', 'Order Staff']],
  ['Deals & Promos', '/admin/deals', ['Owner', 'Manager']],
  ['Sales Report', '/admin/reports', ['Owner', 'Manager']],
  ['Customers', '/admin/customers', ['Owner', 'Manager']],
  ['Reviews', '/admin/reviews', ['Owner', 'Manager']],
  ['Content', '/admin/content', ['Owner', 'Manager', 'Content Editor']],
  ['Settings', '/admin/settings', ['Owner']],
  ['Team', '/admin/team', ['Owner']],
  ['Activity Log', '/admin/activity', ['Owner']],
]
const can = (roles: string[]) => roles.includes(myRole())
function Guard({ roles, children }: { roles: string[]; children: ReactNode }) {
  if (!can(roles)) return <><p className="label">Access Denied</p><h2>Ye page tumhare <span>role</span> ke liye nahi hai</h2><p>Tumhara role: <b>{myRole()}</b>. Owner se rabta karo agar access chahiye.</p></>
  return <>{children}</>
}
const Head = ({ label, title }: { label: string; title: string }) => <><p className="label">{label}</p><h2>{title}</h2></>

export function AdminLayout() {
  const [state, setState] = useState<'loading' | 'setup' | 'login' | 'mfa-enroll' | 'mfa-verify' | 'denied' | 'ok'>('loading')
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [code, setCode] = useState('')
  const [err, setErr] = useState(''); const [qr, setQr] = useState(''); const [factorId, setFactorId] = useState('')
  const nav = useNavigate()

  const check = async () => {
    if (!supabase) { setState('setup'); return }
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setState('login'); return }
    const { data: member } = await supabase.from('team_members').select('user_id,email,role,active').eq('user_id', session.user.id).eq('active', true).maybeSingle()
    if (!member) { setState('denied'); return }
    team = member as Team
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    if (aal?.currentLevel === 'aal2') { setState('ok'); return }
    const { data: factors } = await supabase.auth.mfa.listFactors()
    const totp = factors?.totp?.find(f => f.status === 'verified')
    if (totp) { setFactorId(totp.id); setState('mfa-verify') } else setState('mfa-enroll')
  }
  useEffect(() => { check() }, [])

  if (state === 'loading') return <main className="section narrow center"><p>Loading admin...</p></main>
  if (state === 'setup') return <main className="section narrow"><p className="label">Admin Setup</p><h2>Supabase connect <span>karna hai</span></h2>
    <div className="feature"><p>Admin panel abhi setup mode mein hai kyunke Supabase ki keys nahi mili. Customer panel sample menu ke sath chal raha hai.</p>
    <ol><li>Supabase par free project banao</li><li><code>supabase/schema.sql</code> SQL Editor mein run karo</li><li>Vercel mein <code>VITE_SUPABASE_URL</code> aur <code>VITE_SUPABASE_ANON_KEY</code> add karo</li><li>Redeploy karo, phir yahan Owner login ayega</li></ol>
    <p>Poori guide: <b>PUBLISH-GUIDE.md</b></p></div></main>
  if (state === 'denied') return <main className="section narrow center"><h2>Access Denied</h2><p>Ye account team member nahi hai.</p><button className="btn" onClick={async () => { await supabase?.auth.signOut(); location.reload() }}>Sign Out</button></main>
  if (state === 'login') return <main className="section narrow"><p className="label">Shola Pizza Admin</p><h2>Team <span>Login</span></h2>
    <form className="form" onSubmit={async e => { e.preventDefault(); setErr(''); const { error } = await supabase!.auth.signInWithPassword({ email, password }); if (error) setErr('Email ya password ghalat hai.'); else check() }}>
      <input type="email" required placeholder="Admin email" value={email} onChange={e => setEmail(e.target.value)} />
      <input type="password" required placeholder="Password (12+ characters)" value={password} onChange={e => setPassword(e.target.value)} />
      {err && <p className="err">{err}</p>}<button className="btn big">Login</button>
      <p className="note">Koi default password nahi hai. Pehla Owner Supabase se banta hai — guide dekho.</p></form></main>
  if (state === 'mfa-enroll') return <main className="section narrow"><p className="label">Two-Step Verification</p><h2>Authenticator <span>setup karo</span></h2>
    {!qr ? <button className="btn big" onClick={async () => { const { data, error } = await supabase!.auth.mfa.enroll({ factorType: 'totp' }); if (error) setErr(error.message); else { setQr(data.totp.qr_code); setFactorId(data.id) } }}>Setup Shuru Karo</button>
    : <><p>Google Authenticator / Authy app se ye QR scan karo, phir 6-digit code likho:</p><img src={qr} alt="TOTP QR" className="qr" />
      <form className="form" onSubmit={async e => { e.preventDefault(); const { data: ch, error: e1 } = await supabase!.auth.mfa.challenge({ factorId }); if (e1) return setErr(e1.message); const { error } = await supabase!.auth.mfa.verify({ factorId, challengeId: ch.id, code }); if (error) setErr('Code ghalat hai.'); else check() }}>
      <input required placeholder="6-digit code" value={code} onChange={e => setCode(e.target.value)} /><button className="btn big">Verify & Activate</button></form></>}
    {err && <p className="err">{err}</p>}</main>
  if (state === 'mfa-verify') return <main className="section narrow"><p className="label">Two-Step Verification</p><h2>Code <span>likho</span></h2>
    <form className="form" onSubmit={async e => { e.preventDefault(); const { data: ch, error: e1 } = await supabase!.auth.mfa.challenge({ factorId }); if (e1) return setErr(e1.message); const { error } = await supabase!.auth.mfa.verify({ factorId, challengeId: ch.id, code }); if (error) setErr('Code ghalat hai.'); else check() }}>
      <input required placeholder="6-digit authenticator code" value={code} onChange={e => setCode(e.target.value)} />{err && <p className="err">{err}</p>}<button className="btn big">Verify</button></form></main>

  return <div className="adminshell">
    <aside className="sidebar"><div className="logo">🔥 SHOLA<em>ADMIN</em></div><p className="note">{team?.email}<br /><b>{team?.role}</b></p>
      {PAGES.filter(([, , roles]) => can(roles)).map(([t, p]) => <NavLink key={p} to={p} end={p === '/admin'}>{t}</NavLink>)}
      <Link to="/customer">Customer Panel Dekho</Link>
      <button className="btn ghost" onClick={async () => { await supabase?.auth.signOut(); nav('/admin'); location.reload() }}>Sign Out</button></aside>
    <main className="adminmain"><Outlet /></main></div>
}

type FullOrder = Order & { email?: string; order_type?: string; payment_status?: string; rider_name?: string; rider_phone?: string; subtotal?: number; discount?: number; delivery_charge?: number }
async function fetchOrders(limit = 300): Promise<FullOrder[]> {
  if (supabase) {
    const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(limit)
    if (data) return data.map((d: any) => ({ id: d.order_number, customer: d.customer_name, phone: d.phone, address: d.address, total: d.total, status: d.status, payment: d.payment_method, created_at: d.created_at, items: d.items, email: d.email, order_type: d.order_type, payment_status: d.payment_status, rider_name: d.rider_name, rider_phone: d.rider_phone, subtotal: d.subtotal, discount: d.discount, delivery_charge: d.delivery_charge }))
  }
  return loadOrders()
}
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString()
const liveOrders = (os: FullOrder[]) => os.filter(o => o.status !== 'Cancelled')

export function Dashboard() {
  const [orders, setOrders] = useState<FullOrder[]>([])
  useEffect(() => { const load = () => fetchOrders().then(setOrders); load(); const t = setInterval(load, 20000); return () => clearInterval(t) }, [])
  const today = liveOrders(orders.filter(o => isToday(o.created_at)))
  const pending = orders.filter(o => ['Received', 'Confirmed', 'Preparing'].includes(o.status))
  const best = useMemo(() => {
    const counts = new Map<string, number>()
    liveOrders(orders).forEach(o => o.items.split(',').forEach(part => { const m = part.trim().match(/^(\d+)×\s*(.+?)(?:\s*\(|$)/); if (m) counts.set(m[2], (counts.get(m[2]) || 0) + Number(m[1])) }))
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [orders])
  const last7 = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const sales = liveOrders(orders).filter(o => new Date(o.created_at).toDateString() === d.toDateString()).reduce((s, o) => s + o.total, 0); return { day: d.toLocaleDateString('en-PK', { weekday: 'short' }), sales } }), [orders])
  const max = Math.max(1, ...last7.map(d => d.sales))
  return <Guard roles={['Owner', 'Manager']}><Head label="Dashboard" title={`Assalam-o-Alaikum, ${myRole()}`} />
    <div className="grid3">
      <div className="feature"><h3>{today.length}</h3><p>Aaj ke orders</p></div>
      <div className="feature"><h3>{rs(today.reduce((s, o) => s + o.total, 0))}</h3><p>Aaj ki sales</p></div>
      <div className="feature"><h3>{pending.length}</h3><p>Pending orders</p></div>
      <div className="feature"><h3>{orders.filter(o => o.status === 'Delivered').length}</h3><p>Total delivered</p></div>
      <div className="feature"><h3>{rs(liveOrders(orders).reduce((s, o) => s + o.total, 0))}</h3><p>Total sales (sab time)</p></div>
      <div className="feature"><h3>{orders.length}</h3><p>Total orders</p></div>
    </div>
    <h3>Last 7 Days Sales</h3>
    <div className="chart">{last7.map(d => <div className="barwrap" key={d.day}><div className="bar" style={{ height: `${Math.max(4, (d.sales / max) * 140)}px` }} title={rs(d.sales)} /><span>{d.day}</span><small>{d.sales ? rs(d.sales) : ''}</small></div>)}</div>
    <h3>Best Sellers</h3>
    {best.length ? best.map(([name, qty]) => <div className="line" key={name}><span>{name}</span><strong>{qty} sold</strong></div>) : <p className="empty">Abhi sales data nahi.</p>}
    <h3>Recent Orders</h3>
    {orders.slice(0, 5).map(o => <div className="line" key={o.id}><span>{o.id} · {o.customer}</span><span>{o.status}</span><strong>{rs(o.total)}</strong></div>)}
    {!orders.length && <p className="empty">Abhi koi order nahi.</p>}</Guard>
}

export function AdminOrders() {
  const [orders, setOrders] = useState<FullOrder[]>([]); const [q, setQ] = useState(''); const [filter, setFilter] = useState('All'); const [receipt, setReceipt] = useState<FullOrder | null>(null); const [msg, setMsg] = useState('')
  const load = () => fetchOrders().then(setOrders)
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t) }, [])
  const patch = async (o: FullOrder, fields: Record<string, any>, note: string) => {
    if (supabase) { const { error } = await supabase.from('orders').update({ ...fields, updated_at: new Date().toISOString() }).eq('order_number', o.id); if (error) { setMsg(error.message); return } }
    setOrders(os => os.map(x => x.id === o.id ? { ...x, ...fields } : x)); setMsg(note)
    audit(team?.email || '', 'Order update', `${o.id}: ${note}`)
    if (fields.status) notify(o.phone, o.id, `Order ${o.id} — ${fields.status}`, fields.status === 'Out for Delivery' && (fields.rider_name || o.rider_name) ? `Rider: ${fields.rider_name || o.rider_name} ${fields.rider_phone || o.rider_phone || ''}` : 'Shola Pizza')
  }
  const list = orders.filter(o => (filter === 'All' || o.status === filter) && (o.id + o.customer + o.phone).toLowerCase().includes(q.toLowerCase()))
  return <Guard roles={['Owner', 'Manager', 'Order Staff']}><Head label="Orders" title="Live Orders" />
    <div className="row wrap"><input placeholder="Search order / name / phone" value={q} onChange={e => setQ(e.target.value)} />
      <select value={filter} onChange={e => setFilter(e.target.value)}><option>All</option>{ORDER_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
      <button className="btn small" onClick={load}>Refresh</button><span className="note">Har 10 second khud refresh hota hai</span></div>
    {msg && <p className="ok">{msg}</p>}
    {receipt && <div className="feature receipt"><h3>Receipt — {receipt.id}</h3><p>{receipt.customer} · {receipt.phone}<br />{receipt.address}<br />{receipt.items}<br />{receipt.payment} · {receipt.payment_status || 'Pending'} · {fmtDate(receipt.created_at)}</p>
      {receipt.subtotal ? <p>Subtotal {rs(receipt.subtotal)} · Discount −{rs(receipt.discount || 0)} · Delivery {rs(receipt.delivery_charge || 0)}</p> : null}
      <h3>Total {rs(receipt.total)}</h3><button className="btn small" onClick={() => window.print()}>Print</button> <button className="btn small ghost" onClick={() => setReceipt(null)}>Band Karo</button></div>}
    {list.map(o => <div className="feature" key={o.id}><div className="row between"><strong>{o.id} · {o.customer}</strong><strong>{rs(o.total)}</strong></div>
      <p>{o.items}</p><p>{o.phone} · {o.address} · {o.payment} ({o.payment_status || 'Pending'}) · {o.order_type || 'Delivery'} · {fmtDate(o.created_at)}</p>
      <div className="row wrap">
        <select value={o.status} onChange={e => patch(o, { status: e.target.value }, `${o.id} status: ${e.target.value}`)}>{ORDER_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
        <select value={o.payment_status || 'Pending'} onChange={e => patch(o, { payment_status: e.target.value }, `${o.id} payment: ${e.target.value}`)}>{['Pending', 'Paid', 'Failed', 'Refunded'].map(s => <option key={s}>{s}</option>)}</select>
        <input placeholder="Rider name" defaultValue={o.rider_name || ''} id={`rn-${o.id}`} /><input placeholder="Rider phone" defaultValue={o.rider_phone || ''} id={`rp-${o.id}`} />
        <button className="btn small" onClick={() => patch(o, { rider_name: (document.getElementById(`rn-${o.id}`) as HTMLInputElement).value, rider_phone: (document.getElementById(`rp-${o.id}`) as HTMLInputElement).value }, `${o.id} rider save`)}>Rider Save</button>
        <button className="btn small ghost" onClick={() => setReceipt(o)}>Receipt</button>
        {can(['Owner', 'Manager']) && o.status !== 'Cancelled' && <button className="btn small ghost" onClick={() => patch(o, { status: 'Cancelled' }, `${o.id} cancelled`)}>Cancel Order</button>}
      </div></div>)}
    {!list.length && <p className="empty">Koi order nahi mila.</p>}</Guard>
}

export function AdminMenu() {
  const [menu, setMenu] = useState<MenuItem[]>(SAMPLE_MENU); const [msg, setMsg] = useState(''); const [q, setQ] = useState('')
  const load = () => supabase?.from('menu_items').select('*').order('category').order('name').then(({ data }) => { if (data?.length) setMenu(data as MenuItem[]) })
  useEffect(() => { load() }, [])
  const manage = can(['Owner', 'Manager'])
  const save = async (item: MenuItem) => {
    if (!supabase) return
    const fields = manage ? { name: item.name, description: item.description, price: item.price, category: item.category, image: item.image, available: item.available } : { available: item.available }
    const { error } = await supabase.from('menu_items').update(fields).eq('id', item.id)
    setMsg(error ? error.message : item.name + ' save ho gaya ✓'); if (!error) audit(team?.email || '', 'Menu update', item.name)
  }
  const add = async (e: any) => { e.preventDefault(); const f = new FormData(e.currentTarget)
    const { error } = await supabase!.from('menu_items').insert({ name: f.get('name'), description: f.get('description'), price: Number(f.get('price')), category: f.get('category'), image: f.get('image') })
    setMsg(error ? error.message : 'Naya item add ho gaya ✓'); if (!error) { audit(team?.email || '', 'Menu add', String(f.get('name'))); load(); e.currentTarget.reset() } }
  const del = async (item: MenuItem) => { if (!confirm(item.name + ' delete kar dun?')) return; const { error } = await supabase!.from('menu_items').delete().eq('id', item.id); setMsg(error ? error.message : item.name + ' delete ho gaya'); if (!error) { audit(team?.email || '', 'Menu delete', item.name); load() } }
  const cats = Array.from(new Set(menu.map(m => m.category)))
  return <Guard roles={['Owner', 'Manager', 'Order Staff']}><Head label="Menu" title="Menu Items, Prices & Stock" />
    {msg && <p className="ok">{msg}</p>}<input placeholder="Search item..." value={q} onChange={e => setQ(e.target.value)} />
    {manage && <form className="form feature" onSubmit={add}><h3>Naya Item Add Karo</h3>
      <input name="name" required placeholder="Item name" /><input name="description" placeholder="Description" />
      <div className="row wrap"><input name="price" type="number" required placeholder="Price (Rs.)" /><input name="category" required placeholder="Category (Pizzas/Sides/Drinks/Desserts)" /></div>
      <input name="image" placeholder="Photo URL (https://...)" /><button className="btn">Add Item</button></form>}
    {cats.map(cat => <div key={cat}><h3>{cat}</h3>
      {menu.filter(m => m.category === cat && m.name.toLowerCase().includes(q.toLowerCase())).map(m => { const i = menu.indexOf(m); const set = (patch: Partial<MenuItem>) => setMenu(ms => ms.map((x, j) => j === i ? { ...x, ...patch } : x))
        return <div className="line" key={m.id}>{m.image && <img className="thumb" src={m.image} alt={m.name} />}
          {manage ? <><input value={m.name} onChange={e => set({ name: e.target.value })} /><input value={m.category} onChange={e => set({ category: e.target.value })} />
            <input type="number" value={m.price} onChange={e => set({ price: Number(e.target.value) })} /><input value={m.image} placeholder="Photo URL" onChange={e => set({ image: e.target.value })} /></>
          : <span>{m.name} · {rs(m.price)}</span>}
          <label><input type="checkbox" checked={m.available} onChange={e => set({ available: e.target.checked })} /> Available / Stock</label>
          <button className="btn small" onClick={() => save(m)}>Save</button>
          {manage && <button className="btn small ghost" onClick={() => del(m)}>Delete</button>}</div> })}
    </div>)}</Guard>
}

export function AdminDeals() {
  const [deals, setDeals] = useState<Deal[]>([]); const [promos, setPromos] = useState<Promo[]>([]); const [msg, setMsg] = useState('')
  const load = () => { supabase?.from('deals').select('*').order('sort_order').then(({ data }) => data && setDeals(data as Deal[])); supabase?.from('promo_codes').select('*').order('code').then(({ data }) => data && setPromos(data as Promo[])) }
  useEffect(() => { load() }, [])
  const dealSave = async (d: Deal) => { const { error } = await supabase!.from('deals').update({ name: d.name, description: d.description, price: d.price, image: d.image, active: d.active }).eq('id', d.id); setMsg(error ? error.message : d.name + ' save ✓'); audit(team?.email || '', 'Deal update', d.name) }
  const dealAdd = async (e: any) => { e.preventDefault(); const f = new FormData(e.currentTarget); const { error } = await supabase!.from('deals').insert({ name: f.get('name'), description: f.get('description'), price: Number(f.get('price')), image: f.get('image') }); setMsg(error ? error.message : 'Deal add ho gayi ✓'); if (!error) { load(); e.currentTarget.reset() } }
  const promoAdd = async (e: any) => { e.preventDefault(); const f = new FormData(e.currentTarget)
    const { error } = await supabase!.from('promo_codes').insert({ code: String(f.get('code')).toUpperCase(), discount_percent: Number(f.get('percent')), min_order: Number(f.get('min') || 0), usage_limit: f.get('limit') ? Number(f.get('limit')) : null, expires_at: f.get('expires') || null })
    setMsg(error ? error.message : 'Promo code ban gaya ✓'); if (!error) { audit(team?.email || '', 'Promo add', String(f.get('code'))); load(); e.currentTarget.reset() } }
  const promoPatch = async (p: Promo, fields: Partial<Promo>) => { const { error } = await supabase!.from('promo_codes').update(fields).eq('id', p.id); setMsg(error ? error.message : p.code + ' update ✓'); load() }
  return <Guard roles={['Owner', 'Manager']}><Head label="Deals & Promos" title="Deals aur Promo Codes" />{msg && <p className="ok">{msg}</p>}
    <h3>Deals</h3>
    <form className="form feature" onSubmit={dealAdd}><input name="name" required placeholder="Deal name" /><input name="description" placeholder="Deal mein kya hai" />
      <div className="row wrap"><input name="price" type="number" required placeholder="Price (Rs.)" /><input name="image" placeholder="Photo URL" /></div><button className="btn">Add Deal</button></form>
    {deals.map((d, i) => { const set = (patch: Partial<Deal>) => setDeals(ds => ds.map((x, j) => j === i ? { ...x, ...patch } : x))
      return <div className="line" key={d.id}>{d.image && <img className="thumb" src={d.image} alt={d.name} />}<input value={d.name} onChange={e => set({ name: e.target.value })} />
        <input value={d.description} onChange={e => set({ description: e.target.value })} /><input type="number" value={d.price} onChange={e => set({ price: Number(e.target.value) })} />
        <label><input type="checkbox" checked={d.active} onChange={e => set({ active: e.target.checked })} /> Active</label>
        <button className="btn small" onClick={() => dealSave(d)}>Save</button>
        <button className="btn small ghost" onClick={async () => { if (confirm(d.name + ' delete?')) { await supabase!.from('deals').delete().eq('id', d.id); load() } }}>Delete</button></div> })}
    <h3>Promo Codes</h3>
    <form className="form feature" onSubmit={promoAdd}><div className="row wrap"><input name="code" required placeholder="CODE (e.g. SHOLA20)" /><input name="percent" type="number" required placeholder="Discount %" />
      <input name="min" type="number" placeholder="Min order Rs." /><input name="limit" type="number" placeholder="Usage limit (optional)" /><input name="expires" type="date" /></div><button className="btn">Add Promo</button></form>
    {promos.map(p => <div className="line" key={p.id}><strong>{p.code}</strong><span>{p.discount_percent}% off · min {rs(p.min_order)} · used {p.used_count}{p.usage_limit ? '/' + p.usage_limit : ''}{p.expires_at ? ' · expires ' + p.expires_at : ''}</span>
      <label><input type="checkbox" checked={p.active} onChange={e => promoPatch(p, { active: e.target.checked })} /> Active</label>
      <button className="btn small ghost" onClick={async () => { if (confirm(p.code + ' delete?')) { await supabase!.from('promo_codes').delete().eq('id', p.id); load() } }}>Delete</button></div>)}
    {!promos.length && <p className="empty">Koi promo code nahi.</p>}</Guard>
}

export function AdminReports() {
  const [orders, setOrders] = useState<FullOrder[]>([]); const [range, setRange] = useState('daily'); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [pay, setPay] = useState('All')
  useEffect(() => { fetchOrders(1000).then(setOrders) }, [])
  const list = useMemo(() => {
    const now = new Date(); let start = new Date(0)
    if (range === 'daily') { start = new Date(now); start.setHours(0, 0, 0, 0) }
    if (range === 'weekly') { start = new Date(now); start.setDate(now.getDate() - 7) }
    if (range === 'monthly') { start = new Date(now); start.setDate(now.getDate() - 30) }
    return orders.filter(o => { const d = new Date(o.created_at)
      if (range === 'custom') { if (from && d < new Date(from)) return false; if (to && d > new Date(to + 'T23:59:59')) return false }
      else if (d < start) return false
      return pay === 'All' || o.payment === pay })
  }, [orders, range, from, to, pay])
  const sales = liveOrders(list).reduce((s, o) => s + o.total, 0)
  const byDay = useMemo(() => { const m = new Map<string, number>(); liveOrders(list).forEach(o => { const k = new Date(o.created_at).toLocaleDateString('en-PK'); m.set(k, (m.get(k) || 0) + o.total) }); return [...m.entries()] }, [list])
  const max = Math.max(1, ...byDay.map(([, v]) => v))
  const csv = () => {
    const rows = [['Order', 'Date', 'Customer', 'Phone', 'Items', 'Payment', 'Payment Status', 'Status', 'Total'], ...list.map(o => [o.id, o.created_at, o.customer, o.phone, o.items, o.payment, o.payment_status || 'Pending', o.status, String(o.total)])]
    const text = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = 'shola-sales-report.csv'; a.click()
  }
  return <Guard roles={['Owner', 'Manager']}><Head label="Sales Report" title="Sales Report" />
    <div className="row wrap"><select value={range} onChange={e => setRange(e.target.value)}><option value="daily">Aaj (Daily)</option><option value="weekly">Last 7 din (Weekly)</option><option value="monthly">Last 30 din (Monthly)</option><option value="custom">Custom dates</option><option value="all">Sab time</option></select>
      {range === 'custom' && <><input type="date" value={from} onChange={e => setFrom(e.target.value)} /><input type="date" value={to} onChange={e => setTo(e.target.value)} /></>}
      <select value={pay} onChange={e => setPay(e.target.value)}><option>All</option>{['Cash on Delivery', 'JazzCash', 'Easypaisa', 'Debit/Credit Card'].map(p => <option key={p}>{p}</option>)}</select>
      <button className="btn small" onClick={csv}>CSV Download</button></div>
    <div className="grid3"><div className="feature"><h3>{list.length}</h3><p>Orders</p></div><div className="feature"><h3>{rs(sales)}</h3><p>Sales</p></div>
      <div className="feature"><h3>{list.length ? rs(Math.round(sales / Math.max(1, liveOrders(list).length))) : rs(0)}</h3><p>Average order</p></div></div>
    <h3>Din ke hisab se sales</h3>
    {byDay.length ? <div className="chart">{byDay.slice(-14).map(([d, v]) => <div className="barwrap" key={d}><div className="bar" style={{ height: `${Math.max(4, (v / max) * 140)}px` }} title={rs(v)} /><span>{d}</span><small>{rs(v)}</small></div>)}</div> : <p className="empty">Is period mein sales nahi.</p>}
    {list.map(o => <div className="line" key={o.id}><span>{o.id} · {o.customer} · {fmtDate(o.created_at)}</span><span>{o.payment} · {o.status}</span><strong>{rs(o.total)}</strong></div>)}</Guard>
}

export function AdminCustomers() {
  const [orders, setOrders] = useState<FullOrder[]>([]); const [q, setQ] = useState(''); const [open, setOpen] = useState('')
  useEffect(() => { fetchOrders(1000).then(setOrders) }, [])
  const customers = useMemo(() => {
    const m = new Map<string, { name: string; phone: string; email: string; orders: FullOrder[]; spent: number }>()
    orders.forEach(o => { const c = m.get(o.phone) || { name: o.customer, phone: o.phone, email: o.email || '', orders: [], spent: 0 }; c.orders.push(o); if (o.status !== 'Cancelled') c.spent += o.total; m.set(o.phone, c) })
    return [...m.values()].sort((a, b) => b.spent - a.spent).filter(c => (c.name + c.phone + c.email).toLowerCase().includes(q.toLowerCase()))
  }, [orders, q])
  return <Guard roles={['Owner', 'Manager']}><Head label="Customers" title="Customers" />
    <input placeholder="Search name / phone / email" value={q} onChange={e => setQ(e.target.value)} />
    {customers.map(c => <div className="feature" key={c.phone}><div className="row between"><strong>{c.name}</strong><strong>{rs(c.spent)} total</strong></div>
      <p>{c.phone}{c.email ? ' · ' + c.email : ''} · {c.orders.length} orders</p>
      <button className="btn small ghost" onClick={() => setOpen(open === c.phone ? '' : c.phone)}>{open === c.phone ? 'History Band' : 'Order History'}</button>
      {open === c.phone && c.orders.map(o => <div className="line" key={o.id}><span>{o.id} · {o.items}</span><span>{o.status} · {fmtDate(o.created_at)}</span><strong>{rs(o.total)}</strong></div>)}</div>)}
    {!customers.length && <p className="empty">Abhi koi customer nahi.</p>}</Guard>
}

export function AdminReviews() {
  const [reviews, setReviews] = useState<Review[]>([]); const [filter, setFilter] = useState('All'); const [msg, setMsg] = useState('')
  const load = () => supabase?.from('reviews').select('*').order('created_at', { ascending: false }).then(({ data }) => data && setReviews(data as Review[]))
  useEffect(() => { load() }, [])
  const patch = async (r: Review, fields: Partial<Review>) => { const { error } = await supabase!.from('reviews').update(fields).eq('id', r.id); setMsg(error ? error.message : 'Review update ✓'); audit(team?.email || '', 'Review update', r.customer_name + ' ' + JSON.stringify(fields)); load() }
  const list = reviews.filter(r => filter === 'All' || r.status === filter)
  const approved = reviews.filter(r => r.status === 'Approved')
  return <Guard roles={['Owner', 'Manager']}><Head label="Reviews" title="Customer Reviews" />{msg && <p className="ok">{msg}</p>}
    <div className="grid3"><div className="feature"><h3>{approved.length ? (approved.reduce((s, r) => s + r.rating, 0) / approved.length).toFixed(1) + ' ★' : '—'}</h3><p>Average rating</p></div>
      <div className="feature"><h3>{reviews.filter(r => r.status === 'Pending').length}</h3><p>Pending approval</p></div><div className="feature"><h3>{approved.length}</h3><p>Published</p></div></div>
    <div className="row wrap">{['All', 'Pending', 'Approved', 'Hidden'].map(f => <button key={f} className={'tab' + (filter === f ? ' active' : '')} onClick={() => setFilter(f)}>{f}</button>)}</div>
    {list.map(r => <div className="feature" key={r.id}><p className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
      <strong>{r.headline || 'Review'} — {r.customer_name}</strong><p>{r.body}</p>
      <p className="note">{r.status}{r.order_number ? ' · Order ' + r.order_number : ''} · {fmtDate(r.created_at)}</p>
      {r.reply && <p><b>Shop reply:</b> {r.reply}</p>}
      <div className="row wrap"><input placeholder="Reply likho..." id={`reply-${r.id}`} defaultValue={r.reply} />
        <button className="btn small" onClick={() => patch(r, { reply: (document.getElementById(`reply-${r.id}`) as HTMLInputElement).value })}>Reply Save</button>
        {r.status !== 'Approved' && <button className="btn small" onClick={() => patch(r, { status: 'Approved' })}>Approve</button>}
        {r.status !== 'Hidden' && <button className="btn small ghost" onClick={() => patch(r, { status: 'Hidden' })}>Hide</button>}
        <button className="btn small ghost" onClick={async () => { if (confirm('Review delete?')) { await supabase!.from('reviews').delete().eq('id', r.id); load() } }}>Delete</button></div></div>)}
    {!list.length && <p className="empty">Is filter mein reviews nahi.</p>}</Guard>
}

const CONTENT_TYPES: [string, string][] = [['hero', 'Hero Slides'], ['ticker', 'Ticker'], ['chef', 'Chefs'], ['gallery', 'Gallery'], ['blog', 'Blog']]
export function AdminContent() {
  const [items, setItems] = useState<ContentItem[]>([]); const [type, setType] = useState('hero'); const [msg, setMsg] = useState('')
  const load = () => supabase?.from('content_items').select('*').order('sort_order').then(({ data }) => data && setItems(data as ContentItem[]))
  useEffect(() => { load() }, [])
  const save = async (c: ContentItem) => { const { error } = await supabase!.from('content_items').update({ title: c.title, subtitle: c.subtitle, body: c.body, image: c.image, active: c.active, sort_order: c.sort_order }).eq('id', c.id); setMsg(error ? error.message : c.title + ' save ✓'); audit(team?.email || '', 'Content update', c.type + ': ' + c.title) }
  const add = async (e: any) => { e.preventDefault(); const f = new FormData(e.currentTarget)
    const { error } = await supabase!.from('content_items').insert({ type, title: f.get('title'), subtitle: f.get('subtitle'), body: f.get('body'), image: f.get('image'), sort_order: items.filter(i => i.type === type).length + 1 })
    setMsg(error ? error.message : 'Content add ho gaya ✓'); if (!error) { load(); e.currentTarget.reset() } }
  return <Guard roles={['Owner', 'Manager', 'Content Editor']}><Head label="Content" title="Website Content" />{msg && <p className="ok">{msg}</p>}
    <div className="row wrap">{CONTENT_TYPES.map(([t, label]) => <button key={t} className={'tab' + (type === t ? ' active' : '')} onClick={() => setType(t)}>{label}</button>)}</div>
    <form className="form feature" onSubmit={add}><h3>Naya {type} add karo</h3><input name="title" required placeholder="Title" /><input name="subtitle" placeholder="Subtitle / role" />
      <textarea name="body" placeholder="Text / description" rows={3} /><input name="image" placeholder="Photo URL (https://...)" /><button className="btn">Add</button></form>
    {items.filter(c => c.type === type).map(c => { const i = items.indexOf(c); const set = (patch: Partial<ContentItem>) => setItems(cs => cs.map((x, j) => j === i ? { ...x, ...patch } : x))
      return <div className="feature" key={c.id}>{c.image && <img className="thumb big" src={c.image} alt={c.title} />}
        <div className="form"><input value={c.title} onChange={e => set({ title: e.target.value })} /><input value={c.subtitle} placeholder="Subtitle" onChange={e => set({ subtitle: e.target.value })} />
        <textarea value={c.body} rows={2} placeholder="Text" onChange={e => set({ body: e.target.value })} /><input value={c.image} placeholder="Photo URL" onChange={e => set({ image: e.target.value })} />
        <div className="row wrap"><label>Order <input type="number" value={c.sort_order} onChange={e => set({ sort_order: Number(e.target.value) })} /></label>
        <label><input type="checkbox" checked={c.active} onChange={e => set({ active: e.target.checked })} /> Website par show karo</label>
        <button className="btn small" onClick={() => save(c)}>Save</button>
        <button className="btn small ghost" onClick={async () => { if (confirm(c.title + ' delete?')) { await supabase!.from('content_items').delete().eq('id', c.id); load() } }}>Delete</button></div></div></div> })}
    {!items.filter(c => c.type === type).length && <p className="empty">Is type mein content nahi. Upar se add karo.</p>}</Guard>
}

export function AdminSettings() {
  const [s, setS] = useState<any>(null); const [msg, setMsg] = useState('')
  useEffect(() => { supabase?.from('shop_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => setS(data || {})) }, [])
  if (!s) return <p>Loading settings...</p>
  const areas: { name: string; charge: number }[] = s.delivery_areas || []
  const payments: Record<string, boolean> = s.payments || { cod: true }
  const save = async (e: any) => { e.preventDefault(); const f = new FormData(e.currentTarget)
    const payload = { id: 1, shop_name: f.get('shop_name'), phone: f.get('phone'), address: f.get('address'), opening_hours: f.get('opening_hours'), open_time: f.get('open_time'), close_time: f.get('close_time'), free_delivery_over: Number(f.get('free_delivery_over') || 2500),
      delivery_areas: areas, payments, social: { instagram: f.get('instagram'), facebook: f.get('facebook'), whatsapp: f.get('whatsapp') } }
    const { error } = await supabase!.from('shop_settings').upsert(payload); setMsg(error ? error.message : 'Settings save ho gayin ✓'); if (!error) audit(team?.email || '', 'Settings update', '') }
  return <Guard roles={['Owner']}><Head label="Settings" title="Shop Settings (Owner Only)" />{msg && <p className="ok">{msg}</p>}
    <form className="form" onSubmit={save}>
      <label>Shop name<input name="shop_name" defaultValue={s.shop_name || 'Shola Pizza'} /></label>
      <label>Phone<input name="phone" defaultValue={s.phone || ''} /></label>
      <label>Address<input name="address" defaultValue={s.address || ''} /></label>
      <label>Opening hours (show karne ke liye)<input name="opening_hours" defaultValue={s.opening_hours || ''} /></label>
      <div className="row wrap"><label>Open time<input name="open_time" type="time" defaultValue={s.open_time || '12:00'} /></label>
        <label>Close time<input name="close_time" type="time" defaultValue={s.close_time || '02:00'} /></label>
        <label>Free delivery over (Rs.)<input name="free_delivery_over" type="number" defaultValue={s.free_delivery_over ?? 2500} /></label></div>
      <h3>Delivery Areas & Charges</h3>
      {areas.map((a, i) => <div className="line" key={i}><input value={a.name} onChange={e => setS({ ...s, delivery_areas: areas.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} />
        <input type="number" value={a.charge} onChange={e => setS({ ...s, delivery_areas: areas.map((x, j) => j === i ? { ...x, charge: Number(e.target.value) } : x) })} />
        <button type="button" className="btn small ghost" onClick={() => setS({ ...s, delivery_areas: areas.filter((_, j) => j !== i) })}>Remove</button></div>)}
      <button type="button" className="btn small" onClick={() => setS({ ...s, delivery_areas: [...areas, { name: '', charge: 150 }] })}>+ Area Add Karo</button>
      <h3>Payment Methods</h3>
      {[['cod', 'Cash on Delivery'], ['jazzcash', 'JazzCash'], ['easypaisa', 'Easypaisa'], ['card', 'Debit/Credit Card']].map(([k, label]) =>
        <label key={k}><input type="checkbox" checked={!!payments[k]} onChange={e => setS({ ...s, payments: { ...payments, [k]: e.target.checked } })} /> {label}</label>)}
      <p className="note">JazzCash/Easypaisa/Card ON karne se sirf option show hoga — asal online payment ke liye gateway keys server par lagani hongi, keys kabhi chat/WhatsApp mein mat bhejna. Gateway connect hue baghair koi order "Paid" mark nahi hoga.</p>
      <h3>Social Links</h3>
      <input name="instagram" placeholder="Instagram URL" defaultValue={s.social?.instagram || ''} />
      <input name="facebook" placeholder="Facebook URL" defaultValue={s.social?.facebook || ''} />
      <input name="whatsapp" placeholder="WhatsApp number/link" defaultValue={s.social?.whatsapp || ''} />
      <button className="btn big">Save Settings</button></form>
    <div className="feature"><h3>Security</h3><p>Owner sab control karta hai. Har team member ka apna password + two-step verification lazmi hai. Password kabhi share mat karo. Team manage karne ke liye Team page dekho.</p></div></Guard>
}

export function AdminTeam() {
  const [members, setMembers] = useState<Team[]>([]); const [msg, setMsg] = useState('')
  const load = () => supabase?.from('team_members').select('*').order('created_at').then(({ data }) => data && setMembers(data as Team[]))
  useEffect(() => { load() }, [])
  const patch = async (m: Team, fields: Partial<Team>) => {
    if (m.user_id === team?.user_id && (fields.active === false || (fields.role && fields.role !== 'Owner'))) { setMsg('Owner khud ko suspend/demote nahi kar sakta.'); return }
    const { error } = await supabase!.from('team_members').update(fields).eq('user_id', m.user_id); setMsg(error ? error.message : m.email + ' update ✓'); audit(team?.email || '', 'Team update', m.email + ' ' + JSON.stringify(fields)); load() }
  const remove = async (m: Team) => { if (m.role === 'Owner') { setMsg('Owner ko remove nahi kar sakte.'); return } if (!confirm(m.email + ' ka access khatam kar dun?')) return
    const { error } = await supabase!.from('team_members').delete().eq('user_id', m.user_id); setMsg(error ? error.message : m.email + ' remove ho gaya'); audit(team?.email || '', 'Team remove', m.email); load() }
  return <Guard roles={['Owner']}><Head label="Team" title="Team Management (Owner Only)" />{msg && <p className="ok">{msg}</p>}
    <div className="feature"><h3>Naya member invite karna</h3><ol>
      <li>Supabase Dashboard → <b>Authentication → Users → Add user</b>: member ki email + strong password (12+ characters), <b>Auto Confirm ON</b>. Password member ko private tareeqe se do, chat group mein nahi.</li>
      <li>Phir Supabase <b>SQL Editor</b> mein ye query member ki email aur role se chalao:</li></ol>
      <pre className="codeblock">{`insert into public.team_members (user_id, email, role, active)
select id, email, 'Manager', true from auth.users where email = 'member@email.com'
on conflict (user_id) do update set role = 'Manager', active = true;`}</pre>
      <p className="note">Role ki jagah Manager / Order Staff / Content Editor likh sakte ho. Member pehle login par authenticator QR scan karke two-step lazmi setup karega.</p></div>
    {members.map(m => <div className="line" key={m.user_id}><span><b>{m.email}</b>{m.user_id === team?.user_id ? ' (tum)' : ''}</span>
      <select value={m.role} disabled={m.role === 'Owner'} onChange={e => patch(m, { role: e.target.value })}>{['Owner', 'Manager', 'Order Staff', 'Content Editor'].map(r => <option key={r}>{r}</option>)}</select>
      <label><input type="checkbox" checked={m.active !== false} disabled={m.role === 'Owner'} onChange={e => patch(m, { active: e.target.checked })} /> Active</label>
      {m.role !== 'Owner' && <button className="btn small ghost" onClick={() => remove(m)}>Remove</button>}</div>)}
    {!members.length && <p className="empty">Team members load nahi hue.</p>}</Guard>
}

export function AdminActivity() {
  const [rows, setRows] = useState<any[]>([]); const [q, setQ] = useState('')
  useEffect(() => { supabase?.from('audit_log').select('*').order('created_at', { ascending: false }).limit(200).then(({ data }) => data && setRows(data)) }, [])
  const list = rows.filter(r => (r.actor + r.action + r.detail).toLowerCase().includes(q.toLowerCase()))
  return <Guard roles={['Owner']}><Head label="Activity Log" title="Activity Log (Owner Only)" />
    <input placeholder="Search actor / action..." value={q} onChange={e => setQ(e.target.value)} />
    {list.map(r => <div className="line" key={r.id}><span><b>{r.action}</b> — {r.detail}</span><span>{r.actor}</span><span>{fmtDate(r.created_at)}</span></div>)}
    {!list.length && <p className="empty">Abhi activity record nahi.</p>}</Guard>
}
export { supabaseConfigured }
