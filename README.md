# Portfolio rebuild

This branch starts the TanStack Start rebuild using Vite and pnpm. See the [master plan](https://chatgpt.com/space/page_7218707259e0819190f1875c76c5f886) for phase scope and deferred decisions.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. To verify the scaffold, run `pnpm build` and `pnpm typecheck`. See [AGENTS.md](AGENTS.md) for the TanStack Intent setup.

## Handoff

- **Phase 3, Workers runtime.** Local preview passed for TanStack SSR and the pinned `@vshalpr/core@0.0.1` handling a same-origin request. Manual review passed. The check uses a synthetic Core module; database, auth, and feature endpoints are verified in their own phases.
- **Phase 4, database.** PostgreSQL 18 in Docker and all nine migrations verified locally. Two concurrent reruns left the six journals unchanged. Local manual review passed. The disposable Neon branch and Worker/Hyperdrive check require access to the hosted services.
- **Next phase, admin authentication.** When Phase 5 starts, decide how to provision the owner account before implementing sign-in.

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

1. Run `pnpm install --frozen-lockfile` with your GitHub Packages authentication available.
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
