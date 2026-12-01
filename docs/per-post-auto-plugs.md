# Per-post Auto Plugs

Set up named presets on the existing Plugs page, per connected account. The account-level switch controls whether a preset is available; it no longer opts every post in. In the post's channel settings, select zero or more presets. Existing posts and new posts without a selection do not run Auto Plugs.

The post stores `settings.globalPlugIds`, an array of preset IDs. The publish activity reads current stored settings and filters active presets by organization, integration and supported provider method. Before a delayed action executes it checks the post's selection and preset availability again. Internal scheduled reposts and comments are unchanged. Existing Temporal workflow histories lacking an explicit source post ID fail closed; to use the feature on an old queued workflow version, reschedule it.

Named presets are unique per plug method and account. Existing unnamed records are retained; legacy API calls without a name still address that unnamed preset. The account availability switch disables future execution even for already scheduled actions. Updating a preset affects selected posts whose delayed action has not yet run.

## Deployment

This repository uses Prisma db push rather than a migration directory. Stop the old application workers, back up the database, run `var/docker/per-post-auto-plugs.sql` against the existing PostgreSQL database before deploying the new version, then run the normal Prisma generation/schema push and build/deploy. Do not apply a blanket accept-data-loss option. The SQL preserves all existing records and replaces the old uniqueness index transactionally. For a new empty database, normal Prisma schema creation suffices.

Run the new Jest selection tests, backend/orchestrator/frontend builds, and test creation of two named presets, editing and disabling them, new draft default-off, edit/reopen, different selections for two accounts, and an actual delayed plug on a test account before production.
