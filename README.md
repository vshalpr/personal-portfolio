# Portfolio rebuild

This branch starts the TanStack Start rebuild using Vite and pnpm. See the [master plan](https://chatgpt.com/space/page_7218707259e0819190f1875c76c5f886) for phase scope and deferred decisions.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. To verify the scaffold, run `pnpm build` and `pnpm typecheck`. See [AGENTS.md](AGENTS.md) for the TanStack Intent setup.

## Handoff

- **Phase 1, starter.** Implemented on `codex/tanstack-portfolio`. Clean offline install, production build, type check, HTTP smoke check, and Intent skill lookup passed. Manual review passed.
- **Next phase, private package access.** When Phase 2 starts, verify access to the published ReLicore packages and confirm package versions. The separate Workers compatibility phase follows.

### Phase 1 manual review

1. Run `pnpm dev` and open the URL. Confirm the page shows **Portfolio** with no browser console errors on reload.
2. Run `pnpm exec intent load '@tanstack/start-client-core#start-core' --path` and confirm it resolves to an installed `SKILL.md`.
3. Review the branch changes together and confirm this handoff gives enough context to resume at private package access.
