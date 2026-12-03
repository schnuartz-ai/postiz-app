import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { makeRepostTarget } from '@gitroom/helpers/utils/repost.mode';
import { toDelayUnit } from '@gitroom/helpers/utils/scheduled.delay';

export const delayMinutesSchema = z.number().int().refine(
  (value) => (value >= 0 && Number.isSafeInteger(value * 60_000)) || value === -30 || value === -60,
  'Use nonnegative minutes, -30 (random 0–30) or -60 (random 0–60)'
);
const target = z.object({ id: z.string().min(1) }).strict();
const textTarget = target.extend({ text: z.string().trim().min(1) });
const quoteTarget = target.extend({ text: z.string().trim().describe('Empty text creates a native repost; nonempty text creates a quoted repost.') });
// id is optional for the type checker only (strictNullChecks is off); the schema requires it.
const uniqueTargets = <T extends { id?: string }>(targets: T[]) =>
  new Set(targets.map((t) => t.id)).size === targets.length;

export const engagementSchema = z.object({
  repost: z.discriminatedUnion('mode', [
    z.object({ mode: z.literal('off') }).strict(),
    z.object({ mode: z.literal('repost'), targets: z.array(target).min(1).max(100), delayMinutes: delayMinutesSchema.optional() }).strict(),
    z.object({ mode: z.literal('quote'), targets: z.array(quoteTarget).min(1).max(100), delayMinutes: delayMinutesSchema.optional() }).strict(),
  ]).optional(),
  comments: z.object({ targets: z.array(textTarget).max(100), delayMinutes: delayMinutesSchema.optional() }).strict().optional(),
}).strict().refine((value) =>
  (!value.repost || value.repost.mode === 'off' || uniqueTargets(value.repost.targets)) &&
  (!value.comments || uniqueTargets(value.comments.targets)),
  'Duplicate engagement account'
);

export function engagementSettings(provider: string, sourceId: string, raw: unknown, defaultDelay: number): Record<string, unknown> {
  if (raw === undefined) return {};
  const parsed = engagementSchema.safeParse(raw);
  if (!parsed.success) throw new BadRequestException('Invalid engagement configuration: ' + parsed.error.message);
  if (provider !== 'x' && provider !== 'nostr') throw new BadRequestException('Scheduled cross-account engagement is supported for X and Nostr only');
  const { repost, comments } = parsed.data;
  const settings: Record<string, unknown> = {};
  const write = (name: string, fields: Record<string, unknown>) => {
    for (const [field, value] of Object.entries(fields)) settings[`plug--${provider}-${name}--${field}`] = value;
  };
  if (repost) {
    const targets = repost.mode === 'off' ? [] : repost.targets;
    if (targets.some(t => t.id === sourceId)) throw new BadRequestException('Engagement requires another account');
    write('repost-post-users', {
      active: repost.mode !== 'off', mode: repost.mode,
      integrations: repost.mode === 'repost' ? repost.targets : [],
      quoteIntegrations: repost.mode === 'quote' ? repost.targets.map(t => makeRepostTarget(t.id, t.text)) : [],
      ...(repost.mode === 'off' ? {} : { delay: String(toDelayUnit(repost.delayMinutes ?? defaultDelay, 1)) }),
    });
  }
  if (comments) {
    if (comments.targets.some(t => t.id === sourceId)) throw new BadRequestException('Engagement requires another account');
    write('add-comment', {
      active: comments.targets.length > 0,
      commentIntegrations: comments.targets.map(t => ({ id: t.id, quoteText: t.text })),
      delay: String(toDelayUnit(comments.delayMinutes ?? defaultDelay, 1)),
    });
  }
  return settings;
}
