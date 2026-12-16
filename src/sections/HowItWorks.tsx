import { Camera, CheckCircle2, MapPin } from 'lucide-react'

const STEPS = [
  {
    icon: Camera,
    title: 'Toma una foto',
    description:
      'Desde tu celular, sin instalar nada ni crear una cuenta. Solo necesitas tu número de registro.'
  },
  {
    icon: MapPin,
    title: 'Ubicamos el lugar',
    description:
      'Con tu permiso usamos la ubicación para saber en qué módulo o zona del campus estás.'
  },
  {
    icon: CheckCircle2,
    title: 'Lo atienden',
    description:
      'Tu reporte llega al equipo responsable de esa facultad, que lo revisa y lo marca como resuelto.'
  }
] as const

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="scroll-mt-28 px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1180px]">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-sm font-bold text-secondary">Cómo funciona</p>
          <h2 className="mt-2 font-display text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
            Tres pasos y listo
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Reportar es tan fácil como enviar una foto por mensaje.
          </p>
        </div>

        <ol className="grid gap-5 md:grid-cols-3">
          {STEPS.map((item, index) => {
            const Icon = item.icon
            return (
              <li
                key={item.title}
                className="card-premium relative rounded-3xl border border-slate-200/80 bg-white p-7"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/[0.07] text-primary">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <span className="font-display text-4xl font-black text-slate-100" aria-hidden="true">
                    {index + 1}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-xl font-extrabold text-slate-950">
                  {item.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
