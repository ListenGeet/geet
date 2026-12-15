# Manual setup and domain checks

## Repository and deployment roots

The repository is a monorepo. The web app is `apps/web`, the API is `apps/api`, and the English documentation app is `apps/docs`. Vercel projects must use those app directories as their root directories (verify the configured Build and Development settings in each project before release). The docs project should point at `apps/docs`.

## Canonical host and mismatch to resolve

The checked-in web metadata, robots rules, and sitemap currently use `https://listengeet.com` as the canonical web host. The architecture notes describe `listengeet.com` for web and `api.listengeet.com` for the API. Check the live Vercel domain assignments, redirects, DNS records, and production environment variables with the site owner before choosing the final canonical host. Update code and provider settings only after that manual decision. No DNS or hosting settings were changed as part of W10/W13.

## Applying schema changes

Apply Supabase migration `0018_artist_credits_and_images.sql` to each intended database using the normal reviewed migration workflow before enabling public playlist sharing. The migration defaults existing and new playlists to private.

## Before launch

Configure and verify the docs deployment, API base URL, sitemap, and public route behavior in production and preview environments. Lighthouse/Core Web Vitals were not run as part of this implementation.
