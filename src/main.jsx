import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import Apply from './enhance/Apply.jsx'

const jobId = new URLSearchParams(location.search).get('lowongan')

if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {jobId ? <Apply jobId={jobId} /> : <App />}
  </React.StrictMode>,
)
