import fs from 'node:fs'
import path from 'node:path'

const source = path.resolve('frontend/dist')
if (fs.existsSync(source)) {
  for (const dir of ['dist', 'out']) {
    const target = path.resolve(dir)
    fs.cpSync(source, target, { recursive: true, force: true })
  }
}
