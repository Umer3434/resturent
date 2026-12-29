import { Component, useEffect, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Account, Blog, Cart, Checkout, Chefs, ForgotPassword, Login, Signup, Contact, CustomerLayout, Deals, Gallery, Home, Menu, Notifications, ReviewsPage, Track } from './customer'
import { AdminActivity, AdminContent, AdminMyActivity, AdminNotifications, AdminSecurity, AdminCustomers, AdminDeals, AdminInviteAccept, AdminLayout, AdminMenu, AdminOrders, AdminReports, AdminReviews, AdminSettings, AdminTeam, Dashboard } from './admin'

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <main className="section narrow center"><h2>Shola Pizza</h2><p>Something went wrong loading this page. Please reload.</p><button className="btn" onClick={() => location.reload()}>Reload</button></main>
    return this.props.children
  }
}

function ScrollToTop() {
  const { pathname, key } = useLocation()
  useEffect(() => {
    // Every page opens from the top (navbar, footer, gallery, menu — all links).
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [pathname, key])
  return null
}

export default function App() {
  return <ErrorBoundary><ScrollToTop /><Routes>
    <Route path="/" element={<Navigate to="/customer" replace />} />
    <Route path="/customer" element={<CustomerLayout />}>
      <Route index element={<Home />} />
      <Route path="menu" element={<Menu />} />
      <Route path="deals" element={<Deals />} />
      <Route path="gallery" element={<Gallery />} />
      <Route path="chefs" element={<Chefs />} />
      <Route path="blog" element={<Blog />} />
      <Route path="reviews" element={<ReviewsPage />} />
      <Route path="notifications" element={<Notifications />} />
      <Route path="contact" element={<Contact />} />
      <Route path="cart" element={<Cart />} />
      <Route path="checkout" element={<Checkout />} />
      <Route path="track" element={<Track />} />
      <Route path="login" element={<Login />} />
      <Route path="signup" element={<Signup />} />
      <Route path="forgot-password" element={<ForgotPassword />} />
      <Route path="account" element={<Account />} />
      <Route path="profile" element={<Account />} />
    </Route>
    <Route path="/admin/invite" element={<AdminInviteAccept />} />
    <Route path="/admin" element={<AdminLayout />}>
      <Route index element={<Dashboard />} />
      <Route path="orders" element={<AdminOrders />} />
      <Route path="menu" element={<AdminMenu />} />
      <Route path="deals" element={<AdminDeals />} />
      <Route path="reports" element={<AdminReports />} />
      <Route path="customers" element={<AdminCustomers />} />
      <Route path="reviews" element={<AdminReviews />} />
      <Route path="content" element={<AdminContent />} />
      <Route path="settings" element={<AdminSettings />} />
      <Route path="team" element={<AdminTeam />} />
      <Route path="activity" element={<AdminActivity />} />
      <Route path="notifications" element={<AdminNotifications />} />
      <Route path="stock" element={<AdminMenu stock />} />
      <Route path="my-activity" element={<AdminMyActivity />} />
      <Route path="security" element={<AdminSecurity />} />
    </Route>
    <Route path="/admin/login" element={<Navigate to="/admin" replace />} />
    <Route path="*" element={<main className="section narrow center"><h2>404</h2><p>Page not found.</p><a className="btn" href="/customer">Customer Panel</a></main>} />
  </Routes></ErrorBoundary>
}
