/**
 * TV3 list paging guard (Backend contract d20f099): the client always sends an
 * explicit `limit`, and a page that comes back shorter than `limit` (or empty)
 * ends paging even when `total` still claims more rows. This prevents endless
 * GET loops when `total` counts rows the list endpoint does not return
 * (e.g. liked-posts.total may include likes on non-approved posts).
 */
export function guardedHasNext(rawCount: number, page: number, limit: number, total: unknown): boolean {
  if (rawCount <= 0 || rawCount < limit) return false;
  const count = Number(total);
  return Number.isFinite(count) ? page * limit < count : true;
}

export function rawArrayLength(data: unknown, key: string): number {
  if (!data || typeof data !== 'object') return 0;
  const value = (data as Record<string, unknown>)[key];
  return Array.isArray(value) ? value.length : 0;
}

export function rawTotal(data: unknown): unknown {
  return data && typeof data === 'object' ? (data as Record<string, unknown>).total : undefined;
}
