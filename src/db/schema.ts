export * from './auth-schema'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import type { Variant, EnquiryInput } from '@/lib/bakery'
export const categories = sqliteTable('bakery_categories', {
  id: text('id').primaryKey(), name: text('name').notNull(), kind: text('kind').notNull(), description: text('description').notNull().default(''), image: text('image').notNull().default(''), enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true), sortOrder: integer('sort_order').notNull().default(0),
})
export const products = sqliteTable('bakery_products', {
  id: text('id').primaryKey(), slug: text('slug').notNull().unique(), name: text('name').notNull(), description: text('description').notNull(), image: text('image').notNull(), additionalImages: text('additional_images', { mode: 'json' }).$type<string[]>().notNull().default([]), categoryId: text('category_id').notNull(), kind: text('kind').notNull(), variants: text('variants', { mode: 'json' }).$type<Variant[]>().notNull(), available: integer('available', { mode: 'boolean' }).notNull().default(true), featured: integer('featured', { mode: 'boolean' }).notNull().default(false), bestseller: integer('bestseller', { mode: 'boolean' }).notNull().default(false), seasonal: integer('seasonal', { mode: 'boolean' }).notNull().default(false), sortOrder: integer('sort_order').notNull().default(0),
})
export const settings = sqliteTable('bakery_settings', { id: text('id').primaryKey(), value: text('value').notNull() })
export const gallery = sqliteTable('bakery_gallery', { id: text('id').primaryKey(), title: text('title').notNull(), image: text('image').notNull(), categoryId: text('category_id').notNull(), description: text('description').notNull().default(''), sortOrder: integer('sort_order').notNull().default(0) })
export const cart = sqliteTable('bakery_cart', { id: text('id').primaryKey(), bagToken: text('bag_token').notNull(), productId: text('product_id').notNull(), variant: text('variant').notNull(), quantity: integer('quantity').notNull() })
export const enquiries = sqliteTable('bakery_enquiries', { id: text('id').primaryKey(), requestToken: text('request_token').notNull().unique(), details: text('details', { mode: 'json' }).$type<EnquiryInput>().notNull(), referenceKey: text('reference_key').notNull().default(''), createdAt: text('created_at').notNull() })
export const changes = sqliteTable('bakery_changes', { id: text('id').primaryKey(), actorId: text('actor_id').notNull(), description: text('description').notNull(), createdAt: text('created_at').notNull() })
export const media = sqliteTable('bakery_media', { id: text('id').primaryKey(), actorId: text('actor_id').notNull(), storageKey: text('storage_key').notNull(), url: text('url').notNull(), createdAt: text('created_at').notNull() })
export type Product = typeof products.$inferSelect
export type Category = typeof categories.$inferSelect
export type GalleryImage = typeof gallery.$inferSelect
