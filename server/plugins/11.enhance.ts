import { routeKind } from '../utils/route-kind'

const SPECULATION_RULES = /<script type="speculationrules">[\s\S]*?<\/script>/g

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    html.head = html.head.map((chunk) => chunk.replace(SPECULATION_RULES, ''))
    const path = event.path.split('?')[0] ?? ''
    if (routeKind(path) !== 'public-page' && path !== '/admin/preview') return
    html.bodyAppend.push('<script src="/js/enhance.js" defer></script>')
    if (event.context.publicModel?.kind === 'references') {
      html.bodyAppend.push('<script src="/js/references.js" defer></script>')
    }
    const model = event.context.publicModel
    if (model?.kind === 'blood') {
      html.head.push('<link rel="stylesheet" href="/css/blood.css">')
      html.head.push(`<script type="application/ld+json">${model.jsonLd}</script>`)
      html.bodyAppend.push('<script src="/js/blood-guide.js" type="module"></script>')
    }
    if (model?.kind === 'page' && !model.preview) {
      html.head.push(`<script type="application/ld+json">${model.jsonLd}</script>`)
    }
    if (event.context.publicModel?.kind === 'calculator') {
      html.bodyAppend.push('<script src="/js/calculators.js" type="module"></script>')
    }
  })
})
