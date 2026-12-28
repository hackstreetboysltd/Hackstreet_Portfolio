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
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <SmoothScroll />
      <ScrollToTop />
      <PageShell />
    </BrowserRouter>
  )
}
