import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIGURE_VERIFY } from '../shared/constants/blood-figures.ts'
import { buildSearchIndex, layoutNetwork } from './blood-guide/derive.ts'
import { loadBloodGuide, renderVerifyList } from './blood-guide/load.ts'
import { buildOgImages, woffToTtf } from './blood-guide/og.ts'

const root = join(import.meta.dirname, '..')
const source = join(root, 'content', 'guides', 'blutwerte')
const outDir = join(root, 'server', 'assets', 'guides')
const publicDir = join(root, 'public', 'js', 'guide')
const ogDir = join(root, 'public', 'og', 'blutwerte')
const fontDir = join(root, 'node_modules', '@fontsource', 'montserrat', 'files')
const base = '/guides/blutwerte'
const today = new Date().toISOString().slice(0, 10)

const partial = process.argv.includes('--partial')
const { guide, problems, checks } = loadBloodGuide(source, { today, partial })

if (problems.length > 0) {
  for (const problem of problems) {
    process.stderr.write(`${problem.file.replace(`${root}/`, '')}: ${problem.message}\n`)
  }
  process.stderr.write(`blood guide: ${problems.length} problems\n`)
  process.exit(1)
}

for (const entry of FIGURE_VERIFY) checks.push({ scope: `Grafik ${entry.field}`, ...entry })
const search = buildSearchIndex(guide, base)
const network = layoutNetwork(guide)

const fonts = {
  medium: woffToTtf(readFileSync(join(fontDir, 'montserrat-latin-500-normal.woff'))),
  bold: woffToTtf(readFileSync(join(fontDir, 'montserrat-latin-700-normal.woff'))),
}
const og = await buildOgImages(guide, fonts, ogDir)

mkdirSync(outDir, { recursive: true })
mkdirSync(publicDir, { recursive: true })
writeFileSync(
  join(outDir, 'blutwerte.json'),
  JSON.stringify({ guide, search, network, og: og.manifest }),
)
writeFileSync(join(publicDir, 'search.json'), JSON.stringify(search))
writeFileSync(join(root, 'content', '_verify.md'), renderVerifyList(checks))
process.stdout.write(
  `blood guide: ${guide.markers.length} markers, ${guide.chapters.length} chapters, ${checks.length} open checks, ${og.rendered} of ${Object.keys(og.manifest).length} preview images rendered\n`,
)
