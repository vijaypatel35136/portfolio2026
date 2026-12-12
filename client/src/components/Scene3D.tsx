import { useEffect, useRef } from 'react'

/**
 * Background 3D scene: slowly rotating wireframe cube / octahedron / icosahedron.
 * Colours are read from the site's own CSS variables (--teal-500, --amber-400),
 * so it follows the light / dark theme automatically. No new colours are introduced.
 */
const T = (1 + Math.sqrt(5)) / 2

const CUBE = {
  v: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
  e: [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]],
}
const OCTA = {
  v: [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],
  e: [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]],
}
const ICO = (() => {
  const v = [[-1,T,0],[1,T,0],[-1,-T,0],[1,-T,0],[0,-1,T],[0,1,T],[0,-1,-T],[0,1,-T],[T,0,-1],[T,0,1],[-T,0,-1],[-T,0,1]]
  const e: number[][] = []
  for (let i = 0; i < v.length; i++)
    for (let j = i + 1; j < v.length; j++) {
      const d = Math.hypot(v[i][0]-v[j][0], v[i][1]-v[j][1], v[i][2]-v[j][2])
      if (Math.abs(d - 2) < 0.01) e.push([i, j])
    }
  return { v, e }
})()
const SHAPES = [CUBE, OCTA, ICO]

function toRgb(value: string): [number, number, number] {
  const s = value.trim()
  if (s.startsWith('#')) {
    const h = s.length === 4 ? s.slice(1).split('').map(c => c + c).join('') : s.slice(1)
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  const m = s.match(/\d+(\.\d+)?/g)
  return m ? [+m[0], +m[1], +m[2]] : [20, 184, 166]
}

interface Obj {
  shape: typeof CUBE; amber: boolean
  x: number; y: number; z: number; size: number
  ax: number; ay: number; vx: number; vy: number; ph: number
}

export default function Scene3D() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cvs = ref.current
    if (!cvs) return
    const ctx = cvs.getContext('2d')!
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let W = 0, H = 0, raf = 0, mx = 0, my = 0, sy = 0

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement)
      return {
        teal: toRgb(cs.getPropertyValue('--teal-500')),
        amber: toRgb(cs.getPropertyValue('--amber-400')),
        dark: document.documentElement.classList.contains('dark'),
      }
    }
    let colors = readColors()
    const mo = new MutationObserver(() => { colors = readColors() })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-palette'] })

    const resize = () => {
      W = window.innerWidth; H = window.innerHeight
      cvs.width = W * dpr; cvs.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const count = W < 700 ? 6 : 12
    const objs: Obj[] = Array.from({ length: count }, (_, i) => ({
      shape: SHAPES[i % 3], amber: i % 4 === 3,
      x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 0.6,
      size: 26 + Math.random() * 56,
      ax: Math.random() * 6, ay: Math.random() * 6,
      vx: (Math.random() - 0.5) * 0.012, vy: (Math.random() - 0.5) * 0.012,
      ph: Math.random() * 6,
    }))

    const onMove = (e: PointerEvent) => { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5 }
    const onScroll = () => { sy = window.scrollY }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', resize)

    const rot = (p: number[], ax: number, ay: number) => {
      const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sn = Math.sin(ay)
      const y1 = p[1] * cx - p[2] * sx, z1 = p[1] * sx + p[2] * cx
      return [p[0] * cy + z1 * sn, y1, -p[0] * sn + z1 * cy]
    }

    const draw = (time: number) => {
      ctx.clearRect(0, 0, W, H)
      const base = colors.dark ? 1 : 0.7
      for (const o of objs) {
        o.ax += o.vx + my * 0.004
        o.ay += o.vy + mx * 0.004
        const c = o.amber ? colors.amber : colors.teal
        const rgba = (a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a * base})`
        const px = o.x * W + mx * 60 * o.z
        const span = H + 160
        const py = (((o.y * H - sy * 0.12 * o.z) % span) + span) % span - 80 + Math.sin(time / 1500 + o.ph) * 14
        const sc = o.size * o.z
        const pts = o.shape.v.map(p => {
          const r = rot(p, o.ax, o.ay), k = 1 / (1 - r[2] * 0.12)
          return [px + r[0] * sc * k, py + r[1] * sc * k, r[2]]
        })
        ctx.lineWidth = 1
        for (const [a, b] of o.shape.e) {
          ctx.strokeStyle = rgba(0.16 + 0.12 * o.z + ((pts[a][2] + pts[b][2]) / 2) * 0.04)
          ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); ctx.stroke()
        }
        ctx.fillStyle = rgba(0.4)
        for (const p of pts) { ctx.beginPath(); ctx.arc(p[0], p[1], 1.6, 0, 6.283); ctx.fill() }
      }
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf); mo.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={ref} aria-hidden className="scene3d-canvas" />
}
