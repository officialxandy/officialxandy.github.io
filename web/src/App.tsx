import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import PageTransition from './components/PageTransition'
import { SiteFooter, SiteHeader } from './components/Chrome'
import Home from './pages/Home'
import GalleryPage from './pages/GalleryPage'

// the entrance and the gallery travel with the first bundle; the rest arrive on demand
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const About = lazy(() => import('./pages/About'))
const Projects = lazy(() => import('./pages/Projects'))
const Archive = lazy(() => import('./pages/Archive'))
const ArchiveDetail = lazy(() => import('./pages/ArchiveDetail'))
const Press = lazy(() => import('./pages/Press'))
const Contact = lazy(() => import('./pages/Contact'))
const NotFound = lazy(() => import('./pages/NotFound'))

function RouteFallback({ onMount }: { onMount?: (v: boolean) => void }) {
  useEffect(() => {
    onMount?.(true)
  }, [onMount])
  return (
    <div className="route-fallback" aria-hidden="true">
      <span />
    </div>
  )
}

function SuspenseBoundaryReset({
  pathname,
  onSettle,
  children,
}: {
  pathname: string
  onSettle: () => void
  children: ReactNode
}) {
  useEffect(() => {
    onSettle()
  }, [pathname, onSettle])
  return <>{children}</>
}

/**
 * Keeps the scroll position with each history entry (in `history.state`, which
 * the browser preserves across back/forward) and re-applies it after a lazy
 * route has finished growing the document.
 */
function ScrollManager() {
  const { pathname, search } = useLocation()
  const navType = useNavigationType()
  const lastPath = useRef(pathname)
  const lastSearch = useRef(search)

  useEffect(() => {
    const pathChanged = lastPath.current !== pathname
    const searchChanged = lastSearch.current !== search
    lastPath.current = pathname
    lastSearch.current = search

    // back/forward keep the browser's own restoration
    if (navType === 'POP' || window.location.hash) return

    if (pathChanged) {
      window.scrollTo(0, 0)
      return
    }
    // Staying on the same page. `?on=slug` is the wall remembering which frame
    // you stand in front of — state, not a journey, so the reader must not
    // move. Anything else on the same path (the nav link for the page you are
    // already on) is a deliberate "take me back to the top".
    if (!searchChanged) window.scrollTo(0, 0)
  }, [pathname, search, navType])

  return null
}

function ScrollTriggerPolyfill() {
  // in-page links such as #contact-faq should still work with the router
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest?.('a[href^="#"]')
      if (!a) return
      const id = a.getAttribute('href')!.slice(1)
      const el = document.getElementById(id)
      if (!el) return
      e.preventDefault()
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      history.replaceState(null, '', `#${id}`)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  return null
}

function HomeLinkBridge() {
  // in-page links that live on the home route (e.g. /#press) still need to
  // scroll after the route's reveal animation settles
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(hash.slice(1))
    if (!el) return
    const t = window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 420)
    return () => window.clearTimeout(t)
  }, [hash, pathname, key])
  return null
}

export default function App() {
  const { pathname } = useLocation()
  // reserve the viewport while a next route streams in, so the footer never jumps
  const [pending, setPending] = useState(false)

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <ScrollManager />
      <HomeLinkBridge />
      <ScrollTriggerPolyfill />
      <main id="main" className={pending ? 'is-pending' : undefined}>
        <PageTransition>
          <Suspense fallback={<RouteFallback onMount={setPending} />}>
            <SuspenseBoundaryReset pathname={pathname} onSettle={() => setPending(false)}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/gallery/:slug" element={<ProjectDetail />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/archive" element={<Archive />} />
                <Route path="/archive/:slug" element={<ArchiveDetail />} />
                <Route path="/press" element={<Press />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </SuspenseBoundaryReset>
          </Suspense>
        </PageTransition>
      </main>
      {pending ? null : <SiteFooter />}
    </>
  )
}
