import cron from "node-cron";
import { getDb } from "../db/connection.js";
import { runCrawl } from "../crawler/index.js";
import { crawlAllCompetitors } from "../crawler/competitor.js";
import { pullAllGscData } from "../gsc/client.js";

export function startScheduler() {
  // Daily full site audit at 03:00
  cron.schedule("0 3 * * *", async () => {
    console.log("[Scheduler] Starting daily site audits...");
    const db = getDb();
    const sites = db.prepare("SELECT key, url FROM sites").all() as Array<{ key: string; url: string }>;

    for (const site of sites) {
      try {
        await runCrawl(site.key, site.url);
      } catch (err) {
        console.error(`[Scheduler] Audit failed for ${site.key}:`, err);
      }
    }
  });

  // Daily GSC data pull at 04:00
  cron.schedule("0 4 * * *", async () => {
    console.log("[Scheduler] Starting daily GSC data pull...");
    try {
      await pullAllGscData();
    } catch (err) {
      console.error("[Scheduler] GSC pull failed:", err);
    }
  });

  // Weekly competitor check on Monday at 05:00
  cron.schedule("0 5 * * 1", async () => {
    console.log("[Scheduler] Starting weekly competitor check...");
    try {
      await crawlAllCompetitors();
    } catch (err) {
      console.error("[Scheduler] Competitor check failed:", err);
    }
  });

  console.log("[Scheduler] Cron jobs registered (audit@03:00, GSC@04:00, competitors@Mon 05:00)");
}
