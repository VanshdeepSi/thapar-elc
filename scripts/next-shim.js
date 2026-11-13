#!/usr/bin/env node
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

console.log('[Cloudflare Compatibility] Executing build via next-shim...')
execSync('npm run build', { stdio: 'inherit' })

const source = path.resolve('frontend/dist')
const targets = [path.resolve('dist'), path.resolve('out')]

for (const target of targets) {
  if (fs.existsSync(source)) {
    fs.cpSync(source, target, { recursive: true, force: true })
    console.log(`[Cloudflare Compatibility] Synchronized output to ${target}`)
  }
}
