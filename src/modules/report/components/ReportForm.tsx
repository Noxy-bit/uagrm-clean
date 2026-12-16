'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import {
  AlertCircle,
  Building2,
  Camera,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck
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
  type ReportFieldErrors
} from '../lib/validators'
import { formatBytes } from '../lib/compressImage'

const cleanOptionLabel = (label: string): string =>
  label.replace(/^[\p{Extended_Pictographic}\u200d\ufe0f]+\s*/u, '')

export default function ReportForm() {
  const [fieldErrors, setFieldErrors] = useState<ReportFieldErrors>(EMPTY_FIELD_ERRORS)

  const {
    formData,
    location,
    isSubmitting,
    submitted,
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
    closeModal,
    reset: resetCamera
  } = usePermissionFlow()

  const clearFieldError = (field: keyof ReportFieldErrors) => {
    setFieldErrors((prev) => ({ ...prev, [field]: '' }))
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    const result = await submitReport(photo)

    if (result.success) {
      toast.success('¡Gracias! Tu reporte fue enviado.')
      resetCamera()
      setFieldErrors(EMPTY_FIELD_ERRORS)
      return
    }

    if (result.fields) {
      setFieldErrors(result.fields)
    }

    toast.error(result.error ?? 'No se pudo enviar el reporte')
  }

  const handleRegisterNumberChange = (value: string) => {
    updateFormData('registerNumber', sanitizeRegisterNumber(value))
    clearFieldError('registerNumber')
  }

  return (
    <>
      <section className="scroll-mt-24 py-16 px-4 sm:px-6 md:py-24" id="report-form">
        <div className="mx-auto max-w-3xl">
          {/* Header */}
          <div className="mb-8 text-center md:mb-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white px-3.5 py-1 text-xs font-bold text-primary shadow-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              Sin crear cuenta · Menos de 1 minuto
            </span>
            <h2 className="mt-4 font-display text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
              Reporta un problema
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 md:text-base">
              Completa estos tres pasos desde tu celular. Tu reporte llega directo al equipo responsable.
            </p>
          </div>

          {/* Formulario */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_20px_50px_-24px_rgba(0,51,153,0.16)] sm:p-8 md:p-10"
          >
            {/* Paso 1: Identidad académica */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-black text-white">
                  1
                </span>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Tus datos
                </h3>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="report-user-type"
                    className="mb-1.5 block text-sm font-semibold text-slate-700"
                  >
                    Soy <span className="text-secondary">*</span>
                  </label>
                  <select
                    id="report-user-type"
                    aria-invalid={Boolean(fieldErrors.userType)}
                    className={`min-h-[48px] w-full rounded-xl px-4 py-3 text-base text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 md:text-sm ${
                      fieldErrors.userType
                        ? 'border-2 border-secondary bg-rose-50/70'
                        : 'border border-slate-200 bg-slate-50/60 focus:border-primary focus:bg-white'
                    }`}
                    value={formData.userType}
                    onChange={(e) => {
                      updateFormData('userType', e.target.value)
                      clearFieldError('userType')
                    }}
                  >
                    <option value="">Selecciona tu perfil</option>
                    {USER_TYPES.filter((opt) => !opt.disabled).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {cleanOptionLabel(opt.label)}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.userType && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-secondary">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {fieldErrors.userType}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="report-register-number"
                    className="mb-1.5 block text-sm font-semibold text-slate-700"
                  >
                    Número de registro <span className="text-secondary">*</span>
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
                    placeholder="9 dígitos (ej. 220012345)"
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

            {/* Paso 2: Tipología */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-black text-white">
                  2
                </span>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  ¿Qué está pasando?
                </h3>
              </div>

              <div>
                <label
                  htmlFor="report-incident-type"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Tipo de problema <span className="text-secondary">*</span>
                </label>
                <select
                  id="report-incident-type"
                  aria-invalid={Boolean(fieldErrors.incidentType)}
                  className={`min-h-[48px] w-full rounded-xl px-4 py-3 text-base text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 md:text-sm ${
                    fieldErrors.incidentType
                      ? 'border-2 border-secondary bg-rose-50/70'
                      : 'border border-slate-200 bg-slate-50/60 focus:border-primary focus:bg-white'
                  }`}
                  value={formData.incidentType}
                  onChange={(e) => {
                    updateFormData('incidentType', e.target.value)
                    clearFieldError('incidentType')
                  }}
                >
                  <option value="">Selecciona el tipo de problema</option>
                  {INCIDENT_TYPES.filter((opt) => !opt.disabled).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {cleanOptionLabel(opt.label)}
                    </option>
                  ))}
                </select>
                {fieldErrors.incidentType && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-secondary">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {fieldErrors.incidentType}
                  </p>
                )}
              </div>
            </div>

            {/* Paso 3: Evidencia y Zonificación */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-black text-white">
                  3
                </span>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Foto y ubicación
                </h3>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-primary/15 bg-primary/[0.04] p-3.5 text-xs text-slate-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <p className="leading-relaxed">
                  Al tocar el recuadro te pediremos permiso para usar la <strong>cámara y tu ubicación</strong>. Así sabremos en qué parte del campus está el problema.
                </p>
              </div>

              <button
                type="button"
                onClick={handleStartFlow}
                className={`group relative block w-full overflow-hidden rounded-2xl text-left transition-all ${
                  fieldErrors.photo || fieldErrors.location
                    ? 'border-2 border-secondary ring-2 ring-secondary/15'
                    : 'border-2 border-dashed border-slate-300 hover:border-primary'
                } ${photoPreview ? 'aspect-video bg-slate-950' : 'min-h-[176px] bg-slate-50 py-8'}`}
              >
                {photoPreview ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoPreview}
                      alt="Vista previa de la evidencia capturada"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-950/75 px-3 py-2 text-xs font-bold text-white backdrop-blur-sm">
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Tomar otra foto
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2.5 px-4 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-md shadow-primary/20 transition-transform group-hover:scale-105">
                      <Camera className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <span className="text-sm font-extrabold text-slate-900">
                      {isCompressing ? 'Optimizando fotografía…' : 'Toca aquí para tomar la foto'}
                    </span>
                    <span className="text-xs text-slate-500">
                      La foto se aligera para gastar pocos datos
                    </span>
                  </div>
                )}
              </button>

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

              <LocationBadge
                lat={location.lat}
                lon={location.lon}
                selectedZone={formData.campusZone}
              />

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
                  Zona del campus (la sugerimos por ti)
                </label>
                <select
                  id="report-campus-zone"
                  className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-base text-slate-900 transition-colors focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 md:text-sm"
                  value={formData.campusZone}
                  onChange={(e) => updateFormData('campusZone', e.target.value)}
                >
                  <option value="">Detectar automáticamente</option>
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
                ¿Algo más que debamos saber? (opcional)
              </label>
              <textarea
                id="report-description"
                className="min-h-[96px] w-full resize-none rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-base text-slate-900 transition-colors focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 md:text-sm"
                placeholder="Ej. Piso 2, pasillo norte o referencia cercana..."
                maxLength={DESCRIPTION_MAX_LENGTH}
                value={formData.description}
                onChange={(e) => updateFormData('description', e.target.value)}
              />
            </div>

            {/* Botón enviar */}
            <button
              type="submit"
              disabled={isSubmitting}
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
                className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-center text-sm font-bold text-emerald-800"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                ¡Gracias! Tu reporte ya llegó al equipo responsable.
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
