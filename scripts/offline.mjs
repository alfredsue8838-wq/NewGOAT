import { build } from 'vite'
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises'
import pkg from '../package.json' with { type: 'json' }

const output = await build({
  logLevel: 'warn',
  build: {
    write: false,
    assetsInlineLimit: 1024 * 1024,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const files = (Array.isArray(output) ? output[0] : output).output
const chunks = files.filter((f) => f.type === 'chunk')
if (chunks.length !== 1) throw new Error('Expected a single offline script')
const js = chunks[0].code
const css = files.find((f) => f.fileName.endsWith('.css')).source
const entries = {}
for (const dir of ['art', 'sound']) {
  for (const file of await readdir('public/' + dir)) {
    if (!/\.(webp|mp3)$/.test(file)) continue
    const path = dir + '/' + file
    entries[path] = (await readFile('public/' + path)).toString('base64')
  }
}
const notices = await readFile('public/THIRD-PARTY-NOTICES.txt', 'utf8')
const html = (await readFile('index.html', 'utf8'))
  .replace(/\s+<link [^>]+>/g, '')
  .replace(/\s+<meta\s+property="og:[^>]+>/g, '')
  .replace('</body>', () => `<script type="text/plain" id="licenses">${notices}</script></body>`)
  .replace(
    '<script type="module" src="/src/main.ts"></script>',
    () => String.raw`<script>
  (()=>{
    const resources = ${JSON.stringify(entries)}
    const urls = globalThis.festivalAssets = {}
    for (const [key,data] of Object.entries(resources)){
      const binary = Uint8Array.from(atob(data),c=>c.charCodeAt(0))
      urls[key]=URL.createObjectURL(new Blob([binary],{type:key.endsWith('.mp3')?'audio/mpeg':'image/webp'}))
    }
    const style=document.createElement('style')
    style.textContent=${JSON.stringify(css)}.replace(/\.\.\/art\/[\w-]+\.webp/g,path=>urls[path.slice(3)])
    document.head.append(style)
  })()
</script>
<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`,
  )
await mkdir('release', { recursive: true })
const file = `release/Find-the-Hidden-GOAT-v${pkg.version}.html`
await writeFile(file, html)
console.log(file, Math.round(html.length / 1024) + ' KiB')
