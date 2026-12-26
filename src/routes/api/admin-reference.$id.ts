import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/admin-reference/$id')({
  server: { handlers: { GET: async ({ params }) => {
    const { requireBakeryAdmin } = await import('@/lib/bakery.server')
    try { await requireBakeryAdmin() } catch { return new Response('Administrator sign-in required.', { status: 403, headers: { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' } }) }
    const { getDb } = await import('@/lib/db')
    const { enquiries } = await import('@/db/schema')
    const { eq } = await import('drizzle-orm')
    const { storage } = await import('@/lib/storage')
    const headers = { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' }
    try {
      const db = await getDb()
      const record = await db.select({ referenceKey: enquiries.referenceKey }).from(enquiries).where(eq(enquiries.id, params.id)).get()
      if (!record?.referenceKey) return new Response('Reference image not found.', { status: 404, headers })
      const file = await storage.get(record.referenceKey)
      if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.contentType)) return new Response('Reference image not found.', { status: 404, headers })
      return new Response(file.body, { headers: { ...headers, 'content-type': file.contentType } })
    } catch (error) {
      console.error('Private enquiry reference unavailable', error)
      return new Response('The reference image is unavailable right now. Please return to the enquiry and try viewing it later.', { status: 503, headers })
    }
  } } },
})
