'use client'

import { useState, type FormEvent } from 'react'

export default function StudentAccount({ onVerified }: { onVerified: () => void }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      const res = await fetch('/api/student-session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: sent ? 'verify' : 'send', email, code })
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error)
      if (sent) onVerified()
      else {
        setSent(true)
        setMessage('Revisa tu correo e ingresa el código recibido.')
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo acceder.')
    } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="grid gap-3">
      <label>Correo electrónico <input type="email" value={email} maxLength={254} required readOnly={sent} onChange={e => setEmail(e.target.value)} /></label>
      {sent && <label>Código del correo <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required value={code} onChange={e => setCode(e.target.value)} /></label>}
      <button disabled={busy} className="underline">{sent ? 'Verificar código' : 'Enviar código'}</button>
      {sent && <button type="button" disabled={busy} onClick={() => {setSent(false); setCode(''); setMessage('')}}>Usar otro correo</button>}
      <p role="status">{message}</p>
    </form>
  )
}
