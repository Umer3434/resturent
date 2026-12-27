import { Navigate, Route, Routes } from 'react-router-dom'
import { Cart, Checkout, Contact, CustomerLayout, Deals, Gallery, Home, Menu, Track } from './customer'
import { AdminLayout, AdminMenu, AdminOrders, AdminSettings, Dashboard } from './admin'

export default function App() {
  return <Routes>
    <Route path="/" element={<Navigate to="/customer" replace />} />
    <Route path="/customer" element={<CustomerLayout />}>
      <Route index element={<Home />} />
      <Route path="menu" element={<Menu />} />
      <Route path="deals" element={<Deals />} />
      <Route path="gallery" element={<Gallery />} />
      <Route path="contact" element={<Contact />} />
      <Route path="cart" element={<Cart />} />
      <Route path="checkout" element={<Checkout />} />
      <Route path="track" element={<Track />} />
    </Route>
    <Route path="/admin" element={<AdminLayout />}>
      <Route index element={<Dashboard />} />
      <Route path="orders" element={<AdminOrders />} />
      <Route path="menu" element={<AdminMenu />} />
      <Route path="settings" element={<AdminSettings />} />
    </Route>
    <Route path="/admin/login" element={<Navigate to="/admin" replace />} />
    <Route path="*" element={<main className="section narrow center"><h2>404</h2><p>Page nahi mila.</p><a className="btn" href="/customer">Customer Panel</a></main>} />
  </Routes>
}
