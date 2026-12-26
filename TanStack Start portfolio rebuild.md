Rebuild the portfolio in TanStack Start at the repository root on a separate branch using private ReLicore npm packages from GitHub Packages. Build and verify the dashboard first, then create the public site. Add the blog after the basic portfolio is complete.

# In scope

- Start with a minimal, runnable TanStack Start app built with Vite and managed with pnpm, following the official build-from-scratch guide. Set up TanStack Intent in the repository and verify that Codex can discover and load Start guidance from the installed dependencies. Add simple repository handoff notes during the foundation phase.

- Build one feature per phase. At the end of each phase, run automated checks, review the code, and provide a short manual checklist for us to work through together. Stop there until we agree to move on.

- Build custom dashboard screens and routes in TanStack using the existing published ReLicore APIs. The portfolio owner signs in with email and password. The first release has one owner account and keeps public registration disabled. Cover authentication, database, SEO, forms, and static pages in the dashboard. Design and build the public pages after the dashboard is ready. Save contact form submissions in the dashboard and send an email notification to the owner. Home is the first dashboard-editable page. All four sections are editable. Include editable meta titles and descriptions, a sitemap, and `robots.txt` in the first release. Launch one public Home page with About, Projects, Skills, and Contact sections. Add separate pages later.

# Proposed phase map

Each row is a proposed phase with a manual check. Cloudflare Workers is the deployment target. Verify ReLicore compatibility before implementing the dashboard.

| Phase | Manual check |
| - | - |
| 1. Empty TanStack Start app on `codex/tanstack-portfolio`, with framework skills and one handoff document | Open the single starter route in the browser. Confirm the skills are discoverable and the handoff tells us where to resume. |
| 2. Private package access and compatibility | Run the documented install in a clean checkout using authorized credentials. Confirm the selected private package resolves and imports. |
| 3. Workers runtime compatibility | Start TanStack and the selected ReLicore packages in a local Workers preview. Send a same-origin request and confirm it reaches ReLicore and returns the expected response. Record any runtime constraints before proceeding. |
| 4. Database and migrations | Migrate a fresh development database and rerun migrations. Confirm the app connects and migrations can be rerun safely. |
| 5. Admin authentication | Sign in and out. Open a protected URL while signed out and verify that access is denied. |
| 6. Dashboard shell | Open the authenticated dashboard, navigate between available screens, and reload a deep link. |
| 7. Contact form submissions | Send valid and invalid test submissions. Confirm valid messages appear in the owner dashboard and invalid messages are rejected. |
| 8. Contact email notifications | Submit the contact form and confirm the portfolio owner receives one email and can still see the stored submission in the dashboard. |
| 9. Home content publishing | Edit About, Projects, Skills, and Contact in a Home draft. Publish it, then verify the public content endpoint returns all four published sections and keeps subsequent draft edits private. |
| 10. Page metadata | Set Home’s title and description in the dashboard and confirm the resolved metadata. Verify it in rendered HTML when the public page is ready. |
| 11. Sitemap | Check that the sitemap lists published canonical URLs and excludes unpublished pages. |
| 12. Robots rules | Fetch `robots.txt` on the preview origin and verify the intended crawler rules and sitemap URL. Recheck it on the canonical origin at launch. |
| 13. Home layout and About | Review the agreed visual direction and About section at mobile and desktop widths. Verify Home renders published content. |
| 14. Projects section | Review project content, imagery, and links at mobile and desktop widths. |
| 15. Skills section | Check reading order, responsive layout, and the approved skills content. |
| 16. Public contact form | Submit a message from Home and verify both the dashboard record and email notification. |
| 17. Basic portfolio launch | Verify the public origin, owner sign-in, form delivery, rendered metadata, sitemap, and robots rules against the approved release. |
| After the basic portfolio. Blog | Define separate phases after we agree on the blog workflow. |

Give permissions or media a phase of their own if they are required. The static pages package declares a Media dependency, so check that dependency before fixing the sequence.

# Handoff and review

Proposed repository tracking is one Markdown file with a phase checklist, decisions that affect upcoming work, and a short last-session entry with checks run, manual checks awaiting review, and where to resume. Each phase records its expected behavior, automated check results, code review findings, and the exact manual steps. We resume from that entry after the joint review. For the starter, verify a clean pnpm install, production build, TypeScript check, an HTTP response from `/`, and the Intent skill lookup. Phase 1 is complete. The code review and automated checks passed, and the owner confirmed that the manual checks passed. Resume at Phase 2, private package access.

# What the repositories show

- The current portfolio pins Next.js 15.1.6 in `package.json`. It has a single landing page with an intro, projects, expertise, and contact, plus a contact email route. Its copy and assets are available for a later reuse decision.

Use the published ReLicore Core and feature APIs with custom TanStack dashboard screens. Serve Better Auth and CMS feature API requests under the portfolio origin. Keep personalized server reads scoped to the current request. The portable admin packages and endpoints-only adapter are outside this approach. Verify the published runtime dependencies locally before choosing the production backend arrangement. [TanStack Start on Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/) · [Express on Workers](https://developers.cloudflare.com/workers/tutorials/deploy-an-express-app/)

- The official scratch guide offers Vite and Rsbuild. TanStack publishes framework skills, including Start Core. TanStack Intent can load skills from installed library versions and record project guidance in `AGENTS.md`. A local Codex installation instead needs a maintained version of the skills. [TanStack Intent setup](https://tanstack.com/intent/latest/docs/cli/intent-install). [Build from scratch](https://tanstack.com/start/latest/docs/framework/react/build-from-scratch) · [TanStack Start Core skill](https://github.com/TanStack/router/blob/main/packages/start-client-core/skills/start-core/SKILL.md) · [GitHub Packages profile](https://github.com/vshalpr?tab=packages)

# Decisions to revisit before their phases

- **Workers compatibility and backend setup.** Phase 2 verified the available 0.0.1 packages. Phase 3 verified TanStack SSR and a synthetic ReLicore Core route in a local Worker, including concurrent requests. The owner confirmed that Phase 3 manual checks passed. Use this result to guide the database-phase setup. Authentication, PostgreSQL, and feature APIs still need checks in their phases.

- **Database and sign-in.** Use PostgreSQL 18 in Docker locally. Phase 4 applied nine published migrations in six journals on a fresh PostgreSQL 18.7 database and verified concurrent reruns and a read/write using the published database client. The owner confirmed that the local Phase 4 manual checks passed. Keep Neon as a production candidate. Evaluate a disposable Neon branch with direct migrations and a Worker read/write through Hyperdrive when hosted access is available. Provision the single owner with a one-time terminal command and keep public registration disabled. Phase 5 verified local sign-in, sign-out, and server-side dashboard protection. Manual review is pending. [Neon connection methods](https://neon.com/docs/connect/choose-connection) · [Cloudflare Hyperdrive setup for Neon](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/)

- **Forms, Home content, and SEO.** Confirm the contact form fields and whether any other forms belong in the first release. Choose the email provider before the notification phase, the editable fields before the Home publishing phase, and the canonical domain before the sitemap and robots phases.

- **Public design and launch.** Agree on the visual direction and which old copy and assets to reuse before building Home. Confirm the preview, cutover, and launch checks before production.
