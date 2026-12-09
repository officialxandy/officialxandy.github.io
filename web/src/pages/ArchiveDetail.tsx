import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLink, Artwork, Reveal, StatusTag } from '../components/primitives'
import { usePageMeta } from '../lib/seo'
import { ARCHIVE, archiveBySlug } from '../data/site'
import './ArchiveDetail.css'

export default function ArchiveDetail() {
  const { slug } = useParams()
  const piece = archiveBySlug(slug)

  usePageMeta({
    title: piece ? piece.title : 'Archive',
    description: piece?.summary ?? '',
    path: `/archive/${slug ?? ''}`,
  })

  if (!piece) return <Navigate to="/archive" replace />

  const i = ARCHIVE.findIndex((p) => p.slug === piece.slug)
  const next = ARCHIVE[(i + 1) % ARCHIVE.length]

  return (
    <article className="piece">
      <div className="piece__bar">
        <div className="shell piece__bar-inner">
          <Link to="/archive" className="piece__back">
            <span aria-hidden="true">←</span> The creative archive
          </Link>
          <span className="label">
            Piece {piece.index} of {String(ARCHIVE.length).padStart(2, '0')}
          </span>
        </div>
      </div>

      <div className="shell piece__layout">
        <div className="piece__viewer">
          <Reveal>
            <div className="piece__mat">
              <div className="piece__viewport">
                <Artwork name={piece.artwork} alt={piece.alt} eager />
                {piece.status !== 'Live' && <span className="piece__badge">{piece.status}</span>}
              </div>
            </div>
          </Reveal>
          <p className="piece__viewer-note">
            {piece.watchNote ?? 'A study piece — imagery is the original cover artwork made for this archive.'}
          </p>
        </div>

        <div className="piece__copy">
          <Reveal>
            <p className="label">{piece.category}</p>
            <h1 className="piece__title serif">{piece.title}</h1>
            <div className="piece__status">
              <StatusTag status={piece.status} />
              <span className="piece__year">{piece.yearLabel}</span>
            </div>
            <p className="piece__summary">{piece.summary}</p>
          </Reveal>
          <Reveal delay={1} className="piece__body">
            {piece.body.map((p, idx) => (
              <p className="body-copy" key={idx}>
                {p}
              </p>
            ))}
          </Reveal>
          {piece.links.length > 0 && (
            <Reveal delay={2} className="piece__links">
              {piece.links.map((l) => (
                <a key={l.href} className="btn" href={l.href} target="_blank" rel="noreferrer noopener">
                  {l.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </Reveal>
          )}
          <Reveal className="piece__back-link">
            <ArrowLink to="/archive">Back to the archive</ArrowLink>
          </Reveal>
        </div>
      </div>

      <div className="piece__next">
        <div className="shell piece__next-inner">
          <span className="label">Next piece</span>
          <Link to={`/archive/${next.slug}`} className="piece__next-link">
            <span className="piece__next-title serif">{next.title}</span>
            <span className="piece__next-arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  )
}
