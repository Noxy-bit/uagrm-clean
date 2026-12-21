import PolicyPage from '@/app/components/layout/PolicyPage'

export const metadata = { title: 'Política de privacidad · EcoUAGRM' }

export default function Page() {
  return (
    <PolicyPage title="Política de privacidad">
      <p>Campus Limpio UAGRM es un piloto de reporte y seguimiento de incidencias de mantenimiento de la Ciudad Universitaria.</p>
      <h2 className="text-xl font-bold">Reportes ciudadanos</h2>
      <p>El formulario envía el tipo de usuario, número de registro o identificación solicitado, tipo de incidente, coordenadas, zona, fotografía y observaciones si se incluyen. No exige una cuenta. Estos datos se usan para localizar el problema, evaluar la evidencia y tramitar el ticket. No incluyas rostros, documentos o datos ajenos en la imagen ni en las observaciones.</p>
      <h2 className="text-xl font-bold">Personal autorizado</h2>
      <p>El acceso al panel usa Google y Supabase Auth. Se usa el correo de la cuenta para comprobar si el personal tiene acceso y determinar su rol y facultad. Supabase almacena los reportes y las fotografías. El panel permite al personal autorizado consultar evidencia; la sección pública de avances muestra datos agregados.</p>
      <h2 className="text-xl font-bold">Conservación y solicitudes</h2>
      <p>El piloto no tiene un plazo automático de borrado configurado. Consulta la página de eliminación para pedir la revisión de una cuenta o de un reporte concreto.</p>
    </PolicyPage>
  )
}
