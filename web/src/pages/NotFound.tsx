import { Link } from 'react-router-dom'
import { usePageMeta } from '../lib/seo'
import './NotFound.css'

export default function NotFound() {
  usePageMeta({
    title: 'Page not found',
    description: 'This frame is not hanging here. Return to the gallery.',
    path: '/404',
  })

  return (
    <section className="notfound">
      <div className="shell notfound__inner">
        <p className="label">404 — not on this wall</p>
        <h1 className="notfound__code serif">404</h1>
        <p className="notfound__copy">
          The piece you were looking for is not hanging here. It may have moved, or it may not exist yet — which, in
          this studio, is always possible.
        </p>
        <div className="notfound__links">
          <Link className="btn" to="/gallery">Return to the gallery</Link>
          <Link className="link-arrow" to="/">Back to the entrance <span className="link-arrow__glyph" aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
  )
}
