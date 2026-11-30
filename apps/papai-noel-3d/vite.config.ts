import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { handleChat } from './server/chat-handler.js'
import { handleSpeech } from './server/speech-handler.js'
import { handleTranscribe } from './server/transcribe-handler.js'

function santaApi(): Plugin {
  return {
    name: 'santa-api',
    configureServer(server) {
      server.middlewares.use('/api/chat', (req, res, next) => {
        handleChat(req, res).catch(next)
      })
      server.middlewares.use('/api/speech', (req, res, next) => {
        handleSpeech(req, res).catch(next)
      })
      server.middlewares.use('/api/transcribe', (req, res, next) => {
        handleTranscribe(req, res).catch(next)
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), santaApi()],
  server: { host: '0.0.0.0', port: 3000 },
})
