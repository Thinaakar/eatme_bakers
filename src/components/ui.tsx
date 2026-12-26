import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export function Modal({ title, children, onClose, className = '' }: { title: string; children: ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement as HTMLElement | null
    dialog?.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow; dialog?.close(); previous?.focus() }
  }, [])
  return <dialog ref={ref} className={`modal ${className}`} aria-labelledby={heading} onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === ref.current) onClose() }}><div className="modal-content"><div className="modal-heading"><h2 id={heading}>{title}</h2><button className="icon-button shrink-0" aria-label="Close dialog" onClick={onClose}><X size={21}/></button></div>{children}</div></dialog>
}

export function FieldError({ name, errors }: { name: string; errors: Record<string, string> }) { return <span className="field-error" id={`${name}-error`}>{errors[name]}</span> }
