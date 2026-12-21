import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/modules/admin/lib/supabaseServer'

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Origen no permitido.' }, { status: 403 })
  }
  const body = await request.json().catch(() => null)
  if (typeof body?.email !== 'string' || body.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    return NextResponse.json({ error: 'Correo inválido.' }, { status: 400 })
  }
  const client = await createSupabaseServerClient()
  if (!client) return NextResponse.json({ error: 'Acceso no configurado.' }, { status: 503 })
  if (body.action === 'send') {
    const { error } = await client.auth.signInWithOtp({ email: body.email })
    return error
      ? NextResponse.json({ error: 'No se pudo enviar el código. Intenta más tarde.' }, { status: 429 })
      : NextResponse.json({ ok: true })
  }
  if (body.action === 'verify' && typeof body.code === 'string' && /^\d{6}$/.test(body.code)) {
    const { error } = await client.auth.verifyOtp({ email: body.email, token: body.code, type: 'email' })
    return error
      ? NextResponse.json({ error: 'Código incorrecto o vencido.' }, { status: 401 })
      : NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'Operación inválida.' }, { status: 400 })
}

export async function DELETE(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Origen no permitido.' }, { status: 403 })
  }
  const client = await createSupabaseServerClient()
  const result = await client?.auth.signOut({ scope: 'local' })
  return NextResponse.json({ ok: !result?.error }, { status: result?.error ? 502 : 200 })
}
