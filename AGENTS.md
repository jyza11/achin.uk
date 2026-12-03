# Achin.uk — artist website (SvelteKit)

Website for **Achin**, a New Taipei painter. Traditional Chinese (zh-TW) first, English second;
more languages (JP, FR) later. **This is the only doc for the app:**
Part 1 orients you, Part 2 holds every design decision. `CLAUDE.md` just points here.
**Phase 1 code verified locally 2026-12-02 on `phase1-protect` (PocketBase 0.40.3 and 0.40.6), not merged or deployed.**
Other state below keeps its own verification date; server checks were not repeated.

This folder is its own git repo (remote `git@github.com:jyza11/achin.uk.git`, branch
**`master`** — Netlify's production branch (verified from live headers 2026-10-22; `deploy` is behind); renamed from `Achin-profolio` 2026-09-06). Refer to it as "this repo" or
"the app", never by folder name. Deploys to Netlify. The parent folder `../` is a separate repo of frozen design reference — read
`../AGENTS.md` only if you need it.

**Contents**
Part 1 — Orientation: Project rules · Stack · Commands · Folder map · Conventions · State · Next actions · Doc rules
Part 2 — Design decisions, by category: [Guideline] Art direction · [Guideline] Text & voice · [Guideline] Languages · [Platform] CMS design · [Platform] Deployment · [Later] Business features

---

# Part 1 — Orientation

## Project rules

- **No new dependency, adapter, or framework without the owner's OK.**
- **Bilingual UX is sacred:** never drop or silently translate 中文/English. Ask before changing
  the language balance.
- This repo is **public**. No personal notes, credentials, or owner preferences in any file.
- Any change that touches how a painting looks on screen obeys **Part 2 › Art direction**.

## Stack

| Layer     | Choice                                                    | Note                                                                                                                                                                                                                              |
| --------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework | SvelteKit 2 + **Svelte 5** (runes)                        | Migrated 2026-09-06. `$state/$derived/$effect/$props`, `onclick`, `{@render children()}`. No `svelte/legacy` shims — don't add any.                                                                                               |
| Language  | TypeScript 5, Vite 5                                      | `<script lang="ts">` everywhere                                                                                                                                                                                                   |
| Styling   | Hand-written `src/lib/styles/portfolio.css` (1,535 lines) | **Tailwind 3.4 installed but unused** (utilities only in the orphaned `DonationCard`); keep/remove decided with the admin UI. Skeleton UI was removed 2026-09-06 — never activated. |
| Deploy    | `@sveltejs/adapter-netlify`, `edge:false`, `split:false`  | Don't change without OK. See Part 2 › Deployment. |
| Lint      | ESLint 9 + Prettier 3                                     | `npm run lint` passes. `*.md` is excluded from Prettier (table padding doubled doc size). |

## Commands

```bash
npm install          # first time
npm run dev          # Vite dev server :5173
npm run check        # svelte-check — expect 0 errors (4 a11y warnings in orphaned DonationCard are known)
npm run build        # adapter-netlify build from the snapshot only — no CMS reads
npm run export-content # refresh snapshot; REQUIRE_CMS_BUILD=1 makes export failures fatal
npm run lint         # prettier --check + eslint — must pass before commit (npm run format fixes style)
node scripts/seed-dev.mjs   # dev only: one painting + /about text into a running local PocketBase
```

**CMS backend (local dev):** the PocketBase binary lives at `pocketbase/pocketbase` (git-ignored;
download the darwin_arm64 release matching `pocketbase/pb_migrations/` — v0.40.3 as of 2026-09-06 —
and verify its sha256 against the release `checksums.txt`). Run it via the `pocketbase` entry in
`.claude/launch.json` (= `./pocketbase/pocketbase serve --http=127.0.0.1:8090 --dir=./pocketbase/pb_data
--migrationsDir=./pocketbase/pb_migrations --hooksDir=./pocketbase/pb_hooks`). Dashboard:
`http://127.0.0.1:8090/_/`. Migrations in `pb_migrations/` apply on start and **are the schema of
record — commit them; never edit collections only in the dashboard.** Hooks in `pb_hooks/`
(media pipeline) hot-reload on change; each handler runs in its own VM, so shared code lives in
`pb_hooks/lib/*.js` and is `require()`d inside the handler. Dev superuser credentials: `pocketbase/.env.dev` (git-ignored;
create with `./pocketbase/pocketbase superuser upsert <email> <password> --dir=./pocketbase/pb_data`).
The site reads `PUBLIC_PB_URL` from `.env` (copy `.env.example`).

**After `npx sv migrate …` or any major dependency bump:**
`rm -rf node_modules package-lock.json && npm install`. The migrate tool edits `package.json`
but leaves the old lockfile; stale pins (`vite-plugin-svelte@3` vs Svelte 5) cause `ERESOLVE`
and phantom `npm run check` errors. Found 2026-09-06.

## Folder map

```
src/
├── app.html                 shell: Google Fonts (Cormorant Garamond, Inter Tight, JetBrains Mono)
├── app.postcss              THE global CSS entry (there is no app.css) → imports portfolio.css + tailwind base/components/utilities
├── lib/
│   ├── styles/portfolio.css design tokens (:root ~line 16) + all site CSS, sections split by ═══ dividers
│   ├── styles/admin.css     /admin only — minimal, built on the same tokens
│   ├── components/          WorksGrid, Lightbox, BiText (中文 paragraphs then English), DonationCard (orphaned — unbuilt donation feature, spec ../SUPPORT-README.md)
│   ├── data/works.ts        the `Work` type only
│   ├── content/             COMMITTED SNAPSHOT of published content (works.json, blocks.json, meta.json, images/<id>.jpg web copies) — all builds read it; dev/runtime use it as fallback; regenerate with `npm run export-content`
│   ├── server/              pb.ts (client, 3s timeout) · works.ts loadWorks() · content.ts loadBlocks() — server-only
│   ├── text.ts              paragraphs() helper shared by server + components
│   ├── pb-browser.ts        browser PocketBase client for /admin (localStorage auth) — never import from server code
│   ├── admin/               labels.ts (繁體中文 strings + pbErrorToZh) · WorkForm.svelte (create/edit/delete)
│   ├── stores/lightbox.ts   factory store with method API
│   └── assets/              triaged 2026-09-08: gallery/ 69 · sketch/ 81 (both migrated to the CMS; NO LONGER USED by the site since 2026-09-15 — delete pending the owner, 16 files carry GPS) ·
│                            profile/ 6 (Achin's portrait page — LATER, own spec, not in the CMS) · pro.jpg (current portrait)
└── routes/                  / gallery sketch about contact events — all have +page.server.ts (CMS loads with fallback)
    ├── admin/               client-only (ssr=false) 繁體中文 admin: / list · works/new · works/[id] · text
    └── q/[code]/            +server.ts, not prerendered: printed QR codes → 302 to a target in $lib/qr.ts (unknown → /).
                             Never rename or delete a printed code — change its target. Scan counter planned here.
pocketbase/                  pb_migrations/ = schema · pb_hooks/ = media pipeline (both committed) · binary, pb_data/, .env.dev = local only (ignored)
deploy/                      cloud-init.yaml (the whole server, one file) · check-server.sh (read-only PASS/FAIL check of a live server) · README.md (runbook, stale until v2)
_redirects                   Netlify redirect rules (adapter-netlify forbids them in netlify.toml)
scripts/                     export-content.mjs (CMS → src/lib/content snapshot, idempotent) · migrate-images.mjs (bundled images → works, idempotent) · reprocess-images.mjs (run the pipeline over old rows) · seed-dev.mjs (content blocks + 1 test painting)
AGENTS.md                    this file — orientation + all design decisions (source of truth)
README.md                    the short human on-ramp: what it is, run it, edit content. Never holds anything this file doesn't
```

## Conventions — keep these

- **CSS tokens** `--paper --paper-2 --paper-3 --ink --ink-2 --ink-3 --rule --rule-soft --oxblood --oxblood-ink --serif --sans --mono` in `portfolio.css`. Keep the names. **White canvas**: never cream/beige, no cold greys, no darkening/multiply overlays, `--oxblood` is the only accent. Fonts: serif = voice, sans = UI, mono = annotation.
- **Add CSS to `portfolio.css`** in a labelled section, not to `app.postcss`, not a new `app.css`.
- **Grid variants use `data-shape="1..7"`**, never `.w-N` classes (Tailwind collision). `.work .frame { min-height:280px }` stays.
- **Exactly one `<Lightbox />`, in `+layout.svelte`.** Open it via `lightboxStore.open(works, i)`. Its bookkeeping vars (`prevOpen`, `previouslyFocused`, `savedOverflow`) are plain `let`s on purpose — as `$state` the effect's own writes broke the close transition.
- **Escape stacking:** Lightbox listens in capture phase + `stopImmediatePropagation`, so one Escape closes one layer (lightbox before mobile menu).
- **Mobile ≤768px:** works grid is a CSS scroll-snap swipe gallery; lightbox is suppressed (`matchMedia` gate in `WorksGrid`). `/gallery` and `/sketch` add `body.minimal-canvas` (chrome-less, no pull hint — artist's choice).
- **Content snapshot (2026-11-30):** Netlify runs `npm run export-content && npm run build`; build loaders read only the snapshot, while dev reads the CMS. To refresh the committed outage fallback, export and commit `src/lib/content/`. Never hand-edit it or put `original` files in it (web copies only — the repo is public). `REQUIRE_CMS_BUILD=1` is enforced by the export, not a standalone `npm run build`.
- **Bilingual markup:** `<span>中文</span> <span class="romaji">English</span>`; `navItems` in `+layout.svelte` is the route source of truth.
- **Before commit:** `npm run check && npm run lint && npm run build`. Commit here, on `master`.

## State — 2026-09-06

**Built and verified in browser:** all 6 routes, sidebar + mobile drawer, WorksGrid + Lightbox
(open/arrows/Escape/focus/scroll-lock), minimal-canvas mode, white palette, Svelte 5, Skeleton
removed, desktop grid no longer crops (`object-fit: contain`), `check` + `lint` + `build` clean.
**CMS is the content source (2026-09-08):** all six routes load server-side from a local
PocketBase. `works` holds the full collection — 150 migrated images (gallery 69, sketch 81,
placeholder titles 未命名/素描 + number for the artist to rename; the 2 test rows were deleted
2026-10-24 → 149). 19 `content_blocks` hold all page prose. **Real artist text since 2026-10-24**
(owner interview; private draft + questions for Achin in git-ignored `drafts/site-text.md`):
every page shows 中文 first, English second (`bi()` in `$lib/text.ts` + `BiText.svelte`);
the paintings hang at 黑客茶舖 (Hacha), Achin's restaurant in Tamsui — no studio, no appointments.
Rules for any page text: Part 2 › Text & voice. Any route with the backend down falls back to the committed snapshot in `src/lib/content/`
(2026-09-15), then to hardcoded text for missing slugs. The owner created a record through the dashboard 2026-09-07 (worked; the two-field
bilingual title layout was not obvious — input for `/admin`). **Test site** — not yet public;
launch window 7–9 Sep 2026.

**Media pipeline (Phase 1 verified locally 2026-11-30):** every upload keeps the untouched original in the
protected `original` field and stores a ≤2400px, EXIF-stripped copy as the public `image`
(`pb_hooks/works_images.pb.js`). JPEG, PNG and WebP only; export HEIC/AVIF as JPEG first.
The hidden, server-owned `image_processed` must equal the saved derivative filename;
the migration backfills legacy `_web` + non-empty-original rows. Unverified image/thumbnail
downloads return 404. A failed derivative moves the source to `original`, clears `image`
and its proof, sets `draft` and logs the quarantine. Originals are hidden from record JSON,
and anonymous original downloads are denied. This branch is not yet deployed.

**`/admin` built (2026-09-08):** 繁體中文 admin at `/admin` — client-only, login with a `users`
account. 作品: list with 全部/油畫/素描 filters, drafts muted; 新增/編輯/刪除 form (image upload
with the pipeline's 中文 error messages, all fields, status, sold, sort). 頁面文字: every
`content_blocks` row grouped by page, per-block save, unsaved-changes warning. Verified in the
browser against the local PocketBase (list, edit, text save); upload-through-the-form and delete
are covered by the same SDK calls but still need the owner's click-through. A test editor
account exists locally (credentials in `pocketbase/.env.dev`). **Phone/tablet pass done
(2026-09-08):** the artist edits on iPhone/iPad — 16 px controls (no Safari zoom), 44 px
targets, card list below 760 px, sticky save bar with safe-area padding, growing textareas
(`field-sizing: content`), hover only under `any-hover`. Verified at 375 / 768 / desktop widths
in the browser pane; not yet on a real iPhone. No roles UI; no `original` download.

**Known gaps:** no contact form (the fake one was
removed 2026-10-24); no `users` accounts exist
yet (only the dev superuser); `contact/article.js` orphaned 中文 essay; `DonationCard` orphaned;
every migrated work's `medium` says "Oil on linen" (migration default — wrong for acrylic;
Achin to supply real titles/medium/size/year); frame mat colour
(`oklch(0.965 0.012 80)`) awaits the owner's call.

## Next actions (in order) — 2026-09-14; order after step 2 is provisional

1. **Prerender + rebuild trigger — built 2026-09-14** (see Deployment › Open). Left: the server
   env vars and the Netlify build hook, which belong to step 2.
2. **Deploy the CMS** — phases 1–2 in Part 2 › Deployment › Open (phase 1 started 2026-11-25;
   the static site is already live).
3. Achin's `users` account; his first edit on his iPhone is the CMS acceptance test.
4. **Contact form** → Netlify Forms (email `aeicafe@gmail.com` + Instagram `@achin.tw` set 2026-10-24).
5. **Styling approach decision** (options researched 2026-09-12: plain CSS + scoped styles +
   layers recommended; Bits UI only where a widget needs it), then
6. **Vite 8 upgrade with Tailwind + PurgeCSS + safelist removal** — one slice; fixes 7 of the 8
   `npm audit` findings (the last, `cookie` low, has no upstream fix).
7. Component-scoped CSS refactor, one component at a time as touched (Lightbox pilot).
8. Phone gallery design — choose B / C / D (Art direction › Open). The 2026-09-12 "uncommitted
   CSS" warning is stale: tree clean 2026-10-24, mobile CSS last fixed in `b694ec8` (2026-09-15).
9. **Owner:** delete `src/lib/assets/gallery/` + `sketch/` (unused since 2026-09-15; 16 files carry GPS
   in a public repo). Removing them from git *history* needs a force-push rewrite — separate decision.
10. Later: profile page for Achin (own spec; `assets/profile/`); more languages; Business features.

## Doc rules — every agent, every edit

- **One file.** Orientation in Part 1, every design decision in Part 2. Never create a separate
  design or notes file. An out-of-scope finding goes as one dated line into the matching
  section's Open / to-do; git history holds the rest.
- **Part 2 template, always:** `## [Category] <Title> — <subtitle>` → **Status** line →
  `### Decisions` → `### Open / to-do` → `### Reasoning` (skip unless revisiting). Sections are
  **grouped by category, in dependency order:** `[Guideline]` (rules every other section obeys)
  → `[Platform]` (what is being built) → `[Later]` (parked, depends on Platform). A new context
  (Deployment, SEO, Admin UI…) goes into its category with the same template — update the
  Contents line at the top.
- **Brief first.** Stack, state, next step readable in the first 60 lines; each Part 2 section's
  Decisions readable without its Reasoning.
- **Update in place, date every state claim, delete stale lines.** No appended history — git
  holds it.
- **Verify before you write.** Every factual claim is checked against the repo; bump the
  "verified" date at the top when you do.
- **Least tokens that still prevent a mistake.** If a line wouldn't change what an agent does,
  cut it.

---

# Part 2 — Design decisions

Grouped by category, in dependency order: **[Guideline]** → **[Platform]** → **[Later]**. Read
the **Status** and **Decisions** of a section before touching its area; **Reasoning** only when
revisiting the decision.

## [Guideline] Art direction — how the work is shown

**Status:** confirmed by the owner 2026-09-06. Governs every CSS, image-pipeline, and grid change.

### Decisions

- **The rule: show each painting as it is.** No crops, no edits, no filters, no overlays, nothing
  that tints or alters the artwork. The site is a white wall; the work is the only colour.
- **White canvas** (2026-08-30): `--paper: #ffffff`, warm near-whites for bands; never cream or
  beige, never cold grey, no darkening/multiply overlay, no paper grain. **Every page is white
  (2026-10-24):** the dark `--ink` statement band (`/` section 02 + `/about`), the grey
  `.visit-band` box on `/contact` and the home ticker are gone. The site footer stays dark.
- **Text floor 11 px** (2026-10-24) for any label that carries 中文 (sidebar tag/foot, hero
  caption, section aside, statement meta, footer) — Chinese glyphs blur below that. Contrast:
  every text on all six routes ≥ 5.5:1 (AA), scanned 2026-10-24.
- **One accent** — `--oxblood`. Everything else neutral.
- **Minimal chrome on art routes** — `/gallery` and `/sketch` use `body.minimal-canvas`: no
  sidebar/topbar borders, no footer, no frame mat, no pull-hint pill on mobile (artist's choice —
  discoverability traded for stillness).
- **Art-route reading order** (2026-10-24, both routes): works first → note → title last as a
  closing colophon (`.section-head--footer`). Shared CSS in `portfolio.css` › ART ROUTES
  (`.art-band`, `.art-note`, `.art-empty`).
- **Image pipeline may only:** resize keeping aspect, strip metadata, convert to sRGB. Never
  crop, sharpen, filter, or watermark visibly.
- **No Glaze / Nightshade by default** — they perturb the image. Per-image opt-in only; only the
  artist decides.
- **Bilingual 中/EN** labels everywhere, Chinese first. **Three font roles:** serif = voice,
  sans = interface, mono = annotation.

### Open / to-do

- **2026-10-24:** `/sketch` loads a `sketch.note` block but no row exists — the note stays hidden
  until the artist's own words are added (create the row, then edit it in 頁面文字). No fallback copy by design.
- **Fixed 2026-09-06:** the desktop grid used `object-fit: cover` (cropped every painting); now
  `contain` — the cell keeps its editorial `aspect-ratio`, the painting sits whole inside it,
  letterboxed by the frame mat. Mobile was already `contain`.
- **To confirm with the owner:** the desktop frame mat (`.work .frame`, `portfolio.css` ≈ line
  834) is a warm near-white `oklch(0.965 0.012 80)` with a warm inset border. Not white. Keep as
  "mat" or flatten to `--paper`?
- **Found 2026-10-24:** home section asides "A small preview · See all on /gallery" and
  "Continued on /about" are English-only and print a URL path — break 中文-first; make them
  bilingual links (copy is the owner's call).
- **Phone gallery options (designed 2026-09-11, re-measured 2026-10-23 at 375×812):** a portrait
  painting fills 497 of 740 px (≈33 % empty white); no swipe hint on `/gallery` (artist's choice);
  70 works = up to 69 swipes, no overview, no per-painting URL. **B** (recommended): 2-column
  thumbnail sheet (`?thumb=400x0`) → tap opens today's full-screen swipe at that work; fixes
  navigation and first-load weight. **C:** one column, caption always under each painting — best
  for screen readers/SEO, loses the stillness. **D:** today's view + thumbnail strip + `07 / 70`
  counter + caption in the empty space — smallest change, adds chrome the artist removed. Not decided.
- **Missing:** Achin's own view on how the work should sit on the page (references, dislikes).
  His voice and story are now covered (Text & voice); this art-direction part is still open.

### Reasoning

Anything applied to the image — a crop, a tint, a texture, an adversarial perturbation — is a
change to the artwork the artist didn't make. Protection tools are therefore opt-in, and the
pipeline only ever produces a smaller faithful copy.

## [Guideline] Text & voice — who Achin is on the page

**Status:** owner interview 2026-10-24 + Achin's old blog (2007–2011). Governs every content block
and every fallback string in page code.

### Decisions

- **Name (changed 2026-10-24):** never the full Chinese name anywhere on the site. zh-TW first:
  中文 text **阿晉（Achin）** on first mention, then 阿晉; captions and alt text "阿晉 Achin"; English
  text **Achin**, "Achin (阿晉)" on first mention. Traditional 晉, not 晋. Wordmark (sidebar + phone
  topbar), footers and every tab title read **阿晉 Achin** (owner's pick W2, 2026-10-24). "Andy" (his
  old English name) is not used.
- **Place:** the paintings hang at his restaurant in Tamsui — in 中文 always **黑客茶舖**, in
  English **Hacha**. There is no studio and no "by appointment". English calls it a restaurant.
- **Voice:** high-end, a man with taste, enjoys life, a little mysterious. Short sentences; no
  template poetry, no invented facts.
- **Quotes:** only his own words go in quote form — `home.quote` 「繪畫不是描摹現實…」 and
  `about.quote` 「將自己放進畫布…」 (both from Achin, 2026-10-24).
- **Home (owner's picks 2026-10-24):** headline H2 「將自己\n放進畫布。」 (a line break typed in the
  CMS sets the 中文 wrap — `.hero h1` is `white-space: pre-line`); deck D2 「無師自通的台灣畫家…」;
  tab title T1 「阿晉 Achin｜台灣當代畫家 · Contemporary painter, Taiwan」.
  Someone else's reading of him is never presented as his quote.
- **Sales:** prices on request (價格請洽詢); no prices on the site.
- **Where text lives:** CMS `content_blocks` (Achin edits in 頁面文字); page code keeps the same
  text as fallback via `bi()`. The sidebar tag and footer are fixed bilingual labels in
  `+layout.svelte` — a root server load would also run under `/admin`.
- **Sources:** private interview notes, current draft and the open questions for Achin live in
  git-ignored `drafts/site-text.md` (never commit — public repo). His old blog
  (`aeicafeplace.blogspot.com`, `aeicafebefore.blogspot.com`; his own writing, CC BY-NC-ND 2.5 TW)
  holds his story, his artist statement and titled early works.

### Open / to-do

- **Achin's own text (2026-10-24) replaced v5** on /about: title 從牆面塗鴉到心靈重塑, bio (two
  paragraphs), `about.practice_title` 核心美學與風格語彙 + `about.practice` (masters, Psychological Cubism,
  Artificial Realism & Semiotics, Color Dynamics). `BiText headings`: in a multi-line paragraph the
  first line is a small heading. English translated by the agent; three small 中文 fixes noted in
  `drafts/site-text.md`. The v5 facts below are no longer on the site:
- ~~v5 text~~ (superseded): `about.statement` (cafés Ella →
  安迪艾倫咖啡小館 → 黑客茶舖, 1996 murals in house paint, Picasso copies, mentor 淦哥 = "Brother
  Kan", 2005 decision, first original work 2008), `about.practice` (his statement: painting as a
  trance, stages, body as calligraphy stroke / building block), `home.hero_deck`. Home shows the
  bio's first paragraph only. To confirm: café places and dates, "Brother Kan", whether today's
  style is a new stage.
- **Early works 2007–2011 are not on the site** (old blog: 暗夜之吻, 無極而太極, 婆娑之洋，美麗之島,
  祭天, 審判前的華爾茲, 瀕死的香格里拉 — 116.5 × 91 cm oil on canvas — and a 2010 series). Achin
  uploads them through the CMS later; maybe an 早期作品 · Early works section then.
- `/about` prints all 中文 paragraphs, then all English ones — long page. Alternate per paragraph?
  Owner's call.
- The home hero image is Achin's portrait (captioned 畫家 · Artist, not "featured painting"); a
  painting would suit the slot better — Achin's choice.
- Home hero signature (above the portrait) stays "Achin" text for now — 阿晉 in the serif font looked wrong (2026-10-24); ask Achin for his own signature (question 18 in the draft).
- Contact: email `aeicafe@gmail.com`, Instagram `@achin.tw` (2026-10-24); rows hide whenever a block is emptied.
- **`/contact` (2026-10-24, owner's v7):** 拜訪預約 · Book a visit — see the originals at 黑客茶舖, meet
  Achin and hear the meaning behind the work; collecting / commissions / collaborations, prices on
  request. Contact rows (email, Instagram) above the address in the card.

## [Guideline] Languages — zh-TW first, English second

**Status:** decided by the owner 2026-09-14.

### Decisions

- **Primary language is Traditional Chinese as used in Taiwan; tag `zh-TW`** everywhere: `<html lang="zh-TW">`, later `hreflang` and route names. Set in the prerender slice.
- **English stays as the second text on the same page** (many visitors are bilingual): `title_en`, `description_en`, `text_en`; English spans carry `lang="en"`.
- **Later:** a pure-English version and more languages (JP, FR) through CSS + templates and per-language routes. Not designed; the current `_zh` / `_en` columns will need a per-language scheme then.

### Open / to-do

- CJK typography pass: 繁體 font stack (PingFang TC · Microsoft JhengHei · Noto Sans TC), line-height, mixed CJK/Latin spacing (`text-autospace` is Chrome-only as of 2026-09).

## [Platform] CMS design — content, media, data layer

**Status:** v2.1 **APPROVED 2026-09-06; the local slice is built and verified** (schema v1 in
`pocketbase/pb_migrations/`, server-side loads with fallback, seed script). Next: artist trial,
then migration of the 224 images. v2 replaced the Supabase design (v1, 2026-08-31).

### Scope

Content, media, data layer, admin access. **Out:** payments → Business features; which server /
VPS / region → deployment (this design is host-agnostic: any Linux box running one binary behind
a reverse proxy); CSS design system and admin styling → later; how artwork is presented → Art
direction (its rule governs the media pipeline below).

### Decisions

- **Stack:** SvelteKit on Netlify (unchanged) + **PocketBase** (open-source Go binary: SQLite +
  auth + file storage + REST API + built-in admin dashboard) self-hosted behind Caddy
  (auto-HTTPS). No CDN in front of it: pages and images reach visitors from Netlify (fix A,
  Part 2 › Deployment), so the server only handles editing and the build.
- **Database: SQLite** (embedded). Postgres only if multi-artist scale arrives. Backup = nightly
  cron copying the DB file + uploads off-box, plus a tested restore.
- **Day-1 CMS:** PocketBase's built-in dashboard — the artist edits/uploads immediately, zero
  code. The dashboard is English-only, so the custom 繁體中文 `/admin` started 2026-09-08 (client-only
  route, `users` login via the SDK, no UI library): works list, work form (upload/edit/delete),
  text-block editor — all built 2026-09-08. Root layout renders no site chrome under `/admin`. Schema v1.3: logged-in `users` can also read drafts (public rule unchanged).
- **Media pipeline (built 2026-09-08, obeys Art direction):** `pb_hooks/works_images.pb.js` —
  the uploaded file is kept **untouched** in the protected `original` field (token-only
  access); the public `image` becomes the same picture **resized only** to fit 2400×2400
  (long edge 2400 px — retina-sharp, the owner's "a human can't tell" bar), aspect kept,
  never cropped, never upscaled, EXIF stripped (phone photos carry studio GPS). The grid
  requests `?thumb=1600x0`, the lightbox the full web copy. HEIC is refused at upload with
  a clear message (the resizer can't decode it). sRGB conversion is not done — noted, not
  needed so far. Storage must stay on local disk (the hook reads from `pb_data/`).
  **Phase 1, locally verified 2026-11-30:** only JPEG/PNG/WebP are accepted.
  `image_processed` is hidden and server-owned; it must match the exact derivative filename,
  never a client-supplied marker. Unverified image/thumbnail downloads are denied. A failed
  derivative quarantines the raw source in protected `original`, clears `image` and proof,
  sets `draft` and logs it; this internal quarantine save skips required-image validation.
  Anonymous protected-file reads are excluded by the view rule; editors need a file token.
- **Protection layers:** (1) full resolution never published; (2) robots.txt AI blocks + noai
  meta + Content Signals (legal groundwork under EU/UK TDM rules); (3) C2PA Content Credentials
  later. No bot blocking at the edge since Cloudflare was dropped (2026-11-17). Nothing prevents copying a
  displayed image — these limit what can be taken and make ownership provable.
- **SEO rule:** all runtime fetches **server-side** (`+page.server.ts` load) so crawlers get full
  HTML; plus sitemap.xml, robots.txt, per-page `<svelte:head>`, JSON-LD `VisualArtwork`,
  og:image. A cached content snapshot ships with each deploy so a down backend degrades the
  site instead of breaking it.
- **Content blocks:** all page prose is hardcoded in `.svelte` files (inventoried 2026-09-03:
  hero, ticker, statement + 中文 quote duplicated on `/` and `/about`, placeholder contact info,
  orphaned essay `src/routes/contact/article.js`). Becomes a `content_blocks` collection keyed
  by slug with `text_zh` / `text_en`. **Achin edits his own intro** (homepage statement + `/about`
  text) through the admin — these blocks are part of the first slice. The fake contact form gets
  wired or removed.
- **Editorial requirements:** mobile-first upload (the artist photographs on a phone); `status`
  draft/published + soft-delete trash (PocketBase has no undo); roles admin / artist / editor
  enforced by collection API rules, not by hiding buttons; an SMTP provider for password resets.

### Open / to-do

**Public image size (owner question, 2026-11-30):** should the public copy keep the original's full
resolution (metadata still stripped)? Today `pb_hooks/lib/works_images.js` caps it at 2400 px
(`WEB_BOX`) to protect the paintings from full-size copies and keep pages fast. Raising it is one
setting plus reprocessing every work; next-ui's 800 % zoom is the reason to ask. Decide with Achin.

**Content found by the snapshot export (2026-09-15):** byte-identical duplicates — 素描 033 = 素描 081
and 素描 043 = 素描 068 (likely uploaded twice in triage; owner/Achin to delete one of each). Re-run
`npm run export-content` after cleaning up.
**2026-10-24:** many more works look like two photos of one piece (not byte-identical): almost every
sketch is a pair, and 未命名 013 = 014, 未命名 046 = 047 (image hashes match). Achin to pick one
photo each. 未命名 028 is a pencil drawing (pure greyscale) filed under paintings.

**`/admin` (2026-09-08):** no unsaved-changes guard on the work form (text blocks have one);
image `<input>` lacks a `<label for>`; roles are not checked anywhere (every `users` row can
edit everything) — fine for one artist + one helper, revisit if the team grows. Real-device
check on the owner's iPhone/iPad still owed (keyboard vs sticky bar, HEIC auto-conversion:
keep `image/heic` out of the file input's `accept` so iOS converts to JPEG itself).
2026-09-12: `field-sizing: content` (growing textareas in /admin) is Chrome-only — Safari ignores
it, so on iPhone textareas keep the fixed `min-height`. Harmless; add a JS fallback only if the
artist complains.

- Migration blockers: triage the 68 loose files in `src/lib/assets/` (works vs page imagery —
  needs the owner's eyes), then a one-time script: 224 images → PocketBase (originals private +
  web-res public) + seeded metadata rows.
- **Schema v1.1 (built):** `works` — title_zh/en, description_zh/en, year, medium, size, sold,
  collection (gallery|sketch), sort, status (draft|published), `image` (public, thumbs
  `400x0`/`1600x0` = width-fit, never crop), `original` (hidden, protected file),
  `image_processed` (hidden, server-owned derivative filename), `source_file`
  (bundled filename the row was migrated from; unique). `content_blocks` — slug (unique),
  text_zh, text_en, note. `users` — no self-registration (superuser creates accounts), `role`
  admin|artist|editor. Rules: read published/public rows without auth; write requires a
  `users` login (`@request.auth.collectionName = "users"`); users cannot update their own
  `role` (Phase 1, 2026-11-30). Superusers bypass collection rules.
- **Still to finish:** Achin's account and real-device trial; backup/restore cron and drill
  (Deployment). The pipeline and custom `/admin` are built; Phase 1 protection awaits deployment.

### Reasoning

**What changed since v1 (Supabase):** the owner's review (2026-09-01→03) made learning a
first-class constraint (self-hosting teaches the Linux/TLS/auth/backup skills a managed platform
hides); idle VPS capacity already exists (zero marginal cost); media ≠ business data (opposite
serving needs — the private/public split and Netlify's CDN do the media work); and v1 had
omitted Supabase's 7-day free-tier auto-pause, which would have taken the data down in a quiet
week.

|                         | Sveltia (git-based)                          | Supabase (managed BaaS)                  | PocketBase self-hosted (chosen)    |
| ----------------------- | -------------------------------------------- | ---------------------------------------- | ---------------------------------- |
| Core idea               | repo IS the database; saves are commits      | rent Postgres+storage+auth               | one Go binary you run; SQLite      |
| Business data later     | ❌ impossible (webhooks can't write commits) | ✅                                       | ✅                                 |
| Edit→live               | 2–4 min rebuild                              | instant                                  | instant                            |
| Cost                    | £0                                           | £0 with pause + egress caps, then $25/mo | £0 marginal                        |
| Learning value          | low                                          | medium                                   | high — the point                   |
| Uptime owner            | Netlify                                      | vendor                                   | the site owner — accepted trade    |
| Exit path               | files already in repo                        | `pg_dump`                                | copy one SQLite file + uploads dir |
| Day-1 admin UI          | ✅                                           | ❌ must build                            | ✅ built-in                        |
| Credential blast radius | GitHub token = **code write**                | data only                                | data only                          |

**Known risks, accepted:** you are the uptime (mitigated by the Netlify frontend staying up +
content snapshot + images built into the site); PocketBase is pre-1.0 (pin, back up before upgrades, read
changelogs); SQLite single-writer ceiling (irrelevant at one-artist scale; outgrow-path is
Postgres); server compromise (hardening checklist is part of deployment).

**Market note** (2026-09-02): no vendor sells the whole protection stack for a self-owned site —
Cara / Kin.art bundle it only on their own platforms. Composed here from parts.

## [Platform] Deployment — where things run

**Status (2026-11-29):** the plan of 2026-11-17 stands. Phase 1 (protect) is in progress:
`deploy/cloud-init.yaml` v2 is done and tested on Ubuntu 24.04 and 26.04. The production server
runs in the owner's second AWS account (Tokyo), launched 2026-11-29 from v2 with `aws ec2
run-instances`: `check-server.sh` 23/24 (IPv6 later), `check-aws.sh` all pass. Two earlier test
servers (Amazon Linux in Sydney; Ubuntu without user data in Tokyo) are to be terminated. Nothing
is public yet (no `api` DNS record).

### Decisions

- **Frontend:** Netlify, `adapter-netlify` (`edge:false`, `split:false`), deploys from branch
  `master` (verified 2026-10-22). Env var `PUBLIC_PB_URL` points the site at the backend. The
  function region stays US-East (choosing one is a Pro-plan feature); only `/admin` and `/q/*`
  use the function, because the six public routes are prerendered.
- **Images (fix A, 2026-11-17):** every Netlify build runs the CMS export, then builds the pages
  and images from it, so visitors never touch the server; it serves only Achin's editing and
  the build. This replaces the Cloudflare image cache of the September plan.
  **Built locally 2026-11-30:** export stages a complete snapshot before same-filesystem
  renames, restoring the previous directory if publication fails. Empty results, non-images
  and images under 4 KB are refused. A failed export warns and uses a complete existing
  snapshot unless `REQUIRE_CMS_BUILD=1`, which stops the export/build chain. Build loaders
  never query the CMS; a standalone `npm run build` does not enforce export freshness.
- **Backend host (2026-11-29):** AWS EC2 is production; Vultr is the owner's security lab.
  Production runs on the owner's second AWS account in Tokyo `ap-northeast-1`, on credits that
  end around **2027-03-16** (108 days on 2026-11-28). Before then, move the CMS (launch from v2,
  restore the latest R2 backup, switch the `api` record) or upgrade that account. The first
  account is fixed to Sydney. **`t4g.small`** (arm64, 2 GB; free trial to 2026-12-31),
  **Ubuntu 26.04 LTS**, 20 GiB gp3 encrypted, termination protection, IMDSv2 only with **hop limit
  2** (the image's default; with 1, cloud-init can't reach the metadata service and boots without
  user data, found 2026-11-29), CPU credits `standard`, no IAM role, Elastic IP, IPv6 later. PocketBase **0.40.6
  pinned** as a systemd service on 127.0.0.1:8090 behind **Caddy from its official apt repo**
  on `api.achin.uk`. No Docker.
- **Provisioning is code:** `deploy/cloud-init.yaml` v2 (2026-11-25) builds the whole box: user
  `achin` (key only, sudo), sshd hardening in `00-hardening.conf`, 2 GB swap, ufw + fail2ban +
  unattended-upgrades (Caddy included), PocketBase (sha256 pinned, arm64 or amd64), Caddy.
  `runcmd` runs one script, `/usr/local/sbin/achin-provision.sh`, which stops at the first
  failed step (cloud-init then reports an error) and logs to `/var/log/achin-provision.log`.
  Test it before a launch in a throwaway machine: `orb create --isolated -c <user-data>
  ubuntu:resolute <name>`, then `cloud-init status --wait --long` inside (24.04 on 2026-11-25 and
  26.04 on 2026-11-29: everything passed except swap, which containers can't start). A broken box is replaced, never hand-fixed.
  Check a live server with `ssh <host> 'bash -s' < deploy/check-server.sh` (read-only, PASS/FAIL
  against this plan; a box launched from v2 passes everything except IPv6 until it's added). Its AWS
  settings: `deploy/check-aws.sh` (needs `aws login`; read-only).
- **Superuser never reachable from the internet:** Caddy answers 404 for the dashboard and every
  superuser-only route (by name and by the fixed ID `pbc_3142635823`), plus collection
  management, settings, backups, logs, crons and batch. Tested with case and %-encoding tricks.
  A second matcher (2026-12-02, repo file only until cutover) blocks `/api/collections/<c>`,
  `…/truncate` and `…/impersonate/<id>` for every collection; records, users' auth, files and
  realtime stay open.
  PocketBase alone accepts `_SUPERUSERS`. The Phase 1 hook (locally verified 2026-11-30,
  not deployed) refuses superuser password/OTP/OAuth2/refresh requests carrying
  `X-Forwarded-For`; direct tunnel requests keep working. Since 2026-12-02 a global hook also
  refuses **any** request made with a superuser token that carries `X-Forwarded-For` (403), so a
  tunnel-issued token can't be reused through Caddy. Artist, editor and anonymous requests are
  unaffected. The dashboard is used through
  `ssh -N -L 18090:127.0.0.1:8090`.
- **Firewall:** AWS security group: 22 from the owner's IP only; 80/443 open (IPv4 and IPv6).
  ufw default-deny as defence in depth.
- **DNS:** Gandi registrar, Netlify DNS. `api` gets an A record (Elastic IP) and an AAAA record.
  No Cloudflare (dropped 2026-11-17).
- **Backups:** PocketBase's daily backup → **Cloudflare R2** (off-AWS on purpose: an in-AWS
  bucket dies with the account), keep 14, one restore drill before Achin starts.
- **Deploys:** Netlify builds from GitHub `master` once linked (phase 2); CLI deploys from the
  Mac stop then. Deploy previews and branch deploys off.
- **Monitoring:** a free external ping on `/api/health` at launch; self-hosted Uptime Kuma later.
- **Secrets:** never in the repo or the user data. The build hook URL lives in
  `/etc/pocketbase/env` (root-only), the R2 keys in PocketBase's settings, site values in
  Netlify env.

### Open / to-do

**Phase 1 — Protect (agents; nothing goes public before it's done):**

Items 2–5 below are verified on `phase1-protect` with PocketBase 0.40.3 and 0.40.6 (2026-12-02); not
merged or deployed. Live Caddy/Netlify verification remains owed. Caddy wasn't installed locally,
so the new matcher is checked only as a regex table.

1. ✅ cloud-init v2 (2026-11-25).
2. ✅ Migration (2026-11-30): `original` hidden and blocked for visitors; a server-only processed-file field,
   filled for every work; AVIF and HEIC out of `image`; users can't change their own `role`;
   rate limits on; trusted proxy header `X-Forwarded-For`; batch stays disabled.
   Verified on a disposable copy: 150/150 backfilled, anonymous original 404, counts unchanged, down/up passed.
   **Why it matters (verified 2026-11-30 on the server, before Phase 1):** an anonymous visitor
   downloads an original (HTTP 200, no token), because `protected` only makes PocketBase check the
   view rule and the old rule lets every visitor pass; the API also lists the filename. Must land
   on the server before the `api` DNS record.
3. ✅ Hooks (2026-11-30): the pipeline checks the new field, not the filename; a failed resize moves the raw
   file into `original`; superuser logins that came through Caddy are refused.
   Verified with synthetic GPS JPEG, `_web` replacement, corrupt JPEG, title-only edit and forwarded password/refresh requests.
   2026-12-02: a failed resize now shows 「圖片處理失敗…」 in /admin and keeps the draft for a retry;
   the failure log includes the error text; superuser tokens are refused on every forwarded request
   (list, collection edit, truncate, impersonate, file token, settings, realtime: all 403, DB unchanged).
4. ✅ `/admin` (2026-11-30): AVIF out of the picker/message; Chinese 429/503 messages shown at login.
   Verified: check/lint, real PocketBase 429 visible in browser; 503 rendering tested with an injected response.
5. ✅ Fix A (2026-11-30): `netlify.toml` exports, then builds only from the snapshot.
   Verified: 149 works, zero CMS links/requests during build, real refresh, offline strict/fallback and export rollback tests.
6. PocketBase 0.40.6 on the Mac; re-run the backend checks.
7. Runbook v2: `deploy/README.md` still describes the September plan. Remove the pasted command
   from the local `.env`.

**Phase 2 — Launch the CMS (owner + agent):** ✅ server launched from v2 in Tokyo with an Elastic IP
(2026-11-29); `api` DNS (A record; AAAA once IPv6 is added); copy the CMS data with every local PocketBase
stopped; through the tunnel, a new superuser and Achin's account, then delete the dev superuser
and the test editor; R2 backups and a restore drill; Netlify linked to GitHub, build hook on the
server; first CMS build, then `REQUIRE_CMS_BUILD=1`. Done when Achin's first edit on his iPhone
is live in about 5 minutes.

- **Data (2026-11-29):** copied privately (1,464 files, 149 works, 21 page texts). The owner's
  `/admin` test on the server logged in fine and deleted 未命名 013; the Mac still has it. Copy the
  data again with the Phase 1 code unless the owner meant that delete.
- **Accounts (how):** in the dashboard through the tunnel, never on a command line (shell history).
  Passwords come from a password manager. Create the owner's superuser (`_superusers`, under
  System), log in as it, delete the dev superuser. Create Achin's `users` account (role `artist`),
  check his `/admin` login, then delete the test editor. He gets his password in person.

**Outside check (2026-11-30, from a network not on the SSH allowlist):** the security group holds:
of the top 1000 TCP ports plus 2019/8090/8091, only 80 and 443 answer; SSH times out; `api` has no
DNS record or certificate yet, so no PocketBase route is reachable. To-do from it: (a) owner, Netlify
DNS, 5 min: `TXT @ "v=spf1 -all"` and `TXT _dmarc "v=DMARC1; p=reject"` (the domain sends no mail,
so nobody may send as it), optional `CAA 0 issue "letsencrypt.org"`; (b) responses from the Netlify
function (`/admin`, every 404) miss the netlify.toml headers: set `X-Frame-Options: DENY`, nosniff
and `X-Robots-Tag: noindex` for `/admin` in a server hook — built locally 2026-11-30;
preview tests pass, live verification remains owed; (c) once `api` is live, re-test the Caddy
404 rules from outside.

**Later, from `next-ui` (2026-11-28):** i18n (English at `/en/…`) merges after the CMS launch and
adds `/  /en  302!  Language=en` to `_redirects`. Test it on a real Netlify deploy before the merge:
zh-TW-first browsers stay on `/`, en-first go to `/en`, the `nf_lang` cookie overrides both. Before
Phase 2 turns on Git-only deploys, check that a CLI draft deploy still works, or plan another test.

**Vultr:** the existing box is a client's staging. Never share it.

**Site, before launch (found 2026-09-07):**
- **Prerender — BUILT 2026-09-14.** `src/routes/+layout.ts` sets `prerender = true`; the six
  public routes are static HTML at build time, `/admin` stays client-only (its own layout opts
  out). **Export/build fallback (2026-11-30):** Netlify exports first; loaders always build
  from `src/lib/content/`. A failed export warns and preserves the existing snapshot (export
  date printed); an incomplete fallback or empty works collection fails.
  **`REQUIRE_CMS_BUILD=1`** makes export failure fatal — set it in Netlify once `api.achin.uk`
  is public. It applies to the export/build chain, not a standalone `npm run build`.
  **Rebuild trigger — BUILT 2026-09-14, live-tested:** `pb_hooks/rebuild.pb.js` records a last-change
  time on any `works`/`content_blocks` write (cron records built-at; separate files, no race); a cron every minute POSTs to
  `$NETLIFY_BUILD_HOOK` once the content has been quiet for `REBUILD_QUIET_SECONDS` (default
  120), keeps the flag on failure and retries, never drops an edit that lands mid-request.
  Edit → live ≈ quiet period + build (about 3–5 min). Server-side setup owed by the VPS session:
  set `NETLIFY_BUILD_HOOK` (secret, from Netlify › Build hooks) and optionally
  `REBUILD_QUIET_SECONDS` in PocketBase's environment; `PUBLIC_PB_URL` on Netlify = the public
  API URL; make sure the Netlify build machine can reach it. Images: built into the site by
  fix A (Decisions above).
- **`netlify.toml` — DONE 2026-09-14** (VPS session): master's file taken, nothing else from
  `master`; CSP part 1 only (no `connect-src`). **Function headers built locally 2026-11-30:**
  `src/hooks.server.ts` composes `securityHeaders`, matching the six static headers (no HSTS);
  `/admin` and descendants also receive noindex. Immutable responses are cloned and route
  headers preserved; dead `/admin` TOML blocks removed. Live verification remains owed.
  HTML `max-age=0, must-revalidate`, `/_app/immutable/*`
  immutable; `NODE_VERSION` 22 (20 is EOL). **Found by the build:** adapter-netlify rejects
  `[[redirects]]` in `netlify.toml` — master's file would have failed every deploy; the rules
  live in `_redirects` at the repo root. `REQUIRE_CMS_BUILD=1` goes in the Netlify UI once the
  API is public, never in the file (replaces `ALLOW_FALLBACK_BUILD`, 2026-09-15).
- **Homepage has no `<title>`** (only route without `<svelte:head>`); no `<meta description>`
  or OG/Twitter tags anywhere — a shared link shows a blank card on LINE/Instagram/WhatsApp.
- **Favicon — DONE 2026-11-11:** Achin's open hand with an eye in the palm (his most repeated figure),
  oxblood on white, drawn as shapes (no font). `static/favicon.svg` (source) → `favicon.png` 32 px,
  `favicon.ico` 16+32, `apple-touch-icon.png` 180 px (square, iOS rounds it). Regenerate with
  `rsvg-convert` + `magick` after editing the SVG. May give way to his own signature later.
- **Performance (Lighthouse 12, mobile, 2026-09-11, before prerender: perf 66, LCP 7 s on `/`,
  15 s on `/gallery`; causes re-verified in code 2026-10-23):** (1) the grid asks `?thumb=1600x0`
  for every screen — add `srcset`/sizes; (2) the first grid image is `loading="lazy"` and is the
  LCP element — make it eager + `fetchpriority="high"`; (3) Google Fonts stylesheet blocks render
  (~1 s; 3 families, 13 styles) — trim or self-host; (4) no `width`/`height` on images → CLS
  0.17 — store dimensions at upload; (5) JPEG only — WebP copy in `pb_hooks`. Re-run after
  prerender for current numbers: `npm run build && npx vite preview --port 4173`, then
  `CHROME_PATH=<any Chromium> npx lighthouse@12 http://localhost:4173/gallery`.
- **A11y:** every `.work` has `aria-label="View {title}"` that doesn't contain its visible text
  (the `01 / 70` counter) — Lighthouse `label-content-name-mismatch`. (The 1.18 contrast bug of
  `.section-title em` on the dark band went away with the band, `9a85e10`.)
- **Function headers still need live verification:** preview tests pass locally (2026-11-30)
  for `/admin`, a 404 and a real QR redirect; public HTML is unchanged except generated build IDs.
  The `next-ui` merge must compose its language handle as `sequence(lang, securityHeaders)`.

## [Later] Business features — donations, sales, currency

**Status:** PARKED 2026-09-06, not started. Out of CMS scope by the owner's decision. Do not
design or build until the CMS data layer exists.

### Decisions (carried forward)

- **Never handle card data.** Processor only (PayPal / Stripe Checkout). The database stores
  order rows + the processor's transaction ID, updated by webhook. Multi-currency comes from the
  processor.
- Input already on disk: donation spec `../SUPPORT-README.md` + mockups
  `../support-mockup-*.html`; `DonationCard.svelte` is the waiting stub.
- Depends on the `orders` collection defined under CMS design.

### Open / to-do (answer before designing)

1. Merchant of record: the owner (UK) or the artist (Taiwan)? Tax/legal before code.
2. Processor: Stripe is limited in Taiwan; PayPal works. Follows from (1).
3. Terms of sale, privacy policy, GDPR for UK/EU buyers.
4. Transactional email provider (shared with CMS password resets).
