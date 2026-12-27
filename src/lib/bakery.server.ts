import { asc, eq, and } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { currentUser } from '@/lib/session.server'
import { products, categories, settings, cart, user } from '@/db/schema'
import { defaults } from '@/lib/bakery'
import type { Settings } from '@/lib/bakery'

export async function requireBakeryAdmin() {
  const identity = await currentUser()
  if (!identity) throw new Error('Please sign in to continue.')
  const db = await getDb()
  const record = await db.select({ role: user.role }).from(user).where(eq(user.id, identity.id)).get()
  if (!record?.role?.split(',').includes('admin')) throw new Error('This area is reserved for bakery administrators.')
  return identity
}
export async function readSettings(): Promise<Settings> {
  const db = await getDb()
  const rows = await db.select().from(settings)
  const result = { ...defaults }
  const fallbackKeys = new Set(['whatsapp', 'phone', 'address'])
  for (const row of rows) {
    if (row.id in result && (!fallbackKeys.has(row.id) || row.value.trim())) {
      result[row.id as keyof Settings] = row.value
    }
  }
  return result
}
export async function readCart(token: string) {
  const db = await getDb()
  const rows = await db.select({ item: cart, product: products, category: categories }).from(cart).innerJoin(products, eq(cart.productId, products.id)).innerJoin(categories, eq(products.categoryId, categories.id)).where(eq(cart.bagToken, token)).orderBy(asc(cart.id))
  return rows.map(({ item, product, category }) => {
    const variant = product.variants.find(v => v.label === item.variant)
    return { id: item.id, productId: product.id, slug: product.slug, name: product.name, image: product.image, variant: item.variant, variants: product.variants, quantity: item.quantity, price: variant?.price ?? 0, available: product.available && category.enabled && !!variant }
  })
}
export async function publicProducts() {
  const db = await getDb()
  const rows = await db.select({ product: products }).from(products).innerJoin(categories, and(eq(products.categoryId, categories.id), eq(categories.enabled, true))).orderBy(asc(products.sortOrder))
  return rows.map(row => row.product)
}
