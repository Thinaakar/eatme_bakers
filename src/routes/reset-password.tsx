import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import { authClient } from '@/lib/auth-client'
import { useAction } from '@/lib/actions'
import { validateInput } from '@/lib/monstarx/validation'
import { AdminField } from '@/components/admin-ui'
export const Route = createFileRoute('/reset-password')({ validateSearch: (search: Record<string, unknown>) => ({ token: typeof search.token === 'string' ? search.token : '' }), component: ResetPassword })
const schema = z.object({ password: z.string().min(8, 'Use at least 8 characters.'), confirm: z.string() }).refine(value => value.password === value.confirm, { path: ['confirm'], message: 'Both passwords must match.' })
function ResetPassword() {
  const { token } = Route.useSearch()
  const [details, setDetails] = useState({ password: '', confirm: '' })
  const [saved, setSaved] = useState(false)
  const action = useAction(() => authClient.resetPassword({ newPassword: details.password, token }), { validate: () => validateInput(schema, details), onSuccess: () => setSaved(true) })
  return <main className="min-h-screen flex items-center justify-center p-6"><div className="w-full max-w-md"><span className="eyebrow">EATEME BAKERS</span><h1 className="font-display text-5xl text-brand my-5">A fresh start.</h1>{saved ? <p className="notice" role="status">Your password has been updated. Sign in with your new password.</p> : !token ? <p className="notice">This reset link is missing or incomplete. Return to sign in and request a fresh link.</p> : <form noValidate onSubmit={event => { event.preventDefault(); action.run() }}><fieldset disabled={!action.ready || action.pending}><div className="grid gap-5">{(['password','confirm'] as const).map(key => <AdminField key={key} label={key === 'password' ? 'New password' : 'Confirm new password'} name={key} errors={action.fieldErrors}>{attrs => <input {...attrs} type="password" autoComplete="new-password" value={details[key]} onChange={event => setDetails(d => ({ ...d, [key]: event.target.value }))}/>}</AdminField>)}</div><button type="submit" className="button mt-6">{action.pending ? 'UPDATING…' : 'UPDATE PASSWORD'}</button></fieldset>{action.error && <p className="form-error" role="alert">{action.error}</p>}</form>}<Link to="/login" className="text-link mt-6">RETURN TO SIGN IN</Link></div></main>
}
