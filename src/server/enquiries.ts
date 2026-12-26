import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { categories, enquiries } from '@/db/schema'
import { enquirySchema } from '@/lib/bakery'
import { validateInput } from '@/lib/monstarx/validation'
import { storage } from '@/lib/storage'
import { readSettings } from '@/lib/bakery.server'

export const sendEnquiry = createServerFn({ method: 'POST' }).inputValidator((data: unknown) => { if (!(data instanceof FormData)) throw new Error('Please use the enquiry form.'); return data }).handler(async ({ data }) => {
  let input: unknown
  try { input = JSON.parse(String(data.get('details') ?? '{}')) } catch { return { error: 'Please check your enquiry details.' } }
  const checked = validateInput(enquirySchema, input)
  if (!checked.ok) return { error: checked.error }
  const db = await getDb()
  const previous = await db.select({ id: enquiries.id }).from(enquiries).where(eq(enquiries.requestToken, checked.data.requestToken)).get()
  if (previous) return { id: previous.id }
  const [category, config] = await Promise.all([db.select().from(categories).where(eq(categories.id, checked.data.categoryId)).get(), readSettings()])
  if (!category?.enabled || category.kind !== 'custom') return { error: 'Please choose an available cake category.' }
  if (!config.enquiryOccasions.split(',').map(v => v.trim()).includes(checked.data.occasion)) return { error: 'Please choose one of the available occasions.' }
  if (!config.enquiryWeights.split(',').map(v => v.trim()).includes(checked.data.weight)) return { error: 'Please choose an available weight option.' }
  const file = data.get('reference')
  let key = ''
  if (file instanceof File && file.size) {
    if (file.size > 5 * 1024 * 1024) return { error: 'Choose a reference image smaller than 5 MB.' }
    const bytes = await file.arrayBuffer()
    const b = new Uint8Array(bytes)
    const png = b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71
    const jpeg = b[0] === 255 && b[1] === 216 && b[2] === 255
    const webp = b[0] === 82 && b[1] === 73 && b[2] === 70 && b[8] === 87 && b[9] === 69 && b[10] === 66 && b[11] === 80
    if (!png && !jpeg && !webp) return { error: 'Choose a JPG, PNG or WebP reference image.' }
    key = `enquiries/${crypto.randomUUID()}.${png ? 'png' : jpeg ? 'jpg' : 'webp'}`
    await storage.put(key, bytes, { contentType: png ? 'image/png' : jpeg ? 'image/jpeg' : 'image/webp' })
  }
  const id = crypto.randomUUID()
  await db.insert(enquiries).values({ id, requestToken: checked.data.requestToken, details: checked.data, referenceKey: key, createdAt: new Date().toISOString() }).onConflictDoNothing({ target: enquiries.requestToken })
  const saved = await db.select({ id: enquiries.id }).from(enquiries).where(eq(enquiries.requestToken, checked.data.requestToken)).get()
  return { id: saved?.id ?? id }
})
export const checkEnquiry = createServerFn({ method: 'GET' }).inputValidator((data: { token: string }) => data).handler(async ({ data }) => {
  if (!/^[a-f0-9-]{36}$/i.test(data.token)) return { saved: false }
  const db = await getDb()
  const saved = await db.select({ id: enquiries.id }).from(enquiries).where(eq(enquiries.requestToken, data.token)).get()
  return { saved: !!saved, id: saved?.id }
})
