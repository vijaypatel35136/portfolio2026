import { useEffect, useRef } from 'react'
import { SCENE_RENDERERS } from '../lib/bgScenes'
import { useScene } from './ScenePicker'

/**
 * Animated 3D background. Which scene plays is chosen in the navbar (see ScenePicker) and can
 * auto-rotate every 14 minutes. Scenes read the active colour palette from CSS variables.
 */
export default function Scene3D() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [scene] = useScene()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.opacity = '0'
    el.style.transition = 'opacity 1.2s ease'
    const render = SCENE_RENDERERS[scene]
    if (!render) return // "Off"
    const stop = render(el)
    const raf = requestAnimationFrame(() => { el.style.opacity = '1' })
    return () => { cancelAnimationFrame(raf); stop && stop() }
  }, [scene])

  return <canvas ref={ref} aria-hidden className="scene3d-canvas" />
}
