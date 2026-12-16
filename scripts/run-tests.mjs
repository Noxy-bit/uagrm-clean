import { spawnSync } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)))
const distDir = join(projectRoot, '.test-dist')

rmSync(distDir, { recursive: true, force: true })

const run = (args) => {
  const result = spawnSync(process.execPath, args, {
    cwd: projectRoot,
    stdio: 'inherit'
  })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

run([join(projectRoot, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.test.json'])

const testFiles = readdirSync(join(distDir, 'tests'))
  .filter((file) => file.endsWith('.test.js'))
  .map((file) => join(distDir, 'tests', file))

run(['--test', ...testFiles])
