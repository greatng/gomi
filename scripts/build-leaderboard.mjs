import { build } from 'vite'
import { fileURLToPath } from 'node:url'

const entry = fileURLToPath(new URL('../server/leaderboard.mjs', import.meta.url))
const outDir = fileURLToPath(new URL('../server/generated/', import.meta.url))

await build({
  configFile: false,
  publicDir: false,
  build: {
    ssr: entry,
    target: 'node22',
    outDir,
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'leaderboard.mjs' } },
  },
})
