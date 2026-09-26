const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/**
 * The website origins allowed to call the API, from WEB_ORIGIN (comma-separated,
 * so apex + www or a preview domain can all be listed).
 *
 * Outside production, a loopback origin also allows its aliases: "localhost",
 * "127.0.0.1" and "[::1]" are the same machine, but browsers treat them as
 * different sites, so opening the site at http://127.0.0.1:3000 would otherwise
 * make every sign-in and sign-up fail with a CORS error.
 */
export function corsOrigins(webOrigin: string | undefined, production: boolean): string[] {
  const configured = (webOrigin ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (production) return configured;

  const aliases = configured.flatMap((origin) => {
    const url = new URL(origin);
    if (!LOOPBACK_HOSTS.includes(url.hostname)) return [];
    const port = url.port ? `:${url.port}` : '';
    return LOOPBACK_HOSTS.map((host) => `${url.protocol}//${host}${port}`);
  });
  return [...new Set([...configured, ...aliases])];
}
