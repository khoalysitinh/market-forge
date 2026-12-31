import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontend = fileURLToPath(new URL('../../../../frontend/', import.meta.url))
const steps = [
  ['run', 'typecheck'],
  ['test'],
  ['run', 'build'],
]

function verifyFrontend() {
  if (process.argv.length > 2) {
    console.error('Usage: node verify-frontend.mjs')
    return 2
  }
  if (!existsSync(join(frontend, 'package.json'))) {
    console.error('Missing frontend/package.json. Place the skill under .agents/skills/market-forge-frontend in the repository.')
    return 2
  }

  const windows = process.platform === 'win32'
  const executable = windows ? 'cmd.exe' : 'npm'
  for (const args of steps) {
    const label = ['npm', ...args].join(' ')
    console.log('\n> ' + label)
    // npm.cmd needs the Windows command interpreter. Only pass the fixed steps above.
    const commandArgs = windows ? ['/d', '/c', 'npm.cmd', ...args] : args
    const result = spawnSync(executable, commandArgs, {
      cwd: frontend,
      stdio: 'inherit',
      windowsHide: true,
    })

    if (result.error) {
      console.error('Cannot start ' + label + ': ' + result.error.message)
      return 1
    }
    if (result.status !== 0) {
      const reason = result.signal ?? result.status ?? 'unknown status'
      console.error(label + ' stopped (' + reason + '). Remaining steps skipped.')
      return result.status ?? 1
    }
  }

  console.log('\nTraFyn frontend: typecheck, tests and build passed.')
  return 0
}

process.exitCode = verifyFrontend()
