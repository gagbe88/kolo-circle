import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
export default defineSchema({
  circles: defineTable({
    name: v.string(), goal: v.string(), inviteCode: v.string(),
    contribution: v.number(), currency: v.string(), cadence: v.string(),
    target: v.number(), totalSaved: v.number(), round: v.number(),
    createdBy: v.string(),
  }).index("by_invite", ["inviteCode"]).searchIndex("search_circles", { searchField: "name", filterFields: ["cadence"] }),
  members: defineTable({
    circleId: v.id("circles"), name: v.string(), handle: v.string(),
    position: v.number(), paidThisRound: v.boolean(), totalPaid: v.number(), trust: v.number(),
  }).index("by_circle", ["circleId"]),
  contributions: defineTable({
    circleId: v.id("circles"), memberName: v.string(), amount: v.number(),
    note: v.string(), round: v.number(),
  }).index("by_circle", ["circleId"]),
  activity: defineTable({
    circleId: v.optional(v.id("circles")), text: v.string(), kind: v.string(),
  }).index("by_circle", ["circleId"]),
  incidents: defineTable({
    message: v.string(), source: v.string(), sentryEventId: v.optional(v.string()),
  }),
  priceChecks: defineTable({
    circleId: v.optional(v.id("circles")), url: v.string(), title: v.string(),
    snippet: v.string(), provider: v.string(),
  }).index("by_circle", ["circleId"]),
});
