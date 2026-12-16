import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";

const code = () => Math.random().toString(36).slice(2, 8).toUpperCase();

export const list = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, { search }) => {
    const circles = search
      ? await ctx.db.query("circles").withSearchIndex("search_circles", q => q.search("name", search)).take(24)
      : await ctx.db.query("circles").order("desc").take(24);
    return Promise.all(circles.map(async c => ({
      ...c,
      memberCount: (await ctx.db.query("members").withIndex("by_circle", q => q.eq("circleId", c._id)).collect()).length,
    })));
  },
});

export const detail = query({
  args: { circleId: v.id("circles") },
  handler: async (ctx, { circleId }) => {
    const circle = await ctx.db.get(circleId);
    if (!circle) return null;
    const members = await ctx.db.query("members").withIndex("by_circle", q => q.eq("circleId", circleId)).collect();
    members.sort((a, b) => a.position - b.position);
    const contributions = await ctx.db.query("contributions").withIndex("by_circle", q => q.eq("circleId", circleId)).order("desc").take(30);
    const activity = await ctx.db.query("activity").withIndex("by_circle", q => q.eq("circleId", circleId)).order("desc").take(20);
    const priceChecks = await ctx.db.query("priceChecks").withIndex("by_circle", q => q.eq("circleId", circleId)).order("desc").take(5);
    const nextPayout = members.length ? members[(circle.round - 1) % members.length] : null;
    return { circle, members, contributions, activity, priceChecks, nextPayout };
  },
});

export const stats = query({
  args: {},
  handler: async (ctx) => {
    const circles = await ctx.db.query("circles").collect();
    const members = await ctx.db.query("members").collect();
    const contributions = await ctx.db.query("contributions").collect();
    const incidents = await ctx.db.query("incidents").order("desc").take(5);
    return {
      circles: circles.length, members: members.length,
      saved: circles.reduce((s, c) => s + c.totalSaved, 0),
      contributions: contributions.length, incidents,
    };
  },
});

export const create = mutation({
  args: { name: v.string(), goal: v.string(), contribution: v.number(), target: v.number(), cadence: v.string(), creator: v.string() },
  handler: async (ctx, a) => {
    if (a.contribution <= 0 || a.target <= 0) throw new Error("Amounts must be above zero");
    const inviteCode = code();
    const circleId = await ctx.db.insert("circles", {
      name: a.name.slice(0, 60), goal: a.goal.slice(0, 120), inviteCode,
      contribution: a.contribution, currency: "NGN", cadence: a.cadence,
      target: a.target, totalSaved: 0, round: 1, createdBy: a.creator.slice(0, 40),
    });
    await ctx.db.insert("members", { circleId, name: a.creator.slice(0, 40), handle: "", position: 1, paidThisRound: false, totalPaid: 0, trust: 100 });
    await ctx.db.insert("activity", { circleId, text: `${a.creator} started ${a.name}. Invite code ${inviteCode}.`, kind: "create" });
    return { circleId, inviteCode };
  },
});

export const join = mutation({
  args: { inviteCode: v.string(), name: v.string() },
  handler: async (ctx, a) => {
    const circle = await ctx.db.query("circles").withIndex("by_invite", q => q.eq("inviteCode", a.inviteCode.trim().toUpperCase())).unique();
    if (!circle) throw new Error("No circle with that invite code");
    const members = await ctx.db.query("members").withIndex("by_circle", q => q.eq("circleId", circle._id)).collect();
    if (members.some(m => m.name.toLowerCase() === a.name.trim().toLowerCase())) return { circleId: circle._id, already: true };
    await ctx.db.insert("members", { circleId: circle._id, name: a.name.slice(0, 40), handle: "", position: members.length + 1, paidThisRound: false, totalPaid: 0, trust: 100 });
    await ctx.db.insert("activity", { circleId: circle._id, text: `${a.name} joined the circle at position ${members.length + 1}.`, kind: "join" });
    return { circleId: circle._id, already: false };
  },
});

export const contribute = mutation({
  args: { circleId: v.id("circles"), memberName: v.string(), amount: v.number(), note: v.string() },
  handler: async (ctx, a) => {
    const circle = await ctx.db.get(a.circleId);
    if (!circle) throw new Error("Circle not found");
    if (a.amount <= 0) throw new Error("Amount must be above zero");
    const members = await ctx.db.query("members").withIndex("by_circle", q => q.eq("circleId", a.circleId)).collect();
    const member = members.find(m => m.name.toLowerCase() === a.memberName.trim().toLowerCase());
    if (!member) throw new Error("Join the circle first, then contribute with the same name");
    await ctx.db.insert("contributions", { circleId: a.circleId, memberName: member.name, amount: a.amount, note: a.note.slice(0, 120), round: circle.round });
    await ctx.db.patch(member._id, { paidThisRound: true, totalPaid: member.totalPaid + a.amount, trust: Math.min(100, member.trust + 1) });
    await ctx.db.patch(circle._id, { totalSaved: circle.totalSaved + a.amount });
    await ctx.db.insert("activity", { circleId: a.circleId, text: `${member.name} put in ${a.amount.toLocaleString()} for round ${circle.round}.`, kind: "contribution" });
    // Everyone paid? Close the round and move the payout turn on, live for all watchers.
    const refreshed = await ctx.db.query("members").withIndex("by_circle", q => q.eq("circleId", a.circleId)).collect();
    if (refreshed.length > 1 && refreshed.every(m => m.paidThisRound)) {
      const winner = refreshed.sort((x, y) => x.position - y.position)[(circle.round - 1) % refreshed.length];
      await ctx.db.insert("activity", { circleId: a.circleId, text: `Round ${circle.round} complete. Payout turn goes to ${winner.name}. Round ${circle.round + 1} is open.`, kind: "payout" });
      for (const m of refreshed) await ctx.db.patch(m._id, { paidThisRound: false });
      await ctx.db.patch(circle._id, { round: circle.round + 1 });
    }
    return { ok: true };
  },
});

export const logIncident = mutation({
  args: { message: v.string(), sentryEventId: v.optional(v.string()) },
  handler: async (ctx, a) => ctx.db.insert("incidents", { message: a.message.slice(0, 300), source: "sentry-feedback", sentryEventId: a.sentryEventId }),
});

export const savePriceCheck = internalMutation({
  args: { circleId: v.optional(v.id("circles")), url: v.string(), title: v.string(), snippet: v.string(), provider: v.string() },
  handler: async (ctx, a) => {
    const id = await ctx.db.insert("priceChecks", a);
    if (a.circleId) await ctx.db.insert("activity", { circleId: a.circleId, text: `Price check saved from ${a.provider}: ${a.title.slice(0, 80)}`, kind: "price" });
    return id;
  },
});

export const seedDemo = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("circles").withIndex("by_invite", q => q.eq("inviteCode", "KOLO26")).unique();
    if (existing) return { circleId: existing._id, seeded: false };
    const circleId = await ctx.db.insert("circles", {
      name: "December Flex Circle", goal: "New phone and December flex without borrowing",
      inviteCode: "KOLO26", contribution: 10000, currency: "NGN", cadence: "weekly",
      target: 240000, totalSaved: 70000, round: 2, createdBy: "Collins",
    });
    const people = [["Collins", 30000, true], ["Ada", 20000, true], ["Tunde", 10000, false], ["Blessing", 10000, false]] as const;
    for (let i = 0; i < people.length; i++)
      await ctx.db.insert("members", { circleId, name: people[i][0], handle: "", position: i + 1, paidThisRound: people[i][2], totalPaid: people[i][1], trust: 100 - i * 2 });
    await ctx.db.insert("contributions", { circleId, memberName: "Ada", amount: 10000, note: "Round 2, paid early", round: 2 });
    await ctx.db.insert("activity", { circleId, text: "Round 1 complete. Payout turn went to Collins. Round 2 is open.", kind: "payout" });
    await ctx.db.insert("activity", { circleId, text: "Ada put in 10,000 for round 2.", kind: "contribution" });
    return { circleId, seeded: true };
  },
});
