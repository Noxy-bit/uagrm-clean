'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import StudentAccount from './StudentAccount'

const categories = ['ropa', 'utiles', 'calculadora', 'cuaderno']
type Reward = { id: string; name: string; category: string; photo_url: string | null; stock: number; points_cost: number }
type Snapshot = {
  catalog: Reward[]
  leaderboard: { alias: string; points: number }[]
  own: null | {
    profile: { alias: string; preferences: string[] } | null
    balance: number
    history: { id: string; points: number; created_at: string }[]
    redemptions: { id: string; item_name: string; status: string; points_cost: number }[]
  }
}

export default function Page() {
  const [data, setData] = useState<Snapshot | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const requests = useRef(new Map<string, { requestId: string; expectedCost: number }>())
  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/rewards', { cache: 'no-store' })
      if (!response.ok) throw new Error()
      setData(await response.json())
    } catch { setData(null) }
  }, [])
  useEffect(() => {
    const tick = () => { if (!document.hidden) void refresh() }
    tick()
    const interval = setInterval(tick, 20_000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', tick) }
  }, [refresh])
  async function send(body: object, catalogId?: string) {
    setBusy(true)
    try {
      const response = await fetch('/api/rewards', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      })
      if (!response.ok) {
        if (response.status === 409 && catalogId) {
          requests.current.delete(catalogId)
          await refresh()
        }
        throw new Error((await response.json()).error)
      }
      if (catalogId) requests.current.delete(catalogId)
      setMessage(catalogId ? 'Canje solicitado.' : 'Preferencias guardadas.')
      await refresh()
    } catch (error) { setMessage(error instanceof Error ? error.message : 'No se pudo completar la solicitud.') }
    finally { setBusy(false) }
  }
  return <main className="mx-auto max-w-3xl space-y-6 p-6">
    <h1 className="text-3xl font-bold">Recompensas EcoUAGRM</h1>
    <p>Verifica tu correo para vincular reportes estudiantiles. Solo los reportes elegibles resueltos por una autoridad generan puntos. Puedes reportar sin cuenta.</p>
    <Link className="underline" href="/">Volver a reportar</Link>
    {!data?.own ? <StudentAccount onVerified={() => void refresh()} /> : <>
      <button type="button" className="underline" onClick={async () => {
        const response = await fetch('/api/student-session', { method: 'DELETE' })
        if (response.ok) { requests.current.clear(); await refresh() }
        else setMessage('No se pudo cerrar la sesión.')
      }}>Cerrar sesión</button>
      <p><strong>{data.own.balance} puntos disponibles</strong></p>
      {data.own.profile && <p>Alias público: {data.own.profile.alias}</p>}
      <form key={data.own.profile?.preferences.join(',') ?? ''} onSubmit={e => {
        e.preventDefault()
        const values = new FormData(e.currentTarget).getAll('category')
        void send({ action: 'preferences', preferences: values })
      }}>
        <fieldset><legend>Categorías preferidas</legend>
          {categories.map(category => <label key={category} className="block"><input type="checkbox" name="category" value={category} defaultChecked={data.own?.profile?.preferences.includes(category)} /> {category}</label>)}
        </fieldset>
        <button className="underline" disabled={busy}>Guardar preferencias</button>
      </form>
      <h2 className="text-xl font-bold">Catálogo</h2>
      <ul>{data.catalog.map(item => <li key={item.id} className="border-b py-4">
        {item.photo_url && <a href={item.photo_url} rel="noreferrer" className="underline">Foto de {item.name}</a>}
        <p>{item.name} · {item.points_cost} puntos · {item.stock} disponibles</p>
        <button className="underline" disabled={busy || item.stock < 1 || data.own!.balance < item.points_cost} onClick={() => {
          const request = requests.current.get(item.id) ?? { requestId: crypto.randomUUID(), expectedCost: item.points_cost }
          requests.current.set(item.id, request)
          void send({ action: 'redeem', catalogId: item.id, ...request }, item.id)
        }}>Solicitar canje</button>
      </li>)}</ul>
      <h2 className="text-xl font-bold">Mis canjes</h2>
      <ul>{data.own.redemptions.map(item => <li key={item.id}>{item.item_name} · {item.points_cost} puntos · {({pending:'Pendiente',approved:'Aprobado',rejected:'Rechazado',delivered:'Entregado'})[item.status] ?? item.status}</li>)}</ul>
      <h2 className="text-xl font-bold">Historial de puntos</h2>
      <ul>{data.own.history.map(entry => <li key={entry.id}>{new Date(entry.created_at).toLocaleDateString('es-BO')} · {entry.points > 0 ? '+' : ''}{entry.points}</li>)}</ul>
    </>}
    <p role="status">{message || (!data ? 'Recompensas no disponibles o cargando…' : '')}</p>
    <h2 className="text-xl font-bold">Clasificación pública</h2>
    <ol>{data?.leaderboard.map(row => <li key={row.alias}>{row.alias} · {row.points} puntos</li>)}</ol>
  </main>
}
