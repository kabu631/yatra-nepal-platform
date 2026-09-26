export type CatalogView = 'list' | 'grid';

/** Remembers the visitor's layout choice so category links and later visits keep it. */
export const CATALOG_VIEW_COOKIE = 'yatra_catalog_view';

/** URL choice first, then the remembered one; list is the default. */
export function resolveCatalogView(fromUrl?: string, fromCookie?: string): CatalogView {
  const pick = fromUrl ?? fromCookie;
  return pick === 'grid' ? 'grid' : 'list';
}
