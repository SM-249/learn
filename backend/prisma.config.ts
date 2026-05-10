import { defineConfig } from 'prisma/config';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, 'backend/.env') });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set. Check your .env file.');
}

export default defineConfig({
  earlyAccess: true,
  schema: 'prisma/schema.prisma',
  datasourceUrl: process.env.DATABASE_URL,
});
