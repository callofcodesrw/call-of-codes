#!/usr/bin/env node
/**
 * Turn a password into the scrypt hash that ADMIN_PASSWORD_HASH expects.
 *
 *   npm run hash-password -- "the password"
 *
 * The plain password is never written anywhere by this script — copy the hash
 * into Vercel's environment variables and forget the password everywhere else.
 */

import { hashPassword } from '../api/_lib/auth.js'

const password = process.argv[2]

if (!password || password.length < 10) {
  console.error('Usage: npm run hash-password -- "a password of at least 10 characters"')
  process.exit(1)
}

const hash = hashPassword(password)

console.log('\nAdd these to your Vercel project (Settings → Environment Variables):\n')
console.log(`  ADMIN_EMAIL=you@callofcodesrw.com`)
console.log(`  ADMIN_PASSWORD_HASH=${hash}\n`)
console.log('For more than one administrator use ADMIN_ACCOUNTS instead:\n')
console.log(`  ADMIN_ACCOUNTS=you@callofcodesrw.com|${hash}\n`)
