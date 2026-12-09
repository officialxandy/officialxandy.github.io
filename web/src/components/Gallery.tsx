import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Link } from 'react-router-dom'
import type { Project } from '../data/site'
import './Gallery.css'

/* --------------------------------------------------------------------------
   The curved wall.

   Every frame stands on an arc whose centre sits behind the archive. A frame
   at angle θ is placed exactly where a physical plane on that arc would be:
   translated along the circle, rotated to face the centre, then allowed to
   recede toward the vanishing point by the shared perspective. The recession
   you see is therefore real projection, not a scale trick.

   The wall is continuous — it wraps — so the selected frame is always centred
   and the room never runs out of work on one side.
   ------------------------------------------------------------------------ */

type Props = {
  items: Project[]
  basePath: string
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export default function Gallery({ items, basePath }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef(0)
  const count = items.length
  // the wall remembers which frame you were standing in front of, so coming
  // back from a project page returns you to the same work
  const [params, setParams] = useSearchParams()
  const initial = Math.max(0, items.findIndex((item) => item.slug === params.get('on')))

  const [active, setActive] = useState(initial)
  activeRef.current = active
  const [dragging, setDragging] = useState(false)
  const [grabbed, setGrabbed] = useState(false)
  const [still, setStill] = useState(false)

  /* ---------------- responsive geometry --------------------------------- */
  const [geo, setGeo] = useState({ vw: 1440, vh: 900, fw: 300 })
  useEffect(() => {
    const measure = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const portrait = vw < 760
      const stageH = clamp(vh * 0.6, 400, 620)
      const byWidth = portrait ? vw * 0.64 : vw * 0.25
      const byHeight = stageH / 1.62
      setGeo({ vw, vh, fw: clamp(Math.min(byWidth, byHeight), portrait ? 200 : 250, 400) })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const { vw, vh, fw } = geo
  const portrait = vw < 760
  const angleStep = portrait ? 33 : clamp(24 - (vw - 1024) * 0.006, 15.5, 24)
  const radius = fw * (portrait ? 2.2 : 2.7)
  const perspective = Math.round(Math.max(vh * 1.35, vw * 0.8))

  /* ---------------- reduced motion --------------------------------------- */
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setStill(mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])

  /* ---------------- movement -------------------------------------------- */
  const wrap = useCallback(
    (i: number) => ((i % count) + count) % count,
    [count],
  )

  const goTo = useCallback(
    (index: number) => {
      const next = wrap(index)
      setActive((prev) => {
        if (next !== prev && typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(5)
          } catch {
            /* no-op */
          }
        }
        return next
      })
    },
    [wrap],
  )

  /* ---------------- remember the frame ---------------------------------- */
  useEffect(() => {
    const slug = items[active]?.slug
    if (!slug) return
    const t = window.setTimeout(() => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (next.get('on') === slug) return prev
          next.set('on', slug)
          return next
        },
        { replace: true },
      )
    }, 500)
    return () => window.clearTimeout(t)
  }, [active, items, setParams])

  /* ---------------- wheel ------------------------------------------------ */
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let lock = 0
    let gesture = 0
    let acc = 0
    const onWheel = (e: WheelEvent) => {
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY)
      const raw = horizontal ? e.deltaX : e.deltaY
      const now = performance.now()
      if (now - gesture > 240) acc = 0
      gesture = now
      acc += raw
      const atStart = activeRef.current === 0
      const atEnd = activeRef.current === count - 1
      const leaving = (raw > 0 && atEnd) || (raw < 0 && atStart)
      if (!horizontal && leaving) return // let the page continue scrolling
      e.preventDefault()
      if (now < lock) return
      const threshold = e.deltaMode === 1 ? 10 : horizontal ? 22 : 12
      if (Math.abs(acc) > threshold) {
        lock = now + 360
        acc = 0
        goTo(activeRef.current + (raw > 0 ? 1 : -1))
      }
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [goTo, count])

  /* ---------------- pointer drag ---------------------------------------- */
  // One gesture object drives both mouse and touch. Touch is the important
  // case: the browser will cancel a pan mid-gesture unless the wall tells it
  // up front (touch-action) that the gesture belongs to us, and pointer
  // capture is deliberately not used because a captured touch can be revoked
  // by the compositor (lostpointercapture) halfway through a swipe.
  const drag = useRef({
    id: -1,
    x0: 0,
    y0: 0,
    x: 0,
    moved: 0,
    active: false,
    t0: 0,
    suppressed: false,
    axis: '' as '' | 'x' | 'y',
  })
  const [dragX, setDragX] = useState(0)

  const resetDrag = useCallback(() => {
    const d = drag.current
    d.active = false
    d.id = -1
    d.axis = ''
    setDragging(false)
    setDragX(0)
    window.setTimeout(() => {
      setGrabbed(false)
    }, 240)
  }, [])

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const d = drag.current
    // a new press always starts clean, so a swallowed click can never linger
    d.suppressed = false
    d.id = e.pointerId
    d.x0 = d.x = e.clientX
    d.y0 = e.clientY
    d.moved = 0
    d.active = true
    d.axis = ''
    d.t0 = performance.now()
    setDragging(true)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d.active || e.pointerId !== d.id) return
    const totalX = e.clientX - d.x0
    const totalY = e.clientY - d.y0
    // Decide the axis once, after a small dead zone. Until then we stay out of
    // the way, so a vertical scroll that merely brushes the wall still scrolls.
    if (!d.axis) {
      if (Math.abs(totalX) < 6 && Math.abs(totalY) < 6) return
      d.axis = Math.abs(totalX) > Math.abs(totalY) ? 'x' : 'y'
      if (d.axis === 'x') setGrabbed(true)
    }
    if (d.axis !== 'x') return
    const dx = e.clientX - d.x
    d.x = e.clientX
    d.moved += Math.abs(dx)
    setDragX(clamp(totalX * 0.85, -fw, fw))
  }

  const endDrag = () => {
    const d = drag.current
    if (!d.active) return
    const horizontal = d.axis === 'x'
    const travel = d.x - d.x0
    const velocity = Math.abs(travel) / Math.max(1, performance.now() - d.t0)
    const flick =
      horizontal &&
      (Math.abs(travel) > Math.min(110, fw * 0.28) || (velocity > 0.35 && Math.abs(travel) > 20))
    if (flick) {
      // A swipe that ends on the wall is a deliberate move, not a tap. Step one
      // frame and remember the gesture so the click a browser may synthesise
      // afterwards is swallowed — otherwise swiping over the centre frame would
      // open its project page. The flag clears on the next real press.
      goTo(activeRef.current + (travel < 0 ? 1 : -1))
      d.suppressed = true
      d.active = false
      setDragX(0)
      setDragging(false)
      setGrabbed(false)
      return
    }
    resetDrag()
  }

  // If the gesture was a swipe, block the click so it cannot open a project.
  const onStageClickCapture = (e: React.MouseEvent) => {
    if (drag.current.suppressed) {
      e.preventDefault()
      e.stopPropagation()
      drag.current.suppressed = false
    }
  }

  /* ---------------- keyboard (while the wall is on screen) ---------------- */
  useEffect(() => {
    const section = stageRef.current?.closest('.gallery') as HTMLElement | null
    if (!section) return
    let visible = false

    const onKey = (e: KeyboardEvent) => {
      if (!visible) return
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return
      if (document.body.classList.contains('no-scroll')) return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        goTo(activeRef.current + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goTo(activeRef.current - 1)
      } else if (e.key === 'Home') {
        e.preventDefault()
        goTo(0)
      } else if (e.key === 'End') {
        e.preventDefault()
        goTo(count - 1)
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false
      },
      { threshold: 0.35 },
    )
    io.observe(section)
    window.addEventListener('keydown', onKey)
    return () => {
      io.disconnect()
      window.removeEventListener('keydown', onKey)
    }
  }, [goTo, count])

  /* ---------------- frame positions ------------------------------------- */
  const frames = useMemo(() => {
    return items.map((item, i) => {
      let off = i - active
      if (off > count / 2) off -= count
      if (off < -count / 2) off += count
      const abs = Math.abs(off)
      const theta = off * angleStep
      const rad = (theta * Math.PI) / 180
      const x = Math.sin(rad) * radius
      const z = radius - Math.cos(rad) * radius
      const isActive = off === 0
      const scale = isActive ? 1 : Math.max(0.6, 0.84 - abs * 0.07)
      const dim = isActive ? 0 : Math.min(0.5, 0.2 + abs * 0.13)
      const visible = abs <= 2
      // keep the hanging line consistent: only part of the depth offset is
      // lifted, so paintings read as mounted on one wall rather than floating
      const lift = z * 0.32
      return { item, i, off, abs, theta, x, z, lift, scale, dim, isActive, visible }
    })
  }, [items, active, angleStep, radius, count, portrait])

  const current = items[active]

  return (
    <section
      className={`gallery${dragging ? ' is-dragging' : ''}${grabbed ? ' is-grabbed' : ''}${still ? ' is-still' : ''}`}
      aria-roledescription="carousel"
      aria-label="The digital exhibition — projects on a curved wall"
    >
      <div className="gallery__head shell">
        <div>
          <p className="label">
            The exhibition
            <span className="gallery__count">
              {String(active + 1).padStart(2, '0')} <span aria-hidden="true">/</span> {String(count).padStart(2, '0')}
            </span>
          </p>
          <h2 className="gallery__title">{current.title}</h2>
          <p className="gallery__plaque">
            {current.plaque}
            <span className="gallery__status">
              <span aria-hidden="true" />
              {current.status}
            </span>
          </p>
        </div>
        <div className="gallery__hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M9 6 4 12l5 6M15 6l5 6-5 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="gallery__hint-touch">Swipe</span>
          <span className="gallery__hint-pointer">Drag · scroll · arrow keys</span>
        </div>
      </div>

      <div className="gallery__stage-wrap">
        <div
          className="gallery__stage"
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={onStageClickCapture}
        >
          <span className="gallery__light" aria-hidden="true" />
          <span className="gallery__floor" aria-hidden="true" />
          <span className="gallery__fade gallery__fade--l" aria-hidden="true" />
          <span className="gallery__fade gallery__fade--r" aria-hidden="true" />
          <div
            className="gallery__perspective"
            style={{
              perspective: `${perspective}px`,
              perspectiveOrigin: `50% ${portrait ? '46%' : '48%'}`,
            }}
          >
            <div className="gallery__strip" ref={stripRef} style={{ transform: `translate3d(${dragX}px, 0, ${-z0(perspective, vh)}px)` }}>
              {frames.map(({ item, i, off, theta, x, z, lift, scale, dim, isActive, visible }) => (
                <article
                  key={item.slug}
                  className={`frame${isActive ? ' is-active' : ''}${!visible ? ' is-out' : ''}`}
                  style={{
                    width: fw,
                    transform: `translate(-50%, -50%) translate3d(${x}px, ${-lift}px, ${z}px) rotateY(${-theta}deg) scale(${scale})`,
                    opacity: visible ? 1 : 0,
                    zIndex: 10 - Math.round(off + 6),
                  }}
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${count}: ${item.title}`}
                >
                  <div className="frame__mat">
                    <div className="frame__mount">
                      <img
                        className="frame__img"
                        src={thumb(item.thumb)}
                        alt={isActive ? item.alt : ''}
                        width={480}
                        height={600}
                        draggable={false}
                        loading={Math.abs(off) <= 1 ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                      <span className="frame__glass" aria-hidden="true" />
                      <span className="frame__dim" style={{ opacity: dim }} aria-hidden="true" />
                    </div>
                  </div>
                  <div className="frame__caption">
                    <div className="frame__plate" aria-hidden="true">
                      <span>{item.index}</span>
                      <span>{item.title}</span>
                    </div>
                    <Link
                      className="frame__open"
                      to={`${basePath}/gallery/${item.slug}`}
                      aria-label={`Open the ${item.title} project page`}
                      tabIndex={isActive ? 0 : -1}
                      onClick={(e) => {
                        if (drag.current.suppressed) e.preventDefault()
                      }}
                    >
                      Open the work
                      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                        <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </Link>
                  </div>

                  {!isActive && (
                    <button
                      type="button"
                      className="frame__hit"
                      onClick={() => {
                        if (drag.current.suppressed) return
                        goTo(i)
                      }}
                      aria-label={`Bring ${item.title} to the centre`}
                    >
                      <span className="visually-hidden">{item.title}</span>
                    </button>
                  )}
                  {isActive && (
                    <Link
                      className="frame__hit frame__hit--open"
                      to={`${basePath}/gallery/${item.slug}`}
                      aria-label={`Open the ${item.title} project page`}
                      onClick={(e) => {
                        if (drag.current.suppressed) e.preventDefault()
                      }}
                    />
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="gallery__controls shell">
        <button type="button" className="gallery__btn" onClick={() => goTo(active - 1)} aria-label="Previous work">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="rail" role="tablist" aria-label="Choose a work">
          {items.map((item, i) => (
            <button
              key={item.slug}
              type="button"
              role="tab"
              aria-selected={i === active}
              className={`rail__tick${i === active ? ' is-on' : ''}`}
              onClick={() => goTo(i)}
              title={item.title}
            >
              <span className="rail__num">{item.index}</span>
              <span className="rail__bar" aria-hidden="true" />
              <span className="rail__name">{item.title}</span>
            </button>
          ))}
        </div>

        <button type="button" className="gallery__btn" onClick={() => goTo(active + 1)} aria-label="Next work">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="gallery__foot shell">
        <p className="gallery__caption">
          <span className="gallery__caption-title">
            {current.title} <span aria-hidden="true">—</span> <em className="serif-italic">{current.yearLabel}</em>
          </span>
          <span className="gallery__caption-body">{current.summary}</span>
        </p>
        <Link to={`${basePath}/gallery/${current.slug}`} className="gallery__open">
          View project
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
    </section>
  )
}

/* push the strip slightly back so the nearest frame sits at a comfortable
   viewing distance instead of against the glass */
function z0(perspective: number, vh: number) {
  return Math.round(Math.min(perspective * 0.16, vh * 0.14))
}

const THUMBS = import.meta.glob('../assets/thumbs/*.webp', { eager: true, import: 'default' }) as Record<string, string>

function thumb(name: string) {
  const key = Object.keys(THUMBS).find((k) => k.endsWith(`/${name}.webp`))
  return key ? THUMBS[key] : ''
}
