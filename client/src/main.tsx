import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import './palettes.css'
import { startAutoRotate } from './lib/palette'
import { startSceneAuto } from './lib/scene'
import './styles3d.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>
)

startAutoRotate()
startSceneAuto()
