export type AccountSelectionPreset = {
  regular: string[];
  media: string[];
  useDifferentForMedia: boolean;
};

export const defaultAccountSelection: AccountSelectionPreset = {
  regular: [],
  media: [],
  useDifferentForMedia: false,
};

const ids = (value: unknown): string[] =>
  Array.isArray(value)
    ? [...new Set(value.filter((id): id is string => typeof id === 'string' && !!id))]
    : [];

export const normalizeAccountSelection = (value: unknown): AccountSelectionPreset => {
  const preset = (value || {}) as Partial<AccountSelectionPreset>;
  return {
    regular: ids(preset.regular),
    media: ids(preset.media),
    useDifferentForMedia: preset.useDifferentForMedia === true,
  };
};

type PostValue = { media?: readonly unknown[]; content?: string };
type InternalValues = { integration: { id: string }; integrationValue: readonly PostValue[] };

export const hasPostMedia = (
  global: readonly PostValue[],
  internal: readonly InternalValues[],
  selected: readonly string[]
) => {
  const hasMedia = (values: readonly PostValue[]) =>
    values.some((value) => !!value.media?.length ||
      /<(?:img|video|audio|picture)(?=[\s/>])/i.test(value.content || ''));
  return hasMedia(global) || internal.some((entry) =>
    selected.includes(entry.integration.id) && hasMedia(entry.integrationValue));
};

export const selectPresetIds = (preset: AccountSelectionPreset, hasMedia: boolean) =>
  hasMedia && preset.useDifferentForMedia ? preset.media : preset.regular;
