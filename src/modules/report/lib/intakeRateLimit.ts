const WINDOW_MS = 60_000

export function createIntakeRateLimit() {
  let expiresAt = 0
  let total = 0
  const perAddress = new Map<string, number>()

  return (address: string | null, now = Date.now()): number => {
    if (now >= expiresAt) {
      expiresAt = now + WINDOW_MS
      total = 0
      perAddress.clear()
    }

    const count = address ? perAddress.get(address) ?? 0 : 0
    if (total >= 60 || (address && count >= 6)) {
      return Math.max(1, Math.ceil((expiresAt - now) / 1000))
    }
    total += 1
    if (address) perAddress.set(address, count + 1)
    return 0
  }
}
