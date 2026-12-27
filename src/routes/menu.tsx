import { createFileRoute, Link, stripSearchParams, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { Search, ArrowUpRight } from 'lucide-react'
import { ProductCard, useStore } from '@/components/storefront'
import { money } from '@/lib/bakery'

const defaults = { kind: 'cakes' as 'cakes' | 'snacks', category: '', q: '', focus: false }

export const Route = createFileRoute('/menu')({
  validateSearch: (s: SearchSchemaInput & { kind?: string; category?: string; q?: string; focus?: boolean | string }) => ({
    kind: s.kind === 'snacks' ? 'snacks' as const : 'cakes' as const,
    category: typeof s.category === 'string' ? s.category : '',
    q: typeof s.q === 'string' ? s.q.slice(0, 100) : '',
    focus: s.focus === true || s.focus === 'true',
  }),
  search: { middlewares: [stripSearchParams(defaults)] },
  component: Menu,
})

function Menu() {
  const { products, categories, settings: s } = useStore()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/menu' })
  const [draft, setDraft] = useState(search.q)
  const [ready, setReady] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const editVersion = useRef(0)
  const localNavigations = useRef(new Map<string, number>())
  const historyNavigation = useRef(false)
  const selectionKey = (value: typeof search) => JSON.stringify([value.kind, value.category, value.q, value.focus])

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
    // A local filter/search acknowledgement must not erase text entered after it.
    // History traversal and other URL-led navigation deliberately restore the URL draft.
    if (historyNavigation.current || submittedVersion === undefined) {
      setDraft(search.q)
      localNavigations.current.clear()
    } else {
      localNavigations.current.delete(key)
      if (submittedVersion === editVersion.current) setDraft(search.q)
    }
    historyNavigation.current = false
    if (search.focus) input.current?.focus()
  }, [search.kind, search.category, search.q, search.focus])

  const groups = categories.filter(c => c.kind === search.kind)
  const items = products.filter(
    p =>
      p.kind === search.kind &&
      (!search.category || p.categoryId === search.category) &&
      `${p.name} ${p.description}`.toLowerCase().includes(search.q.toLowerCase()),
  )
  const snackGroups =
    search.kind === 'snacks'
      ? groups
          .map(group => ({
            id: group.id,
            name: group.name,
            items: items.filter(p => p.categoryId === group.id),
          }))
          .filter(group => group.items.length > 0)
      : []

  const ungroupedSnacks =
    search.kind === 'snacks'
      ? items.filter(p => !groups.some(g => g.id === p.categoryId))
      : []
  if (ungroupedSnacks.length > 0) {
    snackGroups.push({ id: 'more-snacks', name: 'More Snacks', items: ungroupedSnacks })
  }

  const commit = (kind: 'cakes' | 'snacks', category = '', query = input.current?.value ?? draft) => {
    const next = { kind, category, q: query.trim(), focus: false }
    historyNavigation.current = false
    localNavigations.current.set(selectionKey(next), editVersion.current)
    return navigate({ search: next })
  }

  return (
    <main className="menu-page">
      <h1 className="sr-only">
        {search.kind === 'snacks' ? 'Snacks & Cafe Menu' : `${s.businessName} Cakes`}
      </h1>
      <div className="menu-toolbar">
        <form
          className="menu-search"
          onSubmit={event => {
            event.preventDefault()
            void commit(search.kind, search.category)
          }}
        >
          <fieldset disabled={!ready}>
            <input
              ref={input}
              type="search"
              aria-label={`Search ${search.kind}`}
              placeholder={search.kind === 'snacks' ? 'Find a snack or drink…' : 'Find a cake flavour…'}
              value={draft}
              onChange={event => {
                editVersion.current += 1
                setDraft(event.target.value)
              }}
              maxLength={100}
            />
            <button className="icon-button" aria-label="Search menu">
              <Search size={18} />
            </button>
          </fieldset>
        </form>
      </div>

      <div className="category-filters" aria-label="Filter categories">
        <button disabled={!ready} onClick={() => commit(search.kind)} className={!search.category ? 'selected' : ''}>
          All {search.kind}
        </button>
        {groups.map(c => (
          <button
            key={c.id}
            disabled={!ready}
            onClick={() => commit(search.kind, c.id)}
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
        search.kind === 'snacks' ? (
          <div className="snack-menu-card">
            <div className={`snack-menu-sections${snackGroups.length === 1 ? ' is-single' : ''}`}>
              {snackGroups.map(group => (
                <section className="snack-menu-section" key={group.id} aria-labelledby={`snack-group-${group.id}`}>
                  <header className="snack-menu-header">
                    <h2 id={`snack-group-${group.id}`}>{group.name}</h2>
                    <span>{group.items.length}</span>
                  </header>
                  <ul className="snack-menu-list">
                    {group.items.map(item => {
                      const price = item.variants.length
                        ? Math.min(...item.variants.map(v => v.price))
                        : 0
                      const variantSummary =
                        item.variants.length > 1 ? item.variants.map(v => v.label).join(' · ') : ''
                      return (
                        <li key={item.id}>
                          <Link
                            to="/product/$slug"
                            params={{ slug: item.slug }}
                            className="snack-menu-item"
                          >
                            <div className="snack-menu-row">
                              <span className="snack-menu-name">{item.name}</span>
                              <span className="snack-menu-leader" aria-hidden="true" />
                              <span className="snack-menu-price">
                                {price ? money(price) : 'Ask price'}
                              </span>
                              <ArrowUpRight size={14} className="snack-menu-arrow" aria-hidden="true" />
                            </div>
                            {(!item.available || variantSummary) && (
                              <div className="snack-menu-meta">
                                {!item.available && <span className="snack-menu-status">Unavailable</span>}
                                {variantSummary && <span>{variantSummary}</span>}
                              </div>
                            )}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        ) : (
          <div className="product-grid">
            {items.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )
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
              void commit(search.kind, '', '')
            }}
          >
            EXPLORE ALL {search.kind.toUpperCase()}
          </button>
          <Link className="text-link mt-5" to="/custom-cakes">
            CREATE YOUR DREAM CAKE <ArrowUpRight size={14} />
          </Link>
        </div>
      )}

      <p className="sample-note">
        {search.kind === 'cakes'
          ? 'Eggless charge extra ₹200 per kg. Customized cake prices depend on design and flavours. '
          : ''}
        Please discuss ingredients, allergies and availability with the bakery before ordering.
      </p>
    </main>
  )
}
