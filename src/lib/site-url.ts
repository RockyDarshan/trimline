/** Where the app lives, for absolute links in emails, share buttons and image previews. */

export function siteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}

/** Prefer the configured site URL; otherwise rebuild it from the request headers. */
export function originFromHeaders(headers: Pick<Headers, 'get'>): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return siteOrigin();
  const host = headers.get('x-forwarded-host') ?? headers.get('host');
  if (!host) return siteOrigin();
  const proto = headers.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}
