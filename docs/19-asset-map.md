# Shared asset map

Static image files are maintained in `apps/cdn-assets/public/` and served at `https://cdn.listengeet.com` with the same path. The Vercel project root is `apps/cdn-assets`, and its `public/` directory is the output directory.

| CDN path | Contents |
|---|---|
| `/brand/` | White, black, and black-on-white Geet wordmarks |
| `/illustrations/` | Web SVG illustrations and mobile PNG illustrations |
| `/icons/` | Web PWA icons, shortcuts, favicons, and published copies of native launch icons |
| `/favicon.ico`, `/favicon.svg` | Web favicon files |
| `/docs/` | Docs site favicon and Apple touch icon |
| `/og/` | Default Open Graph and Twitter image |
| `/email/` | Email logo and sample artwork |

The web app and mobile app use `cdn.listengeet.com` by default for static design assets. `NEXT_PUBLIC_CDN_BASE_URL` and `EXPO_PUBLIC_CDN_BASE_URL` are optional overrides. Web image references go through `apps/web/src/lib/cdn.ts`; mobile design images use `apps/mobile/src/shared/cdn.ts`. Track covers and guest previews use `NEXT_PUBLIC_MEDIA_URL=https://media.listengeet.com`, keeping object keys such as `covers/<uuid>.jpg` and `tracks/<uuid>/preview.m4a` unchanged.

## Local app files

`apps/web/public/manifest.webmanifest`, `offline.html`, and `sw.js` remain same-origin app files. The manifest's image URLs point at the CDN. The offline HTML references the CDN illustration, which the service worker precaches with CORS and serves from its shell cache offline. Covers from the media host are cached with CORS for offline use.

Mobile fonts and `apps/mobile/assets/icons/*` stay local because Expo reads them while packaging app and splash icons. Matching copies are published under `/icons/mobile/`.

## Publishing

Add or replace files under `apps/cdn-assets/public/`, then deploy the Vercel project rooted at `apps/cdn-assets`. Use a new filename when changing an image because CDN and service-worker caches are long-lived; update references in the same change. CDN responses enable cross-origin access for web image loads and service-worker caching. No storage credentials or Supabase changes are involved.
