import { createFileRoute, Link, stripSearchParams } from '@tanstack/react-router'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { useState } from 'react'
import { useAdmin, ConfirmDelete } from '@/components/admin-ui'
import { ProductEditor } from '@/components/admin-catalogue'
import { money } from '@/lib/bakery'
import type { Product } from '@/db/schema'
const defaults = { kind: 'cakes' as 'cakes' | 'snacks' }
export const Route = createFileRoute('/admin/products')({ validateSearch: (s: SearchSchemaInput & { kind?: string }) => ({ kind: s.kind === 'snacks' ? 'snacks' as const : 'cakes' as const }), search: { middlewares: [stripSearchParams(defaults)] }, component: Products })
function Products() {
  const data = useAdmin()
  const { kind } = Route.useSearch()
  const [editor, setEditor] = useState<{ product: Product | null } | null>(null)
  const [remove, setRemove] = useState<Product | null>(null)
  const items = data.products.filter(p => p.kind === kind)
  return <><header className="admin-title"><div><span className="eyebrow">THE COLLECTION</span><h1>{kind === 'cakes' ? 'Cakes to remember.' : 'Little indulgences.'}</h1><p>Manage images, individual weight prices and availability. Lower display numbers appear first.</p></div><button className="button" onClick={() => setEditor({ product: null })}>ADD {kind === 'cakes' ? 'CAKE' : 'SNACK'} +</button></header><nav className="admin-tabs" aria-label="Product type"><Link to="/admin/products" search={{ kind: 'cakes' }} className={kind === 'cakes' ? 'selected' : ''}>DEFAULT CAKES</Link><Link to="/admin/products" search={{ kind: 'snacks' }} className={kind === 'snacks' ? 'selected' : ''}>SNACKS</Link><Link to="/admin/categories">MANAGE CATEGORIES ↗</Link></nav><section className="admin-panel"><h2>{items.length} {kind === 'cakes' ? 'cakes' : 'snacks'}</h2>{items.length ? items.map(p => <article className="admin-row" key={p.id}><img src={p.image} alt={p.name}/><div className="flex-1"><h3>{p.name}</h3><p>{data.categories.find(c => c.id === p.categoryId)?.name} · {p.available ? 'Available' : 'Unavailable'} · Order {p.sortOrder}</p><p>{p.variants.map(v => `${v.label}: ${money(v.price)}`).join(' / ')}</p><p>{[p.featured && 'Signature', p.bestseller && 'Favourite', p.seasonal && 'Seasonal'].filter(Boolean).join(' · ')}</p></div><div className="row-actions"><button className="text-link" onClick={() => setEditor({ product: p })}>EDIT</button><button className="text-link" onClick={() => setRemove(p)}>DELETE</button></div></article>) : <p className="body-copy">No creations here yet. Add your first one to begin.</p>}</section>{editor && <ProductEditor product={editor.product} kind={kind} onClose={() => setEditor(null)}/>} {remove && <ConfirmDelete id={remove.id} kind="product" name={remove.name} onClose={() => setRemove(null)}/>}</>
}
