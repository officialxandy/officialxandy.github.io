import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * A quiet veil between pages: the outgoing view fades, the route swaps,
 * the incoming view rises into place. Scroll resets behind the veil so the
 * new page never snaps into frame.
 */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const [displayed, setDisplayed] = useState(location)
  const [phase, setPhase] = useState<'in' | 'out'>('in')
  const first = useRef(true)

  useEffect(() => {
    if (location.pathname === displayed.pathname) {
      if (location.hash) {
        const t = window.setTimeout(() => {
          document.querySelector(location.hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 260)
        return () => window.clearTimeout(t)
      }
      if (location.pathname !== '/' || location.key !== displayed.key) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      }
      setDisplayed(location)
      return
    }
    setPhase('out')
    const t = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      setDisplayed(location)
      setPhase('in')
    }, 300)
    return () => window.clearTimeout(t)
  }, [location, displayed])

  useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      document.documentElement.classList.add('is-ready')
    }
  }, [])

  return (
    <div className={`page ${phase === 'out' ? 'page--out' : 'page--in'}`} key={displayed.pathname}>
      {children}
    </div>
  )
}
