// Every English string the interface translates has an Arabic entry, and every other language covers the same keys
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const ar = fs.readFileSync(path.join(root, 'web/src/locales/ar.ts'), 'utf8')
const dict = new Set([...ar.matchAll(/^\s*'((?:[^'\\]|\\.)*)':/gm)].map((m) => m[1].replace(/\\'/g, "'")))

function sources(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name)
    return d.isDirectory() ? sources(p) : /\.(vue|ts)$/.test(d.name) && !p.includes('locales') ? [p] : []
  })
}

test('every t() key has an Arabic translation', () => {
  const missing = new Set()
  for (const file of sources(path.join(root, 'web/src'))) {
    const s = fs.readFileSync(file, 'utf8')
    const keys = [
      ...[...s.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]),
      ...[...s.matchAll(/\bt\([^'()]*?\?\s*'((?:[^'\\]|\\.)*)'\s*:\s*'((?:[^'\\]|\\.)*)'/g)].flatMap((m) => [m[1], m[2]]),
      // labels kept in arrays and maps, rendered through t()
      ...[...s.matchAll(/\blabel: '([^']+)'/g)].map((m) => m[1]),
      ...[...s.matchAll(/\btitle: '([^']+)'/g)].map((m) => m[1]),
      ...[...s.matchAll(/\bbody: '([^']+)'/g)].map((m) => m[1]),
    ]
    for (const k of keys) if (!dict.has(k.replace(/\\'/g, "'"))) missing.add(`${path.relative(root, file)}: ${k}`)
  }
  for (const map of ['ROLE_LABEL', 'STATUS_LABEL', 'SENDER_LABEL']) {
    const api = fs.readFileSync(path.join(root, 'web/src/api.ts'), 'utf8')
    const body = api.match(new RegExp(`${map}[^{]*\\{([^}]*)\\}`))[1]
    for (const m of body.matchAll(/: '([^']+)'/g)) if (!dict.has(m[1])) missing.add(`${map}: ${m[1]}`)
  }
  assert.deepEqual([...missing], [])
})

test('server error messages have Arabic translations', () => {
  const missing = []
  for (const f of fs.readdirSync(path.join(root, 'worker')).filter((n) => n.endsWith('.ts'))) {
    const s = fs.readFileSync(path.join(root, 'worker', f), 'utf8')
    for (const m of s.matchAll(/HttpError\(\d+, '([^']+)'\)/g)) if (!dict.has(m[1])) missing.push(m[1])
  }
  assert.deepEqual(missing, [])
})

// Hindi, Filipino and Bangla carry every Arabic key, with the same {placeholders}
const keysOf = (src) => new Map([...src.matchAll(/^\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\s*:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/gm)]
  .map((m) => [(m[1] ?? m[2]).replace(/\\'/g, "'"), (m[3] ?? m[4]).replace(/\\'/g, "'")]))
const placeholders = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
for (const lang of ['hi', 'fil', 'bn']) {
  test(`the ${lang} dictionary covers every key`, () => {
    const other = keysOf(fs.readFileSync(path.join(root, `web/src/locales/${lang}.ts`), 'utf8'))
    const missing = [...dict].filter((k) => !other.has(k))
    const badPlaceholders = [...other].filter(([k, v]) => placeholders(k) !== placeholders(v)).map(([k]) => k)
    assert.deepEqual({ missing, badPlaceholders }, { missing: [], badPlaceholders: [] })
  })
}
