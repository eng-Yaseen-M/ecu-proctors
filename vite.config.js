import { defineConfig, loadEnv } from 'vite'

// يشغّل api/schedule.js مع npm run dev
export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
  return {
    esbuild: { jsx: 'automatic' },
    plugins: [{
      name: 'local-api',
      configureServer(server) {
        server.middlewares.use('/api/schedule', async (req, res) => {
          req.query = Object.fromEntries(new URL(req.url, 'http://x').searchParams)
          res.status = (c) => ((res.statusCode = c), res)
          res.json = (d) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(d)) }
          const { default: handler } = await server.ssrLoadModule('/api/schedule.js')
          await handler(req, res)
        })
      },
    }],
  }
})
