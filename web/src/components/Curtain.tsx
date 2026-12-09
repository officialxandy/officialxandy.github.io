import { useEffect, useState } from 'react'
import './Curtain.css'

/**
 * A brief, editorial loading curtain. It never blocks: it lifts as soon as the
 * document is interactive (or after a short maximum), so the gallery is always
 * reachable even on a slow connection.
 */
export default function Curtain() {
  const [lifted, setLifted] = useState(false)

  useEffect(() => {
    const min = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 620
    const start = performance.now()
    let done = false

    const lift = () => {
      if (done) return
      done = true
      const wait = Math.max(0, min - (performance.now() - start))
      window.setTimeout(() => {
        setLifted(true)
        document.documentElement.classList.add('is-loaded')
      }, wait)
    }

    if (document.readyState === 'complete') lift()
    else {
      window.addEventListener('load', lift, { once: true })
      window.setTimeout(lift, 2600)
    }
    return () => window.removeEventListener('load', lift)
  }, [])

  return (
    <div className={`curtain${lifted ? ' is-lifted' : ''}`} aria-hidden="true">
      <div className="curtain__inner">
        <p className="curtain__mark">
          <span>OFFICIAL</span> <span className="curtain__x">XANDY</span>
        </p>
        <p className="curtain__sub">A digital exhibition</p>
        <span className="curtain__bar" />
      </div>
    </div>
  )
}
