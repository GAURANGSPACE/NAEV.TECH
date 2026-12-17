# NAEV V4.5.0 — Netlify testing migration
Upload all files in this patch, preserving directories, into naev-v4.1-testing. Do not delete other files. Do not merge into main. Deploy that branch as a separate Netlify project using the included netlify.toml (build command: node scripts/netlify-build.cjs; publish: dist; functions: netlify/functions).

Set only testing environment variables in Netlify's project settings. If prompted for scope, include Functions. Use the existing Vercel Preview values for these seven variables:
- SUPABASE_URL
- SUPABASE_PUBLISHABLE_KEY
- DATABASE_URL
- ADMIN_DATABASE_URL
- ADMIN_USER_ID
- TURNSTILE_SITE_KEY
- TURNSTILE_SECRET_KEY

Set NAEV_ENV to preview. Do not copy any production secrets. Do not store credentials in GitHub or paste them into chat. If any values cannot be recovered, pause instead of substituting production credentials.

The Netlify adapter intentionally refuses production mode. Keep the testing project private if available; use dummy submissions and no real customer data. No database migrations are part of this patch. Leave DNS and Vercel unchanged during testing.
