import { action } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

// Firecrawl does the real scraping when FIRECRAWL_API_KEY is set on the
// deployment. Without a key we fall back to a plain fetch so the demo
// never breaks, and the saved record says honestly which provider ran.
export const checkPrice = action({
  args: { url: v.string(), circleId: v.optional(v.id("circles")) },
  handler: async (ctx, a): Promise<{ title: string; snippet: string; provider: string }> => {
    const url = new URL(a.url);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only http and https links");
    let title = url.hostname, snippet = "", provider = "direct fetch fallback";
    const key = (globalThis as any).process?.env?.FIRECRAWL_API_KEY;
    if (key) {
      const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ url: a.url, formats: ["markdown"], onlyMainContent: true }),
      });
      if (!res.ok) throw new Error(`Firecrawl returned ${res.status}`);
      const data: any = await res.json();
      title = data?.data?.metadata?.title ?? title;
      snippet = String(data?.data?.markdown ?? "").replace(/\s+/g, " ").slice(0, 420);
      provider = "Firecrawl";
    } else {
      const res = await fetch(a.url, { headers: { "User-Agent": "KoloCircle price check" } });
      const html = await res.text();
      title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ?? title;
      snippet = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 420);
    }
    await ctx.runMutation(internal.circles.savePriceCheck, { circleId: a.circleId, url: a.url, title, snippet, provider });
    return { title, snippet, provider };
  },
});
