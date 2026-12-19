# bolor.aigeek.mn

Source of the personal site https://bolor.aigeek.mn.

- `public/` is the site exactly as it is served. Edit files there.
- Every push to `main` that changes `public/` is deployed to the Cloudflare Pages project `bolor-aigeek` by `.github/workflows/deploy.yml`.
- The workflow needs two repository secrets: `CLOUDFLARE_API_TOKEN` (Account > Cloudflare Pages > Edit) and `CLOUDFLARE_ACCOUNT_ID`. Without them the deploy step is skipped.
