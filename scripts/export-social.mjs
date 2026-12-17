// Exports the Instagram posts in src/data/feed.ts to PNG, at their real size (1080×1350), with
// the captions and a picture of the profile grid. The /social page also has download buttons
// that do the same in the browser.
//
//   npm run dev                     (or npm run build && npm start)
//   npm run social:export           → social-export/
//
// Output, numbered in posting order:
//   social-export/00-grade.png              the profile grid once all the posts are out
//   social-export/01-apartamento-completo.png
//   social-export/10-cozinha-do-desenho/1.png, 2.png…   (carousels: one folder, one file per slide)
//   social-export/legendas.md               the pinned first comment and every caption, in posting order
//   social-export/tiktok/                   the same posts redrawn for TikTok (1080×1920), numbered in
//                                           TikTok posting order, with their own legendas.md
//
// Base URL: first argument or SOCIAL_BASE_URL, default http://localhost:3000.
// Uses Playwright's Chromium, or the installed Chrome or Edge.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { chromium } from 'playwright'

const base = (process.argv[2] ?? process.env.SOCIAL_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
const outDir = 'social-export'

async function launch() {
  // Playwright's own Chromium if `npx playwright install chromium` ran, else the installed
  // Chrome, else Edge.
  for (const options of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try {
      return await chromium.launch(options)
    } catch {}
  }
  throw new Error('No browser found. Install Chrome, or run: npx playwright install chromium')
}

async function settle(page) {
  await page.evaluate(() => document.fonts.ready)
  // next/image loads off-screen photos lazily, and most artboards are off-screen.
  await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((img) => (img.loading = 'eager')))
  await page.waitForFunction(() => [...document.images].every((img) => img.complete && img.naturalWidth > 0), null, { timeout: 60000 })
}

const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1300, height: 1500 }, deviceScaleFactor: 1 })

await page.goto(`${base}/social`, { waitUntil: 'networkidle' })
const posts = await page.$$eval('a[data-post]', (links) => links.map((a) => a.getAttribute('href').split('/').pop()))
if (posts.length === 0) throw new Error(`No posts found at ${base}/social`)
const comment = (await page.locator('[data-comment]').innerText()).trim()
const tiktokPosts = await page.$$eval('a[data-tiktok-post]', (links) => links.map((a) => a.getAttribute('href').split('/').pop()))

await rm(outDir, { recursive: true, force: true })
await mkdir(outDir, { recursive: true })

// The grid preview, at twice its size on the page so it stays sharp.
const gridPage = await browser.newPage({ viewport: { width: 1300, height: 1500 }, deviceScaleFactor: 2 })
await gridPage.goto(`${base}/social`, { waitUntil: 'networkidle' })
await settle(gridPage)
// The warning bar on top of /social is for review only.
await gridPage.addStyleTag({ content: '[data-sim-banner]{display:none!important}' })
await gridPage.locator('#grade').screenshot({ path: join(outDir, '00-grade.png') })
await gridPage.close()
console.log(`✓ ${outDir}/00-grade.png`)

const captions = []
for (const slug of posts) {
  await page.goto(`${base}/social/${slug}`, { waitUntil: 'networkidle' })
  await settle(page)
  const title = (await page.locator('h1, p.font-display').first().textContent())?.trim() ?? slug
  for (const wrapper of await page.locator('[data-file]').all()) {
    const file = join(outDir, await wrapper.getAttribute('data-file'))
    await mkdir(dirname(file), { recursive: true })
    await wrapper.locator('[data-artboard]').screenshot({ path: file })
    console.log(`✓ ${file}`)
  }
  captions.push(`## ${title}\n\n${(await page.locator('[data-caption]').innerText()).trim()}\n`)
}

await writeFile(join(outDir, 'legendas.md'), `# Legendas\n\nNa ordem em que os posts saem.\n\n## Primeiro comentário, fixado em todos os posts\n\n${comment}\n\n${captions.join('\n')}`)
console.log(`✓ ${outDir}/legendas.md`)

// TikTok: the same posts at 1080×1920, in a window tall enough for a whole artboard.
const tiktokDir = join(outDir, 'tiktok')
const tallPage = await browser.newPage({ viewport: { width: 1300, height: 2100 }, deviceScaleFactor: 1 })
const tiktokCaptions = []
for (const slug of tiktokPosts) {
  await tallPage.goto(`${base}/social/tiktok/${slug}`, { waitUntil: 'networkidle' })
  await settle(tallPage)
  const title = (await tallPage.locator('p.font-display').first().textContent())?.trim() ?? slug
  for (const wrapper of await tallPage.locator('[data-file]').all()) {
    const file = join(tiktokDir, await wrapper.getAttribute('data-file'))
    await mkdir(dirname(file), { recursive: true })
    await wrapper.locator('[data-artboard]').screenshot({ path: file })
    console.log(`✓ ${file}`)
  }
  tiktokCaptions.push(`## ${title}\n\n${(await tallPage.locator('[data-caption]').innerText()).trim()}\n`)
}
await writeFile(
  join(tiktokDir, 'legendas.md'),
  `# Legendas do TikTok\n\nNa ordem em que os posts saem. Imagens em 1080×1920 (9:16).\n\n## Primeiro comentário, fixado em todos os posts\n\n${comment}\n\n${tiktokCaptions.join('\n')}`,
)
console.log(`✓ ${tiktokDir}/legendas.md`)
await browser.close()
