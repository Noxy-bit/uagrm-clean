import { Armchair, Lightbulb, MoreHorizontal, ShowerHead, Trash2 } from 'lucide-react'

const ISSUES = [
  {
    icon: Trash2,
    title: 'Basura acumulada',
    description: 'Basureros llenos o residuos en pasillos, aulas y áreas verdes.'
  },
  {
    icon: ShowerHead,
    title: 'Baños',
    description: 'Sin agua, sucios, sin insumos o fuera de servicio.'
  },
  {
    icon: Lightbulb,
    title: 'Iluminación',
    description: 'Focos quemados o zonas oscuras en aulas y caminos.'
  },
  {
    icon: Armchair,
    title: 'Mobiliario dañado',
    description: 'Pupitres, sillas, mesas o pizarras rotas.'
  },
  {
    icon: MoreHorizontal,
    title: 'Otro problema',
    description: 'Cualquier cosa que afecte la limpieza o el cuidado del campus.'
  }
] as const

export default function ProblemSection() {
  return (
    <section
      id="que-reportar"
      className="scroll-mt-28 border-y border-slate-200/70 bg-white px-4 py-16 sm:px-6 md:py-24"
    >
      <div className="mx-auto max-w-[1180px]">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-sm font-bold text-secondary">Qué puedes reportar</p>
            <h2 className="mt-2 font-display text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
              Si lo ves, repórtalo
            </h2>
          </div>
          <p className="max-w-md text-base leading-relaxed text-slate-600">
            Lo que antes quedaba en un comentario de pasillo ahora llega con foto y
            ubicación a quien puede solucionarlo.
          </p>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ISSUES.map(({ icon: Icon, title, description }) => (
            <li
              key={title}
              className="group rounded-2xl border border-slate-200/80 bg-surface p-5 transition-colors hover:border-primary/30 hover:bg-white"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-primary shadow-xs transition-colors group-hover:bg-primary group-hover:text-white">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-base font-extrabold text-slate-950">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
