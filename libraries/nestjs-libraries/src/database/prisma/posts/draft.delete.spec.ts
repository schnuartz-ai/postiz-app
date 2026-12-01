import { PostsRepository } from './posts.repository';

describe('atomic draft deletion', () => {
  const version = new Date('2026-01-01T10:00:00.000Z');
  const root = { id: 'root', group: 'group', state: 'DRAFT', integrationId: 'channel',
    parentPostId: null, updatedAt: version, releaseId: null, releaseURL: null };
  const child = { ...root, id: 'child', parentPostId: 'root' };
  const setup = (rows = [root, child], count = rows.length, found: typeof root | null = root) => {
    const post = {
      findFirst: jest.fn().mockResolvedValue(found),
      findMany: jest.fn().mockResolvedValue(rows),
      updateMany: jest.fn().mockResolvedValue({ count }),
    };
    const transaction = jest.fn(async (work: (tx: { post: typeof post }) => Promise<unknown>) => work({ post }));
    const repo = new PostsRepository({} as never, {} as never, {} as never,
      {} as never, {} as never, {} as never, { model: { $transaction: transaction } } as never);
    return { repo, post, transaction };
  };
  it('conditionally deletes only draft rows of the verified root group', async () => {
    const { repo, post, transaction } = setup();
    await expect(repo.deleteDraft('org', 'root', version.toISOString())).resolves.toEqual({ id: 'root' });
    expect(post.findFirst).toHaveBeenCalledWith({ where: {
      id: 'root', organizationId: 'org', parentPostId: null, deletedAt: null,
      state: 'DRAFT', updatedAt: version, releaseId: null, releaseURL: null,
    } });
    expect(post.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: {
      organizationId: 'org', group: 'group', deletedAt: null, state: 'DRAFT',
      integrationId: 'channel', releaseId: null, releaseURL: null,
      OR: [{ id: 'root', updatedAt: version }, { id: 'child', updatedAt: version }],
    } }));
    expect(transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' });
  });
  it('rejects a root no longer matching its draft state and version', async () => {
    const { repo, post } = setup([], 0, null);
    await expect(repo.deleteDraft('org', 'root', version.toISOString())).rejects.toThrow();
    expect(post.updateMany).not.toHaveBeenCalled();
  });
  it('does not delete mixed-state or cross-account groups', async () => {
    for (const row of [{ ...child, state: 'QUEUE' }, { ...child, state: 'PUBLISHED' },
      { ...child, integrationId: 'other' }]) {
      const { repo, post } = setup([root, row]);
      await expect(repo.deleteDraft('org', 'root', version.toISOString())).rejects.toThrow();
      expect(post.updateMany).not.toHaveBeenCalled();
    }
  });
  it('throws inside the transaction if a row changes before the update', async () => {
    const { repo } = setup([root, child], 1);
    await expect(repo.deleteDraft('org', 'root', version.toISOString())).rejects.toThrow();
  });
});
