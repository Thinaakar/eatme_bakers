import { useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useAction } from '@/lib/actions'
import { settingsSchema } from '@/lib/bakery'
import type { Settings } from '@/lib/bakery'
import type { ContentSection } from '@/lib/content'
import { validateInput } from '@/lib/monstarx/validation'
import { saveSiteSettings } from '@/server/admin'
import { AdminField, ImageEditor, Recovery, equalFields, useAdmin } from '@/components/admin-ui'
export function ContentEditor({ title, sections }: { title: string; sections: ContentSection[] }) {
  const data = useAdmin()
  const keys = sections.flatMap(section => section.fields.map(f => f.key))
  const [value, setValue] = useState<Settings>(() => ({ ...data.settings }))
  const [notice, setNotice] = useState('')
  const [uploads, setUploads] = useState<Record<string,boolean>>({})
  const [version, setVersion] = useState(0)
  const submitted = useRef<Record<string,string>>({})
  const submittedVersion = useRef(0)
  const busy = Object.values(uploads).some(Boolean)
  const action = useAction(saveSiteSettings, { validate: ({ data: input }) => validateInput(settingsSchema, input.value), onSuccess: () => { setNotice(submittedVersion.current === version ? 'Your changes are saved and visible on the storefront.' : 'Your submitted changes are saved. You still have newer edits to save.') } })
  const disabled = !action.ready || action.pending || action.uncertain
  const field = (key: keyof Settings, text: string) => { setValue(v => ({ ...v, [key]: text })); setVersion(v => v + 1); setNotice(''); action.clearError() }
  return <><header className="admin-title"><div><span className="eyebrow">YOUR BRAND, YOUR STORY</span><h1>{title}</h1><p>Changes remain a draft until you save. Use only real contact information and imagery you have permission to publish.</p></div><Link className="text-link" to="/">VIEW STOREFRONT ↗</Link></header><form noValidate onSubmit={e => { e.preventDefault(); submitted.current = Object.fromEntries(keys.map(key => [key, value[key]])); submittedVersion.current = version; setNotice(''); action.run({ data: { value: submitted.current } }) }}><fieldset disabled={disabled}>{sections.map(section => <section className="admin-panel" key={section.title}><h2>{section.title}</h2>{section.note && <p className="notice mb-6">{section.note}</p>}<div className="admin-form">{section.fields.map(f => <AdminField key={f.key} name={f.key} label={f.label} errors={action.fieldErrors} full={f.image || f.multiline}>{attrs => f.image ? <div {...attrs}><ImageEditor value={value[f.key]} onChange={url => field(f.key, url)} onBusyChange={next => setUploads(old => old[f.key] === next ? old : { ...old, [f.key]: next })}/></div> : f.multiline ? <textarea {...attrs} rows={3} value={value[f.key]} onChange={e => field(f.key, e.target.value)}/> : <input {...attrs} value={value[f.key]} onChange={e => field(f.key, e.target.value)}/>}</AdminField>)}</div></section>)}<div className="content-save-bar"><button type="submit" className="button" disabled={busy}>{action.pending ? 'SAVING WEBSITE…' : busy ? 'WAITING FOR IMAGE…' : 'SAVE CHANGES'}</button><p className="text-xs text-muted">{busy ? 'Finish or recover the image upload before saving.' : 'Saved changes appear on the public website.'}</p></div></fieldset>{notice && <p className="notice" role="status">{notice}</p>}{action.error && <><p className="form-error" role="alert">{action.error}</p><Recovery match={next => equalFields(next.settings, submitted.current)} onConfirmed={() => setNotice('The saved version has been confirmed. Your changes are visible on the storefront.')}/></>}</form></>
}
