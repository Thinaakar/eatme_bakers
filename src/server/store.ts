import { createServerFn } from '@tanstack/react-start'
import { eq, and, asc } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { categories, gallery } from '@/db/schema'
import { readSettings, publicProducts } from '@/lib/bakery.server'

export const getStore = createServerFn({ method: 'GET' }).handler(async () => {
  const db = await getDb()
  const [items, groups, images, config] = await Promise.all([
    publicProducts(),
    db.select().from(categories).where(eq(categories.enabled, true)).orderBy(asc(categories.sortOrder)),
    db
      .select()
      .from(gallery)
      .innerJoin(categories, and(eq(gallery.categoryId, categories.id), eq(categories.enabled, true)))
      .orderBy(asc(gallery.sortOrder)),
    readSettings(),
  ])
  return {
    products: items,
    categories: groups,
    gallery: images.map(row => row.bakery_gallery),
    settings: config,
  }
})
