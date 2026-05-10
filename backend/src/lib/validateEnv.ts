/**
 * Validates that all required environment variables are set before the server starts.
 * Exits the process with a clear error message if any are missing.
 */

const REQUIRED = [
  'DATABASE_URL',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'FRONTEND_URL',
  'SMTP_ENCRYPT_KEY',
];

export function validateEnv(): void {
  const missing = REQUIRED.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error('\n[FATAL] Missing required environment variables:');
    missing.forEach((key) => console.error(`  ✗ ${key}`));
    console.error('\nCopy backend/.env.example to backend/.env and fill in the values.\n');
    process.exit(1);
  }

  // Warn if secrets look like defaults / too short
  const JWT_SECRET = process.env.JWT_SECRET!;
  const JWT_REFRESH = process.env.JWT_REFRESH_SECRET!;
  if (JWT_SECRET.length < 32 || JWT_REFRESH.length < 32) {
    console.warn('[WARN] JWT_SECRET / JWT_REFRESH_SECRET are too short — generate at least 64 hex chars.');
  }

  const SMTP_KEY = process.env.SMTP_ENCRYPT_KEY!;
  if (SMTP_KEY.length !== 64) {
    console.error('[FATAL] SMTP_ENCRYPT_KEY must be exactly 64 hex characters (32 bytes). Generate with:');
    console.error('  node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
    process.exit(1);
  }
}
