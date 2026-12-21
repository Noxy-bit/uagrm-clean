const WINDOW_MS = 60_000

export function createIntakeRateLimit() {
  let expiresAt = 0
  let total = 0
  const perAddress = new Map<string, number>()

  const take = (address: string | null, validated: boolean, now: number): number => {
    if (now >= expiresAt) {
      expiresAt = now + WINDOW_MS
      total = 0
      perAddress.clear()
    }

    const count = address ? perAddress.get(address) ?? 0 : 0
    if (validated ? total >= 60 : Boolean(address && count >= 6)) {
      return Math.max(1, Math.ceil((expiresAt - now) / 1000))
    }
    if (validated) total += 1
    else if (address) perAddress.set(address, count + 1)
    return 0
  }
  return {
    byAddress: (address: string | null, now = Date.now()) => take(address, false, now),
    validated: (now = Date.now()) => take(null, true, now)
  }
}
