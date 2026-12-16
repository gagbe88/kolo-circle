import { useMemo, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import * as Sentry from "@sentry/react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";

const naira = (n: number) => "NGN " + n.toLocaleString("en-NG");

type Circle = any;
type Detail = any;

function Shell(props: {
  live: boolean; circles: Circle[]; detail: Detail; stats: any;
  selected: string | null; onSelect: (id: string) => void;
  onCreate: (f: any) => Promise<void>; onJoin: (code: string, name: string) => Promise<void>;
  onContribute: (name: string, amount: number, note: string) => Promise<void>;
  onSeed: () => Promise<void>; onPrice: (url: string) => Promise<any>;
  onReport: (msg: string) => Promise<void>; search: string; setSearch: (s: string) => void;
}) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true); setMsg("");
    try { await fn(); setMsg(ok); }
    catch (e: any) {
      const eventId = Sentry.captureException(e);
      setMsg((e?.message ?? "Something went wrong") + ` (Sentry event ${eventId.slice(0, 8)})`);
    } finally { setBusy(false); }
  };
  const d = props.detail;
  const progress = d ? Math.min(100, Math.round((d.circle.totalSaved / d.circle.target) * 100)) : 0;

  return (
    <main>
      <header className="hero">
        <div>
          <p className="eyebrow">Build Break Week 1 · Convex + Sentry + Firecrawl</p>
          <h1>Kolo Circle</h1>
          <p className="lede">Ajo savings your whole circle can watch live. No notebook arguments, no “I paid last week” stories. Every contribution, payout turn and nudge updates for everyone at once.</p>
          <div className="badges">
            <span className={props.live ? "badge live" : "badge"}>{props.live ? "Live on Convex" : "Demo mode, connect Convex to go live"}</span>
            <span className="badge">Sentry watching for errors</span>
            <span className="badge">Firecrawl price checks</span>
          </div>
          <button disabled={busy} onClick={() => run(props.onSeed, "Demo circle ready. Invite code KOLO26.")}>Load the demo circle</button>
        </div>
        <div className="stats">
          <div><strong>{props.stats?.circles ?? props.circles.length}</strong><span>circles</span></div>
          <div><strong>{props.stats?.members ?? 0}</strong><span>members</span></div>
          <div><strong>{naira(props.stats?.saved ?? 0)}</strong><span>saved together</span></div>
          <div><strong>{props.stats?.contributions ?? 0}</strong><span>contributions</span></div>
        </div>
      </header>

      {msg && <p className="notice" role="status">{msg}</p>}

      <section className="grid">
        <div className="card">
          <h2>Start a circle</h2>
          <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget);
            run(() => props.onCreate({ name: f.get("name"), goal: f.get("goal"), creator: f.get("creator"),
              contribution: Number(f.get("contribution")), target: Number(f.get("target")), cadence: f.get("cadence") }),
              "Circle created. Share the invite code with your people."); }}>
            <input name="name" required placeholder="Circle name, e.g. December Flex Circle" />
            <input name="goal" required placeholder="Goal, e.g. New phone without borrowing" />
            <input name="creator" required placeholder="Your name" />
            <div className="row">
              <input name="contribution" type="number" min="1" required placeholder="Each round (NGN)" />
              <input name="target" type="number" min="1" required placeholder="Target (NGN)" />
              <select name="cadence"><option>weekly</option><option>monthly</option><option>daily</option></select>
            </div>
            <button disabled={busy}>Create circle</button>
          </form>
          <h2>Join with a code</h2>
          <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget);
            run(() => props.onJoin(String(f.get("code")), String(f.get("name"))), "You are in. Your payout position is set."); }}>
            <div className="row"><input name="code" required placeholder="Invite code" /><input name="name" required placeholder="Your name" /></div>
            <button disabled={busy}>Join circle</button>
          </form>
        </div>

        <div className="card">
          <h2>Circles {props.live && <small>realtime search index</small>}</h2>
          <input value={props.search} onChange={e => props.setSearch(e.target.value)} placeholder="Search circles by name" />
          <ul className="circles">
            {props.circles.map(c => (
              <li key={c._id} className={props.selected === c._id ? "sel" : ""} onClick={() => props.onSelect(c._id)}>
                <strong>{c.name}</strong><span>{c.goal}</span>
                <small>{c.memberCount ?? "?"} members · {naira(c.contribution)} {c.cadence} · round {c.round} · code {c.inviteCode}</small>
                <div className="bar"><i style={{ width: Math.min(100, (c.totalSaved / c.target) * 100) + "%" }} /></div>
                <small>{naira(c.totalSaved)} of {naira(c.target)}</small>
              </li>
            ))}
            {!props.circles.length && <li>No circles yet. Load the demo or start one.</li>}
          </ul>
        </div>
      </section>

      {d && (
        <section className="grid">
          <div className="card wide">
            <h2>{d.circle.name}</h2>
            <p>{d.circle.goal}. Round {d.circle.round}. Next payout turn: <strong>{d.nextPayout?.name ?? "add members"}</strong>.</p>
            <div className="bar big"><i style={{ width: progress + "%" }} /></div>
            <p>{naira(d.circle.totalSaved)} saved of {naira(d.circle.target)} ({progress}%)</p>
            <h3>Payout rotation</h3>
            <ol className="members">
              {d.members.map((m: any) => (
                <li key={m._id}><span>#{m.position} {m.name}</span>
                  <span className={m.paidThisRound ? "paid" : "waiting"}>{m.paidThisRound ? "paid this round" : "waiting"}</span>
                  <small>{naira(m.totalPaid)} total · trust {m.trust}</small></li>
              ))}
            </ol>
            <h3>Put money in</h3>
            <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget);
              run(() => props.onContribute(String(f.get("name")), Number(f.get("amount")), String(f.get("note") ?? "")),
                "Contribution recorded live for the whole circle."); }}>
              <div className="row">
                <input name="name" required placeholder="Your name (as joined)" />
                <input name="amount" type="number" min="1" required placeholder="Amount NGN" />
                <input name="note" placeholder="Note (optional)" />
              </div>
              <button disabled={busy}>Record contribution</button>
            </form>
            <p className="fine">Kolo Circle records who paid. It never holds or moves your money, so there is nothing to steal and no wallet to connect.</p>
          </div>

          <div className="card">
            <h2>Live activity</h2>
            <ul className="feed">{d.activity.map((a: any) => <li key={a._id}><span>{a.kind}</span>{a.text}</li>)}</ul>
            <h3>Recent contributions</h3>
            <ul className="feed">{d.contributions.map((c: any) => <li key={c._id}><span>round {c.round}</span>{c.memberName}: {naira(c.amount)} {c.note && `· ${c.note}`}</li>)}</ul>
          </div>

          <div className="card">
            <h2>Check the price of the goal</h2>
            <p>Paste a shop link. A Convex action sends it to Firecrawl and saves what it finds to this circle.</p>
            <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget);
              run(async () => { const r = await props.onPrice(String(f.get("url"))); setMsg(`Saved via ${r.provider}: ${r.title}`); }, "Price check saved."); }}>
              <input name="url" type="url" required placeholder="https://shop.example/phone" />
              <button disabled={busy}>Run Firecrawl price check</button>
            </form>
            <ul className="feed">{(d.priceChecks ?? []).map((p: any) => <li key={p._id}><span>{p.provider}</span><strong>{p.title}</strong><br />{p.snippet}</li>)}</ul>
          </div>

          <div className="card">
            <h2>Something wrong?</h2>
            <p>Reports go to Sentry with tracing and replay, and a copy lands in Convex so the circle admin sees it here too.</p>
            <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget);
              run(() => props.onReport(String(f.get("message"))), "Report sent to Sentry and saved in Convex. Thank you."); }}>
              <input name="message" required placeholder="What happened?" />
              <button disabled={busy}>Report with Sentry</button>
            </form>
            <ul className="feed">{(props.stats?.incidents ?? []).map((i: any) => <li key={i._id}><span>{i.source}</span>{i.message}</li>)}</ul>
          </div>
        </section>
      )}

      <footer>
        <p>Built for Build Break by Collins (@solcrypt3) in Nigeria. Convex queries, mutations, actions, search index and a daily cron do the backend work. Sentry catches errors and feedback. Firecrawl checks goal prices.</p>
      </footer>
    </main>
  );
}

export function LiveApp() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const circles = useQuery(api.circles.list, { search: search || undefined }) ?? [];
  const stats = useQuery(api.circles.stats, {});
  const active = selected ?? circles[0]?._id ?? null;
  const detail = useQuery(api.circles.detail, active ? { circleId: active as Id<"circles"> } : "skip");
  const create = useMutation(api.circles.create);
  const join = useMutation(api.circles.join);
  const contribute = useMutation(api.circles.contribute);
  const seed = useMutation(api.circles.seedDemo);
  const logIncident = useMutation(api.circles.logIncident);
  const checkPrice = useAction(api.price.checkPrice);
  return <Shell live circles={circles} detail={detail} stats={stats} selected={active}
    onSelect={setSelected} search={search} setSearch={setSearch}
    onCreate={async f => { const r = await create(f); setSelected(r.circleId); }}
    onJoin={async (inviteCode, name) => { const r = await join({ inviteCode, name }); setSelected(r.circleId); }}
    onContribute={async (memberName, amount, note) => { if (active) await contribute({ circleId: active as Id<"circles">, memberName, amount, note }); }}
    onSeed={async () => { const r = await seed({}); setSelected(r.circleId); }}
    onPrice={async url => checkPrice({ url, circleId: active ? (active as Id<"circles">) : undefined })}
    onReport={async message => {
      const eventId = Sentry.captureMessage(message, "warning");
      Sentry.addBreadcrumb({ category: "kolo.feedback", message });
      await logIncident({ message, sentryEventId: eventId });
    }} />;
}

// Demo mode mirrors the Convex data model in memory so a static deploy is
// never a blank page before the Convex deployment URL is wired in.
const demoCircle = { _id: "demo", name: "December Flex Circle", goal: "New phone and December flex without borrowing",
  inviteCode: "KOLO26", contribution: 10000, cadence: "weekly", target: 240000, totalSaved: 70000, round: 2, memberCount: 4 };
export function DemoApp() {
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState([
    { _id: "1", name: "Collins", position: 1, paidThisRound: true, totalPaid: 30000, trust: 100 },
    { _id: "2", name: "Ada", position: 2, paidThisRound: true, totalPaid: 20000, trust: 98 },
    { _id: "3", name: "Tunde", position: 3, paidThisRound: false, totalPaid: 10000, trust: 96 },
    { _id: "4", name: "Blessing", position: 4, paidThisRound: false, totalPaid: 10000, trust: 94 },
  ]);
  const [activity, setActivity] = useState([
    { _id: "a1", kind: "contribution", text: "Ada put in 10,000 for round 2." },
    { _id: "a2", kind: "payout", text: "Round 1 complete. Payout turn went to Collins. Round 2 is open." },
  ]);
  const [circle, setCircle] = useState(demoCircle);
  const detail = useMemo(() => ({ circle, members, activity,
    contributions: [{ _id: "c1", memberName: "Ada", amount: 10000, note: "Round 2, paid early", round: 2 }],
    priceChecks: [], nextPayout: members[(circle.round - 1) % members.length] }), [circle, members, activity]);
  const stats = { circles: 1, members: members.length, saved: circle.totalSaved, contributions: 7, incidents: [] };
  return <Shell live={false} circles={[circle]} detail={detail} stats={stats} selected="demo"
    onSelect={() => {}} search={search} setSearch={setSearch}
    onCreate={async f => { setCircle({ ...demoCircle, _id: "demo", name: f.name, goal: f.goal, contribution: f.contribution, target: f.target, cadence: f.cadence, totalSaved: 0, round: 1, inviteCode: "NEW26" });
      setMembers([{ _id: "1", name: f.creator, position: 1, paidThisRound: false, totalPaid: 0, trust: 100 }]); }}
    onJoin={async (_c, name) => setMembers(m => [...m, { _id: String(m.length + 1), name, position: m.length + 1, paidThisRound: false, totalPaid: 0, trust: 100 }])}
    onContribute={async (name, amount) => {
      setMembers(m => m.map(x => x.name.toLowerCase() === name.toLowerCase() ? { ...x, paidThisRound: true, totalPaid: x.totalPaid + amount } : x));
      setCircle(c => ({ ...c, totalSaved: c.totalSaved + amount }));
      setActivity(a => [{ _id: String(Date.now()), kind: "contribution", text: `${name} put in ${amount.toLocaleString()} for round ${circle.round}.` }, ...a]);
    }}
    onSeed={async () => {}}
    onPrice={async url => ({ title: new URL(url).hostname, snippet: "Connect Convex and set FIRECRAWL_API_KEY for a real Firecrawl scrape.", provider: "demo" })}
    onReport={async message => { Sentry.captureMessage(message, "warning"); }} />;
}
