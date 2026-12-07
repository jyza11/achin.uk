# achin.uk

Website for **Achin**, a painter based in New Taipei — paintings, sketches, exhibitions, contact.
Traditional Chinese (zh-TW) first, English second. Built with SvelteKit; content is managed in a small self-hosted CMS
(PocketBase) so the artist can upload work and edit text himself.

> Working on this repo with an AI agent, or want the full picture (design decisions, conventions,
> current state)? Read **[AGENTS.md](AGENTS.md)** — it is the source of truth. This README is the
> short human version.

## Stack

| | |
|---|---|
| Site | SvelteKit 2 · Svelte 5 · TypeScript · hand-written CSS (`src/lib/styles/portfolio.css`) |
| CMS | [PocketBase](https://pocketbase.io) — one binary: SQLite + auth + file storage + admin dashboard |
| Hosting | Site on Netlify · CMS on a self-hosted Linux server behind Caddy + Cloudflare |

## Run it locally

```bash
npm install
cp .env.example .env          # PUBLIC_PB_URL=http://127.0.0.1:8090
```

**CMS (PocketBase).** Download the release for your OS from
[pocketbase/pocketbase releases](https://github.com/pocketbase/pocketbase/releases) — the version
the schema was written against is in `AGENTS.md` › Commands — verify the sha256 against the
release's `checksums.txt`, and put the binary at `pocketbase/pocketbase`. Then create your login
once:

```bash
./pocketbase/pocketbase superuser upsert you@example.com <password> --dir=./pocketbase/pb_data
```

**Site and CMS.** One command starts both:

```bash
npm run dev                    # PocketBase :8090 + the site at http://localhost:5173 — Ctrl+C stops both
npm run dev:site               # the site alone
npm run preview:cms            # PocketBase + a preview of the last `npm run build`
node scripts/seed-dev.mjs      # optional: one sample painting + the /about text (reads pocketbase/.env.dev)
```

`npm run dev` reuses a PocketBase that is already running. Dashboard: <http://127.0.0.1:8090/_/>.
Collections are created automatically from `pocketbase/pb_migrations/` on first start;
`pocketbase/pb_hooks/` holds the image pipeline (originals kept private, a 2400 px web copy served
to the site) and the Netlify rebuild trigger.

PocketBase alone (for example on the server, where the rebuild trigger belongs — `npm run dev`
never passes `NETLIFY_BUILD_HOOK` on):

```bash
# NETLIFY_BUILD_HOOK=...        optional: Netlify build hook URL — content edits trigger a rebuild when set
# REBUILD_QUIET_SECONDS=120     optional: seconds of no edits before the rebuild fires (default 120)
./pocketbase/pocketbase serve --http=127.0.0.1:8090 --dir=./pocketbase/pb_data --migrationsDir=./pocketbase/pb_migrations --hooksDir=./pocketbase/pb_hooks
```

The site also works without the CMS (`npm run dev:site`): it falls back to the committed content
snapshot in `src/lib/content/` (see below).

## Editing content

Artists and helpers use **`/admin`** on the site (繁體中文): log in with the account the owner
created for you, then 作品 to add or edit paintings and 頁面文字 to edit page text.

The PocketBase dashboard (English) shows the same data as two collections:

- **works** — one row per painting or sketch: bilingual title and description, year, medium,
  size, sold, `collection` (gallery / sketch), `sort`, `status` (draft / published), `image`.
  Only *published* rows appear on the site. A bigger `sort` shows first, so the newest work
  opens the page; `/admin` fills in biggest + 1 for a new work.
- **content_blocks** — page text by slug (`about.quote`, `about.statement`, …) with `text_zh`
  and `text_en`.

Upload the painting as photographed. The site never crops or edits artwork; it only requests
resized copies. If a work drops back to draft right after upload, its image could not be
processed — export it as JPEG and upload again.

## Updating the content snapshot

`src/lib/content/` is a committed snapshot of published works, page text, and processed web
images. Builds read only this snapshot, so visitors never fetch artwork from the CMS.
Netlify runs `npm run export-content && npm run build`; development still reads the live CMS.
After editing content, refresh the committed outage fallback with PocketBase reachable:

```bash
npm run export-content
```

Commit the result. A failed export warns and keeps the previous complete snapshot. Set
`REQUIRE_CMS_BUILD=1` in production once the API is public to fail the export/build chain
instead of shipping stale content. A standalone `npm run build` reads the snapshot without
checking the CMS or this freshness flag.

## Structure

```
src/routes/            pages: / gallery sketch about contact events  (+page.server.ts = CMS loads)
src/lib/components/    WorksGrid, Lightbox
src/lib/server/        PocketBase client + loaders with snapshot fallback (server-only)
src/lib/styles/        portfolio.css — all design tokens and styles
src/lib/content/       committed snapshot of published content (generated — `npm run export-content`)
src/lib/assets/        old bundled images — no longer used by the site; profile/ reserved for a future page
pocketbase/            pb_migrations/ = the schema (committed) · binary, pb_data/, .env.dev = local only
scripts/               dev seed
```

## Checks before you commit

```bash
npm run check && npm run lint && npm run build
```

## Rights

All artwork © Achin. The paintings and sketches in this repository and on the site are not
licensed for reuse, redistribution, or training of machine-learning models.
