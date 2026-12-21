import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { isValidUuid } from '../src/modules/admin/lib/validation'

test('PATCH distinguishes a missing revision migration from other database errors', async () => {
  const source = readFileSync('src/app/api/admin/reports/[id]/route.ts', 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  })
  const id = '00000000-0000-4000-8000-000000000001'
  const cases = [
    ['42703', 'column custom_reports.revision does not exist', 500, 'REPORTS_REVISION_MIGRATION_MISSING'],
    ['PGRST204', "Could not find the 'revision' column of 'custom_reports' in the schema cache", 500,
      'REPORTS_REVISION_MIGRATION_MISSING'],
    ['42703', 'column custom_reports.status does not exist', 502, 'DATABASE_FAILED']
  ] as const

  for (const [code, message, status, expectedCode] of cases) {
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => ({ data: null, error: { code, message } })
    }
    const dependencies: Record<string, unknown> = {
      '@/modules/admin/lib/api': {
        guardAdminApi: async () => ({ ok: true, admin: { role: 'superadmin' } }),
        adminError: (resultStatus: number, resultCode: string) => ({ resultStatus, resultCode })
      },
      '@/modules/admin/lib/validation': { isValidUuid },
      '@/modules/report/lib/supabaseAdmin': {
        getSupabaseAdmin: () => ({ from: () => query }),
        REPORTS_TABLE: 'custom_reports'
      },
      '@/modules/admin/lib/auth': {},
      '@/modules/admin/lib/catalogs': {},
      '@/modules/admin/lib/reports': {},
      '@/modules/admin/lib/scope': {}
    }
    const exports = {} as {
      PATCH: (request: unknown, context: { params: Promise<{ id: string }> }) => Promise<unknown>
    }
    runInNewContext(outputText, {
      exports,
      require: (name: string) => dependencies[name],
      console: { error() {} }
    })
    const result = await exports.PATCH(
      { json: async () => ({ status: 'in_review' }) },
      { params: Promise.resolve({ id }) }
    )
    assert.deepEqual(result, { resultStatus: status, resultCode: expectedCode })
  }
})
