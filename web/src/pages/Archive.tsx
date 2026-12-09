import { Link } from 'react-router-dom'
import { Artwork, Reveal, StatusTag } from '../components/primitives'
import { usePageMeta } from '../lib/seo'
import { ARCHIVE } from '../data/site'
import './Archive.css'

export default function Archive() {
  usePageMeta({
    title: 'Creative Archive',
    description:
      'The creative archive — African folklore episodes, AI-generated content, visual studies and experiments. A gallery built to grow.',
    path: '/archive',
  })

  return (
    <>
      <section className="archive-intro">
        <div className="shell">
          <div className="archive-intro__grid">
            <div>
              <p className="label">The creative archive</p>
              <h1 className="page-intro__title display">
                Things made
                <br />
                <em>between</em> the rooms.
              </h1>
            </div>
            <div className="archive-intro__aside">
              <p className="page-intro__lede">
                Folklore episodes, visual studies, sound, experiments — work that does not fit a product page but is
                part of the practice. Each piece is a card; each card opens.
              </p>
              <p className="archive-intro__note">
                Built to grow: a new piece is one entry in <code>ARCHIVE</code>, no redesign required.
              </p>
            </div>
          </div>
          <div className="archive-meta">
            <span className="label">{ARCHIVE.length} pieces</span>
            <span className="label">Folklore · Studies · Sound</span>
            <span className="label">Always growing</span>
          </div>
        </div>
      </section>

      <section className="archive-grid">
        <div className="shell">
          <ul className="archive-grid__list">
            {ARCHIVE.map((piece, i) => (
              <Reveal as="li" key={piece.slug} className={`archive-card${i === 0 ? ' archive-card--wide' : ''}`} delay={(i % 3) as 0 | 1 | 2}>
                <Link to={`/archive/${piece.slug}`} className="archive-card__link">
                  <span className="archive-card__art">
                    <Artwork name={piece.thumb} alt={piece.alt} />
                    <span className="archive-card__index">{piece.index}</span>
                  </span>
                  <span className="archive-card__meta">
                    <span className="archive-card__cat">{piece.category}</span>
                    <StatusTag status={piece.status} />
                  </span>
                  <span className="archive-card__title">{piece.title}</span>
                  <span className="archive-card__summary">{piece.summary}</span>
                  <span className="archive-card__cta">
                    View piece <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="archive-future">
        <div className="shell archive-future__inner">
          <p className="label">Room for more</p>
          <p className="archive-future__copy">
            New work — video pieces, visual essays, AI studies — will appear here as it is finished. The archive keeps
            the same wall: one card, one page, no pressure to call something finished before it is.
          </p>
        </div>
      </section>
    </>
  )
}
