import React from 'react'
import ReactDOM from 'react-dom/client'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles.css'
import App from './App'
import { WorkspaceBoundary } from './components/ui'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><WorkspaceBoundary><App /></WorkspaceBoundary></React.StrictMode>,
)
