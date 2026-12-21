'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { catalogPayload, rewardCategories, rewardDecisions, type RewardItem } from '../lib/rewards'

interface Redemption {
  id: string
  user_id: string
  item_name: string
  points_cost: number
  status: 'pending' | 'approved'
}

interface RewardsData { catalog: RewardItem[]; queue: Redemption[] }

const decisionLabel = { approved: 'Aprobar', rejected: 'Rechazar y devolver puntos', delivered: 'Marcar como entregado' }
const button = 'rounded-lg border border-slate-300 px-4 py-2 font-bold text-primary disabled:opacity-50'
const input = 'block w-full rounded-lg border border-slate-300 p-2'

async function rewardsApi(body?: object, signal?: AbortSignal) {
  const response = await fetch('/api/admin/rewards', {
    cache: 'no-store',
    signal,
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) throw new Error(typeof result?.error === 'string' ? result.error : 'No se pudo completar la operación.')
  return result
}

export function RewardsAdmin() {
  const [data, setData] = useState<RewardsData | null>(null)
  const [editor, setEditor] = useState<{ item: RewardItem | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    rewardsApi(undefined, controller.signal).then(setData).catch((failure: Error) => {
      if (!controller.signal.aborted) setError(failure.message)
    })
    return () => controller.abort()
  }, [])

  async function perform(body?: object, success?: string) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (body) {
        await rewardsApi(body)
        setNotice(success ?? '')
      }
      const refreshed: RewardsData = await rewardsApi()
      setData(refreshed)
      setEditor(null)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo completar la operación.')
    } finally {
      setBusy(false)
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor || busy) return
    void perform(catalogPayload(new FormData(event.currentTarget), editor.item), 'Premio guardado.')
  }

  const item = editor?.item
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-black text-primary">Administrar recompensas</h1>
        <p className="text-slate-600">Gestiona el catálogo y registra las decisiones de canje.</p>
      </header>
      <button type="button" className={button} onClick={() => void perform()} disabled={busy}>Recargar catálogo y canjes</button>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {!data && !error && <p role="status">Cargando recompensas…</p>}
      {data && <div className="grid gap-5 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4" aria-labelledby="catalog-title">
          <h2 id="catalog-title" className="text-lg font-bold">Catálogo</h2>
          <button type="button" className={button} disabled={busy} onClick={() => setEditor({ item: null })}>Nuevo premio</button>
          {editor && <form key={item?.id ?? 'new'} onSubmit={save} className="space-y-2 rounded-xl border border-slate-200 p-4">
            <h3 className="font-bold">{item ? `Editar: ${item.name}` : 'Nuevo premio'}</h3>
            <fieldset disabled={busy} className="space-y-3">
              <label className="block">Nombre<input className={input} name="name" required maxLength={100} defaultValue={item?.name} /></label>
              <label className="block">URL HTTPS de la imagen<input className={input} name="photo" type="url" pattern="https://.+" maxLength={500} defaultValue={item?.photo_url ?? ''} /></label>
              <label className="block">Categoría<select className={input} name="category" defaultValue={item?.category}>
                {Object.entries(rewardCategories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select></label>
              <label className="block">Costo en puntos<input className={input} name="cost" type="number" min={1} max={1000000} required defaultValue={item?.points_cost} /></label>
              <label className="block">Stock<input className={input} name="stock" type="number" min={0} max={1000000} required defaultValue={item?.stock ?? 0} /></label>
              <label className="flex items-center gap-2"><input name="active" type="checkbox" defaultChecked={item?.active ?? true} /> Visible en el catálogo público</label>
              <p className="text-sm text-slate-600">Desactiva un premio para retirarlo sin borrar el historial de canjes.</p>
              <div className="flex flex-wrap gap-2"><button className={button} type="submit">Guardar</button>
                <button className={button} type="button" onClick={() => setEditor(null)}>Cancelar</button></div>
            </fieldset>
          </form>}
          {data.catalog.length === 0 && <p>No hay premios registrados.</p>}
          <ul className="divide-y divide-slate-200">
            {data.catalog.map(reward => <li className="flex flex-wrap items-center justify-between gap-2 py-3" key={reward.id}>
              <div><p className="font-bold">{reward.name}</p>
                <p className="text-sm">{rewardCategories[reward.category]} · {reward.points_cost} puntos · {reward.stock} en stock · {reward.active ? 'Activo' : 'Inactivo'}</p></div>
              <button type="button" className={button} disabled={busy} aria-label={`Editar ${reward.name}`} onClick={() => setEditor({ item: reward })}>Editar</button>
            </li>)}
          </ul>
        </section>
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4" aria-labelledby="queue-title">
          <h2 id="queue-title" className="text-lg font-bold">Canjes por gestionar</h2>
          {data.queue.length === 0 && <p>No hay canjes pendientes de gestión.</p>}
          <ul className="divide-y divide-slate-200">
            {data.queue.map(row => <li key={row.id} className="space-y-2 py-3">
              <p className="font-bold">{row.item_name} · {row.points_cost} puntos · {row.status === 'pending' ? 'Pendiente' : 'Aprobado'}</p>
              <p className="break-all text-xs">Canje: {row.id}<br />Cuenta: {row.user_id}</p>
              <div className="flex flex-wrap gap-2">{rewardDecisions(row.status).map(status => (
                <button key={status} type="button" className={button} disabled={busy} onClick={() => {
                  if (status === 'rejected' && !window.confirm('¿Rechazar este canje y devolver los puntos?')) return
                  void perform({ action: 'decide', id: row.id, status }, 'Decisión registrada.')
                }}>{decisionLabel[status]}</button>
              ))}</div>
            </li>)}
          </ul>
        </section>
      </div>}
    </div>
  )
}
