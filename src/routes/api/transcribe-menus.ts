import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

const IMAGES = [
  'https://files.monstarx.app/oka9p50oyh/public/uploads/chat/p80q87krz6/WhatsApp_Image_2026-12-26_at_8.25.14_PM.jpeg',
  'https://files.monstarx.app/oka9p50oyh/public/uploads/chat/ec538ewcwc/WhatsApp_Image_2026-12-26_at_8.25.44_PM.jpeg',
  'https://files.monstarx.app/oka9p50oyh/public/uploads/chat/pxos8f6ncn/WhatsApp_Image_2026-12-26_at_8.25.44_PM_1_.jpeg',
  'https://files.monstarx.app/oka9p50oyh/public/uploads/chat/zf77zxeaof/WhatsApp_Image_2026-12-26_at_8.25.43_PM.jpeg',
]

const transcribeOne = createServerFn({ method: 'GET' }).validator((fd: unknown) => fd as { idx: number; part?: string }).handler(async ({ data }) => {
  const { ai } = await import('@/lib/ai')
  const url = IMAGES[Math.max(0, Math.min(IMAGES.length - 1, data.idx ?? 0))]
  const focus = data.part === 'burgers' ? 'Transcribe ONLY the BURGER section of this menu photo.' : data.part === 'rest' ? 'Transcribe ONLY everything BELOW the burger section of this menu photo (momos, puffs, fries, nuggets, rolls, drinks, or anything after burgers).' : data.part === 'top' ? 'Transcribe ONLY the top half of this menu photo (PIZZA section only).' : data.part === 'bottom' ? 'Transcribe ONLY the bottom half of this menu photo (everything BELOW the pizza section: burgers, momos, sandwiches, puffs, etc).' : 'Transcribe this bakery menu photo completely.'
  const res = await ai.generateText({
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: `${focus} List every item name and every price exactly as printed, one per line like "Name - Rs price". List ALL items you can read, up to 80 lines. Do not invent items.` },
          { type: 'image_url', image_url: { url } },
        ],
      },
    ],
    maxTokens: 4000,
  })
  return { image: url, text: res.text }
})

export const Route = createFileRoute('/api/transcribe-menus')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const u = new URL(request.url)
        const idx = Number(u.searchParams.get('i') ?? '0') || 0
        const part = u.searchParams.get('part') ?? undefined
        return Response.json(await transcribeOne({ data: { idx, part } }))
      },
    },
  },
})
