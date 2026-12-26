import { createServerFn } from '@tanstack/react-start'
import { asc, desc, eq, and } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '@/lib/db'
import { currentUser } from '@/lib/session.server'
import { requireBakeryAdmin, readSettings } from '@/lib/bakery.server'
import { products, categories, gallery, settings, changes, enquiries, media, user, cart } from '@/db/schema'
import { productSchema, categorySchema, gallerySchema, settingsSchema } from '@/lib/bakery'
import { validateInput, invalidInput } from '@/lib/monstarx/validation'
import { storage } from '@/lib/storage'

export const getAdminIdentity = createServerFn({ method: 'GET' }).handler(async () => {
  const identity = await currentUser()
  if (!identity) return null
  const db = await getDb()
  const row = await db.select({ role: user.role }).from(user).where(eq(user.id, identity.id)).get()
  return { ...identity, admin: !!row?.role?.split(',').includes('admin') }
})
export const getAdminData = createServerFn({ method: 'GET' }).handler(async () => {
  await requireBakeryAdmin()
  const db = await getDb()
  const [items, groups, images, config, recent, requests] = await Promise.all([
    db.select().from(products).orderBy(asc(products.sortOrder)), db.select().from(categories).orderBy(asc(categories.sortOrder)), db.select().from(gallery).orderBy(asc(gallery.sortOrder)), readSettings(), db.select().from(changes).orderBy(desc(changes.createdAt)).limit(30), db.select().from(enquiries).orderBy(desc(enquiries.createdAt)).limit(100),
  ])
  return { products: items, categories: groups, gallery: images, settings: config, changes: recent, enquiries: requests }
})
export const saveProduct = createServerFn({ method: 'POST' }).inputValidator((data: { value: unknown; create: boolean }) => data).handler(async ({ data }) => {
  const identity = await requireBakeryAdmin()
  const checked = validateInput(productSchema.extend({ id: z.string().min(1).max(150) }), data.value)
  if (!checked.ok) return { error: checked.error }
  const value = checked.data
  const db = await getDb()
  const [category, duplicate, existing] = await Promise.all([db.select().from(categories).where(eq(categories.id, value.categoryId)).get(), db.select().from(products).where(eq(products.slug, value.slug)).get(), db.select().from(products).where(eq(products.id, value.id)).get()])
  if (!category || category.kind !== value.kind) return { error: invalidInput('Choose a category for this type of creation.', { categoryId: 'Choose a matching cake or snack category.' }).error }
  if (duplicate && duplicate.id !== value.id) return { error: invalidInput('This page address is already used. Choose another.', { slug: 'Use a unique page address.' }).error }
  if (data.create && existing) return { error: 'This creation has already been saved. Check the saved catalogue before making further edits.' }
  if (!data.create && !existing) return { error: 'This creation no longer exists. Close the editor and check the catalogue.' }
  try {
    if (data.create) await db.insert(products).values(value)
    else await db.update(products).set(value).where(eq(products.id, value.id))
  } catch (error) { console.error('Catalogue save failed', error); return { error: 'We could not confirm this save. Inspect the saved catalogue before trying again.' } }
  let warning = ''
  try { await db.insert(changes).values({ id: crypto.randomUUID(), actorId: identity.id, description: `${data.create ? 'Added' : 'Updated'} creation: ${value.name}`, createdAt: new Date().toISOString() }) } catch (error) { console.error('Activity log unavailable', error); warning = 'The creation was saved, but the activity log could not be updated.' }
  return { saved: true, warning }
})
export const saveCategory = createServerFn({ method: 'POST' }).inputValidator((data: { value: unknown; create: boolean }) => data).handler(async ({ data }) => {
  const identity = await requireBakeryAdmin()
  const checked = validateInput(categorySchema.extend({ id: z.string().min(1).max(150) }), data.value)
  if (!checked.ok) return { error: checked.error }
  const value = checked.data
  const db = await getDb()
  const [existing, linkedProducts, linkedImages] = await Promise.all([db.select().from(categories).where(eq(categories.id, value.id)).get(), db.select().from(products).where(eq(products.categoryId, value.id)), db.select().from(gallery).where(eq(gallery.categoryId, value.id))])
  if (linkedProducts.some(p => p.kind !== value.kind) || (linkedImages.length && value.kind !== 'custom')) return { error: invalidInput('Move the creations and gallery images before changing this category type.', { kind: 'Category type must match its existing creations.' }).error }
  if (data.create && existing) return { error: 'This category is already saved. Inspect the category list.' }
  if (!data.create && !existing) return { error: 'This category no longer exists.' }
  try {
    if (data.create) await db.insert(categories).values(value)
    else await db.update(categories).set(value).where(eq(categories.id, value.id))
  } catch (error) { console.error('Category save failed', error); return { error: 'We could not confirm this save. Inspect the saved categories before trying again.' } }
  try { await db.insert(changes).values({ id: crypto.randomUUID(), actorId: identity.id, description: `${data.create ? 'Added' : 'Updated'} category: ${value.name}`, createdAt: new Date().toISOString() }) } catch (error) { console.error('Activity log unavailable', error) }
  return { saved: true }
})
export const deleteAdminRecord = createServerFn({ method: 'POST' }).inputValidator((data: { id: string; kind: 'product' | 'category' | 'gallery' }) => data).handler(async ({ data }) => {
  const identity = await requireBakeryAdmin()
  const checked = validateInput(z.object({ id: z.string().min(1).max(150), kind: z.enum(['product','category','gallery']) }), data)
  if (!checked.ok) return { error: checked.error }
  const db = await getDb()
  const { id, kind } = checked.data
  if (kind === 'category') {
    const [items, images] = await Promise.all([db.select({ id: products.id }).from(products).where(eq(products.categoryId, id)).limit(1), db.select({ id: gallery.id }).from(gallery).where(eq(gallery.categoryId, id)).limit(1)])
    if (items.length || images.length) return { error: 'Move or delete the creations and gallery images in this category first. You can also disable the category instead.' }
  }
  try {
    if (kind === 'product') { await db.delete(cart).where(eq(cart.productId, id)); await db.delete(products).where(eq(products.id, id)) }
    if (kind === 'category') await db.delete(categories).where(eq(categories.id, id))
    if (kind === 'gallery') await db.delete(gallery).where(eq(gallery.id, id))
  } catch (error) { console.error('Record delete failed', error); return { error: 'We could not confirm the deletion. Inspect the saved list before trying again.' } }
  try { await db.insert(changes).values({ id: crypto.randomUUID(), actorId: identity.id, description: `Deleted ${kind}: ${id}`, createdAt: new Date().toISOString() }) } catch (error) { console.error('Activity log unavailable', error) }
  return { saved: true }
})
export const uploadAdminImage = createServerFn({ method: 'POST' }).inputValidator((data: unknown) => data).handler(async ({ data }) => {
  const identity = await requireBakeryAdmin()
  if (!(data instanceof FormData)) return { error: 'Choose an image to upload.' }
  const id = String(data.get('id') ?? '')
  if (!z.string().uuid().safeParse(id).success) return { error: 'Please choose the image again.' }
  const db = await getDb()
  const previous = await db.select().from(media).where(and(eq(media.id, id), eq(media.actorId, identity.id))).get()
  if (previous) return { url: previous.url }
  const file = data.get('file')
  if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024) return { error: 'Choose a JPG, PNG or WebP image between 1 byte and 5 MB.' }
  const bytes = await file.arrayBuffer()
  const b = new Uint8Array(bytes)
  const png = b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71
  const jpeg = b[0] === 255 && b[1] === 216 && b[2] === 255
  const webp = b[0] === 82 && b[1] === 73 && b[2] === 70 && b[3] === 70 && b[8] === 87 && b[9] === 69 && b[10] === 66 && b[11] === 80
  if (!png && !jpeg && !webp) return { error: 'Choose a valid JPG, PNG or WebP image. Other file types are not accepted.' }
  try {
    const result = await storage.put(`public/bakery/${identity.id}/${id}.${png ? 'png' : jpeg ? 'jpg' : 'webp'}`, bytes, { contentType: png ? 'image/png' : jpeg ? 'image/jpeg' : 'image/webp' })
    await db.insert(media).values({ id, actorId: identity.id, storageKey: result.key, url: result.url, createdAt: new Date().toISOString() }).onConflictDoNothing()
    return { url: result.url }
  } catch (error) { console.error('Image upload outcome unconfirmed', error); return { error: 'We could not confirm the image upload. Check the saved upload before trying again.' } }
})
export const inspectAdminUpload = createServerFn({ method: 'GET' }).inputValidator((data: { id: string }) => data).handler(async ({ data }) => {
  const identity = await requireBakeryAdmin()
  const db = await getDb()
  const row = await db.select({ url: media.url }).from(media).where(and(eq(media.id, data.id), eq(media.actorId, identity.id))).get()
  return { url: row?.url ?? '' }
})
export const saveGalleryImage = createServerFn({ method: 'POST' }).inputValidator((data: { value: unknown; create: boolean }) => data).handler(async ({ data }) => {
  const identity = await requireBakeryAdmin()
  const checked = validateInput(gallerySchema.extend({ id: z.string().min(1).max(150) }), data.value)
  if (!checked.ok) return { error: checked.error }
  const value = checked.data
  const db = await getDb()
  const category = await db.select().from(categories).where(eq(categories.id, value.categoryId)).get()
  if (category?.kind !== 'custom') return { error: invalidInput('Choose a custom cake category.', { categoryId: 'Choose a custom cake category.' }).error }
  const existing = await db.select().from(gallery).where(eq(gallery.id, value.id)).get()
  if (data.create && existing) return { error: 'This image has already been saved. Inspect the gallery before editing.' }
  if (!data.create && !existing) return { error: 'This gallery image no longer exists.' }
  try {
    if (data.create) await db.insert(gallery).values(value)
    else await db.update(gallery).set(value).where(eq(gallery.id, value.id))
  } catch (error) { console.error('Gallery save failed', error); return { error: 'We could not confirm this save. Inspect the saved gallery before trying again.' } }
  try { await db.insert(changes).values({ id: crypto.randomUUID(), actorId: identity.id, description: `Saved gallery image: ${value.title}`, createdAt: new Date().toISOString() }) } catch (error) { console.error('Activity log unavailable', error) }
  return { saved: true }
})
export const saveSiteSettings = createServerFn({ method: 'POST' }).inputValidator((data: { value: unknown }) => data).handler(async ({ data }) => {
  const identity = await requireBakeryAdmin()
  const checked = validateInput(settingsSchema, data.value)
  if (!checked.ok) return { error: checked.error }
  const db = await getDb()
  try {
    const rows = Object.entries(checked.data).map(([id, value]) => ({ id, value }))
    if (rows.length) await db.insert(settings).values(rows).onConflictDoUpdate({ target: settings.id, set: { value: (await import('drizzle-orm')).sql`excluded.value` } })
  } catch (error) { console.error('Website content save failed', error); return { error: 'We could not confirm this save. Inspect the saved website content before trying again.' } }
  try { await db.insert(changes).values({ id: crypto.randomUUID(), actorId: identity.id, description: 'Updated website content and brand settings', createdAt: new Date().toISOString() }) } catch (error) { console.error('Activity log unavailable', error) }
  return { saved: true }
})
