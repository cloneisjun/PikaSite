import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles.css'
import Conversation from './components/Conversation'
const App = lazy(() => import('./App'))
const mapWorkspace = new URLSearchParams(location.search).get('workspace') === 'map'
import { WorkspaceBoundary } from './components/ui'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><WorkspaceBoundary><Suspense fallback={<div className="research-map-loading" role="status">Loading workspace…</div>}>{mapWorkspace ? <App /> : <Conversation />}</Suspense></WorkspaceBoundary></React.StrictMode>,
)
