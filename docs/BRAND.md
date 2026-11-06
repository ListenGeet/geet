# Geet brand specification

Derived from the values already used in `tailwind.config.ts`, `src/app/globals.css`, `src/app/layout.tsx` and the manifest. Treat this file as the reference; if the app changes, update it.

## Colour

| Role            | Name  | Hex       | Use                                                                          |
| --------------- | ----- | --------- | ---------------------------------------------------------------------------- |
| Background      | ink   | `#0C0910` | Page background, manifest `background_color` and `theme_color`, text on gold |
| Surface 1       | plum  | `#15101C` | Cards, sheets, dialogs                                                       |
| Surface 2       | plum2 | `#1F1829` | Inputs, raised areas                                                         |
| Hairline        | line  | `#2C2437` | Borders, dividers, scrollbars                                                |
| Text            | mist  | `#F2EDE6` | Primary text                                                                 |
| Secondary text  | dim   | `#9D93A8` | Captions, hints                                                              |
| Accent          | gold  | `#E8B04A` | Primary buttons, active and playing states, focus tint                       |
| Accent hover    | gold2 | `#F3CB7B` | Hover, focus ring                                                            |
| Success / live  | mint  | `#6FE3B9` | Online, saved                                                                |
| Warning / error | warn  | `#FF8A5C` | Errors, destructive actions                                                  |

Contrast: mist on ink and ink on gold both pass WCAG AA for normal text. dim on ink is about 6:1 (passes AA); dim on plum2 is lower, so keep it for secondary text only.

## Typography

- Display: **Instrument Serif**, weight 400 only (never synthesise bold), used for h1, shelf titles and empty-state headings. Fallback: Georgia, serif.
- Body and UI: **Manrope**, variable weight. Fallback: system-ui, sans-serif.
- Both are loaded with `next/font/google`. Next.js downloads them at build time and serves them from the site's own origin, so visitors' browsers do not contact Google. The build machine needs internet access the first time. If builds must work offline, download the fonts from Google Fonts (both are SIL OFL 1.1 licensed) and switch to `next/font/local`.

## Logo and icons

- Wordmark: `public/brand/geet-wordmark-white.png` is the only one shipped; the other variants live in `design/brand/` (not deployed). Raster only; a vector master is still outstanding.
- Mark: the waveform in `public/favicon.svg` (seven rounded bars on a yellow-to-orange gradient). Note that the gradient (`#ffdc00` to `#ff7800`) is brighter than the in-app gold; the in-app sidebar mark uses solid gold. Decide whether to keep both or align the icon to gold.
- App icons: `public/icons/` (192, 512, maskable 512, Apple touch 180).
- Shortcut icons: `public/icons/shortcut-*-96.png`, gold on ink; the originals were supplied in the generated asset bundle.
- State illustrations: `public/illustrations/` (`no-downloads`, `no-results`, `offline`, `error`, `cover-fallback`), drawn with the palette above.

## Shape and motion

- Corners: cards 16px (`rounded-2xl`), buttons fully rounded, covers about 7.5% of their size (minimum 8px).
- Shadows: `lift` for cards, `glow` (gold) only on primary buttons.
- Motion: short (about 0.2-0.3s) fades and sheet slides; respect `prefers-reduced-motion` if adding more.
