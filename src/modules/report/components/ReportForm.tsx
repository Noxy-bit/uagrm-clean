'use client'

import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import {
  AlertCircle,
  Armchair,
  Building2,
  Camera,
  CheckCircle2,
  Lightbulb,
  MapPin,
  MoreHorizontal,
  RefreshCw,
  Send,
  ShieldCheck,
  ShowerHead,
  Trash2,
  Zap
} from 'lucide-react'

import { LocationBadge } from './LocationBadge'
import { PermissionModal } from './PermissionModal'
import { useReportForm } from '../hooks/useReportForm'
import { usePermissionFlow } from '../hooks/usePermissionFlow'
import { INCIDENT_TYPES, USER_TYPES } from '../lib/catalogs'
import { UAGRM_CAMPUS_ZONES } from '../lib/campusZones'
import {
  EMPTY_FIELD_ERRORS,
  REGISTER_NUMBER_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  sanitizeRegisterNumber,
  type ReportField,
  type ReportFieldErrors
} from '../lib/validators'
import { formatBytes } from '../lib/compressImage'
import { requestLocation } from '../services/permissionService'

const cleanOptionLabel = (label: string): string =>
  label.replace(/^[\p{Extended_Pictographic}\u200d\ufe0f]+\s*/u, '')

const INCIDENT_ICONS: Readonly<Record<string, typeof Trash2>> = {
  waste: Trash2,
  bathroom: ShowerHead,
  lighting: Lightbulb,
  furniture: Armchair,
  electrical: Zap,
  other: MoreHorizontal
}

const ERROR_ORDER: readonly ReportField[] = [
  'userType',
  'registerNumber',
  'incidentType',
  'photo',
  'location'
]

export default function ReportForm() {
  const [fieldErrors, setFieldErrors] = useState<ReportFieldErrors>(EMPTY_FIELD_ERRORS)
  const [locating, setLocating] = useState(false)
  const fieldRefs = useRef<Partial<Record<ReportField, HTMLElement | null>>>({})
  const galleryRef = useRef<HTMLInputElement>(null)

  const {
    formData,
    resolvedCampusZone,
    location,
    isSubmitting,
    submitted,
    submittedTicketCode,
    updateFormData,
    setLocationCoords,
    submitReport
  } = useReportForm()

  const {
    showModal,
    modalStep,
    photo,
    photoMeta,
    photoPreview,
    isCompressing,
    videoRef,
    canvasRef,
    startFlow,
    capturePhoto,
    selectPhoto,
    closeModal,
    reset: resetCamera
  } = usePermissionFlow()

  const clearFieldError = (field: ReportField) => {
    setFieldErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const scrollToFirstError = (errors: ReportFieldErrors) => {
    const firstField = ERROR_ORDER.find((field) => errors[field] !== '')
    if (!firstField) return
    const target =
      fieldRefs.current[firstField] ??
      (firstField === 'location' ? fieldRefs.current.photo : null)
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const handleStartFlow = async () => {
    try {
      await startFlow((coords) => {
        setLocationCoords(coords.lat, coords.lon)
        clearFieldError('location')
        toast.success('Ubicación lista')
      })
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Error al obtener permisos'
      setFieldErrors((prev) => ({ ...prev, location: errorMsg }))
      toast.error(errorMsg)
    }
  }

  const handleCapture = async () => {
    try {
      const file = await capturePhoto()
      if (file) {
        clearFieldError('photo')
        toast.success('Foto lista')
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al capturar la foto'
      setFieldErrors((prev) => ({ ...prev, photo: message }))
      toast.error(message)
    }
  }

  const handleGallery = async (file?: File) => {
    if (!file) return
    try {
      await selectPhoto(file)
      clearFieldError('photo')
      toast.success('Foto lista')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo cargar la foto'
      setFieldErrors((prev) => ({ ...prev, photo: message }))
    }
  }

  const handleLocate = async () => {
    setLocating(true)
    try {
      const { lat, lon } = await requestLocation()
      setLocationCoords(lat, lon)
      clearFieldError('location')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo obtener la ubicación'
      setFieldErrors((prev) => ({ ...prev, location: message }))
    } finally {
      setLocating(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting || isCompressing || locating) return

    const result = await submitReport(photo)

    if (result.success) {
      toast.success(
        result.ticketCode
          ? `Reporte enviado (${result.ticketCode})`
          : '¡Gracias! Tu reporte fue enviado.'
      )
      resetCamera()
      setFieldErrors(EMPTY_FIELD_ERRORS)
      return
    }

    if (result.fields) {
      setFieldErrors(result.fields)
      scrollToFirstError(result.fields)
    }

    toast.error(result.error ?? 'No se pudo enviar el reporte')
  }

  const handleRegisterNumberChange = (value: string) => {
    updateFormData('registerNumber', sanitizeRegisterNumber(value))
    clearFieldError('registerNumber')
  }

  const userProfiles = USER_TYPES.filter((opt) => !opt.disabled)
  const incidentOptions = INCIDENT_TYPES.filter((opt) => !opt.disabled)

  return (
    <>
      <section className="scroll-mt-24 px-4 py-10 sm:px-6 md:py-16" id="report-form">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 text-center md:mb-8">
            <h2 className="font-display text-2xl font-black tracking-tight text-slate-950 sm:text-3xl md:text-4xl">
              Reporta un problema
            </h2>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_20px_50px_-24px_rgba(0,51,153,0.16)] sm:p-8"
          >
            {/* Paso 1: Tus datos */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-black text-white">
                  1
                </span>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Tus datos
                </h3>
              </div>

              <div className="space-y-4">
                <div
                  ref={(el) => {
                    fieldRefs.current.userType = el
                  }}
                >
                  <p className="mb-2 text-sm font-semibold text-slate-700">
                    Soy <span className="text-secondary">*</span>
                  </p>
                  <div
                    role="group"
                    aria-label="Vínculo universitario"
                    className="grid grid-cols-3 gap-2"
                  >
                    {userProfiles.map((opt) => {
                      const active = formData.userType === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            updateFormData('userType', opt.value)
                            clearFieldError('userType')
                          }}
                          className={`min-h-[48px] cursor-pointer rounded-xl border px-2 py-2.5 text-center text-xs font-bold transition-all sm:text-sm ${
                            active
                              ? 'border-primary bg-primary text-white shadow-sm shadow-primary/20'
                              : fieldErrors.userType
                                ? 'border-secondary/60 bg-rose-50/50 text-slate-800 hover:border-primary'
                                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-primary/50 hover:bg-white'
                          }`}
                        >
                          {opt.shortLabel ?? cleanOptionLabel(opt.label)}
                        </button>
                      )
                    })}
                  </div>
                  {fieldErrors.userType && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-secondary">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {fieldErrors.userType}
                    </p>
                  )}
                </div>

                <div
                  ref={(el) => {
                    fieldRefs.current.registerNumber = el
                  }}
                >
                  <label
                    htmlFor="report-register-number"
                    className="mb-1.5 block text-sm font-semibold text-slate-700"
                  >
                    Registro / Código UAGRM (9 dígitos){' '}
                    <span className="text-secondary">*</span>
                  </label>
                  <input
                    id="report-register-number"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    aria-invalid={Boolean(fieldErrors.registerNumber)}
                    className={`min-h-[48px] w-full rounded-xl px-4 py-3 font-mono text-base text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 md:text-sm ${
                      fieldErrors.registerNumber
                        ? 'border-2 border-secondary bg-rose-50/70'
                        : 'border border-slate-200 bg-slate-50/60 focus:border-primary focus:bg-white'
                    }`}
                    placeholder="Ej. 220012345"
                    maxLength={REGISTER_NUMBER_LENGTH}
                    value={formData.registerNumber}
                    onChange={(e) => handleRegisterNumberChange(e.target.value)}
                  />
                  {fieldErrors.registerNumber && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-secondary">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {fieldErrors.registerNumber}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Paso 2: Tipo de problema */}
            <div
              className="space-y-3"
              ref={(el) => {
                fieldRefs.current.incidentType = el
              }}
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-black text-white">
                  2
                </span>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Tipo de problema <span className="text-secondary">*</span>
                </h3>
              </div>

              <div
                role="group"
                aria-label="Tipo de problema"
                className="grid grid-cols-2 gap-2.5"
              >
                {incidentOptions.map((opt) => {
                  const active = formData.incidentType === opt.value
                  const Icon = INCIDENT_ICONS[opt.value] ?? MoreHorizontal
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        updateFormData('incidentType', opt.value)
                        clearFieldError('incidentType')
                      }}
                      className={`flex min-h-[60px] cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                        active
                          ? 'border-primary bg-primary text-white shadow-sm shadow-primary/20'
                          : fieldErrors.incidentType
                            ? 'border-secondary/60 bg-rose-50/40 text-slate-900 hover:border-primary'
                            : 'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-primary/50 hover:bg-white'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? 'bg-white/15 text-white'
                            : 'bg-white text-primary shadow-2xs'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-extrabold sm:text-sm">
                          {opt.shortLabel ?? cleanOptionLabel(opt.label)}
                        </span>
                        {opt.hint && (
                          <span
                            className={`mt-0.5 block truncate text-[11px] ${
                              active ? 'text-white/80' : 'text-slate-500'
                            }`}
                          >
                            {opt.hint}
                          </span>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
              {fieldErrors.incidentType && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-secondary">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {fieldErrors.incidentType}
                </p>
              )}
            </div>

            {/* Paso 3: Foto y ubicación */}
            <div
              className="space-y-3.5"
              ref={(el) => {
                fieldRefs.current.photo = el
              }}
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-black text-white">
                  3
                </span>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Foto y ubicación
                </h3>
              </div>

              <p className="flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/[0.04] px-3.5 py-2.5 text-xs font-medium text-slate-700">
                <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Toma una foto con la cámara o elige una de la galería. Tu reporte requiere ubicación GPS.</span>
              </p>

              <button
                type="button"
                onClick={handleStartFlow}
                disabled={locating || isCompressing || isSubmitting}
                className={`group relative block w-full cursor-pointer overflow-hidden rounded-2xl text-left transition-all ${
                  fieldErrors.photo || fieldErrors.location
                    ? 'border-2 border-secondary ring-2 ring-secondary/15'
                    : 'border-2 border-dashed border-slate-300 hover:border-primary'
                } ${photoPreview ? 'aspect-video bg-slate-950' : 'min-h-[164px] bg-slate-50 py-7'}`}
              >
                {photoPreview ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoPreview}
                      alt="Vista previa de la evidencia"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-950/75 px-3 py-2 text-xs font-bold text-white backdrop-blur-sm">
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Tomar otra foto
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 text-center">
                    <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-primary text-white shadow-md shadow-primary/20 transition-transform group-hover:scale-105">
                      <Camera className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className="text-sm font-extrabold text-slate-900">
                      {isCompressing ? 'Optimizando fotografía…' : 'Toca aquí para tomar la foto'}
                    </span>
                    <span className="text-xs text-slate-500">
                      Se comprime sola para gastar pocos megas
                    </span>
                  </div>
                )}
              </button>

              <input
                ref={galleryRef}
                className="hidden"
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  void handleGallery(file)
                }}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => galleryRef.current?.click()}
                  disabled={isCompressing || isSubmitting}
                  className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold disabled:opacity-50"
                >
                  Elegir de la galería
                </button>
                <button
                  type="button"
                  onClick={handleLocate}
                  disabled={locating || isSubmitting}
                  className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold disabled:opacity-50"
                >
                  {locating ? 'Buscando ubicación…' : 'Obtener ubicación GPS'}
                </button>
              </div>

              {fieldErrors.photo && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-secondary">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {fieldErrors.photo}
                </p>
              )}

              {fieldErrors.location && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-secondary">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {fieldErrors.location}
                </p>
              )}

              <div
                ref={(el) => {
                  fieldRefs.current.location = el
                }}
              >
                <LocationBadge
                  lat={location.lat}
                  lon={location.lon}
                  selectedZone={resolvedCampusZone}
                />
              </div>

              {photoMeta && (
                <p className="text-xs font-medium text-slate-500">
                  Foto lista · {formatBytes(photoMeta.bytes)}
                  {photoMeta.originalBytes > photoMeta.bytes
                    ? ` (reducida desde ${formatBytes(photoMeta.originalBytes)})`
                    : ''}
                </p>
              )}

              <div>
                <label
                  htmlFor="report-campus-zone"
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
                >
                  <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Módulo o zona (sugerida por GPS)
                </label>
                <select
                  id="report-campus-zone"
                  className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-base text-slate-900 transition-colors focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 md:text-sm"
                  value={formData.campusZone}
                  onChange={(e) => updateFormData('campusZone', e.target.value)}
                >
                  <option value="">
                    {!formData.campusZone && resolvedCampusZone
                      ? `GPS: ${resolvedCampusZone}`
                      : 'Automática según GPS'}
                  </option>
                  {UAGRM_CAMPUS_ZONES.map((zone) => (
                    <option key={zone.id} value={zone.label}>
                      {zone.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Observaciones */}
            <div>
              <label
                htmlFor="report-description"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Referencia o detalle (opcional)
              </label>
              <textarea
                id="report-description"
                className="min-h-[88px] w-full resize-none rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-base text-slate-900 transition-colors focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 md:text-sm"
                placeholder="Ej. Aula 12, piso 2, frente a baños"
                maxLength={DESCRIPTION_MAX_LENGTH}
                value={formData.description}
                onChange={(e) => updateFormData('description', e.target.value)}
              />
            </div>

            {/* Botón enviar */}
            <button
              type="submit"
              disabled={isSubmitting || isCompressing || locating}
              className={`flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-primary px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-primary/25 transition-all ${
                isSubmitting
                  ? 'cursor-not-allowed opacity-60'
                  : 'hover:bg-primary-dark active:scale-[0.99]'
              }`}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="h-5 w-5 animate-spin" aria-hidden="true" />
                  Enviando reporte…
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" aria-hidden="true" />
                  Enviar reporte
                </>
              )}
            </button>

            {submitted && (
              <div
                role="status"
                className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-center text-emerald-900"
              >
                <div className="flex items-center justify-center gap-2 text-sm font-bold text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>¡Gracias! Tu reporte ya llegó al equipo responsable.</span>
                </div>
                {submittedTicketCode && (
                  <p className="mt-2.5 inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700">
                    <span>Guarda tu código de seguimiento:</span>
                    <strong className="font-mono text-sm font-black tracking-wide text-primary">
                      {submittedTicketCode}
                    </strong>
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-center gap-2 pt-1 text-center text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Tu foto y tu registro solo los ve el personal autorizado de la UAGRM.</span>
            </div>
          </form>
        </div>
      </section>

      <PermissionModal
        isOpen={showModal}
        step={modalStep}
        onClose={closeModal}
        onCapture={handleCapture}
        videoRef={videoRef}
        canvasRef={canvasRef}
      />
    </>
  )
}
