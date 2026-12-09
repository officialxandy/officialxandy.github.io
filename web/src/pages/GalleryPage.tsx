import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Gallery from '../components/Gallery'
import { Reveal, SectionHead, StatusTag, Artwork } from '../components/primitives'
import { usePageMeta } from '../lib/seo'
import { PROJECTS, SITE } from '../data/site'
import './GalleryPage.css'

export default function GalleryPage() {
  // the gallery stage is deeply interactive; keeping the first (intro) screen
  // above the fold means the wall is only mounted once the visitor can see it
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setMounted(true), 90)
    return () => window.clearTimeout(t)
  }, [])

  usePageMeta({
    title: 'The Gallery',
    description:
      'The digital exhibition: a curved wall of original project artworks — UNICAL Life 3D, XandyCore, Zan D AI, Xandy 404 Bot and more.',
    path: '/gallery',
  })

  return (
    <>
      <section className="gallery-intro">
        <div className="shell">
          <p className="label">The exhibition hall</p>
          <h1 className="page-intro__title display">
            Step inside
            <br />
            the <em>gallery</em>.
          </h1>
          <p className="page-intro__lede">
            Seven works hang on a curved wall. Move along it, bring a frame to the centre, then step through to read
            the story behind the work. Each piece has its own cover artwork, made for this space.
          </p>
          <div className="page-intro__meta">
            <span className="label">07 works</span>
            <span className="label">Original covers</span>
            <span className="label gallery-page__hint">Drag · swipe · arrows</span>
          </div>
        </div>
      </section>

      {mounted ? <Gallery items={PROJECTS} basePath="" /> : <div className="gallery-skeleton" aria-hidden="true" />}

      <section className="section gallery-index">
        <div className="shell">
          <SectionHead
            eyebrow="The catalogue"
            title={
              <>
                All works,
                <br />
                in <em className="serif-italic">order</em>.
              </>
            }
            aside={<p className="body-copy">A flat index of everything on the wall — for scanning, linking and quick reading.</p>}
          />
          <ul className="catalogue">
            {PROJECTS.map((p, i) => (
              <Reveal as="li" key={p.slug} className="catalogue__row" delay={(i % 4) as 0 | 1 | 2 | 3}>
                <Link to={`/gallery/${p.slug}`}>
                  <span className="catalogue__num">{p.index}</span>
                  <span className="catalogue__thumb">
                    <Artwork name={p.thumb} alt="" />
                  </span>
                  <span className="catalogue__title">{p.title}</span>
                  <span className="catalogue__cat">{p.category}</span>
                  <StatusTag status={p.status} />
                  <span className="catalogue__arrow" aria-hidden="true">↗</span>
                </Link>
              </Reveal>
            ))}
          </ul>
          <p className="catalogue__note">
            Every artwork on this wall was generated as an original cover for {SITE.name}. No borrowed imagery, no
            stock templates.
          </p>
        </div>
      </section>
    </>
  )
}
