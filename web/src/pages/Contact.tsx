import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal, SectionHead } from '../components/primitives'
import { usePageMeta } from '../lib/seo'
import { CONTACT_OCCASIONS, SITE, SOCIALS, SOCIAL_NOTE } from '../data/site'
import './Contact.css'

const FORM_ENDPOINT = `https://formsubmit.co/ajax/${SITE.email}`

type FormState = 'idle' | 'sending' | 'sent' | 'error'

export default function Contact() {
  usePageMeta({
    title: 'Contact',
    description:
      'Contact OFFICIAL XANDY — Francis Chinonso Ikedinobi. Collaborations, press, speaking and direct messages. Every social identity uses the handle Official_xandy.',
    path: '/contact',
  })

  const [state, setState] = useState<FormState>('idle')
  const [copied, setCopied] = useState(false)
  const [fields, setFields] = useState({ name: '', email: '', subject: 'Collaboration', message: '' })

  const update = (k: keyof typeof fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setFields((f) => ({ ...f, [k]: e.target.value }))

  // the same note, ready to leave in whichever way is working: a mail app or
  // a paste into any inbox
  const asMailto = () => {
    const body = `From: ${fields.name} <${fields.email}>\n\n${fields.message}\n`
    return `mailto:${SITE.email}?subject=${encodeURIComponent(`[officialxandy.github.io] ${fields.subject}`)}&body=${encodeURIComponent(body)}`
  }

  const copyNote = async () => {
    const text = `To: ${SITE.email}\nFrom: ${fields.name} <${fields.email}>\nSubject: [officialxandy.github.io] ${fields.subject}\n\n${fields.message}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // older browsers: fall back to a selectable field
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 4000)
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fields.name || !fields.email || !fields.message) return
    setState('sending')
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: fields.name,
          email: fields.email,
          subject: `[officialxandy.github.io] ${fields.subject}`,
          message: fields.message,
        }),
      })
      setState(res.ok ? 'sent' : 'error')
    } catch {
      setState('error')
    }
  }

  return (
    <>
      <section className="contact-intro">
        <div className="shell">
          <div className="contact-intro__grid">
            <div>
              <p className="label">Contact — say hello</p>
              <h1 className="page-intro__title display">
                The inbox
                <br />
                is <em>open</em>.
              </h1>
            </div>
            <div>
              <p className="page-intro__lede">
                Web builds, AI experiments, collaborations, interviews — or a question about something on the wall. I
                read everything and reply personally.
              </p>
              <a className="contact-intro__mail" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="contact-main">
        <div className="shell contact-main__grid">
          <form className="contact-form" onSubmit={onSubmit} aria-label="Contact form">
            <div className="contact-form__head">
              <p className="label">Write a note</p>
              <p className="contact-form__hint">Delivered straight to my inbox. No newsletters, no lists.</p>
            </div>

            {state === 'sent' ? (
              <div className="contact-form__done" role="status">
                <p className="serif-italic contact-form__done-title">Thank you — your note is on its way.</p>
                <p>
                  I read everything and reply to the address you left. If it is urgent, or you would rather write
                  from your own inbox, send it straight to{' '}
                  <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
                </p>
                <div className="contact-form__fallbacks">
                  <a className="btn btn--ghost" href={asMailto()}>
                    Keep a copy in my mail app <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>
            ) : (
              <>
                <div className="contact-form__row">
                  <label>
                    <span className="label">Your name</span>
                    <input type="text" name="name" value={fields.name} onChange={update('name')} required autoComplete="name" />
                  </label>
                  <label>
                    <span className="label">Email</span>
                    <input type="email" name="email" value={fields.email} onChange={update('email')} required autoComplete="email" />
                  </label>
                </div>
                <label>
                  <span className="label">What is this about?</span>
                  <select name="subject" value={fields.subject} onChange={update('subject')}>
                    <option>Collaboration</option>
                    <option>Commission a build</option>
                    <option>Press &amp; interview</option>
                    <option>Speaking / mentorship</option>
                    <option>Something else</option>
                  </select>
                </label>
                <label>
                  <span className="label">The note</span>
                  <textarea
                    name="message"
                    rows={6}
                    value={fields.message}
                    onChange={update('message')}
                    required
                    placeholder="Tell me what you have in mind, and what you would like to make."
                  />
                </label>
                <div className="contact-form__foot">
                  <button className="btn" type="submit" disabled={state === 'sending'}>
                    {state === 'sending' ? 'Sending…' : 'Send the note'}
                    <span aria-hidden="true">→</span>
                  </button>
                  <p className="contact-form__privacy">
                    Your details are used only to reply. No tracking, no cookies on this site.
                  </p>
                </div>
                {state === 'error' && (
                  <div className="contact-form__error" role="alert">
                    <p>
                      The form could not send just now — your note is still here, so nothing is lost. Send it a
                      different way:
                    </p>
                    <div className="contact-form__fallbacks">
                      <a className="btn btn--ghost" href={asMailto()}>
                        Open in my mail app <span aria-hidden="true">↗</span>
                      </a>
                      <button type="button" className="btn btn--ghost" onClick={copyNote}>
                        {copied ? 'Copied' : 'Copy the note'}
                      </button>
                      <a className="contact-form__direct" href={`mailto:${SITE.email}`}>
                        {SITE.email}
                      </a>
                    </div>
                  </div>
                )}
              </>
            )}
          </form>

          <aside className="contact-aside">
            <div>
              <p className="label">What to write about</p>
              <ul className="contact-aside__occasions">
                {CONTACT_OCCASIONS.map((o) => (
                  <li key={o.title}>
                    <h3>{o.title}</h3>
                    <p>{o.body}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="contact-aside__facts">
              <p className="label">The studio</p>
              <dl>
                <div>
                  <dt>Location</dt>
                  <dd>{SITE.city}, {SITE.location}</dd>
                </div>
                <div>
                  <dt>Studying</dt>
                  <dd>{SITE.discipline}, {SITE.school}</dd>
                </div>
                <div>
                  <dt>Responds</dt>
                  <dd>Personally — usually within a few days</dd>
                </div>
                <div>
                  <dt>Handle</dt>
                  <dd>{SITE.handle}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </section>

      <section className="section contact-notes" id="notes">
        <div className="shell">
          <SectionHead
            eyebrow="Good to know"
            title={
              <>
                Before you
                <br />
                <em className="serif-italic">write</em>.
              </>
            }
            aside={
              <p className="body-copy">
                A few honest answers, so the first reply can be about the work rather than logistics.
              </p>
            }
          />
          <dl className="contact-notes__list">
            <div>
              <dt>Are you available for commissions?</dt>
              <dd>A few at a time, yes — websites, interactive builds and brand-level creative work. I would rather do three things properly than ten quickly.</dd>
            </div>
            <div>
              <dt>Can you work with a team outside Nigeria?</dt>
              <dd>Yes. I build remotely, share progress in public and keep written notes. Your timezone is a detail, not a barrier.</dd>
            </div>
            <div>
              <dt>What do you want to be asked about?</dt>
              <dd>AI in African storytelling, building on a phone in Calabar, and why shipping something small beats planning something perfect.</dd>
            </div>
            <div>
              <dt>How honest is this site?</dt>
              <dd>As honest as it can be. Every status reads what the project actually is today, and no claim here is inflated for effect.</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section contact-social" id="social">
        <div className="shell">
          <SectionHead
            eyebrow="Social connections"
            title={
              <>
                One handle,
                <br />
                <em className="serif-italic">every platform</em>.
              </>
            }
            aside={<p className="body-copy">{SOCIAL_NOTE}</p>}
          />
          <ul className="contact-social__grid">
            {SOCIALS.map((s, i) => (
              <Reveal as="li" key={s.label} className="social-card" delay={(i % 4) as 0 | 1 | 2 | 3}>
                {s.href ? (
                  <a href={s.href} target="_blank" rel="noreferrer noopener" className="social-card__inner is-live">
                    <span className="social-card__label">{s.label}</span>
                    <span className="social-card__handle">{s.handle}</span>
                    <span className="social-card__note">{s.note}</span>
                    <span className="social-card__state">
                      Live <span aria-hidden="true">↗</span>
                    </span>
                  </a>
                ) : (
                  <div className="social-card__inner is-pending">
                    <span className="social-card__label">{s.label}</span>
                    <span className="social-card__handle">{s.handle}</span>
                    <span className="social-card__note">{s.note}</span>
                    <span className="social-card__state">Profile link pending</span>
                  </div>
                )}
              </Reveal>
            ))}
          </ul>
          <p className="contact-social__edit">
            To activate a pending card, add the exact profile URL to <code>SOCIALS</code> in{' '}
            <code>src/data/site.ts</code>. The placeholder never guesses a link.
          </p>
        </div>
      </section>

      <section className="contact-end">
        <div className="shell contact-end__inner">
          <p className="label">Elsewhere on this site</p>
          <div className="contact-end__links">
            <Link to="/gallery">The gallery <span aria-hidden="true">→</span></Link>
            <Link to="/projects">Every project <span aria-hidden="true">→</span></Link>
            <Link to="/press">Press archive <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>
    </>
  )
}
