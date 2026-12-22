import { useEffect, useRef, useState } from 'react'
import { Palette, Check } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  PALETTES, PaletteId, applyPalette, getStoredPalette,
  getAuto, setAuto, nextPaletteId, getNextChangeAt,
} from '../lib/palette'

interface PalettePickerProps {
  darkMode: boolean
  /**
   * popover – icon button that opens a list (admin header / medium screens)
   * inline  – row of one-click colour dots (desktop navbar)
   * grid    – labelled swatches (mobile menu)
   */
  variant?: 'popover' | 'inline' | 'grid'
  className?: string
}

/** Shared state: every picker instance listens to the same event, so they never drift apart. */
function usePalette() {
  const [active, setActive] = useState<PaletteId>(getStoredPalette)
  useEffect(() => {
    const onChange = (e: Event) => setActive((e as CustomEvent<PaletteId>).detail)
    window.addEventListener('palettechange', onChange)
    return () => window.removeEventListener('palettechange', onChange)
  }, [])
  return [active, (id: PaletteId) => { setAuto(false); applyPalette(id) }] as const
}

function useAuto() {
  const [auto, setA] = useState(getAuto)
  useEffect(() => {
    const on = (e: Event) => setA((e as CustomEvent<boolean>).detail)
    window.addEventListener('paletteautochange', on)
    return () => window.removeEventListener('paletteautochange', on)
  }, [])
  return auto
}

/** Switch + live countdown to the next automatic change. */
function AutoRow({ auto, active }: { auto: boolean; active: PaletteId }) {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (!auto) return
    const t = () => setLeft(Math.max(0, Math.round((getNextChangeAt() - Date.now()) / 1000)))
    t(); const id = window.setInterval(t, 1000)
    return () => window.clearInterval(id)
  }, [auto, active])
  const next = PALETTES.find(p => p.id === nextPaletteId(active))
  const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0')
  return (
    <button
      type="button"
      className={`palette-auto ${auto ? 'is-on' : ''}`}
      role="switch"
      aria-checked={auto}
      onClick={() => setAuto(!auto)}
    >
      <span className="palette-switch"><span /></span>
      <span className="palette-auto-text">
        <b>Auto-change · every 1 min</b>
        <small className="mono">{auto ? `Next: ${next?.label} in ${mm}:${ss}` : 'Off — tap to cycle palettes'}</small>
      </span>
    </button>
  )
}

export default function PalettePicker({ darkMode, variant = 'popover', className = '' }: PalettePickerProps) {
  const [active, choose] = usePalette()
  const auto = useAuto()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!wrapRef.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const colors = (p: (typeof PALETTES)[number]) => (darkMode ? p.dark : p.light)
  const gradient = (p: (typeof PALETTES)[number]) => {
    const [brand, accent] = colors(p)
    return `linear-gradient(135deg, ${brand} 50%, ${accent} 50%)`
  }

  /* ── One-click dots, shown straight in the navbar ── */
  if (variant === 'inline') {
    return (
      <div className={`palette-inline ${className}`} role="radiogroup" aria-label="Colour palette">
        {PALETTES.map(p => (
          <button
            key={p.id}
            role="radio"
            aria-checked={p.id === active}
            aria-label={p.label}
            title={p.label}
            className={`palette-dot ${p.id === active ? 'is-active' : ''}`}
            style={{ background: gradient(p) }}
            onClick={() => choose(p.id)}
          />
        ))}
      </div>
    )
  }

  /* ── Labelled swatches for the mobile menu ── */
  if (variant === 'grid') {
    return (
      <div className={`palette-grid ${className}`} role="radiogroup" aria-label="Colour palette">
        {PALETTES.map(p => (
          <button
            key={p.id}
            role="radio"
            aria-checked={p.id === active}
            className={`palette-opt ${p.id === active ? 'is-active' : ''}`}
            onClick={() => choose(p.id)}
          >
            <span className="palette-swatch" style={{ background: gradient(p) }} />
            <span className="palette-name">{p.label}</span>
            {p.id === active && <Check size={14} strokeWidth={3} />}
          </button>
        ))}
        <div style={{ gridColumn: '1 / -1' }}><AutoRow auto={auto} active={active} /></div>
      </div>
    )
  }

  /* ── Popover (default) ── */
  return (
    <div className={`palette-picker ${className}`} ref={wrapRef}>
      <button
        className="palette-btn"
        onClick={() => setOpen(o => !o)}
        aria-label="Choose colour palette"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <Palette size={15} strokeWidth={2.2} />
        {auto && <span className="palette-auto-dot" aria-hidden />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="palette-pop"
            role="listbox"
            aria-label="Colour palettes"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
          >
            <p className="palette-title mono">Colour palette · {PALETTES.length}</p>
            <div className="palette-pop-grid">
            {PALETTES.map(p => (
              <button
                key={p.id}
                role="option"
                aria-selected={p.id === active}
                className={`palette-opt ${p.id === active ? 'is-active' : ''}`}
                onClick={() => { choose(p.id); setOpen(false) }}
              >
                <span className="palette-swatch" style={{ background: gradient(p) }} />
                <span className="palette-name">{p.label}</span>
                {p.id === active && <Check size={14} strokeWidth={3} />}
              </button>
            ))}
            </div>
            <AutoRow auto={auto} active={active} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
