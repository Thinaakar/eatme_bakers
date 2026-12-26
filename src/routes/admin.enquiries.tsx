import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useAdmin } from '@/components/admin-ui'
import { Modal } from '@/components/ui'

export const Route = createFileRoute('/admin/enquiries')({ component: Enquiries })
function Enquiries() {
  const data = useAdmin()
  const [selected, setSelected] = useState('')
  const enquiry = data.enquiries.find(item => item.id === selected)
  return <><header className="admin-title"><div><span className="eyebrow">EVERY CELEBRATION STARTS WITH AN IDEA</span><h1>Cake enquiries.</h1><p>Your latest 100 saved enquiries, newest first. These are requests to discuss a cake, not confirmed orders.</p></div></header><section className="admin-panel"><h2>{data.enquiries.length} saved {data.enquiries.length === 1 ? 'enquiry' : 'enquiries'}</h2>{data.enquiries.length ? data.enquiries.map(item => <article className="admin-row" key={item.id}><div className="flex-1 min-w-0"><h3>{item.details.name}</h3><p>{item.details.occasion} · {item.details.weight} · Requested for <time dateTime={item.details.date}>{item.details.date}</time></p><p>Received {item.createdAt.slice(0,10)} · {item.details.phone}</p></div><button type="button" className="text-link" onClick={() => setSelected(item.id)}>VIEW ENQUIRY</button></article>) : <div className="empty-state"><h3>A new story is on its way.</h3><p>Custom cake enquiries will appear here after customers submit their ideas. Their details and reference images stay private.</p></div>}</section>{enquiry && <Modal title={`${enquiry.details.name}’s celebration`} onClose={() => setSelected('')} className="admin-editor"><dl className="enquiry-details">{[
    ['WhatsApp', enquiry.details.phone],
    ['Occasion', enquiry.details.occasion],
    ['Category', data.categories.find(c => c.id === enquiry.details.categoryId)?.name ?? 'Category no longer listed'],
    ['Required weight', enquiry.details.weight],
    ['Requested delivery date', enquiry.details.date],
    ['Preferred design', enquiry.details.design],
    ['Message', enquiry.details.message || 'No additional message.'],
    ['Received', `${enquiry.createdAt.slice(0,10)} at ${enquiry.createdAt.slice(11,16)} UTC`],
    ['Enquiry reference', enquiry.id],
  ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{enquiry.referenceKey && <div className="mt-6"><p className="eyebrow mb-3">PRIVATE REFERENCE IMAGE</p><a href={`/api/admin-reference/${encodeURIComponent(enquiry.id)}`} target="_blank" rel="noreferrer" className="text-link">OPEN CUSTOMER REFERENCE ↗</a><p className="text-xs text-muted mt-3">Opens securely for signed-in bakery administrators only.</p></div>}<a className="button mt-7" href={`https://wa.me/${enquiry.details.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${enquiry.details.name}, thank you for your ${enquiry.details.occasion.toLowerCase()} cake enquiry with ${data.settings.businessName}. Let’s discuss your design for ${enquiry.details.date}.`)}`} target="_blank" rel="noreferrer">DISCUSS ON WHATSAPP ↗</a><p className="notice">Confirm design, availability, delivery and the final price with the customer. Opening WhatsApp does not confirm an order.</p></Modal>}</>
}
