import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIGURE_VERIFY } from '../shared/constants/blood-figures.ts'
import { buildSearchIndex, layoutNetwork } from './blood-guide/derive.ts'
import { loadBloodGuide, renderVerifyList } from './blood-guide/load.ts'

const root = join(import.meta.dirname, '..')
const source = join(root, 'content', 'guides', 'blutwerte')
const outDir = join(root, 'server', 'assets', 'guides')
const publicDir = join(root, 'public', 'js', 'guide')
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

mkdirSync(outDir, { recursive: true })
mkdirSync(publicDir, { recursive: true })
writeFileSync(join(outDir, 'blutwerte.json'), JSON.stringify({ guide, search, network }))
writeFileSync(join(publicDir, 'search.json'), JSON.stringify(search))
writeFileSync(join(root, 'content', '_verify.md'), renderVerifyList(checks))
process.stdout.write(
  `blood guide: ${guide.markers.length} markers, ${guide.chapters.length} chapters, ${checks.length} open checks\n`,
)
