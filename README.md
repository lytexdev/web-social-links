# web-social-links

A self-hosted link-in-bio page with an admin CMS, cookieless server-side analytics and a hardened login, shipped as one Node container with SQLite.

| Datasheet preset                                                                                   | Paper preset                                                                                     | Editor                                                                                 |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| ![Public page in the dark datasheet preset on a phone](.github/screenshots/public-dark-mobile.png) | ![Public page in the light paper preset on a phone](.github/screenshots/public-light-mobile.png) | ![Admin editor with block list and live preview](.github/screenshots/admin-editor.png) |

The public page is plain server-rendered HTML and CSS: no framework JavaScript, no cookies, no requests to other origins. Public pages may be indexed by search engines unless Settings turns this off; the admin, the preview, redirects, media and error pages always send `noindex`. Content is edited as a draft in the admin and published as numbered revisions.

## Quick start

Requires Docker with Compose and OpenSSL on the host.

```sh
cp .env.example .env
./scripts/generate-secrets.sh
./scripts/init-data.sh
docker compose up -d
```

Set `PUBLIC_ORIGIN`, `SECURITY_CONTACT` and your own `INITIAL_ADMIN_PASSWORD` in `.env` first. The app listens on `127.0.0.1:3000` and refuses to start if a required value is missing or a key is weak; the log line names the variable.

Open `/admin`, log in with `admin` and the initial password (`admin123` if you left it empty) and follow the first login wizard: it forces a new password and offers a username and TOTP. Until the password is changed the log warns on every start. `pnpm seed:demo` (or `docker compose exec app node scripts/seed-demo.mjs`) fills the draft with example content. Publishing is refused until the Impressum and the privacy policy contain real text instead of the template placeholders.

## Configuration

| Variable                  | Default                 | Purpose                                                                        |
| ------------------------- | ----------------------- | ------------------------------------------------------------------------------ |
| `PUBLIC_ORIGIN`           | required                | Canonical origin, for example `https://links.example.com`                      |
| `ALIAS_ORIGINS`           | empty                   | Further origins that redirect with 301 to `PUBLIC_ORIGIN`, comma separated     |
| `ADMIN_ALLOWED_HOSTS`     | host of `PUBLIC_ORIGIN` | Hosts that serve the admin                                                     |
| `ADMIN_IP_ALLOWLIST`      | empty, any address      | CIDR ranges allowed to reach the admin                                         |
| `APP_ENCRYPTION_KEY`      | required                | 32 random bytes, base64. Encrypts TOTP secrets                                 |
| `ANALYTICS_HMAC_KEY`      | required                | At least 32 random bytes, base64                                               |
| `INITIAL_ADMIN_USERNAME`  | `admin`                 | Owner account created on first start                                           |
| `INITIAL_ADMIN_PASSWORD`  | `admin123`              | Must be changed at first login. Set your own value before the app is reachable |
| `TOTP_ISSUER`             | host of `PUBLIC_ORIGIN` | Name shown in authenticator apps                                               |
| `SESSION_IDLE_MINUTES`    | `60`                    | Admin session idle timeout                                                     |
| `SESSION_MAX_HOURS`       | `24`                    | Admin session absolute lifetime                                                |
| `UPLOAD_MAX_MB`           | `10`                    | Upload limit per file                                                          |
| `ANALYTICS_FLUSH_SECONDS` | `5`                     | How often buffered analytics events are written                                |
| `LOG_LEVEL`               | `info`                  | `debug`, `info`, `warn` or `error`                                             |
| `TZ`                      | `Europe/Berlin`         | Time zone for days in statistics and schedules                                 |
| `BAN_SCOPE`               | `admin`                 | `admin` blocks banned addresses from the admin only, `all` from everything     |
| `SECURITY_CONTACT`        | required                | `mailto:` or `https:` address for `security.txt`                               |

`generate-secrets.sh` fills empty keys and never overwrites existing values.

## Reverse proxy

### Nginx Proxy Manager and Cloudflare

The app is published on `127.0.0.1:3000`. If Nginx Proxy Manager runs in Docker, add its network to the service in `compose.yaml` and drop the port mapping.

Create one proxy host for the canonical domain and every alias domain, forwarding to `app` port `3000` (or `127.0.0.1:3000` when NPM runs on the host). The app performs the alias redirect itself.

The app takes the visitor address from the `X-Real-IP` header, which Nginx Proxy Manager, nginx and Traefik set, and falls back to the TCP peer. Only the reverse proxy may reach the container, which the default port binding to `127.0.0.1` and the proxy network ensure. How the proxy determines the real address behind Cloudflare is configured in the proxy.

In Cloudflare, keep the DNS records proxied, use SSL mode Full (strict) and do not add a cache rule for HTML.

## Own pages

Admin, Pages holds the legal pages and any number of own pages under `/p/{slug}`, written in Markdown. Insert element places a block that already exists on the start page, such as a link, a tile or a discount code, as its own line `[[block:ID]]` between the paragraphs. The public page then renders that block exactly as the start page does, including the affiliate label and the `/go` address, so a click on a partner page is counted like any other click. A page that embeds a block which no longer exists refuses to publish and names the page. This is how a partner page is built: own text around the links and codes that already exist, with nothing entered twice.

## References page

Admin, References turns a public GitHub repository of Markdown source lists into an interactive page, by default at `/quellen` with `/quellenangaben` and `/sources` redirecting there. The repository stays the place where entries are written and reviewed, by hand or by AI agents; the app only reads it.

The app downloads the branch as a ZIP archive from `codeload.github.com` once a day and on request, and replaces its copy of the entries. New and changed entries appear without publishing. Title, introduction, addresses and visibility are settings like any other and go live with the next publish.

Expected layout:

```
videos/2026/Some-Video.md
shorts/2026/Some-Short.md
```

Each file starts with front matter (`title`, `published` as `YYYY-MM-DD`, `topics` as a list, `youtube_id` or `tiktok_url` and `instagram_url`). The page reads a table whose header contains the claim, evidence, sources and limitations columns, a numbered source list under a heading such as `Quellen` (with optional `###` groups), a changelog under a heading such as `Korrekturen und Updates` or `Changelogs`, and closing `>` notes. Any other section is shown as Markdown. The admin lists every entry with notes on missing video links, empty tables and claims that cite a number missing from the source list.

The overview searches titles, topics and claims, filters by type and topic and works without JavaScript; a small same origin script filters while typing. Entries show the evidence level of each claim as text with a coloured marker, link every source number to its source and set no cookies. Visits to the references pages are not counted as page views.

## Blood value guide

`/guides/blutwerte` is a reference on lab values. Its content lives in the repository under `content/guides/blutwerte`: one YAML file per marker in `markers/`, chapters in `chapters/`, sources per batch in `sources/`, plus `index.yaml` (every slug, its kind and category, in navigation order), `categories.yaml`, `patterns.yaml`, `panels.yaml` and `checklist.yaml`. The glossary is shared by all guides: it lives in `content/guides/glossar.yaml` and renders at `/guides/glossar`, and the old address `/guides/blutwerte/glossar` redirects there. `scripts/build-blood-guide.ts` validates everything against the Zod schemas in `shared/schemas/blood-guide.ts`, checks cross references (sources, cluster links, range units, grades of optimal ranges), writes `server/assets/guides/blutwerte.json` and the client search index, and lists every open verification note in `content/_verify.md`. It runs before `dev` and `build`; `--partial` accepts a plan with missing files while content is being written.

Unit conversions and the calculators are plain functions in `shared/calc/blood-*.js`, shared by the server and the browser and covered by unit tests. Every page renders on the server and works without JavaScript; `public/js/blood-guide.js` adds live search suggestions, the gauge, live calculators, bookmarks and the checklist. Lab values typed into the gauge or a calculator are kept in the URL fragment, so they never reach the server while JavaScript runs. Without JavaScript the server computes the result from the query, keeps nothing, and answers with `Cache-Control: no-store` and `noindex`. Admin, Tools & Calculators turns the guide on and off and sets its title and introduction.

Every marker and chapter opens with a short summary in plain language (`tldr`, two to four sentences, required by the strict build). A switch between a simple and a detailed view hides physiology, mechanisms, interferences, PED and TRT context and the evidence section in the simple view; it works without JavaScript, the choice is remembered in the browser, a link into a hidden section opens the detailed view and printing shows everything. The cluster network zooms with buttons, pinch or ctrl and wheel, can be dragged once zoomed, goes full screen and shows the summary of a marker on hover, focus or tap. Chapter sections can name an image slot (`venoes`, `fingerprick`, `tasso`, `trockenblut`); Admin, Tools & Calculators picks a medium from the library for each slot.

The same build draws one 1200 by 630 preview image per guide page (overview, tools, calculators, markers and chapters) into `public/og/blutwerte` and links it as `og:image`; other pages keep the preview image from the settings. The text is set in Montserrat from the local `@fontsource/montserrat` package, so neither the build nor the running server loads a font from outside and the container needs no system fonts. File names carry a hash of the card text, the fonts and the renderer, so unchanged cards are not drawn again and messengers can cache each image for a year.

## Tools and calculators

Admin, Tools & Calculators serves three calculators below `/guides` under a configurable address, by default `/guides/rechner` with `/guides/rechner/kalorien`, `/guides/rechner/peptide` and `/guides/rechner/wirkstoff-abbau`. The old address without `/guides` redirects there with a 301 and keeps the query. `/guides` lists every visible guide, with a title and introduction set on the same admin page. Each one has its own title, introduction, visibility and a markdown section below the form that may hold links and images, all of which go live with the next publish. The address of an uploaded image is copied in Media; `[![Alt text](address "Caption")](target)` renders a linked image with a caption below it, and an image used this way counts as a usage, so the media library refuses to delete it. The decay calculator covers 57 substances with their preparations and routes of administration; where onset, peak and duration are documented it also draws a modelled curve for the course of the effect. Cannabis is entered as grams of flower and a content in percent, alcohol as a drink and its strength, and alcohol is cleared by a fixed amount per hour following Widmark instead of by a half-life.

The calorie calculator derives the basal rate from Mifflin-St Jeor, or from Katch-McArdle over the fat free mass as soon as a body fat value is entered, adds daily activity through the PAL factor and sport through the MET value, and shows the total, target values and the calculation.

A switch beside the title of the peptide calculator chooses between a syringe and a nasal spray. It turns the peptide in the vial, the solvent and the amount to draw into units on a U-100 or U-40 syringe, or into actuations of a nasal pump, draws the syringe, says how far a vial goes, warns when the amount falls outside the readable range of the scale, and lists other solvent amounts.

The decay calculator estimates how much of a dose is still in the body after a given time, from the typical half-life of 48 everyday, prescription and research substances grouped by category. The substance field searches by name and category, and a substance can carry preparations, such as the three methylphenidate release forms or an extract with a stated share of active content, and the routes of administration that apply to it. Moving across the curve, tapping it or using the arrow keys reads off any point in time. Where a half-life range is published, the points in time are given as a span as well, so the result reads as an estimate rather than an exact number. Beside the calculation it lists what the literature reports for the selected substance: half-life with its range, the main metabolites and the detection ranges in blood and urine, the latter two as their own marked pair. Those ranges are reference data and are not derived from the entered dose; the page states that they depend on dose, duration of use, test method and cut-off and cannot be converted to one person. Substances whose kinetics a single half-life does not describe, such as THC, carry the reference data without a calculation.

The input is split into numbered steps, and each page carries one row with a button that copies its address, a reset that returns to the empty form, and an opt-in box that keeps the entered values in the browser for the next visit. The box is off by default, the data never leaves the device, and clearing the box or pressing reset deletes it, so no consent banner is needed.

All three compute on the server from the query string, so they work without JavaScript and every result has an address that can be shared. A same origin module recomputes while typing and keeps the address in step. The arithmetic lives once in `shared/calc`, which the server imports and the browser loads, so the two sides cannot drift apart.

## What it collects

Public pages set no cookies and do not touch storage on the device. Counting happens on the server:

| Data                                                                                                                                                                                                                                   | Where                          | Kept                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Page view or link click: time, link, source (short link, `s`, `utm_source`, in-app browser or referrer host), referrer host only, UTM values, device type, browser and OS family, country from `CF-IPCountry` when Cloudflare sends it | `events` table                 | Raw rows for the configured retention (30 days by default, 1 to 365), daily totals afterwards                                 |
| Link preview fetches by messengers                                                                                                                                                                                                     | counted separately as previews | as above                                                                                                                      |
| Optional visitor estimate: `HMAC-SHA256(daily salt, IP + user agent + host)`, shortened                                                                                                                                                | `events.visitor_hash`          | The salt is deleted at day end, so hashes cannot be linked across days or reversed. Not computed for `Sec-GPC: 1` or `DNT: 1` |
| Security events: failed logins, trap paths, bans with IP address                                                                                                                                                                       | `security_events` table        | 30 days                                                                                                                       |
| Admin session: IP and browser family                                                                                                                                                                                                   | `sessions` table               | until logout or expiry                                                                                                        |

Bots, `HEAD` requests, prefetches, error responses, signed in admins and the preview are never counted. IP addresses never reach the analytics tables. The reverse proxy writes its own access log; its retention is up to you. The privacy policy generator under Pages, Datenschutz writes a German template that matches the active configuration. Legal basis for analytics and security logging is legitimate interest (Art. 6(1)(f) GDPR); with no device access, section 25 TDDDG does not apply.

## Appearance

Design can put a switch for the light and dark theme at the top right of every public page. The published stylesheet then carries both palettes, so the switch only sets an attribute and fetches nothing. A visitor's choice is stored in their browser on the click and only then.

Every subpage shows the avatar and display name from the profile as a small link to the start page at the top, and every footer repeats it. The start page carries schema.org data (`WebSite` and `ProfilePage` with the social profiles as `sameAs`).

Media marked as made or substantially edited with AI in the media library show a small AI badge wherever they appear, including images in markdown, with a label for screen readers (transparency under Art. 50 of the EU AI Act). The 28 pixel brand logo hides the badge because it would not be legible there.

Settings can place up to six buttons at the top of the start page, each with an icon, a label and a target. A target is either a path on this site, such as the references page or a calculator, or a full address, which then opens in a new tab.

## Discount codes

A discount code block shows the code in large type and, where the browser allows it, a copy button. An optional image or icon sits above the code and carries the partner link, so the picture itself is clickable. If the block has a target address, every link in it writes the code to the clipboard before the page opens, so the code is ready to paste in the shop. Without JavaScript the links still work and the code stays selectable.

## Security

See [SECURITY.md](SECURITY.md) for the threat model, the measures and the known limits. In short: Argon2id with rate limits and lockouts, optional TOTP, `__Host-` session cookies with CSRF tokens, a hash based CSP without `unsafe-inline`, magic byte checks and full re-encoding of uploads, no open redirects, and a supply chain policy in pnpm.

## Backup and restore

```sh
docker compose exec app node scripts/backup.mjs
```

writes `data/backups/backup-<time>/` with a consistent copy of the database (SQLite online backup) and the media files. Ship that directory off the host, for example with restic:

```sh
restic -r sftp:backup@example.com:/srv/restic backup ./data/backups --tag web-social-links
restic -r sftp:backup@example.com:/srv/restic forget --keep-daily 7 --keep-weekly 8 --prune
```

To restore, stop the app, restore the directory and run:

```sh
docker compose stop app
docker compose run --rm app node scripts/restore.mjs /data/backups/backup-<time>
docker compose start app
```

`restore.mjs` checks the database integrity before replacing anything. Test a restore after setting up backups and after every major upgrade: restore into a scratch directory with `DATA_DIR` pointing to it, start a second container on another port and compare the page.

## Updating

```sh
git pull
docker compose build --pull
docker compose up -d
```

Migrations run on start. Read [CHANGELOG.md](CHANGELOG.md) first and take a backup before major versions.

## Lost access

`docker compose exec app node scripts/reset-admin.mjs` turns off 2FA, ends all sessions and prints a one-time password.

## Accessibility

The public page and every admin view are tested with axe for WCAG 2.2 AA (`pnpm test:e2e`). Lighthouse on mobile must report at least 95 for performance and 100 for accessibility and best practices. Reordering works with the keyboard (space, arrows, space, escape) and through menus; charts have a table view. The manual checklist is in [CONTRIBUTING.md](CONTRIBUTING.md).

## Development

Node 26.13.0 (see `.node-version`) and pnpm 11.

```sh
pnpm install
pnpm dev
```

| Command                 | Purpose                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| `pnpm lint`             | ESLint, Prettier and the text rules                                                                          |
| `pnpm typecheck`        | vue-tsc over app, server, shared and tests                                                                   |
| `pnpm test`             | Unit tests                                                                                                   |
| `pnpm build`            | Icon index and production build                                                                              |
| `pnpm test:integration` | Starts the built server per file and tests the HTTP API                                                      |
| `pnpm test:e2e`         | Playwright with axe and Lighthouse against the built server; set `CHROMIUM_PATH` to use an installed browser |
| `pnpm notices`          | Regenerates the license list of the bundled packages                                                         |

Conventions are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
