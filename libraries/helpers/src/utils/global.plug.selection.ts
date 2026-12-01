/** Auto plugs require an explicit per-post opt-in; missing or corrupt settings are off. */
export function readGlobalPlugIds(settings: unknown): Set<string> {
  let parsed = settings;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return new Set();
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return new Set();
  const ids = (parsed as { globalPlugIds?: unknown }).globalPlugIds;
  return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string' && id.length > 0) : []);
}
