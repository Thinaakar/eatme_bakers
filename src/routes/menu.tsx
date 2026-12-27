import { createFileRoute, Link, stripSearchParams, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { Search, ArrowUpRight } from 'lucide-react'
import { ProductCard, useStore } from '@/components/storefront'
const defaults = { kind: 'cakes' as 'cakes' | 'snacks', category: '', q: '', focus: false }
export const Route = createFileRoute('/menu')({ validateSearch: (s: SearchSchemaInput & { kind?: string; category?: string; q?: string; focus?: boolean | string }) => ({ kind: s.kind === 'snacks' ? 'snacks' as const : 'cakes' as const, category: typeof s.category === 'string' ? s.category : '', q: typeof s.q === 'string' ? s.q.slice(0, 100) : '', focus: s.focus === true || s.focus === 'true' }), search: { middlewares: [stripSearchParams(defaults)] }, component: Menu })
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
    const onPop = () => { historyNavigation.current = true; localNavigations.current.clear() }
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
  const items = products.filter(p => p.kind === search.kind && (!search.category || p.categoryId === search.category) && `${p.name} ${p.description}`.toLowerCase().includes(search.q.toLowerCase()))
  const commit = (kind: 'cakes' | 'snacks', category = '', query = input.current?.value ?? draft) => {
    const next = { kind, category, q: query.trim(), focus: false }
    historyNavigation.current = false
    localNavigations.current.set(selectionKey(next), editVersion.current)
    return navigate({ search: next })
  }
  return <main className="menu-page"><div className="page-intro"><span className="eyebrow">THE {s.businessName} COLLECTION</span><h1 className="whitespace-pre-line">{s.menuTitle}</h1><p>{s.menuDescription}</p></div><nav className="collection-cards menu-collection-cards" aria-label="Menu collections"><button type="button" className={`collection-card${search.kind === 'cakes' ? ' selected' : ''}`} onClick={() => commit('cakes')} disabled={!ready}><strong>DEFAULT CAKES</strong><span className="collection-card-note">Signature layers, ready to order</span><ArrowUpRight size={16}/></button><Link to="/custom-cakes" className="collection-card"><strong>CUSTOMIZED CAKES</strong><span className="collection-card-note">Designed around your occasion</span><ArrowUpRight size={16}/></Link><button type="button" className={`collection-card${search.kind === 'snacks' ? ' selected' : ''}`} onClick={() => commit('snacks')} disabled={!ready}><strong>SNACKS</strong><span className="collection-card-note">Little indulgences for every day</span><ArrowUpRight size={16}/></button></nav><div className="menu-toolbar"><form className="menu-search" onSubmit={event => { event.preventDefault(); void commit(search.kind, search.category) }}><fieldset disabled={!ready}><input ref={input} type="search" aria-label="Search cakes and snacks" placeholder="Find a little indulgence…" value={draft} onChange={event => { editVersion.current += 1; setDraft(event.target.value) }} maxLength={100}/><button className="icon-button" aria-label="Search menu"><Search size={18}/></button></fieldset></form></div><div className="category-filters" aria-label="Filter categories"><button disabled={!ready} onClick={() => commit(search.kind)} className={!search.category ? 'selected' : ''}>All {search.kind}</button>{groups.map(c => <button key={c.id} disabled={!ready} onClick={() => commit(search.kind, c.id)} className={search.category === c.id ? 'selected' : ''}>{c.name}</button>)}</div><div className="menu-results"><span>{items.length} {items.length === 1 ? 'CREATION' : 'CREATIONS'} TO SAVOUR</span><span>CRAFTED FOR YOUR MOMENTS</span></div>{items.length ? <div className="product-grid">{items.map((p,i) => <ProductCard key={p.id} product={p} index={i}/>)}</div> : <div className="empty-state"><span className="gold-star">✳</span><h2>A new story is being baked.</h2><p>No creations match this selection yet. Explore the whole collection, or let us create something just for you.</p><button className="button mt-6" disabled={!ready} onClick={() => { editVersion.current += 1; setDraft(''); void commit(search.kind, '', '') }}>EXPLORE ALL {search.kind.toUpperCase()}</button><Link className="text-link mt-5" to="/custom-cakes">CREATE YOUR DREAM CAKE <ArrowUpRight size={14}/></Link></div>}<p className="sample-note">{search.kind === 'cakes' ? 'Eggless charge extra ₹200 per kg. Customized cake prices depend on design and flavours. ' : ''}Please discuss ingredients, allergies and availability with the bakery before ordering.</p></main>
}
