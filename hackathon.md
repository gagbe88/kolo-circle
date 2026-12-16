# Hackathon log

- **Project:** Kolo Circle
- **Event:** Build Break
- **What it does:** Realtime ajo savings circles with a live contribution ledger, payout rotation, Firecrawl goal price checks and Sentry error reporting.
- **Live app:** https://gagbe88.github.io/kolo-circle/
- **Repo:** https://github.com/gagbe88/kolo-circle
- **Frontend:** https://gagbe88.github.io/kolo-circle/ (GitHub Pages, Sentry DSN wired, labelled demo mode until Convex cloud access is unblocked)
- **Convex deployment:** backend complete in `convex/` and verified against a local deployment; Convex cloud sign-in for gagbe88@gmail.com / GitHub gagbe88 returned policy_denied (Access blocked, contact support) on 2026-12-16, so cloud deployment is pending Convex support unblocking the account. The live frontend therefore runs its labelled demo mode with the same UI and seed circle.
- **Components:** none
- **Partner stack:** convex, firecrawl, sentry
- **Convex features:** schema, indexes, search index, realtime queries, mutations, actions, crons
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-15T07:35:00Z
- **Last updated:** 2026-12-16T17:40:00Z

## Partner evidence

- **Convex:** schema, queries, mutations, action, cron (`convex/schema.ts`, `convex/circles.ts`, `convex/price.ts`, `convex/crons.ts`)
- **Firecrawl:** scrape API call from a Convex action, with an honestly labelled direct fetch fallback when no key is set (`convex/price.ts`)
- **Sentry:** error boundary, capture, breadcrumbs, tracing and replay in the client (`src/main.tsx`, `src/App.tsx`, `package.json`)

## Log

### 2026-12-15 - working tree
Built Kolo Circle for Build Break Week 1: circles, members, contributions,
activity, incidents and price checks in Convex, with realtime queries, a search
index, round auto close with payout rotation, and a daily nudge cron. Wired
Sentry error capture and feedback plus a Firecrawl price check action. Frontend
build passes and the backend pushed cleanly to a local anonymous Convex
deployment. Live deploy and public repo are the next step.

### 2026-12-16 - repo, Sentry, Firecrawl, live frontend
Created the public repo, a free Sentry React project (DSN wired into the live
build, error capture, tracing and replay on) and a free Firecrawl account with
an API key ready to set as FIRECRAWL_API_KEY on the Convex deployment.
Convex cloud sign-in returned policy_denied for both Google and GitHub, so the
frontend is live on GitHub Pages in labelled demo mode while Convex support
unblocks the account; the Convex backend (schema, search index, realtime
queries, mutations, action, cron) is complete in this repo and ready to deploy
with `npx convex deploy` once access clears, before Week 1 closes.
