import { cronJobs } from "convex/server";
import { internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";

export const nudgeUnpaid = internalMutation({
  args: {},
  handler: async (ctx) => {
    const circles = await ctx.db.query("circles").collect();
    for (const c of circles) {
      const members = await ctx.db.query("members").withIndex("by_circle", q => q.eq("circleId", c._id)).collect();
      const waiting = members.filter(m => !m.paidThisRound).map(m => m.name);
      if (members.length > 1 && waiting.length)
        await ctx.db.insert("activity", { circleId: c._id, text: `Gentle nudge for round ${c.round}: still waiting on ${waiting.join(", ")}.`, kind: "nudge" });
    }
  },
});

const crons = cronJobs();
crons.daily("nudge unpaid members", { hourUTC: 8, minuteUTC: 0 }, internal.crons.nudgeUnpaid, {});
export default crons;
