import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Upload } from 'lucide-react'
import { getAdminData, uploadAdminImage, inspectAdminUpload, deleteAdminRecord } from '@/server/admin'
import { useAction } from '@/lib/actions'
import { Modal } from '@/components/ui'

export type AdminData = Awaited<ReturnType<typeof getAdminData>>
export const AdminContext = createContext<AdminData | null>(null)
export function useAdmin() { const data = useContext(AdminContext); if (!data) throw new Error('Bakery management is unavailable.'); return data }
export function AdminField({ label, name, errors, children, full = false }: { label: string; name: string; errors: Record<string,string>; children: (attributes: { id: string; 'aria-invalid': boolean; 'aria-describedby': string }) => ReactNode; full?: boolean }) {
  const id = useId()
  return <div className={`field ${full ? 'full' : ''}`}><label htmlFor={id}>{label}</label>{children({ id, 'aria-invalid': !!errors[name], 'aria-describedby': `${id}-error` })}<span id={`${id}-error`} className="field-error">{errors[name]}</span></div>
}
export function ImageEditor({ value, onChange, disabled = false, onBusyChange }: { value: string; onChange: (url: string) => void; disabled?: boolean; onBusyChange?: (busy: boolean) => void }) {
  const [attempt, setAttempt] = useState('')
  const [notice, setNotice] = useState('')
  const [recovered, setRecovered] = useState(false)
  const busyCallback = useRef(onBusyChange)
  busyCallback.current = onBusyChange
  const input = useRef<HTMLInputElement>(null)
  const upload = useAction(uploadAdminImage, { refresh: false, onSuccess: result => { if ('url' in result && result.url) { onChange(result.url); setNotice('Image uploaded. Save the editor to publish it.') } } })
  const inspect = useAction(inspectAdminUpload, { refresh: false, onSuccess: result => { if (result.url) { setRecovered(true); onChange(result.url); setNotice('Saved upload found. Save the editor to publish it.') } else setNotice('No saved upload found at this check. The upload may still be finishing; check again before starting another.') } })
  const busy = upload.pending || (upload.uncertain && !recovered)
  useEffect(() => { busyCallback.current?.(busy); return () => busyCallback.current?.(false) }, [busy])
  return <div className="upload-field"><div className="flex flex-wrap gap-3 items-center">{value && <img src={value} alt="Current image preview" className="w-20 h-20 object-cover"/>}<label className="text-xs flex-1 min-w-0">Image link<input className="mt-2 w-full" type="url" value={value} disabled={disabled || upload.pending || upload.uncertain} onChange={event => onChange(event.target.value)} placeholder="https://…"/></label></div><label className="text-xs flex gap-3 items-center"><Upload size={16}/><span>Upload or replace · JPG, PNG, WebP · up to 5 MB<input ref={input} className="block mt-2 w-full" type="file" accept="image/jpeg,image/png,image/webp" disabled={!upload.ready || disabled || upload.pending || upload.uncertain} onChange={event => { const file = event.target.files?.[0]; if (!file) return; const id = crypto.randomUUID(); setAttempt(id); setNotice(''); setRecovered(false); const data = new FormData(); data.set('id', id); data.set('file', file); if (file.size > 5 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) { setNotice('Choose a JPG, PNG or WebP image up to 5 MB.'); if (input.current) input.current.value = ''; return }; upload.run({ data }) }}/></span></label>{upload.pending && <p role="status" className="text-xs">Uploading image…</p>}{notice && <p role="status" className="text-xs leading-relaxed">{notice}</p>}{upload.error && <p className="form-error" role="alert">{upload.error}</p>}{upload.error && attempt && <button type="button" className="text-link" onClick={() => inspect.run({ data: { id: attempt } })}>{inspect.pending ? 'CHECKING…' : 'CHECK SAVED UPLOAD'}</button>}{inspect.error && <p className="form-error" role="alert">{inspect.error}</p>}</div>
}
export function Recovery({ match, onConfirmed }: { match: (data: AdminData) => boolean; onConfirmed: () => void }) {
  const [result, setResult] = useState<boolean | null>(null)
  const inspect = useAction(getAdminData, { refresh: false, onSuccess: data => setResult(match(data)) })
  return <div className="notice mt-4"><p>Unsure whether it saved? Inspect the saved version before trying again. This check does not make changes.</p><button type="button" className="text-link mt-4" onClick={() => inspect.run()}>{inspect.pending ? 'CHECKING SAVED VERSION…' : 'CHECK SAVED VERSION'}</button>{result === true && <div className="mt-4"><p role="status">The saved version matches this change.</p><button type="button" className="button button-small mt-3" onClick={onConfirmed}>CLOSE CONFIRMED CHANGE</button></div>}{result === false && <p role="status" className="mt-3">The saved version does not yet match this change. A request may still be finishing. Keep this editor open and check again; do not repeat the change yet.</p>}{inspect.error && <p role="alert" className="form-error">{inspect.error}</p>}</div>
}
export function ConfirmDelete({ id, kind, name, onClose }: { id: string; kind: 'product' | 'category' | 'gallery'; name: string; onClose: () => void }) {
  const action = useAction(deleteAdminRecord, { onSuccess: onClose })
  return <Modal title="Delete this item?" onClose={() => { if (!action.pending && !action.uncertain) onClose() }}><p className="body-copy">Delete “{name}”? This removes it from the public website and cannot be undone. Uploaded image files are retained so other pages using them are not broken.</p><div className="flex flex-wrap gap-3 mt-6"><button className="button" disabled={!action.ready || action.pending || action.uncertain} onClick={() => action.run({ data: { id, kind } })}>{action.pending ? 'DELETING…' : 'YES, DELETE'}</button><button className="button button-outline" disabled={action.pending || action.uncertain} onClick={onClose}>CANCEL</button></div>{action.error && <><p className="form-error" role="alert">{action.error}</p><Recovery match={data => !(kind === 'product' ? data.products : kind === 'category' ? data.categories : data.gallery).some(row => row.id === id)} onConfirmed={onClose}/></>}</Modal>
}
export function equalFields(saved: object | undefined, draft: object) { if (!saved) return false; return Object.entries(draft).every(([key, value]) => JSON.stringify((saved as Record<string, unknown>)[key]) === JSON.stringify(value)) }
