import type { PublicModel } from '../../shared/types/public'
import { INDEX_META } from '../../shared/constants/routing'
import { buildDocumentCsp } from '../utils/csp'
import { routeKind } from '../utils/route-kind'

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', (response, { event }) => {
    if (typeof response.body !== 'string') return
    const path = event.path.split('?')[0] ?? ''
    const preview = path === '/admin/preview'
    const admin = routeKind(path) === 'admin-page'
    response.headers ??= {}
    response.headers['content-security-policy'] = buildDocumentCsp(response.body, {
      framable: preview,
      embeds: admin && !preview,
    })
    response.headers['x-frame-options'] = preview ? 'SAMEORIGIN' : 'DENY'
    const model = event.context.publicModel as PublicModel | undefined
    if (!admin && model?.indexable && (response.statusCode ?? 200) === 200)
      response.headers['x-robots-tag'] = INDEX_META
    if (admin || (model?.kind === 'blood' && model.sensitive))
      response.headers['cache-control'] = 'no-store'
    else response.headers['cache-control'] = 'no-cache'
  })
})
