import { randomBytes } from 'node:crypto';
const slug = process.argv[2];
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || '')) {
  console.error('Usage: node scripts/gallery-password.mjs gallery-name');
  process.exit(1);
}
const password = randomBytes(24).toString('base64url');
console.log('Share this password privately with the client (save in a password manager):\n' + password);
const variable = `GALLERY_PASSWORD_${slug.replaceAll('-', '_').toUpperCase()}`;
console.log('\nSet this Netlify environment variable:\n' + variable + '\nValue (paste exactly, without quotes):\n' + password);
console.log('\nFor INITIAL setup only, use this GALLERY_SESSION_SECRET (keep existing value when adding galleries):\n' + randomBytes(32).toString('base64url'));
