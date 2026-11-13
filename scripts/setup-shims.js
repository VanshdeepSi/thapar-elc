import fs from 'node:fs'
import path from 'node:path'

const binDir = path.resolve('node_modules/.bin')
if (!fs.existsSync(binDir)) {
  fs.mkdirSync(binDir, { recursive: true })
}

const shimPath = path.resolve('scripts/next-shim.js')
const targetPosix = path.join(binDir, 'next')
const targetCmd = path.join(binDir, 'next.cmd')
const targetPs1 = path.join(binDir, 'next.ps1')

try {
  fs.chmodSync(shimPath, 0o755)
} catch {}

const posixContent = `#!/bin/sh
exec node "${shimPath}" "$@"
`
try {
  fs.writeFileSync(targetPosix, posixContent, { mode: 0o755 })
} catch {}

const cmdContent = `@ECHO off
GOTO start
:find_dp0
SET dp0=%~dp0
EXIT /b
:start
SETLOCAL
CALL :find_dp0
node "${shimPath}" %*
`
try {
  fs.writeFileSync(targetCmd, cmdContent)
} catch {}

const ps1Content = `& "node$exe"  "${shimPath}" $args
exit $LASTEXITCODE
`
try {
  fs.writeFileSync(targetPs1, ps1Content)
} catch {}
