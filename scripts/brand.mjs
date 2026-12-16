// Generate the social preview and square home-screen icon from the actual game.
import fs from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const server = await createServer({ server: { host: '127.0.0.1', port: 4195 } })
await server.listen()
const executablePath =
  process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath })
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForSelector('.logo')
  await p.evaluate(() => Promise.all(Array.from(document.images, (i) => i.decode())))
  await p.addStyleTag({
    content:
      '.home {padding:0 !important} .home .brand {margin:0 !important; width:624px !important; height:530px !important} .toolbar,.main-actions{display:none}',
  })
  await p.waitForTimeout(200)
  await p.screenshot({ path: 'public/art/cover.jpg', quality: 92 })
  await p.setViewportSize({ width: 512, height: 512 })
  await p.addStyleTag({
    content: `
    #backdrop {background: radial-gradient(#ffc72f,#e43123 70%,#b11438)}
    .home .brand {width:512px !important; height:512px !important; aspect-ratio:1}
    .home .brand .scout {width:96%; left:2%; top:15%}
    .logo {display:none}
  `,
  })
  await p.waitForTimeout(200)
  await p.screenshot({ path: 'public/art/app-icon.png' })
} finally {
  await browser.close()
  await server.close()
}
