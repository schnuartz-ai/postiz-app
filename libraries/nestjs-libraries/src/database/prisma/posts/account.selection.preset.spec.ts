import {
  defaultAccountSelection,
  hasPostMedia,
  normalizeAccountSelection,
  selectPresetIds,
} from '@gitroom/helpers/utils/account.selection.preset';

describe('account selection shortcut', () => {
  const preset = { regular: ['text-a', 'text-b'], media: ['media-a'], useDifferentForMedia: true };

  it('uses the regular group for text posts and media group for attached media', () => {
    expect(selectPresetIds(preset, hasPostMedia([{ content: '<p>Hello</p>', media: [] }], [], []))).toEqual(preset.regular);
    expect(selectPresetIds(preset, hasPostMedia([{ media: [{ path: 'image.jpg' }] }], [], []))).toEqual(preset.media);
    expect(selectPresetIds(preset, hasPostMedia([{ media: [{ path: 'video.mp4' }] }], [], []))).toEqual(preset.media);
  });

  it('uses the regular group for both kinds when the media toggle is off', () => {
    expect(selectPresetIds({ ...preset, useDifferentForMedia: false }, true)).toEqual(preset.regular);
  });

  it('recognizes inline media and media on selected customized channels', () => {
    expect(hasPostMedia([{ content: '<p><img src="photo.png"></p>' }], [], [])).toBe(true);
    const internal = [{ integration: { id: 'a' }, integrationValue: [{ media: [{}] }] }];
    expect(hasPostMedia([], internal, ['a'])).toBe(true);
    expect(hasPostMedia([], internal, ['b'])).toBe(false);
  });

  it('does not count links or text alone as media', () => {
    expect(hasPostMedia([{ content: '<p>https://example.com/image.jpg</p>' }], [], [])).toBe(false);
    expect(hasPostMedia([{ content: '<p>&lt;img src="foo"&gt;</p>' }], [], [])).toBe(false);
  });

  it('normalizes missing and invalid preferences without inventing account IDs', () => {
    expect(normalizeAccountSelection(null)).toEqual(defaultAccountSelection);
    expect(normalizeAccountSelection({ regular: ['a', 'a', 1, ''], media: ['b'], useDifferentForMedia: 'true' }))
      .toEqual({ regular: ['a'], media: ['b'], useDifferentForMedia: false });
    expect(selectPresetIds({ ...preset, media: [] }, true)).toEqual([]);
  });
});
