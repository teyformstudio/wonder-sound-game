# Search configuration

Updated 2026-11-03.

- Source: private `olefir/wonder-sound-game`, production branch `main`.
- Host: existing Cloudflare Pages project `wonder-sound-game`.
- Website build: `npm run build:web`; output `web-dist`.
- Canonical origin: `https://wonder-sound-game.pages.dev`.
- The standalone build supplies the descriptive title “Wonder Sound — Free Online Music Game”, aligned search/social descriptions, crawl directives, canonical URL, WebSite/VideoGame structured data and existing sharing assets.
- The platform builds retain their original HTML metadata; the search change is confined to the standalone website build.
- Existing discovery routes: `/`, `/about/`, `/robots.txt`, `/sitemap.xml`. The game already links to `/about/` through standalone help and the no-JavaScript fallback.
- Validation: existing core tests, TypeScript and the standalone production build pass; generated title, description, unique canonical and crawl directives were checked.

## Search Console evidence

On 2026-11-03 the homepage was confirmed indexed. `/about/` was reported unknown to Google; its live inspection confirmed that Google can fetch and index it. The sitemap is valid and publicly readable as XML, but Google's sitemap report still reports a fetch failure. A single resubmission was accepted; processing success has not been established. An indexing request was attempted but did not complete because the reCAPTCHA service was unavailable.

These outcomes are separate. Do not describe submission as indexing or a valid live XML response as successful sitemap processing. Do not add speculative sitemap aliases or repeat submissions without new evidence.
