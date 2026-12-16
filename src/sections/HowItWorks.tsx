import { Camera, CheckCircle2, MapPin, Send } from 'lucide-react'

const STEPS = [
  {
    step: '01',
    icon: Camera,
    title: 'Captura de evidencia',
    description:
      'El estudiante, docente o administrativo toma una foto directa del incidente desde su celular sin necesidad de crear cuenta.'
  },
  {
    step: '02',
    icon: MapPin,
    title: 'Ubicación y módulo',
    description:
      'La geolocalización identifica las coordenadas y sugiere el módulo más cercano de la Ciudad Universitaria.'
  },
  {
    step: '03',
    icon: Send,
    title: 'Registro en el panel',
    description:
      'El caso genera un ticket único y queda visible en el mapa y bandeja de la facultad correspondiente.'
  },
  {
    step: '04',
    icon: CheckCircle2,
    title: 'Atención y cierre',
    description:
      'La autoridad o brigada actualiza el estado, registra nota de resolución y alimenta los indicadores reales del campus.'
  }
] as const

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="bg-radar-bg px-4 py-16 text-white sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1280px]">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-sky-300">
            Flujo de Operación
          </span>
          <h2 className="mt-3 font-display text-3xl font-black tracking-tight md:text-4xl">
            Cuatro pasos del pasillo a la solución
          </h2>
          <p className="mt-3 text-base text-slate-300">
            Un proceso simple para la comunidad universitaria y auditable para las autoridades.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-sky-300">
                      PASO {item.step}
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-extrabold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
