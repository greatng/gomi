// Inline the single-entry Vite build so the puzzle can travel as one HTML file.
import { readFile, writeFile } from 'node:fs/promises'

const read = path => readFile(path, 'utf8')
const html = await read('dist/index.html')
const script = html.match(/<script type="module"[^>]+src="(\/assets\/[^"]+)"[^>]*><\/script>/)
const sheet = html.match(/<link rel="stylesheet"[^>]+href="(\/assets\/[^"]+)"[^>]*>/)
if (!script || !sheet) throw new Error('Expected a single Vite entry script and stylesheet')
const js = (await read('dist' + script[1])).replaceAll('</script', '<\\/script')
let css = await read('dist' + sheet[1])
for (const [url, format] of css.matchAll(/\/assets\/[\w.-]+\.(woff2?|webp)/g)) {
  const data = await readFile('dist' + url)
  const mediaType = format === 'webp' ? 'image/webp' : 'font/' + format
  css = css.replaceAll(url, 'data:' + mediaType + ';base64,' + data.toString('base64'))
}
const licenses = await Promise.all(['resources/OFL-DotGothic16.txt', 'resources/OFL-NotoSansThai.txt', 'node_modules/three/LICENSE'].map(read))
const standalone = html.replace(script[0], '')
  .replace(sheet[0], () => `<style>${css}</style>`)
  .replace('</body>', () => `<script type="module">${js}</script></body>`)
await writeFile('dist/Gomi.html', standalone + '\n<!--\n' + licenses.join('\n') + '\n-->')
