import { preview } from 'vite'
export default async function setup() {
  const server = await preview({
    configFile: false,
    base: '/circuit-detective/',
    preview: { host: '127.0.0.1', port: 4194, strictPort: true },
  })
  return async () => {
    await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
  }
}
