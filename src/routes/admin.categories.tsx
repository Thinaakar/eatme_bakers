import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useAdmin, ConfirmDelete } from '@/components/admin-ui'
import { CategoryEditor } from '@/components/admin-catalogue'
import type { Category } from '@/db/schema'
export const Route = createFileRoute('/admin/categories')({ component: Categories })
function Categories() {
  const data = useAdmin()
  const [editor, setEditor] = useState<{ category: Category | null; kind: 'cakes' | 'snacks' | 'custom' } | null>(null)
  const [remove, setRemove] = useState<Category | null>(null)
  return <><header className="admin-title"><div><span className="eyebrow">BEAUTIFULLY ORGANIZED</span><h1>Every kind of sweet.</h1><p>Create, order and hide categories across cakes, snacks and custom designs.</p></div><button className="button" onClick={() => setEditor({ category: null, kind: 'cakes' })}>ADD CATEGORY +</button></header>{(['cakes','snacks','custom'] as const).map(kind => <section className="admin-panel" key={kind}><h2>{{ cakes: 'Default cakes', snacks: 'Snacks', custom: 'Customized cakes' }[kind]}</h2>{data.categories.filter(c => c.kind === kind).map(c => <article className="admin-row" key={c.id}>{c.image && <img src={c.image} alt={c.name}/>}<div className="flex-1"><h3>{c.name}</h3><p>{c.enabled ? 'Visible' : 'Hidden'} · Order {c.sortOrder} · {kind === 'custom' ? data.gallery.filter(g => g.categoryId === c.id).length + ' gallery images' : data.products.filter(p => p.categoryId === c.id).length + ' creations'}</p><p>{c.description}</p></div><div className="row-actions"><button className="text-link" onClick={() => setEditor({ category: c, kind })}>EDIT</button><button className="text-link" onClick={() => setRemove(c)}>DELETE</button></div></article>)}<button className="text-link mt-5" onClick={() => setEditor({ category: null, kind })}>ADD TO THIS SECTION +</button></section>)}{editor && <CategoryEditor category={editor.category} kind={editor.kind} onClose={() => setEditor(null)}/>} {remove && <ConfirmDelete id={remove.id} kind="category" name={remove.name} onClose={() => setRemove(null)}/>}</>
}
