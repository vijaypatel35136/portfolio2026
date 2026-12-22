/**
 * Background-animation selection + auto-rotation.
 *  - the chosen scene id is stored in localStorage ("scene"); -1 = Off
 *  - "Auto-change" cycles to the next scene every 14 minutes (stored as "scene-auto")
 *  - picking a scene manually switches auto-change off
 */
export interface SceneMeta { id: number; label: string; hint: string }

export const SCENES: SceneMeta[] = [
  { id: 0,  label: 'Server Network',   hint: 'Nodes, racks & data packets' },
  { id: 1,  label: 'Code Globe',       hint: 'Spinning globe with orbit badges' },
  { id: 2,  label: 'Floating Windows', hint: '3D code windows & links' },
  { id: 3,  label: 'Floating Shapes',  hint: 'Wireframe cubes & polyhedra' },
  { id: -1, label: 'Off',              hint: 'Static background' },
]

export const SCENE_AUTO_MS = 14 * 60 * 1000
const KEY = 'scene'
const AUTO_KEY = 'scene-auto'

let timer: ReturnType<typeof setInterval> | undefined
let due = Date.now() + SCENE_AUTO_MS

export function getScene(): number {
  try {
    const v = parseInt(localStorage.getItem(KEY) ?? '', 10)
    if (SCENES.some(s => s.id === v)) return v
  } catch { /* ignore */ }
  return 0
}

export function getSceneAuto(): boolean {
  try {
    const v = localStorage.getItem(AUTO_KEY)
    return !(v === '0' || v === 'off' || v === 'false')
  } catch { return true }
}

export function getSceneDue(): number { return due }

export function nextScene(id: number): number {
  return id < 0 || id >= 3 ? 0 : id + 1
}

export function applyScene(id: number) {
  try { localStorage.setItem(KEY, String(id)) } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('scenechange', { detail: id }))
}

function restart() {
  if (timer) clearInterval(timer)
  timer = undefined
  if (!getSceneAuto()) return
  due = Date.now() + SCENE_AUTO_MS
  timer = setInterval(() => {
    applyScene(nextScene(getScene()))
    due = Date.now() + SCENE_AUTO_MS
  }, SCENE_AUTO_MS)
}

export function setSceneAuto(on: boolean) {
  try { localStorage.setItem(AUTO_KEY, on ? '1' : '0') } catch { /* ignore */ }
  restart()
  window.dispatchEvent(new CustomEvent('sceneautochange', { detail: on }))
}

/** Call once at start-up (main.tsx). */
export function startSceneAuto() { restart() }
