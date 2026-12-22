import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import {
  SCENES, applyScene, getScene, getSceneAuto, getSceneDue, nextScene, setSceneAuto,
} from '../lib/scene'

/** Current scene id + setter (a manual pick turns auto-change off). Shared across instances. */
export function useScene() {
  const [scene, setScene] = useState<number>(getScene)
  useEffect(() => {
    const on = (e: Event) => setScene((e as CustomEvent<number>).detail)
    window.addEventListener('scenechange', on)
    return () => window.removeEventListener('scenechange', on)
  }, [])
  return [scene, (id: number) => { setSceneAuto(false); applyScene(id) }] as const
}

function useSceneAuto() {
  const [auto, setAuto] = useState<boolean>(getSceneAuto)
  useEffect(() => {
    const on = (e: Event) => setAuto((e as CustomEvent<boolean>).detail)
    window.addEventListener('sceneautochange', on)
    return () => window.removeEventListener('sceneautochange', on)
  }, [])
  return auto
}

function SceneIcon() {
  return (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx={12} cy={12} r={2.6} />
      <ellipse cx={12} cy={12} rx={10} ry={4.2} transform="rotate(-30 12 12)" />
      <ellipse cx={12} cy={12} rx={10} ry={4.2} transform="rotate(30 12 12)" />
    </svg>
  )
}

function Glyph({ id }: { id: number }) {
  const p = {
    width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
  }
  return (
    <span className="anim-glyph">
      {id === 0 ? (
        <svg {...p}><circle cx={5} cy={6} r={2} /><circle cx={19} cy={7} r={2} /><circle cx={12} cy={18} r={2} /><path d="M7 6.5l10 .5M6.5 8l4.5 8.5M17.5 9l-4 7.5" /></svg>
      ) : id === 1 ? (
        <svg {...p}><circle cx={12} cy={12} r={9} /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></svg>
      ) : id === 2 ? (
        <svg {...p}><rect x={3} y={5} width={14} height={11} rx={2} /><path d="M3 9h14M7 19h14V9" /></svg>
      ) : id === 3 ? (
        <svg {...p}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" /></svg>
      ) : (
        <svg {...p}><circle cx={12} cy={12} r={9} /><path d="M5.6 5.6l12.8 12.8" /></svg>
      )}
    </span>
  )
}

/** Switch + live countdown to the next automatic change. */
function AutoButton({ auto, active }: { auto: boolean; active: number }) {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (!auto) return
    const t = () => setLeft(Math.max(0, Math.round((getSceneDue() - Date.now()) / 1000)))
    t()
    const id = window.setInterval(t, 1000)
    return () => window.clearInterval(id)
  }, [auto, active])
  const next = SCENES.find(s => s.id === nextScene(active))
  const mm = Math.floor(left / 60)
  const ss = String(left % 60).padStart(2, '0')
  return (
    <button type="button" className={`palette-auto ${auto ? 'is-on' : ''}`} role="switch" aria-checked={auto}
      onClick={() => setSceneAuto(!auto)}>
      <span className="palette-switch"><span /></span>
      <span className="palette-auto-text">
        <b>Auto-change · every 14 min</b>
        <small className="mono">{auto ? `Next: ${next?.label} in ${mm}:${ss}` : 'Off — tap to cycle animations'}</small>
      </span>
    </button>
  )
}

interface ScenePickerProps {
  /** popover = navbar icon + dropdown · grid = labelled list for the mobile menu */
  variant?: 'popover' | 'grid'
  className?: string
}

export default function ScenePicker({ variant = 'popover', className = '' }: ScenePickerProps) {
  const [active, choose] = useScene()
  const auto = useSceneAuto()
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

  const options = (closeAfter: boolean) => SCENES.map(s => (
    <button key={s.id} type="button" role="option" aria-selected={s.id === active}
      className={`palette-opt ${s.id === active ? 'is-active' : ''}`}
      onClick={() => { choose(s.id); if (closeAfter) setOpen(false) }}>
      <Glyph id={s.id} />
      <span className="anim-text">
        <span className="palette-name">{s.label}</span>
        <small>{s.hint}</small>
      </span>
      {s.id === active && <Check size={14} strokeWidth={3} />}
    </button>
  ))

  if (variant === 'grid') {
    return (
      <div className={`anim-list ${className}`} role="listbox" aria-label="Background animation">
        {options(false)}
        <AutoButton auto={auto} active={active} />
      </div>
    )
  }

  return (
    <div className={`palette-picker ${className}`} ref={wrapRef}>
      <button className="palette-btn" onClick={() => setOpen(o => !o)} aria-label="Choose background animation"
        aria-haspopup="listbox" aria-expanded={open} title="Background animation">
        <SceneIcon />
        {auto && <span className="palette-auto-dot" aria-hidden />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="palette-pop anim-pop" role="listbox" aria-label="Background animations"
            initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }} transition={{ duration: 0.15 }}>
            <p className="palette-title mono">Background animation</p>
            <div className="anim-list">{options(true)}</div>
            <AutoButton auto={auto} active={active} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
