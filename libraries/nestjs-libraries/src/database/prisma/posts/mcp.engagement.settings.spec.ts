import { engagementSettings } from './mcp.engagement.settings';

describe('MCP engagement settings', () => {
  it('uses the workspace default and preserves explicit zero', () => {
    expect(engagementSettings('x', 'root', {
      repost: { mode: 'quote', targets: [{ id: 'target', text: 'quote' }] },
      comments: { targets: [{ id: 'target', text: 'comment' }], delayMinutes: 0 },
    }, -30)).toMatchObject({
      'plug--x-repost-post-users--mode': 'quote',
      'plug--x-repost-post-users--delay': '-30',
      'plug--x-repost-post-users--quoteIntegrations': [{ id: 'target', quoteText: 'quote' }],
      'plug--x-add-comment--delay': '0',
    });
  });
  it('maps blank quote text to an explicit native repost without allowing blank comments', () => {
    expect(engagementSettings('x', 'root', {
      repost: { mode: 'quote', targets: [{ id: 'a', text: 'quote' }, { id: 'b', text: '  ' }] },
    }, -30)).toMatchObject({
      'plug--x-repost-post-users--quoteIntegrations': [
        { id: 'a', quoteText: 'quote' }, { id: 'b', quoteText: '', mode: 'repost' },
      ],
    });
    expect(() => engagementSettings('x', 'root', { comments: { targets: [{ id: 'a', text: ' ' }] } }, -30)).toThrow();
  });
  it('converts fixed delay to milliseconds and clears inactive targets', () => {
    expect(engagementSettings('nostr', 'root', {
      repost: { mode: 'repost', delayMinutes: 5, targets: [{ id: 'target' }] },
      comments: { targets: [] },
    }, -60)).toMatchObject({
      'plug--nostr-repost-post-users--delay': '300000',
      'plug--nostr-add-comment--active': false,
      'plug--nostr-add-comment--commentIntegrations': [],
    });
  });
  it('rejects invalid provider, self-target and invalid random mode', () => {
    expect(() => engagementSettings('linkedin', 'root', {}, -30)).toThrow();
    expect(() => engagementSettings('x', 'root', { repost: { mode: 'repost', targets: [{ id: 'root' }] } }, -30)).toThrow();
    expect(() => engagementSettings('x', 'root', { comments: { targets: [], delayMinutes: -1 } }, -30)).toThrow();
  });
});
