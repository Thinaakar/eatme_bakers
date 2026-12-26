import { createServerFn } from '@tanstack/react-start'
import { getDb } from '@/lib/db'
import { storage } from '@/lib/storage'
import { requireBakeryAdmin } from '@/lib/bakery.server'
import { gallery, categories, changes } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { bulkGallerySchema, galleryFileError } from '@/lib/bakery'
import { validateInput } from '@/lib/monstarx/validation'
export const uploadGallerySet = createServerFn({ method: 'POST' }).inputValidator((data: unknown) => data).handler(async ({ data }) => {
  const identity = await requireBakeryAdmin()
  if (!(data instanceof FormData)) return { error: 'Choose the images to upload.' }
  let input: unknown
  try { input = JSON.parse(String(data.get('details') ?? '{}')) } catch { return { error: 'Check the gallery details.' } }
  const checked = validateInput(bulkGallerySchema, input)
  if (!checked.ok) return { error: checked.error }
  const all = data.getAll('images')
  if (all.some(file => !(file instanceof File))) return { error: 'Choose valid image files.' }
  const files = all as File[]
  const issue = galleryFileError(files)
  if (issue) return { error: issue }
  const db = await getDb()
  const category = await db.select().from(categories).where(eq(categories.id, checked.data.categoryId)).get()
  if (category?.kind !== 'custom') return { error: 'Choose a customized cake category.' }
  const rows: (typeof gallery.$inferInsert)[] = []
  try {
    for (let i = 0; i < files.length; i++) {
      const bytes = await files[i].arrayBuffer()
      const b = new Uint8Array(bytes)
      const png = b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71
      const jpg = b[0] === 255 && b[1] === 216 && b[2] === 255
      const webp = b[0] === 82 && b[1] === 73 && b[2] === 70 && b[3] === 70 && b[8] === 87 && b[9] === 69 && b[10] === 66 && b[11] === 80
      if (!png && !jpg && !webp) return { error: `Image ${i + 1} is not a valid JPG, PNG or WebP. No gallery records were added.` }
      const id = `${checked.data.id}-${i}`
      const uploaded = await storage.put(`public/gallery/${identity.id}/${id}.${png ? 'png' : jpg ? 'jpg' : 'webp'}`, bytes, { contentType: png ? 'image/png' : jpg ? 'image/jpeg' : 'image/webp' })
      rows.push({ id, image: uploaded.url, title: files.length === 1 ? checked.data.title : `${checked.data.title} · ${i + 1}`, categoryId: checked.data.categoryId, description: checked.data.description, sortOrder: checked.data.sortOrder + i })
    }
    await db.insert(gallery).values(rows).onConflictDoNothing()
  } catch (error) { console.error('Gallery set upload outcome unconfirmed', error); return { error: 'We could not confirm this gallery upload. Check the saved version before trying again.' } }
  try { await db.insert(changes).values({ id: crypto.randomUUID(), actorId: identity.id, description: `Added gallery set: ${checked.data.title} (${rows.length} images)`, createdAt: new Date().toISOString() }) } catch (error) { console.error('Activity log unavailable', error) }
  return { saved: true, count: rows.length }
})
