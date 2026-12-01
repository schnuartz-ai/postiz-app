import { readGlobalPlugIds } from '@gitroom/helpers/utils/global.plug.selection';

describe('per-post auto plugs', () => {
  it.each([undefined, null, '', '{', '{}', '[]', '{"globalPlugIds":true}', '{"globalPlugIds":"a"}'])(
    'is opt-in only for %p',
    (settings) => expect(readGlobalPlugIds(settings).size).toBe(0)
  );

  it('only accepts explicitly selected, unique, nonempty string IDs', () => {
    expect([...readGlobalPlugIds({ globalPlugIds: ['a', 'a', 'b', '', true, null, {}] })]).toEqual(['a', 'b']);
    expect([...readGlobalPlugIds('{"globalPlugIds":["b"]}')]).toEqual(['b']);
  });

  it('does not interpret internal reposts as global plug opt-ins', () => {
    expect(readGlobalPlugIds({ 'plug--x-repost-post-users--active': true }).size).toBe(0);
  });
});
