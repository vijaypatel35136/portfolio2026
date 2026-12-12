import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronLeft, ChevronRight, X, Play, Pause, Maximize2, Minimize2, ZoomIn, ZoomOut, ExternalLink,
} from 'lucide-react'

export interface ImageGalleryProps {
  images: string[]
  title: string
  category?: string
  url?: string
  startIndex?: number
  onClose: () => void
}

const AUTOPLAY_MS = 4000

/**
 * Full-screen project image slider.
 * Controls: prev/next · thumbnails · counter · autoplay w/ progress · zoom · fullscreen
 *           keyboard (← → Home End Space Z F Esc) · swipe/drag · click backdrop to close.
 * Colours come from CSS tokens, so it follows the active palette + light/dark mode.
 */
export default function ImageGallery({ images, title, category, url, startIndex = 0, onClose }: ImageGalleryProps) {
  const [index, setIndex] = useState(Math.min(Math.max(startIndex, 0), images.length - 1))
  const [dir, setDir] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const [fs, setFs] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const thumbsRef = useRef<HTMLDivElement>(null)
  const count = images.length

  const go = useCallback((to: number, d?: number) => {
    setZoom(null)
    setIndex(cur => {
      const next = (to + count) % count
      setDir(d ?? (next >= cur ? 1 : -1))
      return next
    })
  }, [count])
  const next = useCallback(() => { setDir(1); setZoom(null); setIndex(i => (i + 1) % count) }, [count])
  const prev = useCallback(() => { setDir(-1); setZoom(null); setIndex(i => (i - 1 + count) % count) }, [count])

  // lock page scroll, restore focus on close
  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    rootRef.current?.focus()
    return () => {
      document.body.style.overflow = prevOverflow
      prevFocus?.focus?.()
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    }
  }, [])

  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    else rootRef.current?.requestFullscreen?.().catch(() => {})
  }, [])
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape': if (!document.fullscreenElement) onClose(); break
        case 'ArrowRight': next(); break
        case 'ArrowLeft': prev(); break
        case 'Home': go(0, -1); break
        case 'End': go(count - 1, 1); break
        case ' ': e.preventDefault(); setPlaying(p => !p); break
        case 'z': case 'Z': setZoom(z => (z ? null : { x: 50, y: 50 })); break
        case 'f': case 'F': toggleFs(); break
        default: return
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, go, count, onClose, toggleFs])

  // keep active thumbnail in view
  useEffect(() => {
    const el = thumbsRef.current?.children[index] as HTMLElement | undefined
    el?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [index])

  // preload neighbours
  useEffect(() => {
    ;[index + 1, index - 1].forEach(i => { const im = new Image(); im.src = images[(i + count) % count] })
  }, [index, images, count])

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 80 : -80, opacity: 0, scale: 0.98 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (d: number) => ({ x: d > 0 ? -80 : 80, opacity: 0, scale: 0.98 }),
  }

  const node = (
    <motion.div
      ref={rootRef}
      className="gal-root"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — image gallery`}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* top bar */}
      <div className="gal-top">
        <div className="gal-title">
          <span className="gal-dot" />
          <div className="min-w-0">
            <p className="gal-name">{title}</p>
            {category && <p className="gal-cat mono">{category}</p>}
          </div>
        </div>
        <div className="gal-actions">
          <span className="gal-counter mono" aria-live="polite">{index + 1} / {count}</span>
          {url && (
            <a className="gal-btn" href={url} target="_blank" rel="noopener noreferrer" aria-label="Open project" title="Open project">
              <ExternalLink size={16} />
            </a>
          )}
          {count > 1 && (
            <button className={`gal-btn ${playing ? 'is-on' : ''}`} onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} title="Slideshow (Space)">
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
          )}
          <button className={`gal-btn ${zoom ? 'is-on' : ''}`} onClick={() => setZoom(z => (z ? null : { x: 50, y: 50 }))} aria-label={zoom ? 'Zoom out' : 'Zoom in'} title="Zoom (Z)">
            {zoom ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
          </button>
          <button className="gal-btn gal-btn-fs" onClick={toggleFs} aria-label="Toggle fullscreen" title="Fullscreen (F)">
            {fs ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
          <button className="gal-btn gal-btn-close" onClick={onClose} aria-label="Close gallery" title="Close (Esc)">
            <X size={18} />
          </button>
        </div>
      </div>

      {/* stage */}
      <div className="gal-stage" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
        {count > 1 && (
          <button className="gal-nav gal-prev" onClick={prev} aria-label="Previous image"><ChevronLeft size={22} /></button>
        )}

        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.img
            key={index}
            src={images[index]}
            alt={`${title} — image ${index + 1} of ${count}`}
            className={`gal-img ${zoom ? 'is-zoomed' : ''}`}
            custom={dir}
            variants={variants}
            initial="enter"
            animate={{ ...variants.center, scale: zoom ? 2 : 1 }}
            exit="exit"
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : '50% 50%' }}
            drag={!zoom && count > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            onDragEnd={(_, info) => {
              if (info.offset.x < -70 || info.velocity.x < -500) next()
              else if (info.offset.x > 70 || info.velocity.x > 500) prev()
            }}
            onClick={(e) => {
              const r = (e.currentTarget as HTMLImageElement).getBoundingClientRect()
              setZoom(z => (z ? null : { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }))
            }}
            draggable={false}
          />
        </AnimatePresence>

        {count > 1 && (
          <button className="gal-nav gal-next" onClick={next} aria-label="Next image"><ChevronRight size={22} /></button>
        )}
      </div>

      {/* autoplay progress */}
      {playing && count > 1 && (
        <div className="gal-progress-track" aria-hidden>
          <span key={index} className="gal-progress" style={{ animationDuration: `${AUTOPLAY_MS}ms` }} onAnimationEnd={next} />
        </div>
      )}

      {/* thumbnails */}
      {count > 1 && (
        <div className="gal-thumbs-wrap">
          <div className="gal-thumbs" ref={thumbsRef} role="tablist" aria-label="Image thumbnails">
            {images.map((src, i) => (
              <button
                key={i}
                role="tab"
                aria-selected={i === index}
                aria-label={`Go to image ${i + 1}`}
                className={`gal-thumb ${i === index ? 'is-active' : ''}`}
                onClick={() => go(i)}
              >
                <img src={src} alt="" loading="lazy" draggable={false} />
              </button>
            ))}
          </div>
          <p className="gal-hint mono">← → navigate · space slideshow · Z zoom · F fullscreen · Esc close</p>
        </div>
      )}
    </motion.div>
  )

  return createPortal(node, document.body)
}
