import { planGlobalPlugs, readGlobalPlugIds } from '@gitroom/helpers/utils/global.plug.selection';

describe('per-post auto plugs', () => {
  it.each([undefined, null, '', '{', '{}', '[]', '{"globalPlugIds":true}', '{"globalPlugIds":"a"}'])(
    'is opt-in only for %p',
    (settings) => expect(readGlobalPlugIds(settings).size).toBe(0)
  );

  it('only accepts explicitly selected, unique, nonempty string IDs', () => {
    expect([...readGlobalPlugIds({ globalPlugIds: ['a', 'a', 'b', '', true, null, {}] })]).toEqual(['a', 'b']);
    expect([...readGlobalPlugIds('{"globalPlugIds":["b"]}')]).toEqual(['b']);
  });

  it('plans only selected, enabled presets of the matching account and provider', () => {
    const scope = { organizationId: 'org', integrationId: 'account', sourcePostId: 'post' };
    const base = { organizationId: scope.organizationId, integrationId: scope.integrationId, plugFunction: 'autoPlugPost', activated: true };
    const presets = [
      { ...base, id: 'a' }, { ...base, id: 'b' },
      { ...base, id: 'inactive', activated: false },
      { ...base, id: 'other-account', integrationId: 'another-account' },
      { ...base, id: 'other-org', organizationId: 'another-org' },
      { ...base, id: 'unsupported', plugFunction: 'unsupported' },
      { ...base, id: 'not-selected' },
    ];
    const definitions = [{ methodName: 'autoPlugPost', runEveryMilliseconds: 600, totalRuns: 3 }];
    const selected = new Set(['a', 'b', 'inactive', 'other-account', 'other-org', 'unsupported']);
    expect(planGlobalPlugs(selected, presets, definitions, scope)).toEqual([
      { type: 'global', plugId: 'a', sourcePostId: 'post', delay: 600, totalRuns: 3 },
      { type: 'global', plugId: 'b', sourcePostId: 'post', delay: 600, totalRuns: 3 },
    ]);
    expect(planGlobalPlugs(new Set(), presets, definitions, scope)).toEqual([]);
  });

  it('does not interpret internal reposts as global plug opt-ins', () => {
    expect(readGlobalPlugIds({ 'plug--x-repost-post-users--active': true }).size).toBe(0);
  });
});
