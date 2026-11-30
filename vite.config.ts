import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Режим "preview" збирає все в один HTML-файл без скрипта Telegram —
// для перегляду застосунку в звичайному браузері.
const dropTelegram: Plugin = {
  name: 'drop-telegram-script',
  transformIndexHtml: (html) => html.replace(/\s*<!--[^>]*Telegram[^>]*-->\s*<script src="https:\/\/telegram\.org[^"]*"><\/script>/, ''),
}

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'preview' ? [react(), dropTelegram, viteSingleFile()] : [react()],
  build: mode === 'preview' ? { outDir: 'dist-preview' } : undefined,
}))
