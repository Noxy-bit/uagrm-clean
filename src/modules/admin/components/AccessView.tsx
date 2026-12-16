'use client'

// modules/admin/components/AccessView.tsx
// Access management (superadmin only): add emails to the allowlist and change
// role, faculty scope or the active flag.

import { useEffect, useState, type FormEvent } from 'react'
import { Ban, CheckCircle2, UserPlus } from 'lucide-react'
import { ADMIN_ROLE_OPTIONS, roleLabel, type AdminRole } from '@/modules/admin/lib/catalogs'
import {
  adminFetch,
  errorMessage,
  formatDateTime,
  scopeLabel,
  type AdminAccount,
  type FacultyOption
} from '@/modules/admin/lib/ui'
import { EmptyState, ErrorBanner, Spinner, SuccessBanner } from './ui'

interface UsersResponse {
  success: true
  users: AdminAccount[]
}

interface AccessViewProps {
  admin: AdminAccount
  faculties: FacultyOption[]
}

interface CreateForm {
  email: string
  full_name: string
  role: AdminRole
  faculty_scope: string
}

const EMPTY_FORM: CreateForm = {
  email: '',
  full_name: '',
  role: 'operador',
  faculty_scope: ''
}

const roleBadgeClasses: Readonly<Record<string, string>> = {
  superadmin: 'bg-primary/10 text-primary ring-primary/20',
  autoridad: 'bg-violet-50 text-violet-700 ring-violet-200',
  operador: 'bg-slate-100 text-slate-700 ring-slate-200'
}

export function AccessView({ admin, faculties }: AccessViewProps) {
  const [users, setUsers] = useState<AdminAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState<CreateForm>(EMPTY_FORM)

  useEffect(() => {
    let cancelled = false
    adminFetch<UsersResponse>('/api/admin/users')
      .then((data) => {
        if (!cancelled) setUsers(data.users)
      })
      .catch((cause) => {
        if (!cancelled) setError(errorMessage(cause))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const replaceUser = (updated: AdminAccount) => {
    setUsers((previous) =>
      previous.map((user) => (user.id === updated.id ? updated : user))
    )
  }

  const patchUser = async (id: string, payload: Record<string, unknown>) => {
    setBusyId(id)
    setError(null)
    setSuccess(null)
    try {
      const data = await adminFetch<{ success: true; user: AdminAccount }>(
        '/api/admin/users',
        { method: 'PATCH', body: { id, ...payload } }
      )
      replaceUser(data.user)
      setSuccess('Acceso actualizado.')
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setBusyId(null)
    }
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCreating(true)
    setError(null)
    setSuccess(null)
    try {
      const data = await adminFetch<{ success: true; user: AdminAccount }>(
        '/api/admin/users',
        {
          method: 'POST',
          body: {
            email: form.email,
            full_name: form.full_name.trim() || undefined,
            role: form.role,
            faculty_scope: form.faculty_scope === '' ? null : form.faculty_scope
          }
        }
      )
      setUsers((previous) => [data.user, ...previous])
      setForm(EMPTY_FORM)
      setSuccess(`Acceso creado para ${data.user.email}.`)
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setCreating(false)
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-black text-on-surface">
          Gestión de accesos
        </h2>
        <p className="mt-1 text-sm text-on-surface-variant">
          Solo los correos de esta lista pueden entrar al panel. Debe quedar al menos un superadministrador activo.
        </p>
      </div>

      <ErrorBanner message={error} />
      <SuccessBanner message={success} />

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Correo (Gmail o institucional)
          </span>
          <input
            type="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            placeholder="nombre@gmail.com"
            className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Nombre (opcional)
          </span>
          <input
            type="text"
            value={form.full_name}
            onChange={(event) => setForm({ ...form, full_name: event.target.value })}
            placeholder="Nombre Apellido"
            maxLength={120}
            className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Rol
          </span>
          <select
            value={form.role}
            onChange={(event) =>
              setForm({ ...form, role: event.target.value as AdminRole })
            }
            className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            {ADMIN_ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Alcance
          </span>
          <select
            value={form.faculty_scope}
            onChange={(event) => setForm({ ...form, faculty_scope: event.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="">Toda la UAGRM</option>
            {faculties.map((faculty) => (
              <option key={faculty.code} value={faculty.code}>
                {faculty.code} — {faculty.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {creating ? 'Agregando…' : 'Agregar acceso'}
          </button>
        </div>
      </form>

      {loading ? (
        <Spinner label="Cargando accesos…" />
      ) : users.length === 0 ? (
        <EmptyState message="Todavía no hay correos autorizados." />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-surface text-xs uppercase tracking-wide text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3 font-bold">Correo</th>
                  <th className="px-4 py-3 font-bold">Rol</th>
                  <th className="px-4 py-3 font-bold">Alcance</th>
                  <th className="px-4 py-3 font-bold">Desde</th>
                  <th className="px-4 py-3 text-right font-bold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className={user.is_active ? '' : 'bg-slate-50/60 opacity-75'}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-on-surface">
                        {user.email}
                        {user.id === admin.id && (
                          <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                            Vos
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {user.full_name ?? 'Sin nombre registrado'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={user.role}
                        disabled={busyId === user.id}
                        onChange={(event) =>
                          patchUser(user.id, { role: event.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-surface px-2 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                      >
                        {ADMIN_ROLE_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={
                          user.faculty_scope === null || user.faculty_scope === 'ALL'
                            ? ''
                            : user.faculty_scope
                        }
                        disabled={busyId === user.id}
                        onChange={(event) =>
                          patchUser(user.id, {
                            faculty_scope: event.target.value === '' ? null : event.target.value
                          })
                        }
                        className="max-w-52 rounded-xl border border-slate-200 bg-surface px-2 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                      >
                        <option value="">Toda la UAGRM</option>
                        {faculties.map((faculty) => (
                          <option key={faculty.code} value={faculty.code}>
                            {faculty.code} — {faculty.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-on-surface-variant">
                      {formatDateTime(user.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === user.id}
                        onClick={() =>
                          patchUser(user.id, { is_active: !user.is_active })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                          user.is_active
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {user.is_active ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {user.is_active ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 lg:hidden">
            {users.map((user) => (
              <li
                key={user.id}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-on-surface">
                      {user.email}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {user.full_name ?? 'Sin nombre registrado'}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                      roleBadgeClasses[user.role] ?? roleBadgeClasses.operador
                    }`}
                  >
                    {roleLabel(user.role)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-on-surface-variant">
                  Alcance: {scopeLabel(user.faculty_scope, faculties)}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <select
                    value={user.role}
                    disabled={busyId === user.id}
                    onChange={(event) => patchUser(user.id, { role: event.target.value })}
                    className="rounded-xl border border-slate-200 bg-surface px-2 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                  >
                    {ADMIN_ROLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busyId === user.id}
                    onClick={() => patchUser(user.id, { is_active: !user.is_active })}
                    className={`rounded-xl px-2 py-1.5 text-xs font-bold ring-1 ring-inset disabled:cursor-not-allowed disabled:opacity-60 ${
                      user.is_active
                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                        : 'bg-slate-100 text-slate-600 ring-slate-200'
                    }`}
                  >
                    {user.is_active ? 'Activo' : 'Inactivo'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
