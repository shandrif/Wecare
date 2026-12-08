// Creates an admin account, or resets an existing one to admin with a new password.
// Prints a one-time password; the admin must change it after signing in.
// Usage: node scripts/create-admin.mjs <email> "<name>" [--remote]
import { execFileSync } from 'node:child_process'
import { webcrypto as crypto } from 'node:crypto'

const [email, name, flag] = process.argv.slice(2)
if (!email || !name) {
  console.error('Usage: node scripts/create-admin.mjs <email> "<name>" [--remote]')
  process.exit(1)
}

const b64url = (b) => Buffer.from(b).toString('base64url')
const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
const password =
  Array.from(crypto.getRandomValues(new Uint8Array(14)), (b) => alphabet[b % alphabet.length]).join('') +
  String(10 + (crypto.getRandomValues(new Uint8Array(1))[0] % 90))

const salt = crypto.getRandomValues(new Uint8Array(16))
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256)
const hash = `pbkdf2$100000$${b64url(salt)}$${b64url(new Uint8Array(bits))}`

const q = (s) => `'${s.replace(/'/g, "''")}'`
const sql = `INSERT INTO users (email, name, role, password_hash, must_change_password)
VALUES (${q(email.toLowerCase())}, ${q(name)}, 'admin', ${q(hash)}, 1)
ON CONFLICT(email) DO UPDATE SET role = 'admin', active = 1, password_hash = excluded.password_hash, must_change_password = 1;`

execFileSync('npx', ['wrangler', 'd1', 'execute', 'wecare-db', flag === '--remote' ? '--remote' : '--local', '--command', sql], {
  stdio: ['ignore', 'ignore', 'inherit'],
})
console.log(`Admin ${email} is ready. One-time password: ${password}`)
