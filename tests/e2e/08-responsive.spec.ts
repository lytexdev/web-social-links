import { expect, test, type Page } from '@playwright/test'

const WIDTHS = [320, 390, 768]
const EXTRA = ['/impressum', '/datenschutz', '/guides/blutwerte?kategorie=glukose']

async function publicPaths(page: Page): Promise<string[]> {
  const response = await page.request.get('/sitemap.xml')
  expect(response.status()).toBe(200)
  const xml = await response.text()
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1] ?? '/').pathname,
  )
  return [...new Set([...paths, ...EXTRA])]
}

async function overflow(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth
    const problems: string[] = []
    if (document.documentElement.scrollWidth > width + 1) {
      problems.push(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${width}`)
    }
    const clipped = (element: Element): boolean => {
      for (let node = element.parentElement; node; node = node.parentElement) {
        const style = getComputedStyle(node)
        if (['auto', 'scroll', 'hidden', 'clip'].includes(style.overflowX)) return true
      }
      return false
    }
    const label = (element: Element): string => {
      const id = element.id ? `#${element.id}` : ''
      const cls = element.classList.length ? `.${[...element.classList].join('.')}` : ''
      const text = (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)
      return `${element.tagName.toLowerCase()}${id}${cls} "${text}"`
    }
    for (const element of document.body.querySelectorAll('*')) {
      const box = element.getBoundingClientRect()
      if (box.width === 0 || box.height === 0 || element instanceof SVGElement) continue
      const style = getComputedStyle(element)
      if (style.position === 'fixed' || style.visibility === 'hidden') continue
      if (box.right > width + 1 && !clipped(element)) {
        problems.push(`sticks out ${Math.round(box.right - width)}px: ${label(element)}`)
        continue
      }
      const ownText = [...element.childNodes].some(
        (child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim() !== '',
      )
      if (
        ownText &&
        style.overflowX === 'visible' &&
        style.display !== 'inline' &&
        element.scrollWidth > element.clientWidth + 1 &&
        element.clientWidth > 0
      ) {
        problems.push(`text wider than its box: ${label(element)}`)
      }
    }
    if (problems.length === 1 && problems[0]?.startsWith('page scrolls')) {
      const widest = [...document.body.querySelectorAll('*')]
        .map((element) => ({ element, right: element.getBoundingClientRect().right }))
        .filter((entry) => entry.right > width + 1 && !clipped(entry.element))
        .sort((a, b) => b.right - a.right)
        .slice(0, 3)
      for (const entry of widest) {
        problems.push(`widest ${Math.round(entry.right - width)}px: ${label(entry.element)}`)
      }
    }
    return [...new Set(problems)]
  })
}

test('public pages fit narrow screens without sideways scrolling', async ({ page }) => {
  test.setTimeout(600_000)
  const paths = await publicPaths(page)
  const report: string[] = []
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 })
    for (const path of paths) {
      const response = await page.goto(path)
      if (!response || response.status() !== 200) continue
      for (const problem of await overflow(page)) report.push(`${width}px ${path}: ${problem}`)
    }
  }
  expect(report).toEqual([])
})
