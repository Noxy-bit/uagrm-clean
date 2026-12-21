import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

test('opening the camera does not request or depend on a GPS fix', async () => {
  const source = readFileSync('src/modules/report/hooks/usePermissionFlow.ts', 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  })
  let modalOpen = false
  let cameraStarts = 0
  const dependencies = {
    react: { useState: () => [false, (open: boolean) => { modalOpen = open }] },
    'react-dom': { flushSync: (update: () => void) => update() },
    'react-hot-toast': { default: { error: assert.fail } },
    './useCamera': {
      useCamera: () => ({
        startCamera: async () => {
          assert.equal(modalOpen, true)
          cameraStarts += 1
        }
      })
    }
  }
  const exports = {} as { usePermissionFlow: () => { startFlow: () => Promise<void> } }
  runInNewContext(outputText, {
    exports,
    require(name: keyof typeof dependencies) {
      assert.ok(Object.hasOwn(dependencies, name), `unexpected dependency: ${name}`)
      return dependencies[name]
    }
  })

  await exports.usePermissionFlow().startFlow()
  assert.equal(cameraStarts, 1)
})
