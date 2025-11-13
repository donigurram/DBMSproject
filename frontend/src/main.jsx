import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import MusifyPlus from './MusifyPlus.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MusifyPlus />
  </StrictMode>
)
