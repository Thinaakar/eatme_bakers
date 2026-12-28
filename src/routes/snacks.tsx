import { createFileRoute, stripSearchParams, useNavigate } from '@tanstack/react-router'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { CatalogListing } from './menu'

const defaults = { category: '', q: '', focus: false }

export const Route = createFileRoute('/snacks')({
  validateSearch: (s: SearchSchemaInput & { category?: string; q?: string; focus?: boolean | string }) => ({
    category: typeof s.category === 'string' ? s.category : '',
    q: typeof s.q === 'string' ? s.q.slice(0, 100) : '',
    focus: s.focus === true || s.focus === 'true',
  }),
  search: { middlewares: [stripSearchParams(defaults)] },
  head: () => ({
    meta: [{ title: 'Snacks · EATME BAKERS' }],
  }),
  component: SnacksPage,
})

function SnacksPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/snacks' })
  return (
    <CatalogListing
      kind="snacks"
      eyebrow="FRESH DAILY"
      title="Snacks"
      description="Savouries, brownies, pastries and everyday treats baked fresh from our kitchen."
      search={search}
      onNavigate={next => navigate({ search: next })}
    />
  )
}
