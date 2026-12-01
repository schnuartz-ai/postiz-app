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

type Preset = { id: string; organizationId: string; integrationId: string; plugFunction: string; activated: boolean };
type Definition = { methodName: string; runEveryMilliseconds: number; totalRuns: number };

export function planGlobalPlugs(
  selected: ReadonlySet<string>,
  presets: Preset[],
  definitions: Definition[],
  scope: { organizationId: string; integrationId: string; sourcePostId: string }
) {
  const available = new Map(definitions.map((definition) => [definition.methodName, definition]));
  return presets.flatMap((preset) => {
    const definition = available.get(preset.plugFunction);
    if (!selected.has(preset.id) || !preset.activated ||
        preset.organizationId !== scope.organizationId ||
        preset.integrationId !== scope.integrationId || !definition) return [];
    return [{
      type: 'global' as const,
      plugId: preset.id,
      sourcePostId: scope.sourcePostId,
      delay: definition.runEveryMilliseconds,
      totalRuns: definition.totalRuns,
    }];
  });
}
