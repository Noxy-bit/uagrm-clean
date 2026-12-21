'use client'

// modules/admin/components/ReportDetail.tsx
// Report evidence + status flow modal.

import { useEffect, useMemo, useState } from 'react'
import { ImageOff, X } from 'lucide-react'
import {
  canEditResolutionNote,
  canResolveReports,
  STATUS_TRANSITIONS,
  statusLabel,
  statusRequiresResolutionNote
} from '@/modules/admin/lib/catalogs'
import {
  canManageFacultyAssignments,
  hasGlobalScope
} from '@/modules/admin/lib/scope'
import type { AdminReport } from '@/modules/admin/lib/reports'
import {
  adminFetch,
  errorMessage,
  formatDateTime,
  incidentTypeLabel,
  type AdminAccount,
  type FacultyOption
} from '@/modules/admin/lib/ui'
import { UAGRM_CAMPUS_ZONES } from '@/modules/report/lib/campusZones'
import { ErrorBanner, Spinner, StatusBadge, SuccessBanner } from './ui'

interface ReportDetailProps {
  report: AdminReport
  admin: AdminAccount
  faculties: FacultyOption[]
  onClose: () => void
  onUpdated: (report: AdminReport) => void
}

interface PhotoResponse {
  success: true
  url: string
  expiresIn: number
}

const USER_TYPE_LABELS: Readonly<Record<string, string>> = {
  student: 'Estudiante',
  teacher: 'Docente',
  admin: 'Administrativo'
}

export function ReportDetail({
  report,
  admin,
  faculties,
  onClose,
  onUpdated
}: ReportDetailProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoState, setPhotoState] = useState<'loading' | 'ready' | 'error'>('loading')

  const [targetStatus, setTargetStatus] = useState('')
  const [note, setNote] = useState(report.resolution_note ?? '')
  const [zone, setZone] = useState(report.campus_zone ?? '')
  const [facultyCode, setFacultyCode] = useState(report.faculty_code ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const canResolve = canResolveReports(admin.role)
  const canEditNote = canEditResolutionNote(admin.role, report.status)
  const global = hasGlobalScope(admin)

  useEffect(() => {
    let cancelled = false
    adminFetch<PhotoResponse>(`/api/admin/reports/${report.id}/photo`)
      .then((data) => {
        if (!cancelled) {
          setPhotoUrl(data.url)
          setPhotoState('ready')
        }
      })
      .catch(() => {
        if (!cancelled) setPhotoState('error')
      })
    return () => {
      cancelled = true
    }
  }, [report.id])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const statusTargets = useMemo(() => {
    const targets = STATUS_TRANSITIONS[report.status] ?? []
    return targets.filter(
      (target) => canResolve || !statusRequiresResolutionNote(target)
    )
  }, [report.status, canResolve])

  const facultyOptions = useMemo(() => {
    if (admin.role === 'superadmin') return faculties
    if (admin.faculty_scope && admin.faculty_scope !== 'ALL') {
      return faculties.filter((faculty) => faculty.code === admin.faculty_scope)
    }
    return []
  }, [admin, faculties])

  const canManageFaculty = canManageFacultyAssignments(admin)

  const handleSave = async () => {
    setError(null)
    setSuccess(null)

    const payload: Record<string, unknown> = {}

    if (targetStatus && targetStatus !== report.status) {
      if (
        statusRequiresResolutionNote(targetStatus) &&
        !note.trim() &&
        !(report.resolution_note ?? '').trim()
      ) {
        setError('Para resolver o rechazar un reporte debes registrar una nota de resolución.')
        return
      }
      payload.status = targetStatus
    }

    const cleanNote = note.trim()
    if (canEditNote && cleanNote !== (report.resolution_note ?? '').trim()) {
      payload.resolution_note = cleanNote === '' ? null : cleanNote
    }

    const cleanZone = zone.trim()
    if (cleanZone !== (report.campus_zone ?? '').trim()) {
      payload.campus_zone = cleanZone
    }

    const cleanFaculty = facultyCode.trim().toUpperCase()
    if (cleanFaculty !== (report.faculty_code ?? '')) {
      if (!canManageFaculty) {
        setError('Tu rol no puede reasignar la facultad de un reporte.')
        return
      }
      if (!cleanFaculty) {
        if (admin.role !== 'superadmin') {
          setError('Solo un superadministrador puede quitar la facultad a un reporte.')
          return
        }
        payload.faculty_code = null
      } else {
        payload.faculty_code = cleanFaculty
      }
    }

    if (Object.keys(payload).length === 0) {
      setSuccess('No hay cambios para guardar.')
      return
    }

    setSaving(true)
    try {
      const data = await adminFetch<{ success: true; report: AdminReport }>(
        `/api/admin/reports/${report.id}`,
        { method: 'PATCH', body: payload }
      )
      onUpdated(data.report)
      setTargetStatus('')
      setNote(data.report.resolution_note ?? '')
      setZone(data.report.campus_zone ?? '')
      setFacultyCode(data.report.faculty_code ?? '')
      setSuccess('Cambios guardados correctamente.')
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-detail-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
              Reporte
            </p>
            <h2
              id="report-detail-title"
              className="font-display text-xl font-extrabold text-on-surface"
            >
              {report.ticket_code ?? 'Sin código'}
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              {formatDateTime(report.created_at)} ·{' '}
              {incidentTypeLabel(report.incident_type)} ·{' '}
              {USER_TYPE_LABELS[report.user_type] ?? report.user_type}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={report.status} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="rounded-full border border-slate-200 p-1.5 text-on-surface-variant transition-colors hover:border-secondary/40 hover:text-secondary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="custom-scrollbar flex-1 overflow-y-auto px-5 py-4">
          <div className="space-y-4">
            <ErrorBanner message={error} />
            <SuccessBanner message={success} />

            <div className="grid gap-4 md:grid-cols-2">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-surface">
                {photoState === 'loading' && (
                  <div className="flex h-56 items-center justify-center">
                    <Spinner label="Cargando evidencia…" />
                  </div>
                )}
                {photoState === 'error' && (
                  <div className="flex h-56 flex-col items-center justify-center gap-2 px-4 text-center text-sm text-on-surface-variant">
                    <ImageOff className="h-7 w-7 text-slate-400" aria-hidden="true" />
                    No se pudo cargar la evidencia.
                  </div>
                )}
                {photoState === 'ready' && photoUrl && (
                  <a href={photoUrl} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoUrl}
                      alt={`Evidencia fotográfica del reporte ${report.ticket_code ?? report.id}`}
                      className="h-56 w-full object-cover"
                    />
                  </a>
                )}
              </div>

              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                    Descripción
                  </dt>
                  <dd className="mt-0.5 text-on-surface">
                    {report.description?.trim() || 'Sin descripción.'}
                  </dd>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                      Facultad
                    </dt>
                    <dd className="mt-0.5 text-on-surface">
                      {report.faculty_name ?? report.faculty_code ?? 'Sin clasificar'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                      Registro
                    </dt>
                    <dd className="mt-0.5 text-on-surface">{report.register_number}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                      Zona
                    </dt>
                    <dd className="mt-0.5 text-on-surface">
                      {report.campus_zone ?? 'Sin zona'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                      Ubicación
                    </dt>
                    <dd className="mt-0.5">
                      <a
                        className="font-semibold text-primary underline-offset-2 hover:underline"
                        href={`https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=18/${report.latitude}/${report.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Abrir en OpenStreetMap
                      </a>
                    </dd>
                  </div>
                </div>
                {report.resolved_at && (
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                      Resuelto
                    </dt>
                    <dd className="mt-0.5 text-on-surface">
                      {formatDateTime(report.resolved_at)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="font-display text-sm font-bold text-on-surface">
                Clasificación y zonificación
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                    Facultad
                  </span>
                  {canManageFaculty ? (
                    <select
                      value={facultyCode}
                      onChange={(event) => setFacultyCode(event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                    >
                      {admin.role === 'superadmin' && (
                        <option value="">Sin asignar</option>
                      )}
                      {facultyOptions.map((faculty) => (
                        <option key={faculty.code} value={faculty.code}>
                          {faculty.code} — {faculty.name}
                        </option>
                      ))}
                      {facultyCode !== '' &&
                        !facultyOptions.some(
                          (faculty) => faculty.code === facultyCode
                        ) && <option value={facultyCode}>{facultyCode}</option>}
                    </select>
                  ) : (
                    <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-on-surface-variant">
                      {report.faculty_name ?? report.faculty_code ?? 'Sin clasificar'}
                    </div>
                  )}
                  {canManageFaculty && !global && (
                    <span className="mt-1 block text-xs text-on-surface-variant">
                      Tu alcance solo permite tu propia facultad.
                    </span>
                  )}
                  {!canManageFaculty && (
                    <span className="mt-1 block text-xs text-on-surface-variant">
                      Solo una autoridad con facultad asignada o un superadministrador puede reasignar la facultad.
                    </span>
                  )}
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                    Zona del campus
                  </span>
                  <input
                    type="text"
                    list="uagrm-campus-zones"
                    value={zone}
                    onChange={(event) => setZone(event.target.value)}
                    placeholder="Ej. Módulo 236 — FICCT"
                    maxLength={80}
                    className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                  <datalist id="uagrm-campus-zones">
                    {UAGRM_CAMPUS_ZONES.map((item) => (
                      <option key={item.id} value={item.label} />
                    ))}
                  </datalist>
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="font-display text-sm font-bold text-on-surface">
                Flujo de estados
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                    Nuevo estado
                  </span>
                  <select
                    value={targetStatus}
                    onChange={(event) => setTargetStatus(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                  >
                    <option value="">Mantener {statusLabel(report.status)}</option>
                    {statusTargets.map((target) => (
                      <option key={target} value={target}>
                        {statusLabel(target)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                    Nota de resolución
                    {targetStatus && statusRequiresResolutionNote(targetStatus)
                      ? ' (obligatoria)'
                      : ' (opcional)'}
                  </span>
                  <textarea
                    value={note}
                    readOnly={!canEditNote}
                    onChange={(event) => setNote(event.target.value)}
                    rows={3}
                    maxLength={1000}
                    placeholder="Detalle de la atención o del motivo de rechazo."
                    className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
              </div>
              {!canResolve && (
                <p className="mt-2 text-xs text-on-surface-variant">
                  Tu rol puede clasificar y mover a revisión. Solo una autoridad o superadministrador puede cerrar un reporte o editar su nota mientras esté cerrado.
                </p>
              )}
            </div>
          </div>
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-on-surface-variant transition-colors hover:border-slate-300"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            )}
            Guardar cambios
          </button>
        </footer>
      </div>
    </div>
  )
}
