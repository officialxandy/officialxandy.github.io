import { Link } from 'react-router-dom'
import { ArrowLink, Reveal, SectionHead } from '../components/primitives'
import { usePageMeta, personJsonLd } from '../lib/seo'
import { CAPABILITIES, SITE, TIMELINE } from '../data/site'
import portraitSquare from '../assets/portrait-square.jpg'
import storyArtwork from '../assets/story-artwork.jpg'
import './About.css'

export default function About() {
  usePageMeta({
    title: 'My Story',
    description:
      'The story of Francis Chinonso Ikedinobi — OFFICIAL XANDY. A Pure Chemistry student at the University of Calabar building websites, AI experiments and African folklore for the screen.',
    path: '/about',
    jsonLd: personJsonLd,
  })

  return (
    <>
      <section className="about-intro">
        <div className="shell">
          <p className="label">About — the story</p>
          <h1 className="page-intro__title display about-intro__title">
            Francis Chinonso
            <br />
            Ikedinobi.
            <span className="about-intro__alias">Known as <em>OFFICIAL XANDY</em>.</span>
          </h1>
          <div className="about-intro__meta">
            <span className="label">{SITE.location}</span>
            <span className="label">{SITE.school}</span>
            <span className="label">Independent creator</span>
          </div>
        </div>
      </section>

      <section className="about-portrait">
        <div className="shell about-portrait__grid">
          <figure className="about-portrait__figure">
            <Reveal>
              <div className="about-portrait__frame">
                <img
                  src={portraitSquare}
                  alt="Francis Chinonso Ikedinobi — portrait placeholder, to be replaced with a real photograph."
                  width={900}
                  height={900}
                />
              </div>
            </Reveal>
            <figcaption className="about-portrait__cap">
              <p className="label">The portrait</p>
              <p>
                A placeholder, on purpose. This frame is built to hold a real photograph of me — drop it in at{' '}
                <code>/src/assets/portrait-square.jpg</code> and the whole site updates.
              </p>
            </figcaption>
          </figure>

          <div className="about-portrait__copy">
            <Reveal>
              <p className="about-portrait__opening">
                I build things that do not exist yet, mostly because I wanted to use them.
              </p>
            </Reveal>
            <Reveal delay={1}>
              <p className="body-copy">
                I am from Ora-Eri in Aguata LGA, Anambra State, and I was born and raised in Calabar, Cross River
                State. Two places, two rhythms, one lesson: meaning travels. I carry that into everything I make.
              </p>
              <p className="body-copy">
                By day I am a 300-level Pure Chemistry student at the University of Calabar. Outside the lecture hall,
                I am a builder — websites, interactive experiences, AI experiments, and a folklore series that began on
                my phone. The two lives are the same life. Chemistry taught me method and patience; the browser taught
                me speed and reach.
              </p>
            </Reveal>
            <Reveal delay={2} className="about-portrait__sign">
              <p className="about-portrait__signature">Francis C. Ikedinobi</p>
              <p className="label">Calabar, Nigeria</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section section--paper about-story">
        <div className="shell">
          <SectionHead
            index="01"
            eyebrow="How it started"
            title={
              <>
                Technology, then
                <br />
                <em className="serif-italic">everything else</em>.
              </>
            }
            aside={
              <p className="body-copy">
                My interest in technology did not arrive as a career plan. It arrived as curiosity — what happens if I
                try this? That question has never really left.
              </p>
            }
          />
          <div className="about-story__grid">
            <Reveal className="about-story__prose">
              <p className="body-copy about-story__lead">
                It began with the small, ordinary wonder of a page that could be changed by anyone who wanted to learn
                how. I was a student with a phone and an internet connection, and the internet was full of doors.
              </p>
              <p className="body-copy">
                I started with websites. Then the websites got better — interfaces, layout, motion — and I discovered
                that a page could feel like a room. From there it was interactive 3D in the browser, then digital
                products, then artificial intelligence: not as a buzzword, but as another material to build with.
              </p>
              <p className="body-copy">
                I kept building in public. UNICAL Life 3D became a campus you could walk through. XandyCore became a
                series of legends retold on a phone screen. The experiments behind the scenes became Xandy Drive and
                the assistant projects — Zan D and Xandy 404 Bot.
              </p>
              <p className="body-copy">
                Somewhere in that process I stopped thinking of myself as someone learning to code and started thinking
                of myself as a maker with a practice. That is what OFFICIAL XANDY is: not a logo, but the name I put on
                the work.
              </p>
            </Reveal>

            <div className="about-story__aside">
              <Reveal className="about-story__room">
                <img src={storyArtwork} alt="Original XandyCore concept artwork — a riverside village at dusk." loading="lazy" />
                <p>
                  Original concept artwork from XandyCore — the storytelling wing of the practice, where African
                  folklore meets animation and AI.
                </p>
              </Reveal>
              <Reveal className="about-story__note" delay={2}>
                <p className="label">A principle</p>
                <p>
                  “If it isn’t real yet, I say so.” Every project on this site is described at the stage it is actually
                  at — in build, in progress, or complete.
                </p>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section className="section about-timeline-section">
        <div className="shell">
          <SectionHead
            index="02"
            eyebrow="The journey"
            title={
              <>
                A timeline,
                <br />
                not a <em className="serif-italic">résumé</em>.
              </>
            }
            aside={
              <p className="body-copy">
                Only what can be shown is dated here. No invented awards, no borrowed milestones — just the visible
                markers of a practice being built one room at a time.
              </p>
            }
          />
          <ol className="about-timeline">
            {TIMELINE.map((t, i) => (
              <Reveal as="li" key={t.title} className={`about-timeline__item${t.tone === 'quiet' ? ' is-quiet' : ''}`} delay={(i % 3) as 0 | 1 | 2}>
                <span className="about-timeline__when">{t.when}</span>
                <div className="about-timeline__body">
                  <h3 className="about-timeline__title">{t.title}</h3>
                  <p className="about-timeline__copy">{t.body}</p>
                  {t.href && (
                    <a className="about-timeline__link" href={t.href} target="_blank" rel="noreferrer noopener">
                      {t.linkLabel} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--ivory about-craft">
        <div className="shell">
          <SectionHead
            index="03"
            eyebrow="The practice"
            title={
              <>
                What the
                <br />
                <em className="serif-italic">hands do</em>.
              </>
            }
            aside={<p className="body-copy">One person, four disciplines, one standard: useful first, beautiful second, honest always.</p>}
          />
          <ul className="about-craft__list">
            {CAPABILITIES.map((c, i) => (
              <Reveal as="li" key={c.index} className="about-craft__row" delay={(i % 4) as 0 | 1 | 2 | 3}>
                <span className="about-craft__num">{c.index}</span>
                <h3 className="about-craft__title">{c.title}</h3>
                <p className="about-craft__body">{c.body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="about-cta">
        <div className="shell about-cta__inner">
          <Reveal>
            <p className="label">Next</p>
            <h2 className="about-cta__title display">
              The work is
              <br />
              the <em className="serif-italic">introduction</em>.
            </h2>
          </Reveal>
          <Reveal delay={1} className="about-cta__links">
            <ArrowLink to="/gallery">Walk through the gallery</ArrowLink>
            <Link to="/press" className="about-cta__press">
              Or read what the press wrote <span aria-hidden="true">→</span>
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  )
}
