# Kolo Circle

Ajo savings your whole circle can watch live. Built for Build Break Week 1 by Collins (@solcrypt3) in Nigeria.

Friends and family already save together in rotating circles. The pain is trust: who paid, whose turn is next, and who is holding everyone up. Kolo Circle puts that ledger in realtime. It records who paid and never holds or moves money, so there is nothing to steal and no wallet to connect.

## What it does

- Create a circle with a goal, round amount, target and cadence, then share an invite code
- Members join and get a fixed payout position
- Contributions update the ledger, progress bar, trust score and activity feed for everyone at once
- When everyone has paid, the round closes itself, names the payout turn and opens the next round
- Search circles by name through a Convex search index
- A daily Convex cron nudges members who have not paid this round
- Paste a shop link for the goal and a Convex action checks it with Firecrawl, saving the result to the circle
- Error reports go to Sentry with tracing and replay, with a copy saved in Convex for the admin

## Stack

- Convex: schema, indexes, search index, realtime queries, mutations, an action, a cron
- Sentry (@sentry/react): error boundary, captureException, captureMessage, breadcrumbs, browser tracing, replay on error
- Firecrawl: scrape API called from the Convex action in `convex/price.ts` when `FIRECRAWL_API_KEY` is set on the deployment. Without a key it falls back to a plain fetch and labels the record honestly.
- React and Vite frontend. With no `VITE_CONVEX_URL` it runs a clearly labelled demo mode so a static deploy is never blank.

## Run it

```bash
npm install
npx convex dev        # creates your deployment and writes .env.local
npm run dev
```

Optional partner keys:

```bash
npx convex env set FIRECRAWL_API_KEY <your key>
# and VITE_SENTRY_DSN in .env.local
```

Deploy the backend with `npx convex deploy`, build with `npm run build`, and host `dist/` anywhere static, or use Convex static hosting so the app lives on a convex.site URL.

Live app: https://gagbe88.github.io/kolo-circle/

See `hackathon.md` for the Build Break build log and partner evidence.
