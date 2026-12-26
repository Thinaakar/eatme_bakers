import { createServerFn } from '@tanstack/react-start'
import { eq, and, asc, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '@/lib/db'
import { categories, products, gallery, cart } from '@/db/schema'
import { readSettings, readCart, publicProducts } from '@/lib/bakery.server'
import { checkoutSchema, makeCheckoutMessage } from '@/lib/bakery'
import { validateInput } from '@/lib/monstarx/validation'

export const getStore = createServerFn({ method: 'GET' }).handler(async () => {
  const db = await getDb()
  const [items, groups, images, config] = await Promise.all([publicProducts(), db.select().from(categories).where(eq(categories.enabled, true)).orderBy(asc(categories.sortOrder)), db.select().from(gallery).innerJoin(categories, and(eq(gallery.categoryId, categories.id), eq(categories.enabled, true))).orderBy(asc(gallery.sortOrder)), readSettings()])
  return { products: items, categories: groups, gallery: images.map(row => row.bakery_gallery), settings: config }
})
export const getBag = createServerFn({ method: 'GET' }).inputValidator((data: { token: string }) => data).handler(async ({ data }) => {
  if (!z.string().uuid().safeParse(data.token).success) return []
  return readCart(data.token)
})
export const changeBag = createServerFn({ method: 'POST' }).inputValidator((data: { token: string; productId: string; variant: string; quantity: number; mode: 'add' | 'set'; newVariant?: string }) => data).handler(async ({ data }) => {
  const checked = validateInput(z.object({ token: z.string().uuid(), productId: z.string().min(1).max(150), variant: z.string().max(200), quantity: z.number().int().min(0).max(99), mode: z.enum(['add','set']), newVariant: z.string().max(200).optional() }), data)
  if (!checked.ok) return { error: checked.error }
  const input = checked.data
  const db = await getDb()
  const id = `${input.token}:${input.productId}:${input.variant}`
  if (!input.quantity && input.mode === 'set') { await db.delete(cart).where(and(eq(cart.id, id), eq(cart.bagToken, input.token))); return { lines: await readCart(input.token) } }
  const product = await db.select().from(products).where(eq(products.id, input.productId)).get()
  const category = product ? await db.select().from(categories).where(eq(categories.id, product.categoryId)).get() : null
  const label = input.newVariant ?? input.variant
  if (!product?.available || !category?.enabled) return { error: 'This creation is not available right now. Please remove it from your bag.' }
  if (!product.variants.some(v => v.label === label)) return { error: 'Please select an available weight or unit.' }
  if (input.newVariant && input.newVariant !== input.variant) {
    const nextId = `${input.token}:${input.productId}:${label}`
    await db.insert(cart).values({ id: nextId, bagToken: input.token, productId: input.productId, variant: label, quantity: input.quantity }).onConflictDoUpdate({ target: cart.id, set: { quantity: sql`min(99, ${cart.quantity} + ${input.quantity})` } })
    await db.delete(cart).where(and(eq(cart.id, id), eq(cart.bagToken, input.token)))
  } else await db.insert(cart).values({ id, bagToken: input.token, productId: input.productId, variant: label, quantity: input.quantity }).onConflictDoUpdate({ target: cart.id, set: { quantity: input.mode === 'add' ? sql`min(99, ${cart.quantity} + ${input.quantity})` : input.quantity } })
  return { lines: await readCart(input.token) }
})
export const prepareWhatsApp = createServerFn({ method: 'POST' }).inputValidator((data: { token: string; customer: unknown }) => data).handler(async ({ data }) => {
  const checked = validateInput(checkoutSchema, data.customer)
  if (!checked.ok) return { error: checked.error }
  if (!z.string().uuid().safeParse(data.token).success) return { error: 'Please open your bag again.' }
  const [config, lines] = await Promise.all([readSettings(), readCart(data.token)])
  if (!/^[1-9]\d{7,14}$/.test(config.whatsapp)) return { error: 'WhatsApp ordering is not available yet. The bakery needs to add its WhatsApp number.' }
  if (!lines.length) return { error: 'Add something delicious to your bag first.' }
  if (lines.some(line => !line.available)) return { error: 'A creation or weight is no longer available. Please check your bag.' }
  const message = makeCheckoutMessage(checked.data, lines)
  return { url: `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(message)}`, message }
})
