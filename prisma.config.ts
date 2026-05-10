import { defineConfig } from '@prisma/cli';

export default defineConfig({
  schema: './backend/prisma/schema.prisma',
  datasource: {
    adapter: 'postgresql',
    url: process.env.DATABASE_URL,
  },
});
