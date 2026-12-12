import { useEffect, useRef, useState } from 'react'
import { Palette, Check } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { PALETTES, PaletteId, applyPalette, getStoredPalette } from '../lib/palette'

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
  return [active, (id: PaletteId) => applyPalette(id)] as const
}

export default function PalettePicker({ darkMode, variant = 'popover', className = '' }: PalettePickerProps) {
  const [active, choose] = usePalette()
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
