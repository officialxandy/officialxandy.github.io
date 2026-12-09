import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLink, Artwork, Reveal, StatusTag } from '../components/primitives'
import { usePageMeta } from '../lib/seo'
import { FEATURED_PROJECTS, projectBySlug, PROJECTS, SITE } from '../data/site'
import storyArtwork from '../assets/story-artwork.jpg'
import './Detail.css'

export default function ProjectDetail() {
  const { slug } = useParams()
  const project = projectBySlug(slug)

  usePageMeta({
    title: project ? project.title : 'Project',
    description: project?.summary ?? '',
    path: `/gallery/${slug ?? ''}`,
    jsonLd: project
      ? {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: project.title,
          description: project.summary,
          creator: { '@type': 'Person', name: SITE.legalName },
          genre: project.category,
        }
      : undefined,
  })

  if (!project) return <Navigate to="/gallery" replace />

  const currentIndex = PROJECTS.findIndex((p) => p.slug === project.slug)
  const next = PROJECTS[(currentIndex + 1) % PROJECTS.length]
  const prev = PROJECTS[(currentIndex - 1 + PROJECTS.length) % PROJECTS.length]
  const related = PROJECTS.filter((p) => p.slug !== project.slug).slice(0, 3)

  return (
    <article className="detail">
      <div className="detail__bar">
        <div className="shell detail__bar-inner">
          <Link to="/gallery" className="detail__back">
            <span aria-hidden="true">←</span> Back to the gallery
          </Link>
          <div className="detail__bar-nav">
            <Link to={`/gallery/${prev.slug}`} aria-label={`Previous: ${prev.title}`}>
              <span aria-hidden="true">←</span> <span className="detail__bar-name">{prev.title}</span>
            </Link>
            <span className="detail__bar-sep" aria-hidden="true">/</span>
            <Link to={`/gallery/${next.slug}`} aria-label={`Next: ${next.title}`}>
              <span className="detail__bar-name">{next.title}</span> <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>

      <header className="detail__head shell">
        <Reveal>
          <p className="label">
            <span className="detail__index">{project.index}</span> {project.category}
          </p>
          <h1 className="detail__title display">{project.displayTitle}</h1>
        </Reveal>
        <Reveal delay={1} className="detail__summary">
          <p className="lede">{project.summary}</p>
          <div className="detail__status">
            <StatusTag status={project.status} note={project.statusNote} />
          </div>
        </Reveal>
      </header>

      <div className="detail__stage">
        <div className="shell">
          <figure className="detail__plinth">
            <Reveal className="detail__frame">
              <div className="detail__mat">
                <Artwork name={project.artwork} alt={project.alt} eager />
              </div>
            </Reveal>
            <figcaption className="detail__plaque">
              <span className="detail__plaque-num">Plate {project.index}</span>
              <span>{project.displayTitle}</span>
              <span className="detail__plaque-meta">{project.category}</span>
              <span className="detail__plaque-meta">Original cover artwork</span>
            </figcaption>
          </figure>

          <div className="detail__cols">
            <aside className="detail__meta">
              <div className="detail__meta-block">
                <p className="label">Role</p>
                <p>{project.role}</p>
              </div>
              <div className="detail__meta-block">
                <p className="label">Status</p>
                <p>
                  {project.status} — {project.statusNote}
                </p>
              </div>
              <div className="detail__meta-block">
                <p className="label">Year</p>
                <p>{project.yearLabel}</p>
              </div>
              <div className="detail__meta-block">
                <p className="label">Built with</p>
                <ul className="detail__stack">
                  {project.stack.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="detail__meta-block">
                <p className="label">Links</p>
                {project.links.length ? (
                  <ul className="detail__links">
                    {project.links.map((l) => (
                      <li key={l.href}>
                        <a href={l.href} target="_blank" rel="noreferrer noopener">
                          {l.label} <span aria-hidden="true">↗</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="detail__no-link">No public link yet — this work is still in the studio.</p>
                )}
              </div>
            </aside>

            <div className="detail__story">
              <p className="label">The story</p>
              {project.story.map((para, i) => (
                <Reveal key={i} delay={(i % 3) as 0 | 1 | 2}>
                  <p className={i === 0 ? 'detail__story-lede' : 'body-copy'}>{para}</p>
                </Reveal>
              ))}

              {project.links.length > 0 && (
                <Reveal className="detail__story-cta">
                  <a className="btn" href={project.links[0].href} target="_blank" rel="noreferrer noopener">
                    {project.links[0].label} <span aria-hidden="true">↗</span>
                  </a>
                </Reveal>
              )}
            </div>
          </div>

          {project.media.length > 1 && (
            <div className="detail__gallery">
              {project.media.slice(1).map((m) =>
                m.kind === 'asset' ? (
                  <figure key={m.src} className="detail__asset">
                    <img src={storyArtwork} alt={m.alt} loading="lazy" />
                    {m.caption && <figcaption>{m.caption}</figcaption>}
                  </figure>
                ) : null,
              )}
            </div>
          )}
        </div>
      </div>

      <section className="detail__honesty">
        <div className="shell detail__honesty-inner">
          <p className="label">A note on honesty</p>
          <p className="detail__honesty-copy">
            No invented screenshots, no borrowed statistics, no features that are not built. Where a project is
            unfinished, this page says so — and where there is nothing public yet, there is no link.
          </p>
          <ArrowLink to="/projects">See every project, with statuses</ArrowLink>
        </div>
      </section>

      <section className="section detail__next">
        <div className="shell">
          <div className="detail__next-head">
            <p className="label">Continue through the exhibition</p>
            <div className="detail__next-controls">
              <Link to={`/gallery/${prev.slug}`} className="link-arrow">
                <span aria-hidden="true">←</span> {prev.title}
              </Link>
              <Link to={`/gallery/${next.slug}`} className="link-arrow">
                Next · {next.title} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
          <div className="detail__related">
            {related.map((p) => (
              <Link key={p.slug} to={`/gallery/${p.slug}`} className="related-card hover-zoom">
                <span className="related-card__art">
                  <Artwork name={p.thumb} alt="" />
                </span>
                <span className="related-card__title">{p.title}</span>
                <span className="related-card__cat">{p.category}</span>
              </Link>
            ))}
          </div>
          <p className="detail__related-note">
            {FEATURED_PROJECTS.length} featured works on the wall.
          </p>
        </div>
      </section>
    </article>
  )
}
