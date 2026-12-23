import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <strong>
          <span className="footer__brand-full">Hackstreet Boys Limited</span>
          <span className="footer__brand-short">Hackstreet</span>
        </strong>
        <nav className="footer__links" aria-label="Footer">
          <Link to="/products">Products</Link>
          <Link to="/about">About us</Link>
          <Link to="/collaborate">Collaborate</Link>
          <Link to="/">
            <span className="footer__top-full">Back to top ↑</span>
            <span className="footer__top-short">Top ↑</span>
          </Link>
        </nav>
      </div>
      <div className="footer__bottom">
        <p className="footer__legal">
          <span className="footer__legal-full">
            © 2026 Hackstreet Boys Limited. Photos from Wikimedia Commons and Pexels.
          </span>
          <span className="footer__legal-short">© 2026 Hackstreet</span>
        </p>
        <div className="footer__socials" aria-label="Social links">
          <a
            href="https://www.instagram.com/_.hackstreetboys"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
          >
            Instagram
          </a>
          <a href="https://github.com/hackstreetboysltd" target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
      </div>
    </footer>
  )
}
