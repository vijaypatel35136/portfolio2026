import { useEffect } from 'react'

/**
 * Adds 3D hover-tilt to the existing cards (no edits to Home.tsx needed) and
 * feeds --hx / --hy mouse values to the hero for parallax depth.
 * Uses event delegation, so cards loaded later from Supabase work too.
 */
const SELECTOR = '.panel, .stat-card, .featured-card, .proj-card, .experience-item, .skill-tag'

export default function Tilt3D() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.matchMedia('(hover: none)').matches) return

    let current: HTMLElement | null = null
    let raf = 0

    const reset = (el: HTMLElement | null) => {
      if (!el) return
      el.style.transform = ''
      el.classList.remove('tilt3d-active')
    }

    const onMove = (e: PointerEvent) => {
      const hero = document.getElementById('hero')
      if (hero) {
        hero.style.setProperty('--hx', String(e.clientX / window.innerWidth - 0.5))
        hero.style.setProperty('--hy', String(e.clientY / window.innerHeight - 0.5))
      }
      const el = (e.target as HTMLElement | null)?.closest?.(SELECTOR) as HTMLElement | null
      if (current && current !== el) reset(current)
      current = el
      if (!el) return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width - 0.5
        const py = (e.clientY - r.top) / r.height - 0.5
        const f = r.width > 600 ? 0.35 : r.width < 140 ? 0.6 : 1   // gentler on big cards
        el.classList.add('tilt3d-active')
        el.style.transform =
          `perspective(900px) rotateX(${-py * 10 * f}deg) rotateY(${px * 12 * f}deg) translateY(-4px) translateZ(8px)`
      })
    }
    const onLeave = () => { reset(current); current = null }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return null
}
