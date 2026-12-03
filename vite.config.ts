import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// Dev only: the game posts a balance snapshot every 30s (balanceLog.ts) and it
// is appended as one JSON line to investigations/balance-<run>.jsonl.
const balanceLog = (): Plugin => ({
  name: 'balance-log',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__balance-log', (req, res) => {
      const run = new URL(req.url ?? '', 'http://x').searchParams.get('run')?.replace(/[^\w-]/g, '')
      if (req.method !== 'POST' || !run) {
        res.statusCode = 400
        res.end()
        return
      }
      let body = ''
      req.on('data', (chunk) => (body += chunk))
      req.on('end', () => {
        const dir = path.resolve(__dirname, 'investigations')
        fs.mkdirSync(dir, { recursive: true })
        fs.appendFileSync(path.join(dir, `balance-${run}.jsonl`), JSON.stringify(JSON.parse(body)) + '\n')
        res.statusCode = 204
        res.end()
      })
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), balanceLog()],
})
