import { Link } from 'react-router-dom'
import SignInGateLink from './SignInGateLink'

function InstagramIcon() {
  return (
    <svg className="footer__icon footer__icon--instagram" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.95" />
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg className="footer__icon footer__icon--github" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 2.2c-5.41 0-9.8 4.39-9.8 9.8 0 4.33 2.81 8 6.7 9.3.49.09.67-.21.67-.47 0-.23-.01-.85-.01-1.67-2.73.59-3.3-1.32-3.3-1.32-.45-1.13-1.09-1.43-1.09-1.43-.89-.61.07-.6.07-.6.98.07 1.5 1.01 1.5 1.01.87 1.5 2.29 1.07 2.85.82.09-.63.34-1.07.62-1.31-2.18-.25-4.47-1.09-4.47-4.85 0-1.07.38-1.95 1.01-2.63-.1-.25-.44-1.25.1-2.6 0 0 .82-.26 2.7 1.01A9.4 9.4 0 0 1 12 6.8c.83 0 1.67.11 2.45.33 1.87-1.27 2.69-1.01 2.69-1.01.54 1.35.2 2.35.1 2.6.63.68 1.01 1.56 1.01 2.63 0 3.77-2.29 4.6-4.48 4.84.35.3.67.9.67 1.82 0 1.31-.01 2.37-.01 2.69 0 .26.18.57.67.47 3.88-1.3 6.68-4.97 6.68-9.3 0-5.41-4.39-9.8-9.8-9.8Z" />
    </svg>
  )
}

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__socials" aria-label="Social links">
          <a
            href="https://www.instagram.com/_.hackstreetboys"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
          >
            <InstagramIcon />
          </a>
          <a
            href="https://github.com/hackstreetboysltd"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
          >
            <GitHubIcon />
          </a>
        </div>
        <nav className="footer__links" aria-label="Footer">
          <SignInGateLink to="/products">Products</SignInGateLink>
          <Link to="/about">About us</Link>
          <Link to="/collaborate">Collaborate</Link>
        </nav>
      </div>
      <div className="footer__bottom">
        <p className="footer__legal">
          <span className="footer__legal-full">
            © 2026 Hackstreet Boys Limited
          </span>
          <span className="footer__legal-short">© 2026 Hackstreet</span>
        </p>
      </div>
    </footer>
  )
}
