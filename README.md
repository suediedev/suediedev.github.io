# Research index

Static, multi-page site. Serve this directory from the web root so the absolute page and content paths resolve. Run `npm install` then `npm run dev` for local development; `npm run build` creates the static multi-page site in `dist/`.

## Routes

- `/` — manifesto index
- `/books/` — book shelf
- `/status/` — status line and chronological log
- `/contact/` — live Hugging Face models, GitHub repositories, and Discord profile
- `/admin/` — Decap CMS

## Add an idea

1. Add `content/ideas/<slug>.md` with frontmatter fields `number` and `title`; put its declaration in the Markdown body.
2. Add the filename slug (without `.md`) to `content/ideas/index.json` in the intended order. The row's default opacity follows its list position.

## Add a book

1. Add `content/books/<slug>.md` with `title` and `author` frontmatter and a one-line note in its body.
2. Add the slug to `content/books/index.json`.

## Status data

Edit `data/status.json`. The `line` field is shown first and `log` is an array of `{ "timestamp", "event", "detail" }` records in chronological order. If the file cannot be read, the status page shows a graceful unavailable state.

The contact showcase reads public model data from Hugging Face, public profile and repository data from GitHub, and public username/presence data from Lanyard for the Discord profile. Profile links remain available if any data source is unavailable.

Decap CMS uses `admin/config.yml`. A Git-backed deployment must configure its Git Gateway / identity provider; `local_backend: true` supports local CMS development with the Decap proxy server.
