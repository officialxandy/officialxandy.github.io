import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Gallery from '../components/Gallery'
import { ArrowLink, Artwork, Reveal, SectionHead, StatusTag } from '../components/primitives'
import { usePageMeta, personJsonLd } from '../lib/seo'
import { ARCHIVE, FEATURED_PROJECTS, PRESS, PROJECTS, SITE, SOCIALS } from '../data/site'
import portraitSquare from '../assets/portrait-square.jpg'
import './Home.css'

const MARQUEE = ['3D web experiences', 'AI experiments', 'African folklore', 'Digital products', 'Storytelling', 'Websites', 'Interfaces']

export default function Home() {
  usePageMeta({
    title: `${SITE.name} — ${SITE.legalName}`,
    description: SITE.description,
    path: '/',
    jsonLd: personJsonLd,
  })

  const heroRef = useRef<HTMLElement>(null)
  const portraitRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const { hash } = useLocation()

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 60)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!hash) return
    const id = hash.slice(1)
    const t = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 700)
    return () => window.clearTimeout(t)
  }, [hash])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const y = window.scrollY
        const h = window.innerHeight
        if (y < h * 1.2 && portraitRef.current) {
          portraitRef.current.style.transform = `translate3d(0, ${y * 0.06}px, 0)`
        }
        if (heroRef.current) heroRef.current.style.setProperty('--hero-y', `${Math.min(y, h)}px`)
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const liveProject = PROJECTS[0]

  return (
    <>
      {/* ================= HERO ================= */}
      <section className={`hero${ready ? ' is-ready' : ''}`} ref={heroRef} aria-label="Introduction">
        <div className="hero__lines" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <div className="shell hero__inner">
          <div className="hero__copy">
            <p className="hero__meta">
              <span className="hero__meta-dot" aria-hidden="true" />
              <span>Independent digital creator</span>
              <span className="hero__slash" aria-hidden="true">/</span>
              <span>Nigeria</span>
            </p>

            <h1 className="hero__title" aria-label="OFFICIAL XANDY">
              <span className="hero__word hero__word--official">OFFICIAL</span>
              <span className="hero__word hero__word--xandy">
                XANDY<span className="hero__period">.</span>
              </span>
            </h1>

            <p className="hero__tagline">{SITE.tagline}</p>
            <p className="hero__intro">{SITE.intro}</p>

            <div className="hero__actions">
              <Link className="btn" to="/gallery">
                Enter the gallery
                <span aria-hidden="true">→</span>
              </Link>
              <a className="hero__mail" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>
            </div>
          </div>

          <figure className="hero__portrait">
            <div className="hero__portrait-frame" ref={portraitRef}>
              <img
                src={portraitSquare}
                alt="Francis Chinonso Ikedinobi — OFFICIAL XANDY. A placeholder portrait, ready to be replaced with a real photograph."
                width={900}
                height={900}
                fetchPriority="high"
              />
              <span className="hero__portrait-mark" aria-hidden="true">
                FX
              </span>
              <figcaption className="hero__portrait-cap">
                <span>Francis Chinonso Ikedinobi</span>
                <span className="hero__portrait-loc">Calabar, Nigeria</span>
              </figcaption>
            </div>
            <p className="hero__portrait-note">
              Placeholder portrait — replace <code>/src/assets/portrait-square.jpg</code> with a real photograph.
            </p>
          </figure>
        </div>

        <div className="hero__bottom shell">
          <a className="hero__scroll" href="#exhibition">
            <span className="hero__scroll-label">Scroll</span>
            <span className="hero__scroll-line" aria-hidden="true" />
          </a>
          <p className="hero__index">INDEX — 01 Home · 02 Gallery · 03 Story</p>
        </div>
      </section>

      {/* ================= MARQUEE ================= */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[0, 1].map((copy) => (
            <div className="marquee__group" key={copy}>
              {MARQUEE.map((word) => (
                <span key={word + copy}>
                  {word}
                  <span className="marquee__sep">·</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ================= GALLERY ================= */}
      <div id="exhibition">
        <Gallery items={FEATURED_PROJECTS} basePath="" />
      </div>

      {/* ================= STORY ================= */}
      <section className="section section--paper home-story">
        <div className="shell">
          <div className="split">
            <div className="home-story__media">
              <Reveal className="home-story__plate">
                <div className="hover-zoom">
                  <img
                    src={portraitSquare}
                    alt="Francis Chinonso Ikedinobi, portrait placeholder for the About page."
                    width={900}
                    height={900}
                    loading="lazy"
                  />
                </div>
                <div className="home-story__caption">
                  <p className="label">The maker</p>
                  <p>Francis Chinonso Ikedinobi<br />Pure Chemistry, UNICAL — building in public.</p>
                </div>
              </Reveal>
              <Reveal className="home-story__fact" delay={2}>
                <p className="home-story__fact-num">2026</p>
                <p className="home-story__fact-label">Profiled by Neusroom for retelling African legends from a phone.</p>
              </Reveal>
            </div>

            <div className="home-story__body">
              <Reveal>
                <p className="label">02 — My story</p>
                <h2 className="home-story__title display">
                  A builder, a student,
                  <br />
                  a <em className="serif-italic">storyteller</em>.
                </h2>
              </Reveal>
              <Reveal delay={1}>
                <p className="body-copy">
                  I am Francis — OFFICIAL XANDY. I grew up between Ora-Eri in Anambra and Calabar in Cross River, and I
                  studied Pure Chemistry at the University of Calabar. The lab gave me method; the browser gave me
                  reach.
                </p>
                <p className="body-copy">
                  I build websites and digital products, run experiments with artificial intelligence, and direct
                  XandyCore — a series that retells rare African legends for a phone screen. My work tries to be useful
                  first, beautiful second, and honest always.
                </p>
              </Reveal>
              <Reveal delay={2} className="home-story__links">
                <ArrowLink to="/about">Read the full story</ArrowLink>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ================= CAPABILITIES ================= */}
      <section className="section section--ivory home-craft">
        <div className="shell">
          <SectionHead
            index="03"
            eyebrow="What I do"
            title={
              <>
                Four rooms of
                <br />
                <em className="serif-italic">one practice</em>.
              </>
            }
            aside={
              <p className="body-copy">
                Everything here is made by the same pair of hands — from the first sketch of a layout to the last line
                of deployment. The work ranges across code, image and story.
              </p>
            }
          />
          <div className="home-craft__grid">
            {[
              { n: '01', t: 'Websites & products', d: 'Fast, accessible, editorial builds — designed and coded end to end.' },
              { n: '02', t: '3D experiences', d: 'Browser-based worlds built for real phones and real connections.' },
              { n: '03', t: 'AI experiments', d: 'Generative video, assistants, prompts, and the honest edges of the tools.' },
              { n: '04', t: 'Digital storytelling', d: 'African folklore adapted for the screen, episode by episode.' },
            ].map((c, i) => (
              <Reveal key={c.n} className="home-craft__cell" delay={(i % 4) as 0 | 1 | 2 | 3}>
                <p className="label">{c.n}</p>
                <h3 className="home-craft__title">{c.t}</h3>
                <p className="home-craft__body">{c.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FEATURED PROJECT ================= */}
      <section className="section home-feature">
        <div className="shell">
          <div className="home-feature__grid">
            <div className="home-feature__media">
              <Reveal>
                <Link to={`/gallery/${liveProject.slug}`} className="home-feature__art hover-zoom" aria-label="Open UNICAL Life 3D">
                  <Artwork name="unical" alt={liveProject.alt} />
                </Link>
              </Reveal>
              <div className="home-feature__art-meta">
                <p className="label">Plate 01 — UNICAL Life 3D</p>
                <p>Original cover artwork</p>
              </div>
            </div>
            <div className="home-feature__copy">
              <Reveal>
                <p className="label">04 — Live now</p>
                <h2 className="home-feature__title display">
                  The campus,
                  <br />
                  <em className="serif-italic">rendered</em>.
                </h2>
              </Reveal>
              <Reveal delay={1}>
                <p className="lede">
                  UNICAL Life 3D is a 3D interactive campus experience built around the University of Calabar —
                  eight semesters of money, study and daily student life, played free in the browser.
                </p>
                <div className="home-feature__status">
                  <StatusTag status="Live" note="Free · no install" />
                </div>
                <div className="home-feature__actions">
                  <a className="btn" href="https://unical-life.web.app/" target="_blank" rel="noreferrer noopener">
                    Play UNICAL Life 3D
                    <span aria-hidden="true">↗</span>
                  </a>
                  <Link className="btn btn--ghost" to={`/gallery/${liveProject.slug}`}>
                    Read the project page
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ================= ARCHIVE STRIP ================= */}
      <section className="home-archive section--paper" aria-labelledby="home-archive-title">
        <div className="shell home-archive__inner">
          <div className="home-archive__head">
            <p className="label">05 — The creative archive</p>
            <h2 id="home-archive-title" className="home-archive__title display">
              Things made <em className="serif-italic">between</em> the rooms.
            </h2>
            <Link to="/archive" className="link-arrow">
              Enter the archive <span className="link-arrow__glyph" aria-hidden="true">→</span>
            </Link>
          </div>
          <ul className="home-archive__row">
            {ARCHIVE.slice(0, 4).map((piece) => (
              <li key={piece.slug}>
                <Link to={`/archive/${piece.slug}`} className="home-archive__card hover-zoom">
                  <span className="home-archive__art">
                    <Artwork name={piece.thumb} alt="" />
                  </span>
                  <span className="home-archive__meta">{piece.category}</span>
                  <span className="home-archive__name">{piece.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ================= PRESS ================= */}
      <section className="section section--ink home-press" id="press">
        <div className="shell">
          <SectionHead
            index="06"
            eyebrow="Press & media"
            title={
              <>
                The story,
                <br />
                told by <em className="serif-italic">others</em>.
              </>
            }
            aside={
              <p className="body-copy">
                Two publications have covered the work so far — a profile on retelling legends from a phone, and a
                national report on AI as a new path to jobs. Verified links only.
              </p>
            }
          />
          <div className="home-press__list">
            {PRESS.map((p, i) => (
              <Reveal key={p.slug} className="home-press__item" delay={i as 0 | 1}>
                <a href={p.href} target="_blank" rel="noreferrer noopener" className="home-press__link">
                  <span className="home-press__pub">{p.publication}</span>
                  <span className="home-press__headline">{p.headline}</span>
                  <span className="home-press__date">
                    {p.date} <span aria-hidden="true">↗</span>
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
          <Reveal className="home-press__more">
            <ArrowLink to="/press" invert>
              Enter the press archive
            </ArrowLink>
          </Reveal>
        </div>
      </section>

      {/* ================= SOCIAL ================= */}
      <section className="section section--ivory home-social">
        <div className="shell">
          <div className="split">
            <Reveal>
              <p className="label">07 — Social connections</p>
              <h2 className="home-social__title display">
                One handle,
                <br />
                <em className="serif-italic">everywhere</em>.
              </h2>
              <p className="body-copy home-social__lede">
                Every social identity I keep uses the same handle:{' '}
                <strong>{SITE.handle}</strong>. Some profiles are live; the rest are held open until the exact link is
                confirmed.
              </p>
              <ArrowLink to="/contact#social">All channels &amp; contact</ArrowLink>
            </Reveal>
            <div className="home-social__list">
              {SOCIALS.slice(0, 6).map((s, i) => (
                <Reveal key={s.label} className="home-social__row" delay={(i % 4) as 0 | 1 | 2 | 3}>
                  {s.href ? (
                    <a href={s.href} target="_blank" rel="noreferrer noopener">
                      <span>{s.label}</span>
                      <span className="home-social__handle">{s.handle}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    <span className="is-placeholder">
                      <span>{s.label}</span>
                      <span className="home-social__handle">{s.handle}</span>
                      <span className="home-social__soon">link pending</span>
                    </span>
                  )}
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
