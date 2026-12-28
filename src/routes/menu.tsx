import { createFileRoute, Link, redirect, stripSearchParams, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { Search, ArrowUpRight } from 'lucide-react'
import { ProductCard, useStore } from '@/components/storefront'

const defaults = { category: '', q: '', focus: false }

export type ListingSearch = {
  category: string
  q: string
  focus: boolean
}

export const Route = createFileRoute('/menu')({
  validateSearch: (s: SearchSchemaInput & { kind?: string; category?: string; q?: string; focus?: boolean | string }) => ({
    kind: s.kind === 'snacks' ? ('snacks' as const) : undefined,
    category: typeof s.category === 'string' ? s.category : '',
    q: typeof s.q === 'string' ? s.q.slice(0, 100) : '',
    focus: s.focus === true || s.focus === 'true',
  }),
  beforeLoad: ({ search }) => {
    if (search.kind === 'snacks') {
      throw redirect({
        to: '/snacks',
        search: { category: search.category, q: search.q, focus: search.focus },
        replace: true,
      })
    }
  },
  search: { middlewares: [stripSearchParams(defaults)] },
  head: () => ({
    meta: [{ title: 'Default Cakes · EATME BAKERS' }],
  }),
  component: DefaultCakesPage,
})

function DefaultCakesPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/menu' })
  return (
    <CatalogListing
      kind="cakes"
      eyebrow="SIGNATURE COLLECTION"
      title="Default Cakes"
      description="Signature handcrafted celebration cakes, baked fresh to order."
      search={{ category: search.category, q: search.q, focus: search.focus }}
      onNavigate={next => navigate({ search: next })}
    />
  )
}

export function CatalogListing({
  kind,
  eyebrow,
  title,
  description,
  search,
  onNavigate,
}: {
  kind: 'cakes' | 'snacks'
  eyebrow: string
  title: string
  description: string
  search: ListingSearch
  onNavigate: (next: ListingSearch) => Promise<void> | void
}) {
  const { products, categories } = useStore()
  const [draft, setDraft] = useState(search.q)
  const [ready, setReady] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const editVersion = useRef(0)
  const localNavigations = useRef(new Map<string, number>())
  const historyNavigation = useRef(false)
  const selectionKey = (value: ListingSearch) => JSON.stringify([kind, value.category, value.q, value.focus])

  useEffect(() => {
    setReady(true)
    const onPop = () => {
      historyNavigation.current = true
      localNavigations.current.clear()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    const key = selectionKey(search)
    const submittedVersion = localNavigations.current.get(key)
    if (historyNavigation.current || submittedVersion === undefined) {
      setDraft(search.q)
      localNavigations.current.clear()
    } else {
      localNavigations.current.delete(key)
      if (submittedVersion === editVersion.current) setDraft(search.q)
    }
    historyNavigation.current = false
    if (search.focus) input.current?.focus()
  }, [kind, search.category, search.q, search.focus])

  const groups = categories.filter(c => c.kind === kind)
  const items = products.filter(
    p =>
      p.kind === kind &&
      (!search.category || p.categoryId === search.category) &&
      `${p.name} ${p.description}`.toLowerCase().includes(search.q.toLowerCase()),
  )

  const commit = (category = '', query = input.current?.value ?? draft) => {
    const next: ListingSearch = { category, q: query.trim(), focus: false }
    historyNavigation.current = false
    localNavigations.current.set(selectionKey(next), editVersion.current)
    return onNavigate(next)
  }

  return (
    <main className="menu-page">
      <div className="page-intro">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      <div className="menu-toolbar">
        <form
          className="menu-search"
          onSubmit={event => {
            event.preventDefault()
            void commit(search.category)
          }}
        >
          <fieldset disabled={!ready}>
            <input
              ref={input}
              type="search"
              aria-label={`Search ${title.toLowerCase()}`}
              placeholder={kind === 'snacks' ? 'Find a snack or drink…' : 'Find a cake flavour…'}
              value={draft}
              onChange={event => {
                editVersion.current += 1
                setDraft(event.target.value)
              }}
              maxLength={100}
            />
            <button className="icon-button" aria-label={`Search ${title.toLowerCase()}`}>
              <Search size={18} />
            </button>
          </fieldset>
        </form>
      </div>

      <div className="category-filters" aria-label="Filter categories">
        <button disabled={!ready} onClick={() => commit('')} className={!search.category ? 'selected' : ''}>
          All {kind === 'snacks' ? 'snacks' : 'default cakes'}
        </button>
        {groups.map(c => (
          <button
            key={c.id}
            disabled={!ready}
            onClick={() => commit(c.id)}
            className={search.category === c.id ? 'selected' : ''}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="menu-results">
        <span>
          {items.length} {items.length === 1 ? 'CREATION' : 'CREATIONS'} TO SAVOUR
        </span>
        <span>CRAFTED FOR YOUR MOMENTS</span>
      </div>

      {items.length ? (
        <div className="product-grid">
          {items.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="gold-star">✳</span>
          <h2>A new story is being baked.</h2>
          <p>
            No creations match this selection yet. Explore the whole collection, or let us create something just for
            you.
          </p>
          <button
            className="button mt-6"
            disabled={!ready}
            onClick={() => {
              editVersion.current += 1
              setDraft('')
              void commit('', '')
            }}
          >
            EXPLORE ALL {title.toUpperCase()}
          </button>
          <Link className="text-link mt-5" to="/custom-cakes">
            CREATE YOUR DREAM CAKE <ArrowUpRight size={14} />
          </Link>
        </div>
      )}

      <p className="sample-note">
        {kind === 'cakes'
          ? 'Eggless charge extra ₹200 per kg. Customized cake prices depend on design and flavours. '
          : ''}
        Please discuss ingredients, allergies and availability with the bakery before ordering.
      </p>
    </main>
  )
}
