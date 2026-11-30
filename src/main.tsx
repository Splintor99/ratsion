import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Елегантний шрифт для заголовків і цифр (лише кирилиця й латиниця, щоб не роздувати розмір)
import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/cyrillic-600.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
