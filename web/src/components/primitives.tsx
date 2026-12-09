import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

/* ---------------------------------------------------------------------------
   Reveal — one shared IntersectionObserver, so scroll reveals stay cheap.
   ------------------------------------------------------------------------- */

let observer: IntersectionObserver | null = null
const callbacks = new WeakMap<Element, () => void>()

function getObserver() {
  if (observer) return observer
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          callbacks.get(entry.target)?.()
          observer?.unobserve(entry.target)
          callbacks.delete(entry.target)
        }
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.1 },
  )
  return observer
}

type RevealProps = {
  children: ReactNode
  as?: 'div' | 'section' | 'li' | 'article' | 'figure' | 'p' | 'span'
  delay?: 0 | 1 | 2 | 3 | 4
  className?: string
  id?: string
}

export function Reveal({ children, as = 'div', delay = 0, className = '', id }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('is-in')
      return
    }
    const cb = () => el.classList.add('is-in')
    callbacks.set(el, cb)
    getObserver().observe(el)
    return () => {
      observer?.unobserve(el)
      callbacks.delete(el)
    }
  }, [])

  const Tag = as as 'div'
  return (
    <Tag ref={ref as never} className={`reveal ${className}`.trim()} data-delay={delay || undefined} id={id}>
      {children}
    </Tag>
  )
}

/* ---------------------------------------------------------------------------
   ArrowLink
   ------------------------------------------------------------------------- */

export function ArrowLink({
  href,
  to,
  children,
  invert = false,
  external,
}: {
  href?: string
  to?: string
  children: ReactNode
  invert?: boolean
  external?: boolean
}) {
  const cls = `link-arrow${invert ? ' link-arrow--invert' : ''}`
  const body = (
    <>
      {children}
      <span className="link-arrow__glyph" aria-hidden="true">
        →
      </span>
    </>
  )
  if (to) {
    return (
      <Link className={cls} to={to}>
        {body}
      </Link>
    )
  }
  return (
    <a className={cls} href={href} {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}>
      {body}
    </a>
  )
}

/* ---------------------------------------------------------------------------
   StatusTag — project status at a glance, with the reason attached
   ------------------------------------------------------------------------- */

export function StatusTag({ status, note }: { status: string; note?: string }) {
  const tone = status === 'Live' ? 'live' : status === 'In development' || status === 'Concept' ? 'dev' : 'ongoing'
  return (
    <span className={`status status--${tone}`}>
      <span className="status__dot" aria-hidden="true" />
      <span>{status}</span>
      {note ? <span className="status__note">{note}</span> : null}
    </span>
  )
}

/* ---------------------------------------------------------------------------
   Artwork — resolves the optimised cover files at build time
   ------------------------------------------------------------------------- */

const ART = import.meta.glob('../assets/artwork/*.webp', { eager: true, import: 'default' }) as Record<string, string>

export function artworkSrc(name: string) {
  const key = Object.keys(ART).find((k) => k.endsWith(`/${name}.webp`))
  return key ? ART[key] : ''
}

export function Artwork({
  name,
  alt,
  className = '',
  eager = false,
}: {
  name: string
  alt: string
  className?: string
  eager?: boolean
}) {
  return (
    <img
      className={className}
      src={artworkSrc(name)}
      alt={alt}
      width={1200}
      height={1500}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}

/* ---------------------------------------------------------------------------
   SectionHead
   ------------------------------------------------------------------------- */

export function SectionHead({
  index,
  eyebrow,
  title,
  aside,
  flip = false,
}: {
  index?: string
  eyebrow: string
  title: ReactNode
  aside?: ReactNode
  flip?: boolean
}) {
  return (
    <div className={`section-head${flip ? ' section-head--flip' : ''}`}>
      <div className="section-head__main">
        <p className="label">
          {index ? <span className="section-head__index">{index}</span> : null}
          {eyebrow}
        </p>
        <h2 className="section-head__title display">{title}</h2>
      </div>
      {aside ? <div className="section-head__aside">{aside}</div> : null}
    </div>
  )
}
