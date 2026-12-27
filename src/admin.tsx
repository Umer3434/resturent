import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { SAMPLE_MENU, loadOrders, rs, supabase, supabaseConfigured, type MenuItem, type Order } from './lib'

type Team = { email: string; role: string }
let team: Team | null = null

export function AdminLayout() {
  const [state, setState] = useState<'loading'|'setup'|'login'|'mfa-enroll'|'mfa-verify'|'denied'|'ok'>('loading')
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [code, setCode] = useState('')
  const [err, setErr] = useState(''); const [qr, setQr] = useState(''); const [factorId, setFactorId] = useState('')
  const nav = useNavigate()

  const check = async () => {
    if (!supabase) { setState('setup'); return }
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setState('login'); return }
    const { data: member } = await supabase.from('team_members').select('email,role').eq('user_id', session.user.id).eq('active', true).maybeSingle()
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
    <aside className="sidebar"><div className="logo">🔥 SHOLA<em>ADMIN</em></div><p className="note">{team?.email}<br/>{team?.role}</p>
      {[['Dashboard','/admin'],['Orders','/admin/orders'],['Menu','/admin/menu'],['Settings','/admin/settings']].map(([t,p]) => <NavLink key={p} to={p} end={p==='/admin'}>{t}</NavLink>)}
      <Link to="/customer">Customer Panel Dekho</Link>
      <button className="btn ghost" onClick={async () => { await supabase?.auth.signOut(); nav('/admin'); location.reload() }}>Sign Out</button></aside>
    <main className="adminmain"><Outlet /></main></div>
}

async function fetchOrders(): Promise<Order[]> {
  if (supabase) { const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(100)
    if (data) return data.map((d: any) => ({ id: d.order_number, customer: d.customer_name, phone: d.phone, address: d.address, total: d.total, status: d.status, payment: d.payment_method, created_at: d.created_at, items: d.items })) }
  return loadOrders()
}
export function Dashboard() {
  const [orders, setOrders] = useState<Order[]>([])
  useEffect(() => { fetchOrders().then(setOrders) }, [])
  const today = orders.filter(o => new Date(o.created_at).toDateString() === new Date().toDateString())
  return <><p className="label">Dashboard</p><h2>Assalam-o-Alaikum, <span>Owner</span></h2>
    <div className="grid3"><div className="feature"><h3>{today.length}</h3><p>Aaj ke orders</p></div><div className="feature"><h3>{rs(today.reduce((s,o) => s+o.total,0))}</h3><p>Aaj ki sales</p></div><div className="feature"><h3>{orders.filter(o => o.status==='Received').length}</h3><p>Pending orders</p></div></div>
    <h3>Recent Orders</h3>{orders.slice(0,5).map(o => <div className="line" key={o.id}><span>{o.id} · {o.customer}</span><span>{o.status}</span><strong>{rs(o.total)}</strong></div>)}{!orders.length && <p className="empty">Abhi koi order nahi.</p>}</>
}
export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]); const [q, setQ] = useState('')
  const load = () => fetchOrders().then(setOrders); useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t) }, [])
  const setStatus = async (o: Order, status: string) => { if (supabase) await supabase.from('orders').update({ status }).eq('order_number', o.id); setOrders(os => os.map(x => x.id===o.id ? { ...x, status } : x)) }
  const list = orders.filter(o => (o.id+o.customer+o.phone).toLowerCase().includes(q.toLowerCase()))
  return <><p className="label">Orders</p><h2>Live <span>Orders</span></h2><input placeholder="Search order / name / phone" value={q} onChange={e => setQ(e.target.value)} />
    {list.map(o => <div className="feature" key={o.id}><div className="row between"><strong>{o.id} · {o.customer}</strong><strong>{rs(o.total)}</strong></div><p>{o.items}</p><p>{o.phone} · {o.address} · {o.payment}</p>
      <select value={o.status} onChange={e => setStatus(o, e.target.value)}>{['Received','Confirmed','Preparing','Out for Delivery','Delivered','Cancelled'].map(s => <option key={s}>{s}</option>)}</select></div>)}
    {!list.length && <p className="empty">Koi order nahi mila.</p>}</>
}
export function AdminMenu() {
  const [menu, setMenu] = useState<MenuItem[]>(SAMPLE_MENU); const [msg, setMsg] = useState('')
  useEffect(() => { supabase?.from('menu_items').select('*').order('name').then(({ data }) => { if (data?.length) setMenu(data as MenuItem[]) }) }, [])
  const save = async (item: MenuItem) => { if (supabase) { const { error } = await supabase.from('menu_items').update({ price: item.price, available: item.available }).eq('id', item.id); setMsg(error ? error.message : item.name + ' save ho gaya ✓') } }
  return <><p className="label">Menu</p><h2>Prices & <span>Availability</span></h2>{msg && <p className="ok">{msg}</p>}
    {menu.map((m,i) => <div className="line" key={m.id}><span>{m.name}</span><input type="number" value={m.price} onChange={e => setMenu(ms => ms.map((x,j) => j===i ? { ...x, price: Number(e.target.value) } : x))} />
      <label><input type="checkbox" checked={m.available} onChange={e => setMenu(ms => ms.map((x,j) => j===i ? { ...x, available: e.target.checked } : x))} /> Available</label>
      <button className="btn small" onClick={() => save(m)}>Save</button></div>)}</>
}
export function AdminSettings() {
  const [msg, setMsg] = useState('')
  return <><p className="label">Settings</p><h2>Shop <span>Settings</span></h2>
    <form className="form" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget); const payload = { shop_name: f.get('shop_name'), phone: f.get('phone'), address: f.get('address'), opening_hours: f.get('hours') }
      if (supabase) { const { error } = await supabase.from('shop_settings').upsert({ id: 1, ...payload }); setMsg(error ? error.message : 'Settings save ho gayin ✓') } }}>
      <input name="shop_name" defaultValue="Shola Pizza" /><input name="phone" defaultValue="0300-0000000" /><input name="address" defaultValue="Shop 12, Main Boulevard, Gulshan-e-Iqbal, Karachi" /><input name="hours" defaultValue="12 PM – 2 AM" />
      <button className="btn">Save Settings</button>{msg && <p className="ok">{msg}</p>}</form>
    <div className="feature"><h3>Security</h3><p>Owner: sab control. Team roles Supabase <code>team_members</code> table se manage hote hain (Owner / Manager / Order Staff / Content Editor). Har admin ko two-step verification lazmi hai. Password kabhi share mat karo.</p></div></>
}
export { supabaseConfigured }
