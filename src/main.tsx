import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles.css'
const Conversation = lazy(() => import('./components/Conversation'))
const App = lazy(() => import('./App'))
const researchWorkspace = new URLSearchParams(location.search).get('workspace') === 'research'
import { WorkspaceBoundary } from './components/ui'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><WorkspaceBoundary><Suspense fallback={<div className="research-map-loading" role="status">Loading workspace…</div>}>{researchWorkspace ? <Conversation /> : <App />}</Suspense></WorkspaceBoundary></React.StrictMode>,
)
