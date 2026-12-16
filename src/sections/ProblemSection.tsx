import { AlertTriangle, Clock3, GitBranch } from 'lucide-react'

export default function ProblemSection() {
  const items = [
    {
      icon: AlertTriangle,
      accent: 'border-l-secondary text-secondary bg-secondary/10',
      title: 'Puntos críticos sin visibilidad',
      description:
        'Residuos acumulados, sanitarios inhabilitados o fallas de iluminación suelen quedar sin reporte formal cuando no existe un canal directo desde el pasillo.'
    },
    {
      icon: Clock3,
      accent: 'border-l-primary text-primary bg-primary/10',
      title: 'Canales informales y lentos',
      description:
        'Los avisos por mensajes sueltos no conservan fotografía, coordenadas ni número de registro verificable para hacer seguimiento.'
    },
    {
      icon: GitBranch,
      accent: 'border-l-primary text-primary bg-primary/10',
      title: 'Coordinación por facultad',
      description:
        'Cada facultad y unidad operativa necesita recibir únicamente los casos de su jurisdicción con evidencia clara para actuar rápido.'
    }
  ]

  return (
    <section className="px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1280px]">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-secondary">
            Por qué nace este piloto
          </span>
          <h2 className="mt-3 font-display text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
            Del reporte informal a la gestión trazable
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Un puente directo entre estudiantes, docentes, administrativos y las brigadas de mantenimiento universitario.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {items.map((item) => {
            const Icon = item.icon
            const borderClass = item.accent.split(' ')[0]
            const iconWrapClass = item.accent.split(' ').slice(1).join(' ')
            return (
              <div
                key={item.title}
                className={`card-premium rounded-2xl border border-slate-200/90 border-l-4 ${borderClass} bg-white p-7`}
              >
                <div
                  className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${iconWrapClass}`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-slate-950">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
