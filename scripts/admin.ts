/** Adds an admin, or resets an existing admin's password: `bun run admin:add you@example.com` */
import { addAdmin } from '../src/lib/auth';

const email = process.argv[2];
if (!email) {
  console.error('Usage: bun run admin:add <email>');
  process.exit(1);
}
const password = prompt('Password (12+ characters):') ?? '';
await addAdmin(email, password);
console.info(`Admin ${email} saved.`);
