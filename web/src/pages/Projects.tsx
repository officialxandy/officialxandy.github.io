import { Link } from 'react-router-dom'
import { ArrowLink, Artwork, Reveal, SectionHead, StatusTag } from '../components/primitives'
import { usePageMeta } from '../lib/seo'
import { PROJECTS, SITE } from '../data/site'
import './Projects.css'

const LIVE = PROJECTS.filter((p) => p.status === 'Live')
const BUILDING = PROJECTS.filter((p) => p.status === 'In development')
const ONGOING = PROJECTS.filter((p) => p.status === 'Ongoing')

export default function Projects() {
  usePageMeta({
    title: 'Projects',
    description:
      'Every project, with an honest status: UNICAL Life 3D, XandyCore, Zan D AI, Xandy 404 Bot, Xandy Drive and the experiments shelf.',
    path: '/projects',
  })

  return (
    <>
      <section className="projects-intro">
        <div className="shell">
          <div className="projects-intro__grid">
            <div>
              <p className="label">Projects — the index</p>
              <h1 className="page-intro__title display">
                Built, building,
                <br />
                and <em>beginning</em>.
              </h1>
            </div>
            <div>
              <p className="page-intro__lede">
                A working index of everything I have made or am making. Completed projects link out; works in progress
                say exactly that. Nothing on this page is padded.
              </p>
            </div>
          </div>
          <div className="projects-summary">
            <div>
              <span className="projects-summary__num">{String(LIVE.length).padStart(2, '0')}</span>
              <span className="label">Live</span>
            </div>
            <div>
              <span className="projects-summary__num">{String(ONGOING.length).padStart(2, '0')}</span>
              <span className="label">Ongoing</span>
            </div>
            <div>
              <span className="projects-summary__num">{String(BUILDING.length).padStart(2, '0')}</span>
              <span className="label">In development</span>
            </div>
            <div>
              <span className="projects-summary__num">{String(PROJECTS.length).padStart(2, '0')}</span>
              <span className="label">On the wall</span>
            </div>
          </div>
        </div>
      </section>

      <section className="projects-list">
        <div className="shell">
          {PROJECTS.map((p, i) => (
            <Reveal as="article" key={p.slug} className="project-row" delay={(i % 3) as 0 | 1 | 2}>
              <Link to={`/gallery/${p.slug}`} className="project-row__art hover-zoom" aria-label={`Open ${p.title}`}>
                <Artwork name={p.thumb} alt={p.alt} />
                <span className="project-row__index">{p.index}</span>
              </Link>
              <div className="project-row__body">
                <div className="project-row__top">
                  <p className="label">{p.category}</p>
                  <StatusTag status={p.status} />
                </div>
                <h2 className="project-row__title">
                  <Link to={`/gallery/${p.slug}`}>{p.title}</Link>
                </h2>
                <p className="project-row__summary">{p.summary}</p>
                <ul className="project-row__stack">
                  {p.stack.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
                <div className="project-row__actions">
                  <Link className="link-arrow" to={`/gallery/${p.slug}`}>
                    Read the project <span className="link-arrow__glyph" aria-hidden="true">→</span>
                  </Link>
                  {p.links.map((l) => (
                    <a key={l.href} className="project-row__ext" href={l.href} target="_blank" rel="noreferrer noopener">
                      {l.label} <span aria-hidden="true">↗</span>
                    </a>
                  ))}
                </div>
                <p className="project-row__note">{p.statusNote}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section section--ink projects-cta">
        <div className="shell">
          <SectionHead
            eyebrow="Collaborate"
            title={
              <>
                Want to build
                <br />
                <em className="serif-italic">one of these</em>?
              </>
            }
            aside={
              <p className="body-copy">
                I take on web builds, AI experiments and creative collaborations. Send a short note about what you have
                in mind — I read everything and reply personally.
              </p>
            }
          />
          <div className="projects-cta__row">
            <a className="btn btn--invert" href={`mailto:${SITE.email}`}>
              Start a conversation
            </a>
            <ArrowLink to="/gallery" invert>
              Or walk the gallery
            </ArrowLink>
          </div>
        </div>
      </section>
    </>
  )
}
