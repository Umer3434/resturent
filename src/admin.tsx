import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom'
import { ORDER_STATUSES, cleanEmailName, optimizeImage, profileName, SAMPLE_MENU, audit, fmtDate, loadOrders, notify, rs, supabase, supabaseConfigured, type ContentItem, type Deal, type MenuItem, type Order, type Promo, type Review } from './lib'

type Team = { user_id: string; email: string; role: string; active?: boolean; name?: string; must_set_password?: boolean }
type TeamInvite = { id: string; email: string; name?: string; role: string; status: string; expires_at?: string; created_at?: string }
let team: Team | null = null
export const myRole = () => team?.role || ''
const PAGES: [string, string, string[], string][] = [
  ['Dashboard', '/admin', ['Owner', 'Manager'], '▦'],
  ['Orders', '/admin/orders', ['Owner', 'Manager', 'Order Staff'], '🧾'],
  ['Notifications', '/admin/notifications', ['Owner', 'Manager', 'Order Staff'], '🔔'],
  ['Menu', '/admin/menu', ['Owner', 'Manager'], '🍕'],
  ['Stock', '/admin/stock', ['Order Staff'], '📦'],
  ['Deals & Promos', '/admin/deals', ['Owner', 'Manager'], '🏷'],
  ['Sales Report', '/admin/reports', ['Owner', 'Manager'], '📊'],
  ['Customers', '/admin/customers', ['Owner', 'Manager'], '👥'],
  ['Reviews', '/admin/reviews', ['Owner', 'Manager'], '★'],
  ['Content', '/admin/content', ['Owner', 'Manager', 'Content Editor'], '📝'],
  ['Settings', '/admin/settings', ['Owner'], '⚙'],
  ['Team & Roles', '/admin/team', ['Owner'], '👤'],
  ['Activity Log', '/admin/activity', ['Owner'], '🕘'],
  ['My Activity', '/admin/my-activity', ['Order Staff', 'Content Editor'], '🕘'],
  ['My Security', '/admin/security', ['Owner', 'Manager', 'Order Staff', 'Content Editor'], '🛡'],
]
const can = (roles: string[]) => roles.includes(myRole())
function Guard({ roles, children }: { roles: string[]; children: ReactNode }) {
  if (!can(roles)) return <><p className="label">Access Denied</p><h2>Not for <span>your role</span></h2><p>Your role: <b>{myRole()}</b>. Contact the Owner if you need access.</p></>
  return <>{children}</>
}
const Head = ({ label, title }: { label: string; title: string }) => <><p className="label">{label}</p><h2>{title}</h2></>

// Naam: team profile name -> Google/profile name -> email se saaf naam. Poori email kabhi header mein nahi.
let authName = ''
export const teamName = () => team?.name?.trim() || authName || cleanEmailName(team?.email || '')
const firstName = () => teamName().split(' ')[0] || 'Team'
let lastLogin = ''
function AdminHeader({ right }: { right?: ReactNode }) {
  return <header className="a-header"><div className="a-headerin">
    <div className="a-brand"><span className="a-flame">🔥</span><div><div className="a-brandname">SHOLA PIZZA <em>ADMIN</em></div><div className="a-brandsub">Team login · roles · security</div></div></div>
    <div className="a-headright">{right}</div>
  </div></header>
}
function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return <div className="a-auth"><AdminHeader /><main className="a-authmain">
    <p className="a-eyebrow">SHOLA PIZZA · TEAM ONLY</p><h1 className="a-h1">{title}</h1>
    <div className="a-card a-authcard">{children}</div>
    <p className="a-shield">🛡 No shared or default admin password exists. Every team member signs in with their own email, password and authenticator two-step code.</p>
  </main></div>
}


export function AdminInviteAccept() {
  const [params] = useSearchParams(); const token = params.get('token') || ''
  const [info, setInfo] = useState<{ invite_name?: string; invite_email: string; invite_role: string; invite_expires_at?: string } | null>(null)
  const [state, setState] = useState<'loading'|'ready'|'invalid'|'done'>('loading')
  const [mode, setMode] = useState<'create'|'login'>('create')
  const [password, setPassword] = useState(''); const [password2, setPassword2] = useState('')
  const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  useEffect(() => { (async () => {
    if (!supabase || !token) { setState('invalid'); return }
    const { data, error } = await supabase.rpc('get_team_invite', { p_token: token })
    const row = Array.isArray(data) ? data[0] : data
    if (error || !row) { setState('invalid'); return }
    setInfo(row); setState('ready')
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user?.email?.toLowerCase() === String(row.invite_email).toLowerCase()) {
      const { data: role, error: claimError } = await supabase.rpc('claim_team_invite_token', { p_token: token })
      if (!claimError) { setState('done'); setMsg(`Invite accept ho gaya ✓ Role: ${role}. Ab authenticator setup ke liye admin panel khul raha hai...`); setTimeout(() => { location.href = '/admin' }, 900) }
    }
  })() }, [token])
  const claim = async () => {
    const { data, error } = await supabase!.rpc('claim_team_invite_token', { p_token: token })
    if (error) throw new Error(error.message)
    setState('done'); setMsg(`Invite accept ho gaya ✓ Role: ${data}. Ab authenticator setup ke liye admin panel khul raha hai...`)
    setTimeout(() => { location.href = '/admin' }, 900)
  }
  const submit = async (e: any) => { e.preventDefault(); if (!info || !supabase) return
    setErr(''); setMsg(''); setBusy(true)
    try {
      if (mode === 'create') {
        if (password.length < 12) throw new Error('Password kam se kam 12 characters ka rakhein.')
        if (password !== password2) throw new Error('Dono password ek jaise nahi hain.')
        const { data, error } = await supabase.auth.signUp({ email: info.invite_email, password,
          options: { emailRedirectTo: location.href, data: { full_name: info.invite_name || '' } } })
        if (error) throw new Error(error.message)
        if (!data.session) {
          // Email confirmation on ho to account ban gaya hai; confirm karke yehi link dobara kholna hai.
          setMsg('Account ban gaya hai. Apni email confirm karein, phir yehi invite link dobara khol kar "Pehle se account hai" se login karein.')
          return
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: info.invite_email, password })
        if (error) throw new Error('Email ya password galat hai. Agar account nahi bana to pehle wala option chunein.')
      }
      await claim()
    } catch (ex: any) { setErr(ex?.message || 'Invite accept nahi hua.') } finally { setBusy(false) }
  }
  if (state === 'loading') return <AuthShell title="Team Invite"><p>Invite link check ho raha hai...</p></AuthShell>
  if (state === 'invalid') return <AuthShell title="Team Invite"><p className="err">Ye invite link galat hai, expire ho gaya hai, ya pehle use ho chuka hai. Owner se naya invite link mangwayein.</p><Link className="btn big a-full" to="/admin">Admin Login</Link></AuthShell>
  return <AuthShell title="Team Invite Accept Karein">
    <p>Assalam-o-Alaikum{info?.invite_name ? ', ' + info.invite_name : ''}. Aapko Shola Pizza team mein <b>{info?.invite_role}</b> role ka invite mila hai.</p>
    <p className="note">Email: <b>{info?.invite_email}</b>{info?.invite_expires_at ? ' · Valid till ' + fmtDate(info.invite_expires_at) : ''}</p>
    {state === 'done' ? <p className="ok">{msg}</p> : <form className="form" onSubmit={submit}>
      <div className="row wrap">
        <button type="button" className={'btn small' + (mode === 'create' ? '' : ' ghost')} onClick={() => setMode('create')}>Naya account + password set karein</button>
        <button type="button" className={'btn small' + (mode === 'login' ? '' : ' ghost')} onClick={() => setMode('login')}>Pehle se account hai</button>
      </div>
      <label>Email<input type="email" value={info?.invite_email || ''} readOnly /></label>
      <label>{mode === 'create' ? 'Apna password set karein' : 'Apna password'}<input type="password" required autoComplete={mode === 'create' ? 'new-password' : 'current-password'} placeholder="12+ characters" value={password} onChange={e => setPassword(e.target.value)} /></label>
      {mode === 'create' && <label>Password dobara likhein<input type="password" required autoComplete="new-password" placeholder="Wahi password dobara" value={password2} onChange={e => setPassword2(e.target.value)} /></label>}
      {err && <p className="err">{err}</p>}{msg && <p className="ok">{msg}</p>}
      <button className="btn big a-full" disabled={busy}>{busy ? 'Wait...' : 'Invite Accept Karein'}</button>
      <p className="note">Is ke baad authenticator app ka QR scan lazmi hoga. Password sirf aapko pata hoga, Owner ko bhi nahi.</p>
    </form>}
  </AuthShell>
}

export function AdminLayout() {
  const [state, setState] = useState<'loading' | 'setup' | 'login' | 'set-password' | 'mfa-enroll' | 'mfa-verify' | 'denied' | 'ok'>('loading')
  const [menuOpen, setMenuOpen] = useState(false); const [newPw, setNewPw] = useState(''); const [newPw2, setNewPw2] = useState('')
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [code, setCode] = useState('')
  const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [qr, setQr] = useState(''); const [factorId, setFactorId] = useState('')
  const [invite, setInvite] = useState(false); const [unread, setUnread] = useState(0)
  const nav = useNavigate()

  const check = async () => {
    if (!supabase) { setState('setup'); return }
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setState('login'); return }
    lastLogin = (session.user as any).last_sign_in_at || ''
    const { data: member } = await supabase.from('team_members').select('*').eq('user_id', session.user.id).eq('active', true).maybeSingle()
    if (!member) { setState('denied'); return }
    team = member as Team
    if (team.must_set_password) { setState('set-password'); return }
    authName = profileName(session.user)
    if (!authName) { const { data: fresh } = await supabase.auth.getUser(); if (fresh.user) authName = profileName(fresh.user) }
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    if (aal?.currentLevel === 'aal2') { setState('ok'); return }
    const { data: factors } = await supabase.auth.mfa.listFactors()
    const totp = factors?.totp?.find(f => f.status === 'verified')
    if (totp) { setFactorId(totp.id); setState('mfa-verify') } else setState('mfa-enroll')
  }
  useEffect(() => { check() }, [])
  useEffect(() => {
    if (state !== 'ok' || !supabase) return
    const load = async () => {
      const removals = await fetchFinalPaidRemovalMap()
      const { data } = await supabase!.from('notifications').select('id,order_number').eq('is_read', false).limit(1000)
      const now = Date.now()
      setUnread((data || []).filter((r: any) => !(removals[r.order_number] && removals[r.order_number] <= now)).length)
    }
    const clear = () => setUnread(0)
    load(); const t = setInterval(load, 5000)
    window.addEventListener('shola-notifications-read', clear)
    return () => { clearInterval(t); window.removeEventListener('shola-notifications-read', clear) }
  }, [state])

  const verifyCode = async (fid: string, c: string) => {
    const { data: ch, error: e1 } = await supabase!.auth.mfa.challenge({ factorId: fid }); if (e1) return e1.message
    const { error } = await supabase!.auth.mfa.verify({ factorId: fid, challengeId: ch.id, code: c }); return error ? 'Incorrect two-step code.' : ''
  }

  if (state === 'loading') return <div className="a-auth"><AdminHeader /><main className="a-authmain"><p>Loading admin...</p></main></div>
  if (state === 'setup') return <AuthShell title="Admin Setup"><p>The admin panel is in setup mode because the Supabase keys were not found. The customer panel runs with the sample menu.</p>
    <ol><li>Create a free Supabase project</li><li>Run <code>supabase/schema.sql</code> in the SQL Editor</li><li>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in Vercel</li><li>Redeploy, then Owner login appears here</li></ol>
    <p>Full guide: <b>PUBLISH-GUIDE.md</b></p></AuthShell>
  if (state === 'denied') return <AuthShell title="Access Denied"><p>This account is not a team member.</p>
    <button className="btn big a-full" onClick={async () => { await supabase?.auth.signOut(); location.reload() }}>Log Out</button></AuthShell>
  if (state === 'login') return <AuthShell title="Admin Login">
    <form className="form" onSubmit={async e => { e.preventDefault(); setErr(''); setMsg('')
      const { error } = await supabase!.auth.signInWithPassword({ email, password })
      if (error) { setErr('Email or password is incorrect.'); return }
      if (code.trim()) {
        const { data: factors } = await supabase!.auth.mfa.listFactors()
        const totp = factors?.totp?.find(f => f.status === 'verified')
        if (totp) { const m = await verifyCode(totp.id, code.trim()); if (m) { setErr(m); return } }
      }
      check() }}>
      <label>Admin email<input type="email" required placeholder="Admin email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Password<input type="password" required placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} /></label>
      <label>Two-step code<input inputMode="numeric" placeholder="6-digit authenticator code" value={code} onChange={e => setCode(e.target.value)} /></label>
      {err && <p className="err">{err}</p>}{msg && <p className="ok">{msg}</p>}
      <button className="btn big a-full">Log In Securely</button>
      <button type="button" className="btn ghost a-full" onClick={() => setInvite(!invite)}>Invite link / password reset?</button>
      {invite && <div className="a-invite"><p><b>Naye team member?</b> Owner aapko website se bana hua <b>invite link</b> bhejega. Wahi link kholein — wahan apna password khud set karenge, phir authenticator QR scan hoga. Owner ko aapka password nahi pata hoga.</p>
        <button type="button" className="btn small ghost" onClick={async () => { if (!email.trim()) { setErr('Pehle apni admin email likhein.'); return } const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + '/admin' }); setMsg(error ? error.message : 'Password reset email bhej diya hai. Check your inbox.') }}>Password Bhool Gaye?</button></div>}
      <p className="note">Forgot your password? Use the invite / reset option above, or ask the Owner.</p></form></AuthShell>
  if (state === 'set-password') return <AuthShell title="Apna Password Set Karein">
    <p>Invite accept ho gaya hai — aapka role: <b>{team?.role}</b>. Ab apna password khud set karein (kam se kam 12 characters). Ye password sirf aapko pata hoga, Owner ko bhi nahi.</p>
    <form className="form" onSubmit={async e => { e.preventDefault(); setErr('')
      if (newPw.length < 12) { setErr('Password kam se kam 12 characters ka rakhein.'); return }
      if (newPw !== newPw2) { setErr('Dono password ek jaise nahi hain.'); return }
      const { error } = await supabase!.auth.updateUser({ password: newPw })
      if (error) { setErr(error.message); return }
      await supabase!.rpc('complete_team_password_setup')
      if (team) team.must_set_password = false
      audit(team?.email || '', 'Team password set', team?.role || '')
      check() }}>
      <label>Naya password<input type="password" required autoComplete="new-password" placeholder="12+ characters" value={newPw} onChange={e => setNewPw(e.target.value)} /></label>
      <label>Password dobara likhein<input type="password" required autoComplete="new-password" placeholder="Wahi password dobara" value={newPw2} onChange={e => setNewPw2(e.target.value)} /></label>
      {err && <p className="err">{err}</p>}<button className="btn big a-full">Password Set Karein</button>
      <p className="note">Is ke baad authenticator app ka QR scan karna hoga — ye har team member ke liye lazmi hai.</p></form></AuthShell>
  if (state === 'mfa-enroll') return <AuthShell title="Set Up Authenticator">
    {!qr ? <><p>Two-step verification is mandatory for every team member.</p><button className="btn big a-full" onClick={async () => { const { data: old } = await supabase!.auth.mfa.listFactors(); for (const f of old?.all || []) if (f.status !== 'verified') await supabase!.auth.mfa.unenroll({ factorId: f.id }); const { data, error } = await supabase!.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Shola Pizza Admin' }); if (error) setErr(error.message); else { setQr(data.totp.qr_code); setFactorId(data.id) } }}>Start Setup</button></>
    : <><p>Scan this QR with Google Authenticator / Authy, then enter the 6-digit code:</p><img src={qr} alt="TOTP QR" className="qr" />
      <form className="form" onSubmit={async e => { e.preventDefault(); const m = await verifyCode(factorId, code.trim()); if (m) setErr(m); else check() }}>
      <label>Two-step code<input required inputMode="numeric" placeholder="6-digit code" value={code} onChange={e => setCode(e.target.value)} /></label>
      <button className="btn big a-full">Verify &amp; Activate</button></form></>}
    {err && <p className="err">{err}</p>}</AuthShell>
  if (state === 'mfa-verify') return <AuthShell title="Enter Two-Step Code">
    <form className="form" onSubmit={async e => { e.preventDefault(); const m = await verifyCode(factorId, code.trim()); if (m) setErr(m); else check() }}>
      <label>Two-step code<input required inputMode="numeric" placeholder="6-digit authenticator code" value={code} onChange={e => setCode(e.target.value)} /></label>
      {err && <p className="err">{err}</p>}<button className="btn big a-full">Verify</button></form></AuthShell>

  const pages = PAGES.filter(([, , roles]) => can(roles))
  const sideNav = <nav className="a-side" aria-label="Admin sections">
    <p className="a-sidehead">Admin Menu</p>
    {pages.map(([t, pth, , icon]) =>
      <NavLink key={pth} to={pth} end={pth === '/admin'} onClick={() => setMenuOpen(false)} className={({ isActive }) => 'a-sidelink' + (isActive ? ' active' : '')}>
        <span className="a-tabicon">{icon}</span><span>{t}</span>{t === 'Notifications' && unread > 0 ? <b className="a-count">{unread}</b> : null}</NavLink>)}
    <div className="a-sidefoot"><span className="a-avatar">{firstName().charAt(0)}</span><span><b>{teamName()}</b><br /><small className="a-dim">{team?.role}</small></span></div>
  </nav>
  return <div className="a-shell">
    <AdminHeader right={<><button type="button" className="btn ghost small a-burger" aria-label="Admin menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>☰ Menu</button>
      <span className="a-user"><span className="a-avatar">{firstName().charAt(0)}</span>{teamName()} · {team?.role}</span>
      <Link className="btn ghost small" to="/customer">View Shop</Link>
      <button className="btn small" onClick={async () => { await supabase?.auth.signOut(); nav('/admin'); location.reload() }}>Log Out</button></>} />
    <div className="a-layout">
      <aside className="a-sidebar">{sideNav}</aside>
      {menuOpen && <><button type="button" className="a-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} /><aside className="a-drawer">{sideNav}</aside></>}
      <main className="a-main">
        <div className="a-hello"><div>
          <p className="a-eyebrow">{(team?.role || '').toUpperCase()} · TWO-STEP ON</p>
          <h1 className="a-h1">Assalam-o-Alaikum, {firstName()}</h1>
          <p className="a-sub">{teamName()} · {team?.role}{lastLogin ? ' · Last login ' + fmtDate(lastLogin) : ''}</p>
        </div><span className="a-protected">🛡 Protected: Password + Authenticator</span></div>
        <Outlet />
      </main>
    </div></div>
}

type FullOrder = Order & { email?: string; order_type?: string; payment_status?: string; rider_name?: string; rider_phone?: string; subtotal?: number; discount?: number; delivery_charge?: number; updated_at?: string }
async function fetchOrdersResult(limit = 300): Promise<{ orders: FullOrder[]; error: string }> {
  if (supabase) {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(limit)
    if (error) return { orders: [], error: error.message }
    if (data) return { orders: data.map((d: any) => ({ id: d.order_number, customer: d.customer_name || '', phone: d.phone || '', address: d.address || '', total: Number(d.total) || 0, status: d.status || 'Received', payment: d.payment_method || '', created_at: d.created_at || '', items: String(d.items || ''), email: d.email, order_type: d.order_type, payment_status: d.payment_status, rider_name: d.rider_name, rider_phone: d.rider_phone, subtotal: Number(d.subtotal) || 0, discount: Number(d.discount) || 0, delivery_charge: Number(d.delivery_charge) || 0, updated_at: d.updated_at || '' })), error: '' }
  }
  return { orders: loadOrders(), error: '' }
}
async function fetchOrders(limit = 300): Promise<FullOrder[]> { return (await fetchOrdersResult(limit)).orders }
// Final (Delivered/Picked Up) + Paid order ki admin notification 1 minute baad auto hat jati hai.
// Timer orders.updated_at se banta hai — ye database mein save hota hai, is liye page reload
// ya dusre device par bhi notification sahi waqt par hati hui milti hai. Customer ki
// notification delete nahi hoti, sirf admin list/badge se hat ti hai.
const FINAL_ORDER_STATUSES = ['Delivered', 'Picked Up']
const isFinalPaid = (status?: string, paymentStatus?: string) => FINAL_ORDER_STATUSES.includes(status || '') && paymentStatus === 'Paid'
const finalPaidRemoveAt = (o: { status?: string; payment_status?: string; updated_at?: string; created_at?: string }) =>
  isFinalPaid(o.status, o.payment_status) ? Date.parse(o.updated_at || o.created_at || '') + 60000 : 0
async function fetchFinalPaidRemovalMap(): Promise<Record<string, number>> {
  if (!supabase) return {}
  const { data } = await supabase.from('orders').select('order_number,status,payment_status,updated_at,created_at')
    .in('status', FINAL_ORDER_STATUSES).eq('payment_status', 'Paid')
  const map: Record<string, number> = {}
  ;(data || []).forEach((o: any) => { const at = finalPaidRemoveAt(o); if (at) map[o.order_number] = at })
  return map
}
// Karachi (Asia/Karachi) calendar day — device timezone jo bhi ho, "aaj" Pakistan ka din hai.
const karachiDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
const isToday = (iso: string) => Boolean(iso) && karachiDay(new Date(iso)) === karachiDay(new Date())
const karachiDayLabel = (d: Date) => d.toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short' })
const liveOrders = (os: FullOrder[]) => os.filter(o => o.status !== 'Cancelled')

const ROLE_CAN: Record<string, string[]> = {
  Owner: ['Full control of orders, menu, deals and promos', 'Sales reports, customers and reviews', 'Website content and shop settings', 'Team & roles, activity log and security'],
  Manager: ['Orders, menu, deals and promos', 'Sales reports, customers and reviews', 'Website content'],
  'Order Staff': ['Live orders and order status', 'Menu stock on / off', 'Notifications'],
  'Content Editor': ['Website content: hero, ticker, chefs, gallery, blog'],
}
export function Dashboard() {
  const [orders, setOrders] = useState<FullOrder[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ok' | 'error'>('loading')
  const [loadError, setLoadError] = useState(''); const [updatedAt, setUpdatedAt] = useState('')
  const [extra, setExtra] = useState({ team: 0, active: 0, invites: 0, security: 0 })
  const [activity, setActivity] = useState<any[]>([])
  const loadOrdersNow = () => fetchOrdersResult().then(({ orders: os, error }) => {
    if (error) { setLoadState('error'); setLoadError(error); return }
    setOrders(os); setLoadState('ok'); setLoadError(''); setUpdatedAt(new Date().toLocaleTimeString('en-PK', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' })) })
  useEffect(() => { loadOrdersNow(); const t = setInterval(loadOrdersNow, 20000); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (!supabase) return
    supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(5).then(({ data }) => data && setActivity(data))
    if (myRole() === 'Owner') {
      supabase.from('team_members').select('user_id,active').then(({ data }) => data && setExtra(x => ({ ...x, team: data.length, active: data.filter((m: any) => m.active !== false).length })))
      supabase.from('team_invites').select('id', { count: 'exact', head: true }).eq('status', 'pending').gt('expires_at', new Date().toISOString()).then(({ count }) => setExtra(x => ({ ...x, invites: count || 0 })))
      const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString()
      supabase.from('audit_log').select('id', { count: 'exact', head: true }).gte('created_at', weekAgo).then(({ count }) => setExtra(x => ({ ...x, security: count || 0 })))
    }
  }, [])
  const today = liveOrders(orders.filter(o => isToday(o.created_at)))
  const newOrders = orders.filter(o => o.status === 'Received')
  const preparing = orders.filter(o => ['Preparing', 'Out for Delivery'].includes(o.status))
  const best = useMemo(() => {
    const counts = new Map<string, number>()
    liveOrders(orders).forEach(o => o.items.split(',').forEach(part => { const m = part.trim().match(/^(\d+)×\s*(.+?)(?:\s*\(|$)/); if (m) counts.set(m[2], (counts.get(m[2]) || 0) + Number(m[1])) }))
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [orders])
  const last14 = useMemo(() => Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5); const key = karachiDay(d); const sales = liveOrders(orders).filter(o => o.created_at && karachiDay(new Date(o.created_at)) === key).reduce((s, o) => s + o.total, 0); return { day: karachiDayLabel(d), sales } }), [orders])
  const max = Math.max(1, ...last14.map(d => d.sales))
  const stats: [string, string][] = [
    [String(today.length), "Today's Orders"],
    [rs(today.reduce((s, o) => s + o.total, 0)), "Today's Sales"],
    [String(newOrders.length), 'Pending (New)'],
    [String(preparing.length), 'Preparing / On The Way'],
  ]
  const statLinks = ['/admin/orders', '/admin/reports', '/admin/orders', '/admin/orders']
  return <Guard roles={['Owner', 'Manager']}><Head label="Dashboard" title="Dashboard" />
    {loadState === 'loading' && <p className="note">Orders load ho rahe hain…</p>}
    {loadState === 'error' && <div className="a-amber">⚠ Orders load nahi ho sakay, is liye numbers zero dikh sakte hain. Wajah: {loadError}<br />
      <button className="btn small" onClick={loadOrdersNow}>Dobara Try Karein</button></div>}
    {loadState === 'ok' && <p className="note">Pakistan time (Asia/Karachi) ke hisaab se aaj ke orders · Kul orders: {orders.length}{updatedAt ? ' · Updated ' + updatedAt : ''} · <button type="button" className="a-linkbtn" onClick={loadOrdersNow}>Refresh</button></p>}
    {loadState === 'ok' && today.length === 0 && orders.length > 0 && <p className="note">Aaj abhi tak koi order nahi aya. Sab se recent order: <b>{orders[0].id}</b> · {fmtDate(orders[0].created_at)} · {rs(orders[0].total)} ({orders[0].status})</p>}
    {newOrders.length > 0 && <div className="a-amber">⚠ {newOrders.length} new order{newOrders.length > 1 ? 's' : ''} waiting — <Link to="/admin/orders">Orders kholein</Link> confirm karne ke liye.</div>}
    <div className="a-stats">{stats.map(([v, l], i) => <Link className="feature a-stat a-statlink" key={l} to={statLinks[i]}><h3>{loadState === 'loading' ? '…' : v}</h3><p>{l} →</p></Link>)}</div>
    {myRole() === 'Owner' && <div className="a-stats">
      <Link className="feature a-stat a-statlink" to="/admin/team"><h3>{extra.team}</h3><p>Team Members →<br /><small>Click karein — kon kon hai, sab dikhega</small></p></Link>
      <Link className="feature a-stat a-statlink" to="/admin/team"><h3>{extra.active}</h3><p>Active Accounts →</p></Link>
      <Link className="feature a-stat a-statlink" to="/admin/team"><h3>{extra.invites}</h3><p>Pending Invites →</p></Link>
      <Link className="feature a-stat a-statlink" to="/admin/activity"><h3>{extra.security}</h3><p>Security Events (7 Days) →</p></Link></div>}
    <h3>Sales - Last 14 Days</h3>
    <div className="chart a-chart">{last14.map(d => <div className="barwrap" key={d.day}><div className="bar a-bar" style={{ height: `${Math.max(4, (d.sales / max) * 140)}px` }} title={rs(d.sales)} /><span>{d.day}</span><small>{d.sales ? rs(d.sales) : ''}</small></div>)}</div>
    <div className="a-two">
      <div><h3>Best Sellers</h3>
        {best.length ? best.map(([name, qty]) => <div className="line" key={name}><span>{name}</span><strong>{qty} sold</strong></div>) : <p className="empty">No sales data yet.</p>}</div>
      <div><h3>Recent Orders</h3>
        {orders.slice(0, 5).map(o => <div className="line" key={o.id}><span>{o.id} · {o.customer}</span><span>{o.status}</span><strong>{rs(o.total)}</strong></div>)}
        {!orders.length && <p className="empty">No orders yet.</p>}</div>
    </div>
    <div className="a-two">
      <div><h3>What Your Role Can Do</h3><div className="feature"><p><b>{myRole()}</b></p>
        <ul className="a-rolelist">{(ROLE_CAN[myRole()] || []).map(r => <li key={r}>{r}</li>)}</ul></div></div>
      <div><h3>Recent Security Activity</h3>
        {activity.length ? activity.map(r => <div className="line" key={r.id}><span><b>{r.action}</b>{r.detail ? ' — ' + r.detail : ''}</span><span>{fmtDate(r.created_at)}</span></div>)
          : <p className="empty">No recent security activity recorded.</p>}</div>
    </div></Guard>
}

export function AdminOrders() {
  const [orders, setOrders] = useState<FullOrder[]>([]); const [q, setQ] = useState(''); const [filter, setFilter] = useState('All'); const [receipt, setReceipt] = useState<FullOrder | null>(null); const [msg, setMsg] = useState('')
  const load = () => fetchOrders().then(setOrders)
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t) }, [])
  const patch = async (o: FullOrder, fields: Record<string, any>, note: string) => {
    // updated_at sirf status/payment badalne par — yahi final+paid timer ka start hai,
    // rider save jaisi choti edit se timer dobara start nahi hota.
    const stamp = ('status' in fields || 'payment_status' in fields) ? new Date().toISOString() : ''
    if (supabase) { const { data, error } = await supabase.from('orders').update(stamp ? { ...fields, updated_at: stamp } : fields).eq('order_number', o.id).select('order_number,status')
      if (error) { setMsg('Update failed: ' + error.message); return }
      if (!data?.length) { setMsg('Update did not save — check team permissions / RLS for this account.'); return } }
    setOrders(os => os.map(x => x.id === o.id ? { ...x, ...fields, ...(stamp ? { updated_at: stamp } : {}) } : x))
    audit(team?.email || '', 'Order update', `${o.id}: ${note}`)
    if (fields.status) await notify(o.phone, o.id, `Order ${o.id} — ${fields.status}`, fields.status === 'Out for Delivery' && (fields.rider_name || o.rider_name) ? `Rider: ${fields.rider_name || o.rider_name} ${fields.rider_phone || o.rider_phone || ''}` : 'Shola Pizza')
    const finalPaid = isFinalPaid(fields.status ?? o.status, fields.payment_status ?? o.payment_status)
    setMsg(note + (finalPaid ? ' · Order complete + Paid hai, is ki notification 1 minute mein auto hat jayegi.' : ''))
  }
  const list = orders.filter(o => (filter === 'All' || o.status === filter) && (o.id + o.customer + o.phone).toLowerCase().includes(q.toLowerCase()))
  return <Guard roles={['Owner', 'Manager', 'Order Staff']}><Head label="Orders" title="Live Orders" />
    <div className="row wrap"><input placeholder="Search order / name / phone" value={q} onChange={e => setQ(e.target.value)} />
      <select value={filter} onChange={e => setFilter(e.target.value)}><option>All</option>{ORDER_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
      <button className="btn small" onClick={load}>Refresh</button><span className="note">Auto-refreshes every 10 seconds</span></div>
    {msg && <p className="ok">{msg}</p>}
    {receipt && <div className="feature receipt"><h3>Receipt — {receipt.id}</h3><p>{receipt.customer} · {receipt.phone}<br />{receipt.address}<br />{receipt.items}<br />{receipt.payment} · {receipt.payment_status || 'Pending'} · {fmtDate(receipt.created_at)}</p>
      {receipt.subtotal ? <p>Subtotal {rs(receipt.subtotal)} · Discount −{rs(receipt.discount || 0)} · Delivery {rs(receipt.delivery_charge || 0)}</p> : null}
      <h3>Total {rs(receipt.total)}</h3><button className="btn small" onClick={() => window.print()}>Print</button> <button className="btn small ghost" onClick={() => setReceipt(null)}>Close</button></div>}
    {list.map(o => <div className="feature" key={o.id}><div className="row between"><strong>{o.id} · {o.customer}</strong><strong>{rs(o.total)}</strong></div>
      <p>{o.items}</p><p>{o.phone} · {o.address} · {o.payment} ({o.payment_status || 'Pending'}) · {o.order_type || 'Delivery'} · {fmtDate(o.created_at)}</p>
      <div className="row wrap">
        <select value={o.status} onChange={e => patch(o, { status: e.target.value }, `${o.id} status: ${e.target.value}`)}>{ORDER_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
        <select value={o.payment_status || 'Pending'} onChange={e => patch(o, { payment_status: e.target.value }, `${o.id} payment: ${e.target.value}`)}>{['Pending', 'Paid', 'Failed', 'Refunded'].map(s => <option key={s}>{s}</option>)}</select>
        <input placeholder="Rider name" defaultValue={o.rider_name || ''} id={`rn-${o.id}`} /><input placeholder="Rider phone" defaultValue={o.rider_phone || ''} id={`rp-${o.id}`} />
        <button className="btn small" onClick={() => patch(o, { rider_name: (document.getElementById(`rn-${o.id}`) as HTMLInputElement).value, rider_phone: (document.getElementById(`rp-${o.id}`) as HTMLInputElement).value }, `${o.id} rider saved`)}>Rider Save</button>
        {o.status === 'Received' && <button className="btn small" onClick={() => patch(o, { status: 'Confirmed' }, `${o.id} confirmed ✓ customer tracking updated`)}>Confirm Order</button>}
        {o.status === 'Confirmed' && <button className="btn small" onClick={() => patch(o, { status: 'Preparing' }, `${o.id} preparing`)}>Start Preparing</button>}
        {o.status === 'Preparing' && <button className="btn small" onClick={() => patch(o, { status: o.order_type === 'Pickup' ? 'Ready for Pickup' : 'Out for Delivery' }, `${o.id} updated`)}>{o.order_type === 'Pickup' ? 'Ready for Pickup' : 'Out for Delivery'}</button>}
        {(o.status === 'Out for Delivery' || o.status === 'Ready for Pickup') && <button className="btn small" onClick={() => patch(o, { status: o.order_type === 'Pickup' ? 'Picked Up' : 'Delivered' }, `${o.id} completed`)}>{o.order_type === 'Pickup' ? 'Mark Picked Up' : 'Mark Delivered'}</button>}
        <button className="btn small ghost" onClick={() => setReceipt(o)}>Receipt</button>
        {can(['Owner', 'Manager']) && o.status !== 'Cancelled' && <button className="btn small ghost" onClick={() => patch(o, { status: 'Cancelled' }, `${o.id} cancelled`)}>Cancel Order</button>}
      </div></div>)}
    {!list.length && <p className="empty">No orders found.</p>}</Guard>
}

export function AdminMenu({ stock = false }: { stock?: boolean } = {}) {
  const [menu, setMenu] = useState<MenuItem[]>(SAMPLE_MENU); const [msg, setMsg] = useState(''); const [q, setQ] = useState('')
  const load = () => supabase?.from('menu_items').select('*').order('category').order('name').then(({ data }) => { if (data?.length) setMenu(data as MenuItem[]) })
  useEffect(() => { load() }, [])
  const manage = !stock && can(['Owner', 'Manager'])
  const save = async (item: MenuItem) => {
    if (!supabase) return
    const fields = manage ? { name: item.name, description: item.description, price: item.price, category: item.category, image: item.image, available: item.available } : { available: item.available }
    const { error } = await supabase.from('menu_items').update(fields).eq('id', item.id)
    setMsg(error ? error.message : item.name + ' saved ✓'); if (!error) audit(team?.email || '', 'Menu update', item.name)
  }
  const add = async (e: any) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form)
    const { error } = await supabase!.from('menu_items').insert({ name: f.get('name'), description: f.get('description'), price: Number(f.get('price')), category: f.get('category'), image: f.get('image') })
    setMsg(error ? error.message : 'New item added ✓'); if (!error) { audit(team?.email || '', 'Menu add', String(f.get('name'))); load(); form.reset() } }
  const del = async (item: MenuItem) => { if (!confirm(item.name + ' delete?')) return; const { error } = await supabase!.from('menu_items').delete().eq('id', item.id); setMsg(error ? error.message : item.name + ' deleted'); if (!error) { audit(team?.email || '', 'Menu delete', item.name); load() } }
  const cats = Array.from(new Set(menu.map(m => m.category)))
  return <Guard roles={['Owner', 'Manager', 'Order Staff']}><Head label={stock ? "Stock" : "Menu"} title={stock ? "Menu Stock" : "Menu Items, Prices & Stock"} />
    {msg && <p className="ok">{msg}</p>}<input placeholder="Search item..." value={q} onChange={e => setQ(e.target.value)} />
    {manage && <form className="form feature" onSubmit={add}><h3>Add New Item</h3>
      <input name="name" required placeholder="Item name" /><input name="description" placeholder="Description" />
      <div className="row wrap"><input name="price" type="number" required placeholder="Price (Rs.)" /><input name="category" required placeholder="Category (Pizzas/Sides/Drinks/Desserts)" /></div>
      <input name="image" placeholder="Photo URL (https://...)" /><button className="btn">Add Item</button></form>}
    {cats.map(cat => <div key={cat}><h3>{cat}</h3>
      {menu.filter(m => m.category === cat && m.name.toLowerCase().includes(q.toLowerCase())).map(m => { const i = menu.indexOf(m); const set = (patch: Partial<MenuItem>) => setMenu(ms => ms.map((x, j) => j === i ? { ...x, ...patch } : x))
        return <div className="line" key={m.id}>{m.image && <img className="thumb" src={optimizeImage(m.image, 200)} alt={m.name} loading="lazy" decoding="async" width={64} height={64} />}
          {manage ? <><input value={m.name} onChange={e => set({ name: e.target.value })} /><input value={m.category} onChange={e => set({ category: e.target.value })} /><input value={m.description} placeholder="Description" onChange={e => set({ description: e.target.value })} />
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
  const dealSave = async (d: Deal) => { const { error } = await supabase!.from('deals').update({ name: d.name, description: d.description, price: d.price, image: d.image, active: d.active, tag: d.tag || null, old_price: d.old_price || null }).eq('id', d.id); setMsg(error ? error.message : d.name + ' save ✓'); audit(team?.email || '', 'Deal update', d.name) }
  const dealAdd = async (e: any) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const { error } = await supabase!.from('deals').insert({ name: f.get('name'), description: f.get('description'), price: Number(f.get('price')), image: f.get('image') }); setMsg(error ? error.message : 'Deal added ✓'); if (!error) { load(); form.reset() } }
  const promoAdd = async (e: any) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form)
    const { error } = await supabase!.from('promo_codes').insert({ code: String(f.get('code')).toUpperCase(), discount_percent: Number(f.get('percent')), min_order: Number(f.get('min') || 0), usage_limit: f.get('limit') ? Number(f.get('limit')) : null, expires_at: f.get('expires') || null })
    setMsg(error ? error.message : 'Promo code created ✓'); if (!error) { audit(team?.email || '', 'Promo add', String(f.get('code'))); load(); form.reset() } }
  const promoPatch = async (p: Promo, fields: Partial<Promo>) => { const { error } = await supabase!.from('promo_codes').update(fields).eq('id', p.id); setMsg(error ? error.message : p.code + ' update ✓'); load() }
  return <Guard roles={['Owner', 'Manager']}><Head label="Deals & Promos" title="Deals and Promo Codes" />{msg && <p className="ok">{msg}</p>}
    <h3>Deals</h3>
    <form className="form feature" onSubmit={dealAdd}><input name="name" required placeholder="Deal name" /><input name="description" placeholder="What is in the deal" />
      <div className="row wrap"><input name="price" type="number" required placeholder="Price (Rs.)" /><input name="image" placeholder="Photo URL" /></div><button className="btn">Add Deal</button></form>
    {deals.map((d, i) => { const set = (patch: Partial<Deal>) => setDeals(ds => ds.map((x, j) => j === i ? { ...x, ...patch } : x))
      return <div className="line" key={d.id}>{d.image && <img className="thumb" src={optimizeImage(d.image, 200)} alt={d.name} loading="lazy" decoding="async" width={64} height={64} />}<input value={d.name} onChange={e => set({ name: e.target.value })} />
        <input value={d.description} onChange={e => set({ description: e.target.value })} /><input type="number" value={d.price} onChange={e => set({ price: Number(e.target.value) })} /><input value={d.tag || ''} placeholder="Tag" onChange={e => set({ tag: e.target.value })} /><input type="number" value={d.old_price || ''} placeholder="Old price" onChange={e => set({ old_price: Number(e.target.value) })} /><input value={d.image} placeholder="Photo URL" onChange={e => set({ image: e.target.value })} />
        <label><input type="checkbox" checked={d.active} onChange={e => set({ active: e.target.checked })} /> Active</label>
        <button className="btn small" onClick={() => dealSave(d)}>Save</button>
        <button className="btn small ghost" onClick={async () => { if (confirm(d.name + ' delete?')) { await supabase!.from('deals').delete().eq('id', d.id); load() } }}>Delete</button></div> })}
    <h3>Promo Codes</h3>
    <form className="form feature" onSubmit={promoAdd}><div className="row wrap"><input name="code" required placeholder="CODE (e.g. SHOLA20)" /><input name="percent" type="number" required placeholder="Discount %" />
      <input name="min" type="number" placeholder="Min order Rs." /><input name="limit" type="number" placeholder="Usage limit (optional)" /><input name="expires" type="date" /></div><button className="btn">Add Promo</button></form>
    {promos.map(p => <div className="line" key={p.id}><strong>{p.code}</strong><span>{p.discount_percent}% off · min {rs(p.min_order)} · used {p.used_count}{p.usage_limit ? '/' + p.usage_limit : ''}{p.expires_at ? ' · expires ' + p.expires_at : ''}</span>
      <label><input type="checkbox" checked={p.active} onChange={e => promoPatch(p, { active: e.target.checked })} /> Active</label>
      <button className="btn small ghost" onClick={async () => { if (confirm(p.code + ' delete?')) { await supabase!.from('promo_codes').delete().eq('id', p.id); load() } }}>Delete</button></div>)}
    {!promos.length && <p className="empty">No promo codes yet.</p>}</Guard>
}

export function AdminReports() {
  const [orders, setOrders] = useState<FullOrder[]>([]); const [range, setRange] = useState('daily'); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [pay, setPay] = useState('All')
  useEffect(() => { fetchOrders(1000).then(setOrders) }, [])
  const list = useMemo(() => {
    const now = new Date(); let start = new Date(0)
    if (range === 'daily') { const [y, m, d] = karachiDay(now).split('-').map(Number); start = new Date(Date.UTC(y, m - 1, d) - 5 * 3600e3) }
    if (range === 'weekly') { start = new Date(now); start.setDate(now.getDate() - 7) }
    if (range === 'monthly') { start = new Date(now); start.setDate(now.getDate() - 30) }
    return orders.filter(o => { const d = new Date(o.created_at)
      if (range === 'custom') { if (from && d < new Date(from)) return false; if (to && d > new Date(to + 'T23:59:59')) return false }
      else if (d < start) return false
      return pay === 'All' || o.payment === pay })
  }, [orders, range, from, to, pay])
  const sales = liveOrders(list).reduce((s, o) => s + o.total, 0)
  const byDay = useMemo(() => { const m = new Map<string, number>(); liveOrders(list).forEach(o => { const k = karachiDay(new Date(o.created_at)); m.set(k, (m.get(k) || 0) + o.total) }); return [...m.entries()] }, [list])
  const max = Math.max(1, ...byDay.map(([, v]) => v))
  const csv = () => {
    const rows = [['Order', 'Date', 'Customer', 'Phone', 'Items', 'Payment', 'Payment Status', 'Status', 'Total'], ...list.map(o => [o.id, o.created_at, o.customer, o.phone, o.items, o.payment, o.payment_status || 'Pending', o.status, String(o.total)])]
    const text = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = 'shola-sales-report.csv'; a.click()
  }
  return <Guard roles={['Owner', 'Manager']}><Head label="Sales Report" title="Sales Report" />
    <div className="row wrap"><select value={range} onChange={e => setRange(e.target.value)}><option value="daily">Today (Daily)</option><option value="weekly">Last 7 days (Weekly)</option><option value="monthly">Last 30 days (Monthly)</option><option value="custom">Custom dates</option><option value="all">All time</option></select>
      {range === 'custom' && <><input type="date" value={from} onChange={e => setFrom(e.target.value)} /><input type="date" value={to} onChange={e => setTo(e.target.value)} /></>}
      <select value={pay} onChange={e => setPay(e.target.value)}><option>All</option>{['Cash on Delivery', 'JazzCash', 'Easypaisa', 'Debit/Credit Card'].map(p => <option key={p}>{p}</option>)}</select>
      <button className="btn small" onClick={csv}>CSV Download</button></div>
    <div className="grid3"><div className="feature"><h3>{list.length}</h3><p>Orders</p></div><div className="feature"><h3>{rs(sales)}</h3><p>Sales</p></div>
      <div className="feature"><h3>{list.length ? rs(Math.round(sales / Math.max(1, liveOrders(list).length))) : rs(0)}</h3><p>Average order</p></div></div>
    <h3>Sales by Day</h3>
    {byDay.length ? <div className="chart">{byDay.slice(-14).map(([d, v]) => <div className="barwrap" key={d}><div className="bar" style={{ height: `${Math.max(4, (v / max) * 140)}px` }} title={rs(v)} /><span>{d}</span><small>{rs(v)}</small></div>)}</div> : <p className="empty">No sales in this period.</p>}
    {list.map(o => <div className="line" key={o.id}><span>{o.id} · {o.customer} · {fmtDate(o.created_at)}</span><span>{o.payment} · {o.status}</span><strong>{rs(o.total)}</strong></div>)}</Guard>
}

export function AdminCustomers() {
  const [orders, setOrders] = useState<FullOrder[]>([]); const [q, setQ] = useState(''); const [open, setOpen] = useState('')
  const [msgs, setMsgs] = useState<any[]>([]); const [subs, setSubs] = useState<any[]>([])
  useEffect(() => { fetchOrders(1000).then(setOrders)
    supabase?.from('contact_messages').select('*').order('created_at', { ascending: false }).then(({ data }) => data && setMsgs(data))
    supabase?.from('newsletter_subscribers').select('*').order('created_at', { ascending: false }).then(({ data }) => data && setSubs(data)) }, [])
  const customers = useMemo(() => {
    const m = new Map<string, { name: string; phone: string; email: string; orders: FullOrder[]; spent: number }>()
    orders.forEach(o => { const c = m.get(o.phone) || { name: o.customer, phone: o.phone, email: o.email || '', orders: [], spent: 0 }; c.orders.push(o); if (o.status !== 'Cancelled') c.spent += o.total; m.set(o.phone, c) })
    return [...m.values()].sort((a, b) => b.spent - a.spent).filter(c => (c.name + c.phone + c.email).toLowerCase().includes(q.toLowerCase()))
  }, [orders, q])
  return <Guard roles={['Owner', 'Manager']}><Head label="Customers" title="Customers" />
    <input placeholder="Search name / phone / email" value={q} onChange={e => setQ(e.target.value)} />
    {customers.map(c => <div className="feature" key={c.phone}><div className="row between"><strong>{c.name}</strong><strong>{rs(c.spent)} total</strong></div>
      <p>{c.phone}{c.email ? ' · ' + c.email : ''} · {c.orders.length} orders</p>
      <button className="btn small ghost" onClick={() => setOpen(open === c.phone ? '' : c.phone)}>{open === c.phone ? 'Close History' : 'Order History'}</button>
      {open === c.phone && c.orders.map(o => <div className="line" key={o.id}><span>{o.id} · {o.items}</span><span>{o.status} · {fmtDate(o.created_at)}</span><strong>{rs(o.total)}</strong></div>)}</div>)}
    {!customers.length && <p className="empty">No customers yet.</p>}
    <h3>Contact Messages ({msgs.length})</h3>
    {msgs.map(m => <div className="feature" key={m.id}><strong>{m.name}</strong> · {m.phone}<p>{m.message}</p><p className="note">{fmtDate(m.created_at)}</p></div>)}
    {!msgs.length && <p className="empty">No contact messages yet.</p>}
    <h3>Newsletter ({subs.length})</h3>
    {subs.map(m => <div className="line" key={m.id}><span>{m.email}</span><span>{fmtDate(m.created_at)}</span></div>)}
    {!subs.length && <p className="empty">No subscribers yet.</p>}</Guard>
}

export function AdminReviews() {
  const [reviews, setReviews] = useState<Review[]>([]); const [filter, setFilter] = useState('All'); const [msg, setMsg] = useState('')
  const load = () => supabase?.from('reviews').select('*').order('created_at', { ascending: false }).then(({ data, error }) => { if (error) setMsg(error.message); else if (data) setReviews(data as Review[]) })
  useEffect(() => { load() }, [])
  const patch = async (r: Review, fields: Partial<Review>) => {
    const { data, error } = await supabase!.from('reviews').update(fields).eq('id', r.id).select()
    if (error) { setMsg(error.message); return }
    if (!data?.length) { setMsg('Review was not updated — your role may not have permission.'); return }
    setMsg(fields.status === 'Approved' ? 'Review approved ✓ It now shows on the website.' : 'Review update ✓')
    audit(team?.email || '', 'Review update', r.customer_name + ' ' + JSON.stringify(fields)); load()
  }
  const list = reviews.filter(r => filter === 'All' || r.status === filter)
    .sort((a, b) => (a.status === 'Pending' ? 0 : 1) - (b.status === 'Pending' ? 0 : 1) || +new Date(b.created_at) - +new Date(a.created_at))
  const approved = reviews.filter(r => r.status === 'Approved')
  return <Guard roles={['Owner', 'Manager']}><Head label="Reviews" title="Customer Reviews" />{msg && <p className="ok">{msg}</p>}
    <div className="grid3"><div className="feature"><h3>{approved.length ? (approved.reduce((s, r) => s + r.rating, 0) / approved.length).toFixed(1) + ' ★' : '—'}</h3><p>Average rating</p></div>
      <div className="feature"><h3>{reviews.filter(r => r.status === 'Pending').length}</h3><p>Pending approval</p></div><div className="feature"><h3>{approved.length}</h3><p>Published</p></div></div>
    <div className="row wrap">{['All', 'Pending', 'Approved', 'Hidden'].map(f => <button key={f} className={'tab' + (filter === f ? ' active' : '')} onClick={() => setFilter(f)}>{f}</button>)}</div>
    {list.map(r => <div className="feature" key={r.id}><p className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
      <strong>{r.headline || 'Review'} — {r.customer_name}</strong><p>{r.body}</p>
      <p className="note">{r.status === 'Pending' ? '⏳ Pending approval' : r.status}{r.order_number ? ' · Order ' + r.order_number : ''} · {fmtDate(r.created_at)}</p>
      {r.reply && <p><b>Shop reply:</b> {r.reply}</p>}
      <div className="row wrap"><input placeholder="Write a reply..." id={`reply-${r.id}`} defaultValue={r.reply} />
        <button className="btn small" onClick={() => patch(r, { reply: (document.getElementById(`reply-${r.id}`) as HTMLInputElement).value })}>Reply Save</button>
        {r.status !== 'Approved' && <button className="btn small" onClick={() => patch(r, { status: 'Approved' })}>Approve</button>}
        {r.status !== 'Hidden' && <button className="btn small ghost" onClick={() => patch(r, { status: 'Hidden' })}>Hide</button>}
        <button className="btn small ghost" onClick={async () => { if (confirm('Review delete?')) { await supabase!.from('reviews').delete().eq('id', r.id); load() } }}>Delete</button></div></div>)}
    {!list.length && <p className="empty">No reviews in this filter.</p>}</Guard>
}

const CONTENT_TYPES: [string, string][] = [['hero', 'Hero Slides'], ['ticker', 'Ticker'], ['chef', 'Chefs'], ['gallery', 'Gallery'], ['blog', 'Blog']]
export function AdminContent() {
  const [items, setItems] = useState<ContentItem[]>([]); const [type, setType] = useState('hero'); const [msg, setMsg] = useState('')
  const load = () => supabase?.from('content_items').select('*').order('sort_order').then(({ data }) => data && setItems(data as ContentItem[]))
  useEffect(() => { load() }, [])
  const save = async (c: ContentItem) => { const { error } = await supabase!.from('content_items').update({ title: c.title, subtitle: c.subtitle, body: c.body, image: c.image, active: c.active, sort_order: c.sort_order }).eq('id', c.id); setMsg(error ? error.message : c.title + ' save ✓'); audit(team?.email || '', 'Content update', c.type + ': ' + c.title) }
  const add = async (e: any) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form)
    const { error } = await supabase!.from('content_items').insert({ type, title: f.get('title'), subtitle: f.get('subtitle'), body: f.get('body'), image: f.get('image'), sort_order: items.filter(i => i.type === type).length + 1 })
    setMsg(error ? error.message : 'Content added ✓'); if (!error) { load(); form.reset() } }
  return <Guard roles={['Owner', 'Manager', 'Content Editor']}><Head label="Content" title="Website Content" />{msg && <p className="ok">{msg}</p>}
    <div className="row wrap">{CONTENT_TYPES.map(([t, label]) => <button key={t} className={'tab' + (type === t ? ' active' : '')} onClick={() => setType(t)}>{label}</button>)}</div>
    <form className="form feature" onSubmit={add}><h3>Add New {type}</h3><input name="title" required placeholder="Title" /><input name="subtitle" placeholder="Subtitle / role" />
      <textarea name="body" placeholder="Text / description" rows={3} /><input name="image" placeholder="Photo URL (https://...)" /><button className="btn">Add</button></form>
    {items.filter(c => c.type === type).map(c => { const i = items.indexOf(c); const set = (patch: Partial<ContentItem>) => setItems(cs => cs.map((x, j) => j === i ? { ...x, ...patch } : x))
      return <div className="feature" key={c.id}>{c.image && <img className="thumb big" src={optimizeImage(c.image, 400)} alt={c.title} loading="lazy" decoding="async" width={160} height={120} />}
        <div className="form"><input value={c.title} onChange={e => set({ title: e.target.value })} /><input value={c.subtitle} placeholder="Subtitle" onChange={e => set({ subtitle: e.target.value })} />
        <textarea value={c.body} rows={2} placeholder="Text" onChange={e => set({ body: e.target.value })} /><input value={c.image} placeholder="Photo URL" onChange={e => set({ image: e.target.value })} />
        <div className="row wrap"><label>Order <input type="number" value={c.sort_order} onChange={e => set({ sort_order: Number(e.target.value) })} /></label>
        <label><input type="checkbox" checked={c.active} onChange={e => set({ active: e.target.checked })} /> Show on website</label>
        <button className="btn small" onClick={() => save(c)}>Save</button>
        <button className="btn small ghost" onClick={async () => { if (confirm(c.title + ' delete?')) { await supabase!.from('content_items').delete().eq('id', c.id); load() } }}>Delete</button></div></div></div> })}
    {!items.filter(c => c.type === type).length && <p className="empty">No content of this type yet. Add it above.</p>}</Guard>
}

export function AdminSettings() {
  const [s, setS] = useState<any>(null); const [msg, setMsg] = useState('')
  useEffect(() => { supabase?.from('shop_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => setS(data || {})) }, [])
  if (!s) return <p>Loading settings...</p>
  const areas: { name: string; charge: number }[] = s.delivery_areas || []
  const payments: Record<string, boolean> = s.payments || { cod: true }
  const save = async (e: any) => { e.preventDefault(); const f = new FormData(e.currentTarget)
    const payload = { id: 1, shop_name: f.get('shop_name'), phone: f.get('phone'), address: f.get('address'), opening_hours: f.get('opening_hours'), open_time: f.get('open_time'), close_time: f.get('close_time'), free_delivery_over: Number(f.get('free_delivery_over') || 2500),
      delivery_areas: areas, payments, social: { instagram: f.get('instagram'), facebook: f.get('facebook'), whatsapp: f.get('whatsapp'), twitter: f.get('twitter'), youtube: f.get('youtube') } }
    const { error } = await supabase!.from('shop_settings').upsert(payload); setMsg(error ? error.message : 'Settings saved ✓'); if (!error) audit(team?.email || '', 'Settings update', '') }
  return <Guard roles={['Owner']}><Head label="Settings" title="Shop Settings" />{msg && <p className="ok">{msg}</p>}
    <form className="form" onSubmit={save}>
      <label>Shop name<input name="shop_name" defaultValue={s.shop_name || 'Shola Pizza'} /></label>
      <label>Phone<input name="phone" defaultValue={s.phone || ''} /></label>
      <label>Address<input name="address" defaultValue={s.address || ''} /></label>
      <label>Opening hours (shown on website)<input name="opening_hours" defaultValue={s.opening_hours || ''} /></label>
      <div className="row wrap"><label>Open time<input name="open_time" type="time" defaultValue={s.open_time || '12:00'} /></label>
        <label>Close time<input name="close_time" type="time" defaultValue={s.close_time || '02:00'} /></label>
        <label>Free delivery over (Rs.)<input name="free_delivery_over" type="number" defaultValue={s.free_delivery_over ?? 2500} /></label></div>
      <h3>Delivery Areas & Charges</h3>
      {areas.map((a, i) => <div className="line" key={i}><input value={a.name} onChange={e => setS({ ...s, delivery_areas: areas.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} />
        <input type="number" value={a.charge} onChange={e => setS({ ...s, delivery_areas: areas.map((x, j) => j === i ? { ...x, charge: Number(e.target.value) } : x) })} />
        <button type="button" className="btn small ghost" onClick={() => setS({ ...s, delivery_areas: areas.filter((_, j) => j !== i) })}>Remove</button></div>)}
      <button type="button" className="btn small" onClick={() => setS({ ...s, delivery_areas: [...areas, { name: '', charge: 150 }] })}>+ Add Area</button>
      <h3>Payment Methods</h3>
      {[['cod', 'Cash on Delivery'], ['jazzcash', 'JazzCash'], ['easypaisa', 'Easypaisa'], ['card', 'Debit/Credit Card']].map(([k, label]) =>
        <label key={k}><input type="checkbox" checked={!!payments[k]} onChange={e => setS({ ...s, payments: { ...payments, [k]: e.target.checked } })} /> {label}</label>)}
      <p className="note">Turning JazzCash/Easypaisa/Card ON only shows the option — real online payment needs gateway keys on the server. Never send keys in chat/WhatsApp. No order is marked Paid without gateway verification.</p>
      <h3>Social Links</h3>
      <input name="instagram" placeholder="Instagram URL" defaultValue={s.social?.instagram || ''} />
      <input name="facebook" placeholder="Facebook URL" defaultValue={s.social?.facebook || ''} />
      <input name="whatsapp" placeholder="WhatsApp number/link" defaultValue={s.social?.whatsapp || ''} />
      <input name="twitter" placeholder="Twitter/X URL" defaultValue={s.social?.twitter || ''} />
      <input name="youtube" placeholder="YouTube URL" defaultValue={s.social?.youtube || ''} />
      <button className="btn big">Save Settings</button></form>
    <div className="feature"><h3>Security</h3><p>The Owner controls everything. Every team member has their own password + mandatory two-step verification. Never share passwords. Manage the team on the Team page.</p></div></Guard>
}

export function AdminTeam() {
  const [members, setMembers] = useState<Team[]>([]); const [invites, setInvites] = useState<TeamInvite[]>([]); const [msg, setMsg] = useState(''); const [inviteLink, setInviteLink] = useState(''); const [inviteFor, setInviteFor] = useState('')
  const load = () => { supabase?.from('team_members').select('*').order('created_at').then(({ data }) => data && setMembers(data as Team[]))
    supabase?.from('team_invites').select('*').order('created_at', { ascending: false }).then(({ data }) => data && setInvites(data as TeamInvite[])) }
  const makeInviteLink = async (name: string, email: string, role: string) => {
    const { data, error } = await supabase!.rpc('create_team_invite', { p_name: name, p_email: email, p_role: role })
    if (error) throw new Error(error.message)
    const row = Array.isArray(data) ? data[0] : data
    if (!row?.invite_token) throw new Error('Invite link nahi bana.')
    return location.origin + '/admin/invite?token=' + encodeURIComponent(row.invite_token)
  }
  const inviteMember = async (e: any) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form)
    const email = String(f.get('email') || '').trim().toLowerCase(); const role = String(f.get('role') || 'Manager'); const name = String(f.get('name') || '').trim()
    if (!email) return
    if (members.some(m => m.email.toLowerCase() === email)) { setMsg('Ye email pehle se team member hai.'); return }
    try { const link = await makeInviteLink(name, email, role)
      setInviteLink(link); setInviteFor(`${name || email} · ${role}`)
      setMsg('Invite link ban gaya ✓ Neeche wala link copy karke member ko bhej dein. Link 7 din valid hai aur sirf ek dafa use hoga.')
      form.reset(); load(); audit(team?.email || '', 'Team invite link', email + ' · ' + role)
    } catch (ex: any) { const m = String(ex?.message || ex); setMsg('Invite link nahi bana: ' + m + (/team_invites|create_team_invite|schema cache/i.test(m) ? ' — agar pehli dafa hai to schema.sql ka naya hissa ek dafa run karna hoga.' : '')) } }
  const regenerateInvite = async (inv: TeamInvite) => {
    try { const link = await makeInviteLink(inv.name || '', inv.email, inv.role)
      setInviteLink(link); setInviteFor(`${inv.name?.trim() || inv.email} · ${inv.role}`)
      setMsg('Naya invite link ban gaya ✓ Purana link ab kaam nahi karega. Neeche wala link copy karke bhej dein.'); load()
    } catch (ex: any) { setMsg('Naya link nahi bana: ' + (ex?.message || ex)) } }
  const copyInviteLink = async () => {
    try { await navigator.clipboard.writeText(inviteLink); setMsg('Invite link copy ho gaya ✓ Ab WhatsApp/email par member ko bhej dein.') }
    catch { setMsg('Copy nahi hua — link par click karke khud select/copy kar lein.') } }
  const revokeInvite = async (inv: TeamInvite) => { if (!confirm(inv.email + ' ka invite cancel karein?')) return
    const { error } = await supabase!.from('team_invites').update({ status: 'revoked' }).eq('id', inv.id)
    setMsg(error ? error.message : inv.email + ' ka invite cancel ho gaya'); load() }
  useEffect(() => { load() }, [])
  const patch = async (m: Team, fields: Partial<Team>) => {
    if (m.user_id === team?.user_id && (fields.active === false || (fields.role && fields.role !== 'Owner'))) { setMsg('The Owner cannot suspend or demote themselves.'); return }
    const { error } = await supabase!.from('team_members').update(fields).eq('user_id', m.user_id); setMsg(error ? error.message : (m.name?.trim() || cleanEmailName(m.email)) + ' update ✓'); audit(team?.email || '', 'Team update', m.email + ' ' + JSON.stringify(fields)); load() }
  const remove = async (m: Team) => { if (m.role === 'Owner') { setMsg('The Owner cannot be removed.'); return } if (!confirm(m.email + ' — remove access?')) return
    const { error } = await supabase!.from('team_members').delete().eq('user_id', m.user_id); setMsg(error ? error.message : m.email + ' removed'); audit(team?.email || '', 'Team remove', m.email); load() }
  return <Guard roles={['Owner']}><Head label="Team & Roles" title="Team & Roles" />{msg && <p className="ok">{msg}</p>}
    <form className="form feature" onSubmit={inviteMember}><h3>Naya Team Member Invite Karein</h3>
      <p className="note">Yahin website se invite link banega. Naam, email aur role likhein, phir link copy karke member ko bhej dein — invite 7 din valid, sirf ek dafa use hoga.</p>
      <div className="row wrap"><input name="name" placeholder="Member ka naam" style={{ flex: 1 }} />
        <input name="email" type="email" required placeholder="Member ki email" style={{ flex: 2 }} />
        <select name="role" defaultValue="Manager">{['Manager', 'Order Staff', 'Content Editor'].map(r => <option key={r}>{r}</option>)}</select>
        <button className="btn">Invite Link Banayein</button></div>
      <ol className="a-rolelist">
        <li>Owner yahan invite link banata hai aur copy karke member ko bhejta hai.</li>
        <li>Member wahi link kholta hai — uski email aur role pehle se likha hota hai.</li>
        <li>Member <b>apna password khud set</b> karta hai (12+ characters) — Owner ko password nahi pata hota.</li>
        <li>Phir <b>authenticator QR scan</b> lazmi hai, bilkul Owner ki tarah. Us ke baghair panel nahi khulta.</li>
      </ol>
      {inviteLink && <div className="a-invite"><p><b>Invite link{inviteFor ? ' — ' + inviteFor : ''}</b></p>
        <div className="row wrap"><input readOnly value={inviteLink} onFocus={e => e.currentTarget.select()} style={{ flex: 3 }} />
        <button type="button" className="btn small" onClick={copyInviteLink}>Link Copy Karein</button>
        <a className="btn small ghost" target="_blank" rel="noreferrer" href={'https://wa.me/?text=' + encodeURIComponent('Shola Pizza team invite link: ' + inviteLink)}>WhatsApp Par Bhejein</a></div>
        <p className="note">Ye link sirf usi member ko bhejein. Naya link banane se purana link band ho jata hai.</p></div>}
    </form>
    {invites.filter(i => i.status === 'pending').length > 0 && <><h3>Pending Invites</h3>
      {invites.filter(i => i.status === 'pending').map(inv => <div className="line" key={inv.id}>
        <span><b>{inv.name?.trim() || cleanEmailName(inv.email)}</b><br /><small className="a-dim">{inv.email}</small></span>
        <span>{inv.role}</span><span className="a-dim">{inv.expires_at ? 'Valid till ' + fmtDate(inv.expires_at) : ''}</span>
        <button className="btn small" onClick={() => regenerateInvite(inv)}>Naya Link Banayein</button><button className="btn small ghost" onClick={() => revokeInvite(inv)}>Cancel Invite</button></div>)}</>}
    <h3>Team Members ({members.length})</h3>
    {members.map(m => <div className="line" key={m.user_id}><span><b>{m.name?.trim() || cleanEmailName(m.email)}</b>{m.user_id === team?.user_id ? ' (you)' : ''}<br /><small className="a-dim">{m.email}</small></span>
      <input placeholder="Name" defaultValue={m.name || ''} style={{ maxWidth: 160 }} onBlur={e => { const v = e.target.value.trim(); if (v !== (m.name || '')) patch(m, { name: v }) }} />
      <select value={m.role} disabled={m.role === 'Owner'} onChange={e => patch(m, { role: e.target.value })}>{['Owner', 'Manager', 'Order Staff', 'Content Editor'].map(r => <option key={r}>{r}</option>)}</select>
      <label><input type="checkbox" checked={m.active !== false} disabled={m.role === 'Owner'} onChange={e => patch(m, { active: e.target.checked })} /> Active</label>
      {m.role !== 'Owner' && <button className="btn small ghost" onClick={() => remove(m)}>Remove</button>}</div>)}
    {!members.length && <p className="empty">No team members loaded.</p>}</Guard>
}

export function AdminActivity() {
  const [rows, setRows] = useState<any[]>([]); const [q, setQ] = useState('')
  useEffect(() => { supabase?.from('audit_log').select('*').order('created_at', { ascending: false }).limit(200).then(({ data }) => data && setRows(data)) }, [])
  const list = rows.filter(r => (r.actor + r.action + r.detail).toLowerCase().includes(q.toLowerCase()))
  return <Guard roles={['Owner']}><Head label="Activity Log" title="Activity Log" />
    <input placeholder="Search actor / action..." value={q} onChange={e => setQ(e.target.value)} />
    {list.map(r => <div className="line" key={r.id}><span><b>{r.action}</b> — {r.detail}</span><span>{r.actor}</span><span>{fmtDate(r.created_at)}</span></div>)}
    {!list.length && <p className="empty">No activity recorded yet.</p>}</Guard>
}

export function AdminNotifications() {
  const [rows, setRows] = useState<any[]>([]); const [msg, setMsg] = useState('')
  const [removals, setRemovals] = useState<Record<string, number>>({})
  const [now, setNow] = useState(Date.now())
  // Page khulte hi saari notifications read ho jati hain — Mark Read button dabane ki zaroorat nahi.
  // Page khula ho aur nayi notification aye to woh bhi khud read ho jati hai, badge bhi saaf.
  const load = async () => {
    if (!supabase) return
    const [{ data }, map] = await Promise.all([
      supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(100),
      fetchFinalPaidRemovalMap(),
    ])
    setRemovals(map)
    if (!data) return
    if (data.some((r: any) => !r.is_read)) {
      const { error } = await supabase.from('notifications').update({ is_read: true }).eq('is_read', false)
      if (error) { setRows(data); setMsg(error.message); return }
      setRows(data.map((r: any) => ({ ...r, is_read: true })))
      window.dispatchEvent(new Event('shola-notifications-read'))
    } else setRows(data)
  }
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t) }, [])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  // Delivered/Picked Up + Paid order ki notification 1 minute baad yahan se auto hat jati hai.
  const visible = rows.filter(r => !(removals[r.order_number] && removals[r.order_number] <= now))
  return <Guard roles={['Owner', 'Manager', 'Order Staff']}><Head label="Notifications" title="Notifications" />{msg && <p className="ok">{msg}</p>}
    <p className="note">Notifications khulte hi read ho jati hain. Jo order Delivered/Picked Up + Paid ho jaye, us ki notification 1 minute baad khud hat jati hai.</p>
    <form className="form feature" onSubmit={async e => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form)
      const { error } = await supabase!.from('notifications').insert({ phone: '', order_number: '', title: f.get('headline'), body: f.get('message') })
      setMsg(error ? error.message : 'Announcement saved ✓'); if (!error) { load(); form.reset() } }}>
      <h3>Announce an Offer</h3><input name="headline" required placeholder="Headline" /><input name="message" required placeholder="Message" />
      <button className="btn">SEND ANNOUNCEMENT</button></form>
    {visible.map(r => { const removeAt = removals[r.order_number]; const left = removeAt ? Math.max(0, Math.ceil((removeAt - now) / 1000)) : 0
      return <div className="feature" key={r.id}><div className="row between"><strong>{r.title}</strong><span>Read</span></div>
      <p>{r.body}{r.order_number ? ' · Order ' + r.order_number : ''}{r.phone ? ' · ' + r.phone : ''}</p>
      <p className="note">{fmtDate(r.created_at)}</p>
      {removeAt ? <p className="note">⏳ Order complete + Paid hai — ye notification {left} second mein auto hat jayegi.</p> : null}</div> })}
    {!visible.length && <p className="empty">No notifications yet. New order alerts will appear here.</p>}</Guard>
}

export function AdminMyActivity() {
  const [rows, setRows] = useState<any[]>([])
  useEffect(() => { supabase?.from('audit_log').select('*').eq('actor', team?.email || '').order('created_at', { ascending: false }).limit(100).then(({ data }) => data && setRows(data)) }, [])
  return <Guard roles={['Order Staff', 'Content Editor']}><Head label="My Activity" title="My Activity" />
    {rows.map(r => <div className="line" key={r.id}><span><b>{r.action}</b>{r.detail ? ' — ' + r.detail : ''}</span><span>{fmtDate(r.created_at)}</span></div>)}
    {!rows.length && <p className="empty">No activity recorded for your account yet.</p>}</Guard>
}

export function AdminSecurity() {
  const [msg, setMsg] = useState(''); const [factors, setFactors] = useState<any[]>([]); const [myName, setMyName] = useState(teamName())
  const saveName = async (e: any) => { e.preventDefault(); const v = myName.trim(); if (!v) { setMsg('Name likhein.'); return }
    const { error } = await supabase!.auth.updateUser({ data: { full_name: v, name: v, display_name: v } })
    if (!error) { authName = v; if (team) team.name = v; supabase!.from('team_members').update({ name: v }).eq('user_id', team?.user_id || '').then(() => {}) }
    setMsg(error ? error.message : 'Name saved ✓ Ab admin mein yehi naam dikhega.') }
  useEffect(() => { supabase?.auth.mfa.listFactors().then(({ data }) => setFactors(data?.totp || [])) }, [])
  const change = async (e: any) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form)
    const pw = String(f.get('password') || '')
    if (pw.length < 12) { setMsg('Password must be at least 12 characters.'); return }
    if (pw !== String(f.get('confirm') || '')) { setMsg('Passwords do not match.'); return }
    const { error } = await supabase!.auth.updateUser({ password: pw })
    setMsg(error ? error.message : 'Password changed ✓'); if (!error) { audit(team?.email || '', 'Password changed', ''); form.reset() } }
  return <Guard roles={['Owner', 'Manager', 'Order Staff', 'Content Editor']}><Head label="My Security" title="My Security" />{msg && <p className="ok">{msg}</p>}
    <div className="feature"><h3>Account</h3><p><b>{teamName()}</b> · {team?.role}{lastLogin ? ' · Last login ' + fmtDate(lastLogin) : ''}</p>
      <p className="a-dim">{team?.email}</p>
      <p>🛡 Protected: Password + Authenticator</p></div>
    <form className="form feature" onSubmit={saveName}><h3>My Name</h3>
      <p className="note">Ye naam admin header aur greeting mein dikhta hai. Google se naam aya ho to wahi use hota hai, yahan se badal bhi sakte hain.</p>
      <label>Full name<input value={myName} onChange={e => setMyName(e.target.value)} placeholder="Your name" /></label>
      <button className="btn">Save Name</button></form>
    <div className="feature"><h3>Authenticator (Two-Step)</h3>
      {factors.length ? factors.map(f => <p key={f.id}>Authenticator app — {f.status === 'verified' ? 'Active ✓' : f.status}</p>) : <p>No authenticator enrolled yet. It is set up on first login.</p>}</div>
    <form className="form feature" onSubmit={change}><h3>Change Password</h3>
      <label>New password (12+ characters)<input name="password" type="password" required /></label>
      <label>Confirm new password<input name="confirm" type="password" required /></label>
      <button className="btn">Change Password</button></form>
    <div className="feature"><h3>Sessions</h3><p>Sign out on this device, or everywhere if you think someone else has access.</p>
      <button className="btn small" onClick={async () => { await supabase?.auth.signOut(); location.href = '/admin' }}>Log Out</button>{' '}
      <button className="btn small ghost" onClick={async () => { await supabase?.auth.signOut({ scope: 'global' }); location.href = '/admin' }}>Log Out Everywhere</button></div></Guard>
}

export { supabaseConfigured }
