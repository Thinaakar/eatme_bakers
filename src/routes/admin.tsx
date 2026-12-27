import { createFileRoute, Link, Outlet, redirect, useNavigate } from '@tanstack/react-router'
import { getAdminIdentity, getAdminData } from '@/server/admin'
import { AdminContext } from '@/components/admin-ui'
import { authClient } from '@/lib/auth-client'
import { useAction } from '@/lib/actions'
export const Route = createFileRoute('/admin')({
  beforeLoad: async () => { const identity = await getAdminIdentity(); if (!identity) throw redirect({ to: '/login' }); return { bakeryIdentity: identity } },
  loader: async ({ context }) => context.bakeryIdentity.admin ? getAdminData() : null,
  component: AdminLayout,
  errorComponent: () => <main className="p-8"><h1 className="font-display text-4xl text-brand">Bakery management is unavailable.</h1><p className="notice mt-5">Your session may have ended, or the connection was interrupted. Sign in again to continue.</p><Link className="button mt-5" to="/login">RETURN TO SIGN IN</Link><Link className="text-link ml-5" to="/">STOREFRONT</Link></main>,
})
function AdminLayout() {
  const { bakeryIdentity: identity } = Route.useRouteContext()
  const data = Route.useLoaderData()
  const navigate = useNavigate()
  const logout = useAction(() => authClient.signOut(), { onSuccess: () => void navigate({ to: '/login' }) })
  return <div className="admin-shell"><aside className="admin-sidebar"><Link className="brand" to="/"><span><span className="brand-name">Eatme baker's</span><span className="brand-sub">Cake Studio & Resto Cafe</span></span></Link><span className="eyebrow">BAKERY MANAGEMENT</span><nav aria-label="Bakery administration"><Link to="/admin" activeOptions={{ exact: true }} activeProps={{ className: 'active' }}>Overview</Link>{identity.admin && <><Link to="/admin/products" activeProps={{ className: 'active' }}>Cakes & snacks</Link><Link to="/admin/categories" activeProps={{ className: 'active' }}>Categories</Link><Link to="/admin/gallery" activeProps={{ className: 'active' }}>Inspiration gallery</Link><Link to="/admin/enquiries" activeProps={{ className: 'active' }}>Cake enquiries</Link><Link to="/admin/content" activeProps={{ className: 'active' }}>Website content</Link><Link to="/admin/settings" activeProps={{ className: 'active' }}>Brand & contact</Link></>}<Link to="/">View storefront ↗</Link></nav><div className="admin-account mt-auto"><p className="text-xs break-all mb-3">{identity.email}</p><button className="text-link" disabled={!logout.ready || logout.pending} onClick={() => logout.run()}>{logout.pending ? 'SIGNING OUT…' : 'SIGN OUT'}</button>{logout.error && <p className="form-error" role="alert">{logout.error}</p>}</div></aside><main className="admin-main">{data ? <AdminContext.Provider value={data}><Outlet/></AdminContext.Provider> : <div><h1>Administrator access required.</h1><p className="notice mt-5">You are signed in as {identity.email}, but this account does not have bakery administrator access. Ask the bakery owner to grant the admin role, or sign out to switch accounts.</p></div>}</main></div>
}
