import { neon } from '@neondatabase/serverless';

let cached: ReturnType<typeof neon> | null = null;

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/** One shared Neon HTTP client per server instance. Throws if DATABASE_URL is missing. */
export function getSql(): ReturnType<typeof neon> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  cached ??= neon(url);
  return cached;
}
