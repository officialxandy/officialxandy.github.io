import { Artwork, Reveal, SectionHead } from '../components/primitives'
import { usePageMeta } from '../lib/seo'
import { PRESS, SITE } from '../data/site'
import './Press.css'

export default function Press() {
  usePageMeta({
    title: 'Press & Media',
    description:
      'Published coverage of OFFICIAL XANDY — Neusroom and The Nations News. Verified links, real headlines, no invented endorsements.',
    path: '/press',
    type: 'article',
  })

  return (
    <>
      <section className="press-intro">
        <div className="shell">
          <div className="press-intro__grid">
            <div>
              <p className="label">Press & media</p>
              <h1 className="page-intro__title display">
                In print,
                <br />
                in <em>context</em>.
              </h1>
            </div>
            <div>
              <p className="page-intro__lede">
                A small, honest archive of published coverage. Two publications so far — both linked in full, with the
                real headline, the real author and the date. Nothing here is imagined.
              </p>
              <div className="press-intro__meta">
                <span className="label">{PRESS.length} features</span>
                <span className="label">2026</span>
                <span className="label">No embargo</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="press-archive">
        <div className="shell">
          <div className="press-archive__head">
            <span className="label">The clippings</span>
            <span className="label">Publication · Date · Headline</span>
          </div>

          {PRESS.map((item, i) => (
            <Reveal as="article" key={item.slug} className="clipping" delay={(i % 2) as 0 | 1}>
              <div className="clipping__art">
                <Artwork name={item.artwork} alt={item.artworkNote} />
                <span className="clipping__art-note">{item.artworkNote}</span>
              </div>
              <div className="clipping__body">
                <div className="clipping__kicker">
                  <span className="clipping__pub">{item.publication}</span>
                  <span className="dot" aria-hidden="true" />
                  <span className="clipping__date">{item.date}</span>
                  {item.author && (
                    <>
                      <span className="dot" aria-hidden="true" />
                      <span className="clipping__author">By {item.author}</span>
                    </>
                  )}
                </div>
                <h2 className="clipping__headline serif">{item.headline}</h2>
                <p className="clipping__dek">{item.dek}</p>
                {item.pullQuote && <blockquote className="clipping__quote">{item.pullQuote}</blockquote>}
                <ul className="clipping__topics">
                  {item.topics.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <a className="clipping__read" href={item.href} target="_blank" rel="noreferrer noopener">
                  Read the article <span aria-hidden="true">↗</span>
                </a>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section press-future">
        <div className="shell">
          <SectionHead
            eyebrow="The next clipping"
            title={
              <>
                Room for
                <br />
                <em className="serif-italic">more</em>.
              </>
            }
            aside={
              <p className="body-copy">
                Interviews, profiles and mentions are added the moment they run — each with outlet, date, author and a
                direct link. If you are writing about AI in African storytelling or independent software in Nigeria,
                the inbox is open.
              </p>
            }
          />
          <div className="press-future__cta">
            <a className="btn" href={`mailto:${SITE.email}`}>
              Press &amp; interview requests
            </a>
            <span className="press-future__mail">{SITE.email}</span>
          </div>
        </div>
      </section>
    </>
  )
}
