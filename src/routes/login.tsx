import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import { authClient } from '@/lib/auth-client'
import { useAction } from '@/lib/actions'
import { getAdminIdentity } from '@/server/admin'
import { defaults } from '@/lib/bakery'
import { validateInput } from '@/lib/monstarx/validation'
import { AdminField } from '@/components/admin-ui'

export const Route = createFileRoute('/login')({ loader: () => getAdminIdentity(), component: Login })
const loginSchema = z.object({ email: z.email('Enter a valid email address.'), password: z.string().min(8, 'Enter your password of at least 8 characters.') })
function Login() {
  const identity = Route.useLoaderData()
  const navigate = useNavigate()
  const [details, setDetails] = useState({ email: '', password: '' })
  const [reset, setReset] = useState(false)
  const [sent, setSent] = useState(false)
  const login = useAction(() => authClient.signIn.email(details), { validate: () => validateInput(loginSchema, details), onSuccess: () => navigate({ to: '/admin' }) })
  const logout = useAction(() => authClient.signOut(), { onSuccess: () => { setDetails({ email: '', password: '' }); setSent(false) } })
  const forgot = useAction(() => authClient.requestPasswordReset({ email: details.email, redirectTo: '/reset-password' }), { validate: () => validateInput(z.object({ email: z.email('Enter a valid email address.') }), details), onSuccess: () => setSent(true) })
  const action = reset ? forgot : login
  return <main className="auth-page"><div className="auth-visual"><img src={defaults.storyImage} alt="A pastry chef finishing a celebration cake"/></div><div className="auth-form"><div className="auth-form-inner"><Link to="/" className="brand"><img src={defaults.logo} alt={`${defaults.businessName} logo`} className="brand-mark"/><span><span className="brand-name">{defaults.businessName}</span><span className="brand-sub">{defaults.descriptor}</span></span></Link><span className="eyebrow block mt-8">THE BAKERY WORKSPACE</span><h1>{identity ? 'Welcome back.' : reset ? 'A fresh start.' : 'A little behind the scenes.'}</h1>{identity ? <><p>Signed in as {identity.name} ({identity.email}).</p>{identity.admin ? <Link to="/admin" className="button mt-6">OPEN BAKERY DASHBOARD</Link> : <p className="notice mt-4">This account does not have bakery administrator access. Ask the owner to grant the admin role in Manage → Backend → Users.</p>}<button className="text-link block mt-6" disabled={!logout.ready || logout.pending} onClick={() => logout.run()}>{logout.pending ? 'SIGNING OUT…' : 'SIGN OUT / SWITCH ACCOUNT'}</button>{logout.error && <p className="form-error" role="alert">{logout.error}</p>}</> : <><p>{reset ? 'We will email a password reset link if this address has an account.' : 'Sign in with your bakery administrator account to manage your collection and website.'}</p>{sent ? <p className="notice mt-5" role="status">If this address has an account, a reset link is on its way. Check your inbox and spam folder.</p> : <form noValidate onSubmit={event => { event.preventDefault(); action.run() }}><fieldset disabled={!action.ready || action.pending}><AdminField label="Email address" name="email" errors={action.fieldErrors}>{attrs => <input {...attrs} type="email" autoComplete="username" value={details.email} onChange={event => setDetails(d => ({ ...d, email: event.target.value }))}/>}</AdminField>{!reset && <AdminField label="Password" name="password" errors={login.fieldErrors}>{attrs => <input {...attrs} type="password" autoComplete="current-password" value={details.password} onChange={event => setDetails(d => ({ ...d, password: event.target.value }))}/>}</AdminField>}<button className="button mt-6 w-full" type="submit">{action.pending ? reset ? 'SENDING LINK…' : 'SIGNING IN…' : reset ? 'EMAIL RESET LINK' : 'SIGN IN'}</button></fieldset>{action.error && <p className="form-error" role="alert">{action.error}</p>}</form>}<button className="text-link mt-6" type="button" onClick={() => { setReset(value => !value); setSent(false) }}>{reset ? 'BACK TO SIGN IN' : 'FORGOT YOUR PASSWORD?'}</button></>}<Link to="/" className="text-link block mt-8">← BACK TO THE PATISSERIE</Link></div></div></main>
}
