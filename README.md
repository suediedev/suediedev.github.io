# Research index

Static multi-page site. Content is prerendered at build time so the routes are readable before client JavaScript runs.

## Routes

- `/` — manifesto index
- `/projects/` — published project cards; omitted from the sitemap while empty
- `/books/` — vertical book shelf
- `/status/` — status line and chronological log
- `/contact/` — Hugging Face, GitHub and Discord profile

## Content workflow

Content is Markdown under `content/`; the build reads each Markdown file and prerenders pages.

- **Ideas:** Add `content/ideas/<number>-<slug>.md` with `number` and `title` frontmatter. Put the body below the frontmatter and separate paragraphs with blank lines. Rows sort by `number`.
- **Books:** Add `content/books/<slug>.md` with `title`, `author`, optional numeric `order`, and a one-line body note. Books sort by `order` then title.
- **Projects:** Add `content/projects/<slug>.md` with `title`, one-line `description`, optional numeric `order`, and `status`. `data/status.json` can override the status with `projects.<slug>`.
- **Status:** Edit `data/status.json`. `line` is the top status and `log` is an array of `{ "timestamp", "event", "detail" }` in chronological order.

There is no CMS or admin runtime; edit Markdown and JSON directly, then rebuild.

## Deploy to GitHub Pages

This project is configured for the account site `suediedev.github.io`, so its Vite base path is `/`.

1. Push the repository to `suediedev/suediedev.github.io` on the `main` branch.
2. In **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**.
3. The workflow at `.github/workflows/deploy.yml` installs from the lockfile, runs the production build and checks, then publishes `dist/`. It runs on every push to `main` and can also be started from the Actions tab.
4. Confirm the Actions run succeeds, then open `https://suediedev.github.io/`.

If the repository or production domain differs, update the workflow's `SITE_URL`. If the default branch is not `main`, update its branch trigger too. `SITE_URL` generates canonical URLs, Open Graph URLs, `robots.txt` sitemap references and `sitemap.xml`.

For a manual check, run `npm ci`, `npm test`, then `npm run build`. The deployable files are in `dist/`.

GitHub Pages serves static assets and `404.html` but does not let this repository configure arbitrary response headers. Public pages include a restrictive Content Security Policy meta tag; GitHub Pages provides HTTPS. Discord profile details and images come from public APIs and fall back to the stored avatar and known profile fields if the APIs are unavailable. Fonts are bundled locally.
