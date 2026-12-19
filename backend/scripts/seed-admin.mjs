// Seed akun admin ke database D1.
//
// Hash password memakai PBKDF2-SHA256 (100.000 iterasi + pepper) — IDENTIK dengan
// backend/src/auth.ts, jadi akun hasil seed bisa langsung dipakai login.
//
// Pemakaian:
//   PASSWORD_PEPPER="<pepper>" node scripts/seed-admin.mjs <email> <password> "<Nama Lengkap>"
//
// Script ini MENCETAK statement SQL. Tempel ke:
//   npx wrangler d1 execute leksika-db --local  --command "<SQL>"
//   npx wrangler d1 execute leksika-db --remote --command "<SQL>"
import { pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";

const email = process.argv[2];
const password = process.argv[3];
const fullName = process.argv[4] || "Admin";
const pepper = process.env.PASSWORD_PEPPER || "";

if (!email || !password) {
  console.error("Pemakaian: PASSWORD_PEPPER=... node scripts/seed-admin.mjs <email> <password> \"<Nama Lengkap>\"");
  process.exit(1);
}

const ITERATIONS = 100_000;
const salt = randomBytes(16);
const hash = pbkdf2Sync(password + pepper, salt, ITERATIONS, 32, "sha256");
const stored = `pbkdf2_sha256$${ITERATIONS}$${salt.toString("hex")}$${hash.toString("hex")}`;
const id = randomUUID();
const created = new Date().toISOString();

// ON CONFLICT(email) memastikan seed aman dijalankan ulang (meng-update hash, bukan duplikat).
console.log(
  `INSERT INTO users (id, email, password_hash, full_name, created_at) VALUES ('${id}', '${email.toLowerCase()}', '${stored}', '${fullName.replace(/'/g, "''")}', '${created}') ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, full_name = excluded.full_name;`
);
