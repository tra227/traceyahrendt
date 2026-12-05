import { randomBytes, pbkdf2Sync } from 'node:crypto';
const slug = process.argv[2];
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || '')) {
  console.error('Usage: node scripts/gallery-password.mjs gallery-name');
  process.exit(1);
}
const password = randomBytes(24).toString('base64url');
const salt = randomBytes(16).toString('hex');
const hash = pbkdf2Sync(password, salt, 600000, 32, 'sha256').toString('hex');
console.log('Share this password privately with the client (save in a password manager):\n' + password);
const variable = `GALLERY_PASSWORD_HASH_${slug.replaceAll('-', '_').toUpperCase()}`;
console.log('\nSet this Netlify environment variable:\n' + variable + '\nValue (paste exactly, without quotes):\n' + `pbkdf2$600000$${salt}$${hash}`);
console.log('\nFor INITIAL setup only, use this GALLERY_SESSION_SECRET (keep existing value when adding galleries):\n' + randomBytes(32).toString('base64url'));
