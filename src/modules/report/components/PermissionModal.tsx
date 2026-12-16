// components/report/PermissionModal.tsx
import { RefObject } from 'react'
import { Camera, MapPin, X } from 'lucide-react'

interface PermissionModalProps {
  isOpen: boolean
  step: 'location' | 'capture'
  onClose: () => void
  onCapture: () => void
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
}

export const PermissionModal = ({
  isOpen,
  step,
  onClose,
  onCapture,
  videoRef,
  canvasRef
}: PermissionModalProps) => {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="permission-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between bg-primary px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            {step === 'location' ? (
              <MapPin className="h-5 w-5 text-white/90" aria-hidden="true" />
            ) : (
              <Camera className="h-5 w-5 text-white/90" aria-hidden="true" />
            )}
            <h4 id="permission-modal-title" className="font-display text-base font-bold">
              {step === 'location' ? 'Verificando ubicación GPS' : 'Capturar evidencia'}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {step === 'location' && (
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <MapPin className="h-8 w-8 animate-pulse" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                Solicitando coordenadas del campus
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Usamos tu GPS para identificar automáticamente el módulo más cercano y enviar a la brigada al punto exacto.
              </p>
            </div>
          )}

          {step === 'capture' && (
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-2xl bg-slate-950">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="max-h-[55vh] w-full object-cover sm:max-h-[400px]"
                />
                <canvas ref={canvasRef} className="hidden" />
              </div>
              <button
                type="button"
                onClick={onCapture}
                className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-primary px-5 py-3.5 text-base font-bold text-white shadow-lg shadow-primary/25 transition-colors hover:bg-primary-dark active:scale-[0.99]"
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
                Tomar fotografía
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
