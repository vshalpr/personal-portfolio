# Portfolio rebuild

This branch starts the TanStack Start rebuild using Vite and pnpm. See the [master plan](https://chatgpt.com/space/page_7218707259e0819190f1875c76c5f886) for phase scope and deferred decisions.

## Run locally

Use Node.js 22.19 or later and the pnpm version declared in `package.json`.

The `@vshalpr/*` dependencies are private. Before installing, authenticate to GitHub Packages with a classic personal access token that has `read:packages` and access to the ReLicore packages. Store it in your user-level npm configuration. [GitHub Packages authentication guide](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry#authenticating-to-github-packages)

Confirm `npm whoami --registry=https://npm.pkg.github.com` returns your GitHub username, then run the install:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. To verify the scaffold, run `pnpm build` and `pnpm typecheck`. See [AGENTS.md](AGENTS.md) for the TanStack Intent setup.

## Handoff

- **Phase 3, Workers runtime.** Local preview passed for TanStack SSR and the pinned `@vshalpr/core@0.0.1` handling a same-origin request. Manual review passed. The check uses a synthetic Core module; database, auth, and feature endpoints are verified in their own phases.
- **Phase 4, database.** PostgreSQL 18 in Docker and all nine migrations verified locally. Two concurrent reruns left the six journals unchanged. Local manual review passed. The disposable Neon branch and Worker/Hyperdrive check require access to the hosted services.
- **Phase 5, owner authentication.** The terminal command provisions the owner with public registration disabled. Local authentication and the follow-up rate-limit and owner-provisioning checks passed. Manual review passed.
- **Phase 6, dashboard shell.** The shell and sign-in screen use shadcn/ui with the Base UI Nova preset and Tailwind CSS. The `sidebar-08` layout includes a persistent theme toggle, minimal overview, and sign-out confirmation. Manual checks and the delegated review passed.
- **Phase 7, contact form submissions.** ReLicore stores required Name, Email, and Message fields. The owner inbox supports search, status filtering, sorting, and refresh. It uses a paginated TanStack Table on desktop and auto-loading cards on smaller screens. Local PostgreSQL, HTTP, and responsive inbox checks passed with a simulated Turnstile Siteverify response. Live widget verification and manual review are pending.
- **Phase 8, contact email notifications.** Valid submissions can notify the owner through Resend. The production build passed a local PostgreSQL smoke check with simulated Turnstile and Resend responses, including delivery failure and retry. Live inbox delivery and manual review are pending.
- **Phase 9, Home content publishing.** ReLicore Static Pages manages Home drafts and publishing across About, Projects, Skills, and Contact at `/admin/home`, and serves published sections from `/api/static-pages/public/home`. Automated validation, draft/publish isolation, type check, production build, local PostgreSQL, and built HTTP route checks passed. Manual review is pending.
- **Phase 10, page metadata.** The owner can edit Home’s meta title and description in the **Metadata** tab under **Home page** and see the saved values resolved by ReLicore SEO. Dashboard manual checks passed. Verify rendered tags when the public Home is ready.
- **Phase 11, sitemap.** `/sitemap.xml` uses the server-side `CANONICAL_ORIGIN` and includes Home after publication. Manual review passed.
- **Phase 12, robots rules.** `/robots.txt` disallows crawling on preview origins. On the exact HTTPS `CANONICAL_ORIGIN` it allows public paths, disallows `/admin` and `/api`, and advertises the canonical sitemap. Manual review passed. Routing now matches case-sensitively to align with crawler rules. The sitemap excludes canonical overrides that differ from the registered published URL.
- **Phase 13, Home layout and About.** The public Home follows the Nuxt portfolio's layout and uses its brand marquee, GSAP smooth scrolling, interactive Three.js logo, and gameplay clip. It renders the published About content and SEO title and description. Manual review passed.
- **Phase 14, Projects.** Published projects use consistent 16:9 artwork with titles and technologies. The cards stack vertically below 768px. On wider screens, vertical scrolling advances the horizontal gallery, then continues into Skills. Reduced motion and short viewports use a native horizontal gallery on wider screens. A single project displays without pinning.
- **Phase 15, Skills section.** Renders published Skills groups on `/` using the Nuxt portfolio’s Expertise section and card styling (`mobile.svg`, `monitor.svg`, `cloud.svg`, `dns.svg`, `animation.svg`, `stadia.svg`, `palette.svg`), balanced responsive columns (2×2 for 2 or 4 groups, 3-column grid for 3/5/6+ groups), subtle skill chips, and an `#skills` header menu link. Added an optional **Icon** selector (`Auto (from title)` plus the seven icons) in **Home page → Skills** while preserving backward compatibility for existing saved groups. Automated schema, typecheck, production build, CSS bundle, and SSR HTML checks passed against local PostgreSQL. Manual browser review is pending.
- **Phase 16, Public contact form.** Renders the published Contact section and inline submission form on `/` using the Nuxt portfolio's centered Contact layout and dark two-column card styling, wired to `/api/contact` with client-side validation matching `src/contact-form.ts` (including Zod `z.email()`), honeypot field, Cloudflare Turnstile widget (`action: 'form-contact'`, compact sizing on narrow viewports, retry button on load error, `TURNSTILE_SITE_KEY` passed only when `BETTER_AUTH_URL`, `TURNSTILE_SITE_KEY`, and `TURNSTILE_SECRET_KEY` are configured), accessible status/error feedback and focus management, optional direct email/phone links and pill social buttons inside the **Connect Directly** card, a standalone site `<footer>`, and a `#contact` header nav link. Manual browser and live email verification are pending.
- **Next checkpoint.** Complete the public Home manual reviews before Phase 17 launch verification.

- **Phase 1, starter.** Implemented on `codex/tanstack-portfolio`. Clean offline install, production build, type check, HTTP smoke check, and Intent skill lookup passed. Manual review passed.
- **Phase 2, private package access.** Registry access, exact-version installs, and Node imports verified for 11 packages at `0.0.1`. Manual review passed. The dashboard will use custom TanStack screens and the published ReLicore APIs.

### Phase 1 manual review

1. Run `pnpm dev` and open the URL. Confirm the page shows **Portfolio** with no browser console errors on reload.
2. Run `pnpm exec intent load '@tanstack/start-client-core#start-core' --path` and confirm it resolves to an installed `SKILL.md`.
3. Review the branch changes together and confirm this handoff gives enough context to resume at private package access.

### Phase 2 registry results

- GitHub Packages lists `0.0.1` as the only visible version and the `latest` tag for `auth`, `blog`, `core`, `database`, `forms`, `media`, `permissions`, `seo`, `static-pages`, `ui`, and `users` under `@vshalpr`.
- A fresh scratch project installed all 11 exact versions, passed a frozen-lockfile install, and imported every public entry point on Node. The portfolio dependencies were kept out of this scratch verification.
- Authenticated metadata requests returned 404 for `@vshalpr/admin-client`, `@vshalpr/admin-react`, and `@vshalpr/admin-shadcn`. Their published versions could not be confirmed. The published `@vshalpr/ui@0.0.1` declares an embedded admin integration and its public config has no `mode` option. The agreed TanStack-owned dashboard needs a release that exposes the portable admin packages and the documented endpoints-only adapter.

### Phase 2 manual review

1. Run `npm whoami --registry=https://npm.pkg.github.com` and confirm it returns `vshalpr`.
2. Run `pnpm view @vshalpr/core dist-tags versions --json` and confirm `0.0.1` is the only listed version and is tagged `latest`.
3. In a fresh scratch directory with a copy of the scope-only `.npmrc`, install `@vshalpr/core@0.0.1` with pnpm and run `node --input-type=module -e "await import('@vshalpr/core')"`.
4. The portable admin packages and endpoints-only adapter were evaluated as an alternative. Custom TanStack screens use the published API packages.

### Phase 3 manual review

1. Follow [Run locally](#run-locally) to authenticate and install the dependencies.
2. Run `pnpm dev:workers --host 127.0.0.1 --port 4183 --strictPort`.
3. Open [the starter page](http://127.0.0.1:4183/) and confirm it shows **Portfolio**. Open [the Core smoke endpoint](http://127.0.0.1:4183/api/relicore-smoke) and refresh it twice. Confirm HTTP 200 and `{"ok":true,"service":"relicore-core"}` each time.
4. Stop the preview. Run `pnpm dev` and confirm the normal starter still renders and `/api/relicore-smoke` returns 404.


### Phase 4 manual review

1. Run `docker compose up -d --wait postgres`. The development database listens at `127.0.0.1:55432` and stores data in a named Docker volume.
2. Add the local URL from `.env.example` to `.env.local`, preserving any existing entries. Confirm it points to the local container before running `pnpm db:migrate` twice. Expect six module lines each time, with four packaged Auth migrations and one each for Permissions, Media, Static Pages, Forms, and SEO.
3. Run `docker compose exec -T postgres psql -X -U portfolio -d portfolio -c '\dt public.*' -c '\dt drizzle.*'`. Confirm the feature tables and six migration journals are present.

### Neon evaluation

Use a disposable Neon branch with a clean database and match the local PostgreSQL 18 major version where available. Run the same migration command twice using the branch's direct connection string in the `DATABASE_URL` process environment. Confirm the same six journals and nine entries. Use a separate runtime role with the permissions needed for a test read and write. Configure a preview Worker binding to connect to that branch through Hyperdrive using the direct origin connection. Check a read and write through the Worker, then record the result before choosing a production database. The local verification does not establish hosted compatibility.

- [Neon connection methods](https://neon.com/docs/connect/choose-connection)
- [Cloudflare Hyperdrive setup for Neon](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/)


### Phase 5 manual review

1. Start the Phase 4 database and confirm its migrations have run. Add `BETTER_AUTH_URL=http://localhost:5173` and a local secret generated with `openssl rand -hex 32` to `.env.local`. Match the exact origin Vite prints. Keep the secret and owner password out of Git.
2. Run `pnpm db:provision-owner` from an interactive terminal. Enter your owner name, email, and password at the prompts. Confirm the password is hidden and the command reports that it created the account.
3. Run `pnpm dev --port 5173 --strictPort`. Open `/admin` in a private window and confirm it redirects to `/admin/login` with no registration option.
4. Try an incorrect password once, then sign in with the correct password. Confirm the first attempt shows an error and the second opens **Dashboard**. Reload to confirm the session persists.
5. Select **Sign out**, then open `/admin` again. Confirm it redirects to sign-in. The working database for these manual checks is local; hosted Worker auth needs the pending Neon and Hyperdrive validation.

### Phase 6 manual review

1. With the local database and app running, open `/admin/submissions` while signed out. Confirm it redirects to sign-in. Use **Show password** and **Hide password** to check that the field retains its value without submitting. Try an incorrect password once, then sign in with the correct password.
2. Confirm **Overview** shows one panel with a **View site** link, with spacing that matches **Submissions**. Switch to light mode and reload to confirm the preference persists. Switch back to dark mode, then open **Submissions** and reload to check the active link.
3. At a phone width, focus the navigation toggle with Tab and open it with Enter. Check that Escape dismisses the drawer. Open it again and select **Overview**. Confirm the drawer closes and the page fits the viewport.
4. Open **Vishal Pawar** in the sidebar footer and confirm the signed-in email appears below the name. Select **Sign out**, then **Cancel**, and confirm you remain signed in. Open the confirmation again and confirm sign-out. Revisit `/admin/submissions` and confirm it redirects to sign-in.

### Phase 7 manual review

1. Run `pnpm db:migrate` twice against the local database. Expect `contact: checked form definition` each time. Sign in and open **Submissions**. A fresh database shows **No contact submissions yet**.
2. Set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in `.env.local` and restart the app. Use a test widget with real keys, the hostname from `BETTER_AUTH_URL`, and the action `form-contact`. Obtain a fresh token from the widget for each valid request. Cloudflare dummy keys return `example.com` as the hostname and omit the action. [Widget configuration](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/) · [Test key response](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)
3. Send a JSON `POST` to `/api/contact` with the body below, replacing the token placeholder. Expect HTTP 204. Reload **Submissions** and confirm the sender, email, message, and UTC timestamp appear in the top table row. Narrow the window and confirm the same submission appears as a card.
4. Repeat with a fresh token and an invalid email or blank message. Expect HTTP 400 and confirm no new inbox entry. Sign out and open `/admin/submissions` directly. Confirm it redirects to sign-in.
5. In the signed-in inbox, apply and clear a search, change the sort direction, then click **Refresh**. With more submissions than the selected page size, check **Previous** and **Next** on desktop and scroll to load more cards on a smaller screen.

```json
{
  "values": {
    "name": "Test Visitor",
    "email": "visitor@example.test",
    "message": "Manual Phase 7 check"
  },
  "turnstileToken": "PASTE_FRESH_TOKEN_HERE"
}
```

### Phase 8 manual review

1. Verify a sending domain in Resend and create a sending API key. Set `RESEND_API_KEY`, `CONTACT_EMAIL_FROM` (a sender on the verified domain), and `CONTACT_EMAIL_TO` (one owner inbox) in `.env.local`. Use server-side environment settings on the deployment and keep the key out of Git. [Resend sending domains](https://resend.com/docs/dashboard/domains/introduction) · [Resend send API](https://resend.com/docs/api-reference/emails/send-email)
2. Run `pnpm db:migrate` with `CONTACT_EMAIL_TO` set for the target database, then restart the app. The migration updates the existing form's notification recipient. Earlier submissions remain in the dashboard and are excluded from email delivery. Clear `CONTACT_EMAIL_TO` and rerun the migration to disable email for future submissions.
3. Submit one valid request using a fresh Turnstile token as in Phase 7. Confirm HTTP 204, one matching entry under **Submissions**, and one owner email with the visitor's name, email address, and message. Submit invalid data with a fresh token and confirm neither a dashboard entry nor an email appears.

ReLicore commits each submission and its queued notification together. If `RESEND_API_KEY` or `CONTACT_EMAIL_FROM` is missing, the job stays eligible and uses no delivery attempts. If Resend rejects a request or times out, the job becomes eligible for retry after a delay. With credentials set, each new valid submission attempts one eligible job.

Run `pnpm contact:retry-email` with `DATABASE_URL`, `RESEND_API_KEY`, and `CONTACT_EMAIL_FROM` to attempt one eligible job. The command reports whether Resend accepted the email or the queue had no eligible jobs. It exits with a nonzero status if a send fails. Delivery is capped at five attempts. Each job retains the recipient recorded when it was created and the sender recorded at its first attempt, so retries keep the same payload and submission key. Resend deduplicates these requests for 24 hours. [Resend idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys)

### Phase 9 manual review

1. With the local database and app running (`pnpm dev --port 5173 --strictPort`), open `/admin/home` while signed out and confirm it redirects to `/admin/login`. Request `GET /api/static-pages/public/home` before publishing and confirm HTTP 404.
2. Sign in and open **Home page** (`/admin/home`). Edit and save **About**, **Projects**, **Skills**, and **Contact** (try reordering or adding an item in **Projects** or **Skills**). Reload `/admin/home?section=projects` and confirm the **Projects** tab stays active with your saved draft, while `GET /api/static-pages/public/home` still returns HTTP 404.
3. Click **Publish**. Confirm the status badge changes to **Published** and `GET /api/static-pages/public/home` (or the **Public JSON** link) returns HTTP 200 with all four published sections and the matching `revision`.
4. Save a new draft edit to **About**. Confirm `/admin/home` shows **Unpublished changes**, while `GET /api/static-pages/public/home` continues returning the previously published revision without your draft edit.
5. Click **Discard draft** and confirm in the dialog. Verify `/admin/home` reverts to the published content and shows **Published**.

### Phase 10 manual review

1. Run `pnpm db:migrate` against your local database to seed the SEO defaults. Open `/admin/home?section=metadata` while signed out and confirm it redirects to sign-in.
2. Sign in and open **Home page → Metadata**. Save a title and description for Home. Confirm **Resolved metadata** shows both saved values, then reload and confirm they persist and the Metadata tab stays selected.
3. Clear both fields and save. Confirm the preview shows the site defaults or indicates that a default is unset. Restore any values you want to keep.

### Phase 11 manual review

1. Set `CANONICAL_ORIGIN=https://portfolio.example.com` in `.env.local` for a local check and use your public HTTPS origin in the deployed environment. Restart the app. A missing or invalid origin returns HTTP 503 for the sitemap.
2. On a disposable database, run `pnpm db:migrate`. Open `/sitemap.xml` while signed out and confirm it returns XML with no URLs before Home is first published, even after an owner saves a draft.
3. Publish Home in the dashboard. Reload `/sitemap.xml` and confirm its only `<loc>` is the configured origin with a trailing slash.

### Phase 13 manual review

1. Publish Home in the dashboard and open `/` at desktop and phone widths. Confirm the black hero, fixed header, technology strip, and About tiles are readable. The tiles should form two asymmetric rows on desktop and stack on mobile.
2. Confirm the résumé button in the hero section opens the published destination in a new tab. Open the header menu and select **About**. Confirm the menu closes and the About heading is visible below the header.
3. Save an About edit without publishing and confirm the public page still shows the published text. Publish the edit, reload, and confirm it appears. Save the metadata and check the rendered title and description in the page source.
4. Reload at the top. Check the hero reveal, scrolling technology icons, blurred menu, and smooth scroll with the header fixed. In the About grid, move the pointer over the 3D logo and confirm it tilts. Scroll to **Playful Games** and confirm the clip plays without audio.
5. Enable reduced motion in the OS or browser and reload. Confirm scrolling is native, the icons and logo stay still, and the gameplay tile shows its static artwork.

### Phase 14 manual review

1. Publish at least two projects in **Home page → Projects**. Open the public Home, choose **Projects** from the header menu, and verify the cards follow the published order. Check that the artwork, title, and technologies are visible on desktop and phone.
2. On a phone, scroll straight down through the stacked projects into Skills. On a wider screen, confirm each new card enters from the right, the last card fits, and scrolling continues vertically into Skills. Scroll back up to check the reverse order.
3. On a wider screen, tab into the gallery and use the left and right arrow keys. Check that project links come into view as they receive keyboard focus. Enable reduced motion and verify that you can scroll sideways through the cards and leave the section vertically at any time.
4. Save an image or project-order change without publishing and confirm the public gallery still shows the published version. Publish it and reload to check the update.

### Phase 15 manual review

1. Start the local database and app (`pnpm dev --port 5173 --strictPort`), then open `/` at desktop and phone widths. Confirm the **Areas of Expertise** section renders below About with the Nuxt Expertise card gradient, border, spacing, icons, and skill chips (2×2 on desktop for 4 groups, 2 columns on tablet, stacked on phone).
2. Open the header menu and select **Skills**. Confirm the menu closes and the Skills heading lands cleanly below the fixed header.
3. Confirm the reading order matches your published order (heading, intro, each group's title, description, and skill chips) and icons match each group cleanly.
4. In `/admin/home?section=skills`, edit a group (or change its **Icon** from **Auto (from title)** to a specific icon) and save without publishing. Confirm `/` still shows the previously published Skills content. Publish the change, reload `/`, and confirm the update appears.
5. With 6 skill groups published (like the Nuxt Expertise section), confirm desktop switches to a 3-column grid (2 rows of 3). Check reduced motion to verify the cards stay static.

### Phase 16 manual review

1. Open `/` at desktop and phone widths and scroll to **Contact** (or use the header menu **Contact** link). Confirm the popover closes, the URL updates to `#contact`, and the heading lands cleanly below the fixed header.
2. Submit an empty form and an invalid email address. Confirm red inline field errors appear, focus moves to the first invalid field, and `role="alert"` / `aria-describedby` feedback works without sending a request.
3. Complete the Turnstile challenge, submit a valid test message, and confirm the success banner appears and the form clears.
4. Open `/admin/submissions` and confirm the new submission is stored. Check the owner email inbox for one notification matching the submission.
5. In **Home page → Contact**, edit the heading/intro/optional email/optional phone/submit label/social links without publishing and confirm `/` keeps showing the published version until published.
