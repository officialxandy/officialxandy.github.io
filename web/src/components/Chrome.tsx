import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { SITE } from '../data/site'

const NAV = [
  { label: 'About', to: '/about' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Projects', to: '/projects' },
  { label: 'Archive', to: '/archive' },
  { label: 'Press', to: '/press' },
  { label: 'Contact', to: '/contact' },
]

export function Wordmark({ invert = false }: { invert?: boolean }) {
  return (
    <span className={`wordmark${invert ? ' wordmark--invert' : ''}`}>
      <span className="wordmark__official">OFFICIAL</span>
      <span className="wordmark__xandy">XANDY</span>
      <span className="wordmark__dot" aria-hidden="true" />
    </span>
  )
}

export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg className="brandmark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="none" stroke="currentColor" strokeOpacity=".35" />
      <path d="M12.5 12.5 27.5 27.5M27.5 12.5 12.5 27.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
    </svg>
  )
}

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.classList.toggle('no-scroll', open)
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
    }
  }, [open])

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="site-header__inner">
        <Link to="/" className="site-header__brand" aria-label={`${SITE.name} — home`}>
          <Mark size={30} />
          <Wordmark />
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <ul>
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={({ isActive }) => (isActive ? 'is-current' : undefined)}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-header__actions">
          <Link to="/contact" className="header-cta">
            Start a conversation
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="mobile-drawer"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="menu-toggle__lines" aria-hidden="true">
              <span />
              <span />
            </span>
            <span className="menu-toggle__label">{open ? 'Close' : 'Menu'}</span>
          </button>
        </div>
      </div>

      <div id="mobile-drawer" className={`drawer${open ? ' is-open' : ''}`} hidden={!open}>
        <div className="drawer__inner">
          <p className="label">Index</p>
          <ul className="drawer__list">
            {[{ label: 'Home', to: '/' } as const, ...NAV].map((item, i) => (
              <li key={item.to} style={{ animationDelay: `${0.06 + i * 0.045}s` }}>
                <NavLink to={item.to} className={({ isActive }) => (isActive ? 'is-current' : undefined)}>
                  <span className="drawer__num">{String(i).padStart(2, '0')}</span>
                  <span className="drawer__label">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="drawer__foot">
            <p className="label">Write to me</p>
            <a href={`mailto:${SITE.email}`} className="drawer__mail">
              {SITE.email}
            </a>
            <p className="drawer__loc">{SITE.location} · Available worldwide</p>
          </div>
        </div>
      </div>
    </header>
  )
}

const FOOTER_NAV = [
  { label: 'Gallery', to: '/gallery' },
  { label: 'Projects', to: '/projects' },
  { label: 'Archive', to: '/archive' },
  { label: 'Press', to: '/press' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

const FOOTER_SOCIAL = [
  { label: 'GitHub', href: 'https://github.com/officialxandy' },
  { label: 'YouTube', href: 'https://www.youtube.com/@xandy_core' },
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61595389551481' },
]

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="site-footer__top">
          <p className="site-footer__invite">
            Creating, building and <em className="serif-italic">exploring</em>
            <br />
            beyond the ordinary.
          </p>
          <a href={`mailto:${SITE.email}`} className="site-footer__mail">
            {SITE.email}
          </a>
        </div>

        <div className="site-footer__grid">
          <div>
            <p className="label">Index</p>
            <ul className="site-footer__links">
              {FOOTER_NAV.map((n) => (
                <li key={n.to}>
                  <Link to={n.to}>{n.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="label">Elsewhere</p>
            <ul className="site-footer__links">
              {FOOTER_SOCIAL.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer noopener">
                    {s.label}
                  </a>
                </li>
              ))}
              <li>
                <Link to="/contact#social">All social channels</Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="label">The studio</p>
            <p className="site-footer__note">
              {SITE.legalName}
              <br />
              {SITE.city}, {SITE.location}
              <br />
              Independent · Est. in public
            </p>
          </div>
          <div>
            <p className="label">Colophon</p>
            <p className="site-footer__note">
              No cookies, no tracking, no template. Built by hand with React &amp; TypeScript. Imagery is original or
              used with honest attribution.
            </p>
          </div>
        </div>

        <div className="site-footer__base">
          <p>
            © {new Date().getFullYear()} {SITE.name} — {SITE.legalName}
          </p>
          <p className="site-footer__handle">handle · {SITE.handle}</p>
        </div>
      </div>
    </footer>
  )
}
