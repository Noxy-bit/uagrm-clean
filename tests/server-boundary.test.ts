import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import test from 'node:test'

const sourceRoot = resolve('src')

const collectSourceFiles = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry)
    if (statSync(path).isDirectory()) return collectSourceFiles(path)
    return /\.tsx?$/.test(entry) ? [path] : []
  })

const resolveImport = (specifier: string, importer: string): string | null => {
  const base = specifier.startsWith('@/')
    ? resolve(sourceRoot, specifier.slice(3))
    : specifier.startsWith('.')
      ? resolve(dirname(importer), specifier)
      : null

  if (!base) return null

  for (const candidate of [
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx')
  ]) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {
      // Try the next resolution candidate.
    }
  }
  return null
}

const importedSpecifiers = (source: string): string[] => {
  const specifiers: string[] = []
  const pattern =
    /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]/g

  for (const match of source.matchAll(pattern)) {
    const specifier = match[1] ?? match[2] ?? match[3]
    if (specifier) specifiers.push(specifier)
  }
  return specifiers
}

test('SUPABASE_SERVICE_ROLE_KEY is isolated to the server-only Supabase module', () => {
  const offenders = collectSourceFiles(sourceRoot)
    .filter((file) => readFileSync(file, 'utf8').includes('SUPABASE_SERVICE_ROLE_KEY'))
    .map((file) => relative(process.cwd(), file).replaceAll('\\', '/'))

  assert.deepEqual(offenders, ['src/modules/report/lib/supabaseAdmin.ts'])
})

test('no client-component import graph can reach server-only Supabase/auth modules', () => {
  const files = collectSourceFiles(sourceRoot)
  const clientEntries = files.filter((file) =>
    readFileSync(file, 'utf8').slice(0, 160).includes('use client')
  )

  assert.ok(clientEntries.length > 0, 'expected client components in src/')

  const reachable = new Set<string>()
  const visit = (file: string) => {
    if (reachable.has(file)) return
    reachable.add(file)

    for (const specifier of importedSpecifiers(readFileSync(file, 'utf8'))) {
      const resolved = resolveImport(specifier, file)
      if (resolved) visit(resolved)
    }
  }

  clientEntries.forEach(visit)

  const forbidden = new Set([
    resolve('src/modules/report/lib/supabaseAdmin.ts'),
    resolve('src/modules/report/lib/publicStats.ts'),
    resolve('src/modules/admin/lib/supabaseServer.ts'),
    resolve('src/modules/admin/lib/auth.ts'),
    resolve('src/modules/admin/lib/api.ts')
  ])

  const leaks = [...reachable]
    .filter((file) => forbidden.has(file))
    .map((file) => file.replaceAll('\\', '/'))

  assert.deepEqual(leaks, [])
})
