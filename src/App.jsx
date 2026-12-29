import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import 'lenis/dist/lenis.css'
import Nav from './components/Nav'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import Home from './pages/Home'
import Products from './pages/Products'
import Sector from './pages/Sector'
import ProductDetail from './pages/ProductDetail'
import About from './pages/About'
import Collaborate from './pages/Collaborate'
import Auth from './pages/Auth'
import AuthGoogle from './pages/AuthGoogle'
import AdminLayout from './pages/admin/AdminLayout'
import AppsList from './pages/admin/AppsList'
import AppEditor from './pages/admin/AppEditor'
import PaymentsList from './pages/admin/PaymentsList'
import { SessionProvider } from './context/SessionContext'
import { startSmoothScroll } from './lib/motion'

function SmoothScroll() {
  useEffect(() => startSmoothScroll(), [])
  return null
}

function PageShell() {
  return (
    <div className="page">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Nav />
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/sector/:sector" element={<Sector />} />
          <Route path="/products/:slug" element={<ProductDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/collaborate" element={<Collaborate />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/auth/google" element={<AuthGoogle />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AppsList />} />
            <Route path="apps" element={<AppsList />} />
            <Route path="apps/:id" element={<AppEditor />} />
            <Route path="payments" element={<PaymentsList />} />
          </Route>
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <SmoothScroll />
        <ScrollToTop />
        <PageShell />
      </SessionProvider>
    </BrowserRouter>
  )
}
