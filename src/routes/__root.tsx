import type { ReactNode } from 'react'
import { HeadContent, Outlet, Scripts, createRootRoute, useRouterState, Link } from '@tanstack/react-router'
import { getStore } from '@/server/store'
import { Storefront } from '@/components/storefront'
import { seoConfig, seoHead } from '@/lib/monstarx/seo'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  // Titles, descriptions, social cards and structured data for every page come from the SEO/GEO tab
  // (src/seo.config.ts). A page that wants its own title sets head() in its own route file.
  head: (ctx) => {
    const seo = seoHead(ctx)
    return { ...seo, links: [...seo.links, { rel: 'stylesheet', href: appCss }, { rel: 'preconnect', href: 'https://fonts.googleapis.com' }, { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' }, { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Alegreya+Sans+SC:wght@400;500;600;700&family=Berkshire+Swash&family=Caveat:wght@400;500;600;700&family=Fraunces:ital,opsz,SOFT,WONK,wght@0,9..144,0..100,0..1,400..900;1,9..144,0..100,0..1,400..700&family=Lobster+Two:ital,wght@0,400;1,400;1,700&family=Poppins:wght@400;500;600;700&display=swap' }] }
  },
  loader: () => getStore(),
  shellComponent: RootDocument,
  component: RootLayout,
  notFoundComponent: NotFound,
})

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang={seoConfig.locale || 'en'}>
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-[#FCE8ED] text-[#946F79] antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function RootLayout() {
  const store = Route.useLoaderData()
  const pathname = useRouterState({ select: state => state.location.pathname })
  if (pathname.startsWith('/admin') || pathname === '/login' || pathname === '/reset-password') return <Outlet />
  return <Storefront store={store}><Outlet /></Storefront>
}

function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8 text-center">
      <div>
        <h1 className="text-3xl font-semibold">Page not found</h1>
        <p className="mt-2 text-[#946F79]">The page you are looking for does not exist.</p><Link to="/" className="button mt-6">Back to the patisserie</Link>
      </div>
    </main>
  )
}
