import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/modules/admin/lib/supabaseServer'
import { isValidUuid } from '@/modules/admin/lib/validation'
import { getSupabaseAdmin } from '@/modules/report/lib/supabaseAdmin'

const categories = ['ropa', 'utiles', 'calculadora', 'cuaderno']
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

async function identity() {
  const client = await createSupabaseServerClient()
  const result = await client?.auth.getUser()
  return !result?.error && result?.data.user?.email_confirmed_at ? result.data.user : null
}

export async function GET() {
  const db = getSupabaseAdmin()
  if (!db) return json({ error: 'Recompensas no disponibles.' }, 503)
  const user = await identity()
  const [catalog, leaderboard] = await Promise.all([
    db.from('reward_catalog').select('*').eq('active', true).order('name').limit(100),
    db.rpc('reward_leaderboard'),
  ])
  if (catalog.error || leaderboard.error) return json({ error: 'Recompensas no disponibles.' }, 503)
  if (!user) return json({ catalog: [], leaderboard: leaderboard.data, own: null })
  const [profile, balance, history, redemptions] = await Promise.all([
    db.from('reward_profiles').select('alias,preferences').eq('user_id', user.id).maybeSingle(),
    db.rpc('reward_balance', { p_user: user.id }),
    db.from('reward_ledger').select('id,points,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
    db.from('reward_redemptions').select('id,item_name,points_cost,status').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
  ])
  if (profile.error || balance.error || history.error || redemptions.error) return json({ error: 'Saldo no disponible.' }, 503)
  return json({ catalog: catalog.data, leaderboard: leaderboard.data, own: {
    profile: profile.data, balance: balance.data, history: history.data, redemptions: redemptions.data
  } })
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'Origen no permitido.' }, 403)
  const db = getSupabaseAdmin()
  if (!db) return json({ error: 'Recompensas no disponibles.' }, 503)
  const user = await identity()
  if (!user) return json({ error: 'Verifica tu correo para continuar.' }, 401)
  const input = await request.json().catch(() => null)
  if (input?.action === 'preferences' && Array.isArray(input.preferences) && input.preferences.length <= categories.length &&
      input.preferences.every((category: unknown) => typeof category === 'string' && categories.includes(category))) {
    const { error } = await db.from('reward_profiles').upsert({ user_id: user.id, preferences: [...new Set(input.preferences)] })
    return error ? json({ error: 'Preferencias no disponibles.' }, 503) : json({ ok: true })
  }
  if (input?.action === 'redeem' && typeof input.catalogId === 'string' && isValidUuid(input.catalogId) &&
      typeof input.requestId === 'string' && isValidUuid(input.requestId) &&
      Number.isInteger(input.expectedCost) && input.expectedCost >= 1 && input.expectedCost <= 1000000) {
    const { data, error } = await db.rpc('reward_redeem', {
      p_user: user.id, p_catalog: input.catalogId, p_request: input.requestId, p_expected_cost: input.expectedCost
    })
    if (error?.message === 'price_changed') return json({ error: 'El precio en puntos cambió. Revisa el catálogo antes de confirmar el canje.' }, 409)
    if (error?.code === 'P0001') return json({ error: 'El premio no está disponible, el saldo es insuficiente o la solicitud ya se utilizó.' }, 409)
    return error ? json({ error: 'No se pudo confirmar el canje.' }, 503) : json({ redemption: data })
  }
  return json({ error: 'Solicitud inválida.' }, 400)
}
