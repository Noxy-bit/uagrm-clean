// lib/campusImages.ts
// Server-only helper that checks `public/images/campus/` so dropping real
// campus photography into that folder automatically upgrades the Hero without
// broken <img> tags or code edits.

import { existsSync } from 'node:fs'
import path from 'node:path'

const HERO_CANDIDATES = [
  'hero-campus.webp',
  'hero-campus.jpg',
  'hero-campus.jpeg',
  'hero-campus.png'
] as const

export function resolveHeroCampusImage(): string | null {
  const campusDir = path.join(process.cwd(), 'public', 'images', 'campus')
  for (const filename of HERO_CANDIDATES) {
    if (existsSync(path.join(campusDir, filename))) {
      return `/images/campus/${filename}`
    }
  }
  return null
}
