import express from 'express'
import { resolve } from 'node:path'
import { createServer } from 'node:http'
import { app } from './app.ts'

const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production'
app.get('/admin', (_req,res) => res.sendFile(resolve(production ? 'dist/admin-welcome.html' : 'public/admin-welcome.html')))
if (production) {
  app.use(express.static(resolve('dist')))
  app.use((_req,res) => res.sendFile(resolve('dist/index.html')))
} else {
  const { createServer: createViteServer } = await import('vite')
  const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' })
  app.use(vite.middlewares)
}
const port = Number(process.env.PORT || 3000)
createServer(app).listen(port, '0.0.0.0', () => console.log(`Denah 1 TIA berjalan di http://localhost:${port}`))
