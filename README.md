# Research index

Static multi-page site. Content is prerendered at build time so routes are readable before client JavaScript runs. Run `npm ci`, `npm test`, then `npm run dev` for local development. `npm run build` writes the deployable site to `dist/`.

## Routes

- `/` — manifesto index
- `/projects/` — published project cards; the route is omitted from the sitemap while empty
- `/books/` — vertical book shelf
- `/status/` — status line and chronological log
- `/contact/` — Hugging Face, GitHub and Discord profile

## Content workflow

Content is Markdown under `content/`; the build reads each Markdown file and prerenders pages.

- **Ideas:** Add `content/ideas/<number>-<slug>.md` with `number` and `title` frontmatter. Put the body below the frontmatter and separate paragraphs with blank lines. Rows sort by `number`; the visual opacity steps are fixed for nine entries.
- **Books:** Add `content/books/<slug>.md` with `title`, `author`, optional numeric `order`, and a one-line body note. Books sort by `order` then title.
- **Projects:** Add `content/projects/<slug>.md` with `title`, one-line `description`, optional numeric `order`, and `status`. `data/status.json` can override the status with `projects.<slug>`.
- **Status:** Edit `data/status.json`. `line` is the top status and `log` is an array of `{ "timestamp", "event", "detail" }` in chronological order.

There is no CMS or CMS runtime; edit Markdown and JSON directly, then rebuild. This avoids deploying an unconfigured editor/auth flow.

## Deployment

Deploy `dist/` as a static site. `netlify.toml` is the provided Netlify configuration; it publishes `dist/` and uses `404.html`. Netlify supplies its canonical `URL` during production builds. On another host, set `SITE_URL` to the final HTTPS origin to generate canonical URLs and `sitemap.xml`.

`public/_headers` sets security headers for Netlify. The page CSP permits only same-origin scripts/styles and the two Discord profile endpoints plus Discord CDN images. The Discord panel has cached/static profile fallbacks if those endpoints are unavailable. Fonts are bundled locally.

The Discord profile data is public third-party data. It is displayed as text and fixed-origin CDN images; no external script is used on public routes.
