import PolicyPage from '@/app/components/layout/PolicyPage'

export const metadata = { title: 'Términos de uso · EcoUAGRM' }

export default function Page() {
  return (
    <PolicyPage title="Términos de uso">
      <p>Usa el piloto para comunicar problemas reales de limpieza y mantenimiento en la Ciudad Universitaria. Envía información veraz y evidencia pertinente sin exponer a terceros.</p>
      <p>La recepción de un ticket no garantiza un plazo de atención ni constituye una certificación de que el incidente se haya resuelto. El portal no sustituye los canales de emergencia.</p>
      <p>El panel es exclusivo para personal autorizado. No compartas el acceso ni descargues o difundas evidencia fuera de las funciones institucionales que justifican su consulta.</p>
    </PolicyPage>
  )
}
