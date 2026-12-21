import PolicyPage from '@/app/components/layout/PolicyPage'

export const metadata = { title: 'Eliminar cuenta o datos · EcoUAGRM' }

export default function Page() {
  const contact = process.env.NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL?.trim()
  return (
    <PolicyPage title="Eliminar cuenta o datos">
      <p>Los reportes públicos no crean una cuenta. Puedes solicitar la revisión o eliminación de un reporte y de su evidencia, o de tu acceso administrativo a Campus Limpio UAGRM.</p>
      <p>{contact ? <>Escribe al equipo de Campus Limpio: <a className="underline" href={`mailto:${contact}`}>{contact}</a>.</> : 'Contacta a los administradores de Campus Limpio o a tu facultad para solicitar asistencia.'} Indica si la solicitud se refiere a un reporte o a una cuenta. Usa el código del ticket si lo tienes; si se trata de una cuenta administrativa, escribe desde el correo registrado.</p>
      <p>No publiques los datos en un repositorio o red social y no envíes contraseñas. El equipo puede pedir verificación de identidad antes de atender la solicitud. Esta página no envía ni ejecuta un borrado automático. Eliminar el acceso a Campus Limpio no elimina tu cuenta de Google.</p>
    </PolicyPage>
  )
}
