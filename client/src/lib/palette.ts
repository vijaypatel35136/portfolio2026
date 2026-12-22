export type PaletteId =
  | 'teal' | 'violet' | 'ocean' | 'sunset' | 'forest' | 'rose'
  | 'indigo' | 'magenta' | 'lime' | 'gold' | 'lagoon' | 'graphite' | 'mocha' | 'crimson'

export interface PaletteMeta {
  id: PaletteId
  label: string
  /** [brand, accent] swatches for the picker, as [light, dark] pairs */
  light: [string, string]
  dark: [string, string]
}

/** Keep in sync with scripts/gen-palettes.py (teal = original design in index.css). */
export const PALETTES: PaletteMeta[] = [
  { id: 'teal',   label: 'Aurora Teal',  light: ['#0d9488', '#f59e0b'], dark: ['#14b8a6', '#fbbf24'] },
  { id: 'violet', label: 'Violet Bloom', light: ['#7c3aed', '#db2777'], dark: ['#8b5cf6', '#f472b6'] },
  { id: 'ocean',  label: 'Ocean Blue',   light: ['#2563eb', '#0891b2'], dark: ['#3b82f6', '#22d3ee'] },
  { id: 'sunset', label: 'Sunset Ember', light: ['#c2410c', '#e11d48'], dark: ['#f97316', '#fb7185'] },
  { id: 'forest', label: 'Forest Green', light: ['#15803d', '#ca8a04'], dark: ['#22c55e', '#facc15'] },
  { id: 'rose',   label: 'Rose Gold',    light: ['#e11d48', '#b45309'], dark: ['#fb7185', '#fbbf24'] },
  { id: 'indigo',   label: 'Indigo Night', light: ['#4f46e5', '#d97706'], dark: ['#6366f1', '#fbbf24'] },
  { id: 'magenta',  label: 'Magenta Pop',  light: ['#a21caf', '#0891b2'], dark: ['#d946ef', '#22d3ee'] },
  { id: 'lime',     label: 'Lime Punch',   light: ['#4d7c0f', '#7c3aed'], dark: ['#84cc16', '#a78bfa'] },
  { id: 'gold',     label: 'Golden Hour',  light: ['#b45309', '#0d9488'], dark: ['#f59e0b', '#2dd4bf'] },
  { id: 'lagoon',   label: 'Lagoon',       light: ['#0e7490', '#ea580c'], dark: ['#06b6d4', '#fb923c'] },
  { id: 'graphite', label: 'Graphite',     light: ['#334155', '#e11d48'], dark: ['#94a3b8', '#fb7185'] },
  { id: 'mocha',    label: 'Mocha Latte',  light: ['#8b5a2b', '#4d7c0f'], dark: ['#d4a373', '#b5c99a'] },
  { id: 'crimson',  label: 'Crimson Noir', light: ['#b91c1c', '#475569'], dark: ['#ef4444', '#cbd5e1'] },
]

const KEY = 'palette'

export function getStoredPalette(): PaletteId {
  try {
    const v = localStorage.getItem(KEY) as PaletteId | null
    if (v && PALETTES.some(p => p.id === v)) return v
  } catch { /* ignore */ }
  return 'teal'
}

export const AUTO_INTERVAL_MS = 60_000
const AUTO_KEY = 'palette-auto'

/**
 * Applies a palette as a hard cut: only the colours change, nothing fades or animates.
 * CSS transitions are switched off for the single frame in which the colour tokens swap.
 */
export function applyPalette(id: PaletteId) {
  const html = document.documentElement
  html.classList.add('palette-instant')
  if (id === 'teal') html.removeAttribute('data-palette')
  else html.setAttribute('data-palette', id)
  void html.offsetWidth // flush styles while transitions are disabled
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('palette-instant')))
  try { localStorage.setItem(KEY, id) } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('palettechange', { detail: id }))

  // Update favicon color based on palette
  updateFavicon(id)
}

/* ───────── Auto-change: next palette every minute ───────── */
let timer: ReturnType<typeof setInterval> | undefined
let nextAt = Date.now() + AUTO_INTERVAL_MS

export function getAuto(): boolean {
  try {
    const v = localStorage.getItem(AUTO_KEY)
    return !(v === '0' || v === 'off' || v === 'false')
  } catch { return true }
}

export function getNextChangeAt(): number { return nextAt }

export function nextPaletteId(current: PaletteId): PaletteId {
  const i = PALETTES.findIndex(p => p.id === current)
  return PALETTES[(i + 1) % PALETTES.length].id
}

function schedule() {
  if (timer) clearInterval(timer)
  timer = undefined
  if (!getAuto()) return
  nextAt = Date.now() + AUTO_INTERVAL_MS
  timer = setInterval(() => {
    applyPalette(nextPaletteId(getStoredPalette()))
    nextAt = Date.now() + AUTO_INTERVAL_MS
  }, AUTO_INTERVAL_MS)
}

export function setAuto(on: boolean) {
  try { localStorage.setItem(AUTO_KEY, on ? '1' : '0') } catch { /* ignore */ }
  schedule()
  window.dispatchEvent(new CustomEvent('paletteautochange', { detail: on }))
}

/** Call once at start-up (main.tsx). */
export function startAutoRotate() { schedule() }

export function updateFavicon(id?: PaletteId) {
  const paletteId = id || getStoredPalette()
  const palette = PALETTES.find(p => p.id === paletteId)
  if (!palette) return

  const html = document.documentElement
  // Check if dark mode is active
  const isDark = html.classList.contains('dark') || html.getAttribute('data-theme') === 'dark'
  const brandColor = isDark ? palette.dark[0] : palette.light[0]

  // Generate SVG with the current brand color
  const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="45" fill="${brandColor}"/>
  <text x="50" y="65" font-family="system-ui, sans-serif" font-size="40" font-weight="bold" fill="white" text-anchor="middle">V</text>
</svg>`

  // Convert to data URI
  const encodedSvg = encodeURIComponent(svgString)
  const dataUri = `data:image/svg+xml,${encodedSvg}`

  // Update favicon link
  let link = document.querySelector('link[rel="icon"]') as HTMLLinkElement
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    link.type = 'image/svg+xml'
    document.head.appendChild(link)
  }
  link.href = dataUri
}
