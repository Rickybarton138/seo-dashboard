import { Router } from "express";
import { getDb } from "../db/connection.js";
import { runCrawl } from "../crawler/index.js";

const router = Router();

// Track currently running crawls to prevent duplicates
const runningCrawls = new Set<string>();

// POST /api/crawl/:key — Trigger manual crawl
router.post("/:key", async (req, res) => {
  const { key } = req.params;
  const db = getDb();

  const site = db.prepare("SELECT * FROM sites WHERE key = ?").get(key) as {
    key: string; url: string;
  } | undefined;

  if (!site) {
    res.status(404).json({ error: "Site not found" });
    return;
  }

  if (runningCrawls.has(key)) {
    res.status(409).json({ error: "Crawl already in progress for this site" });
    return;
  }

  runningCrawls.add(key);

  // Start crawl in background
  runCrawl(key, site.url)
    .catch((err) => {
      console.error(`Crawl failed for ${key}:`, err);
    })
    .finally(() => {
      runningCrawls.delete(key);
    });

  res.json({ message: "Crawl started", siteKey: key });
});

// GET /api/crawl/:key/status — Current crawl status
router.get("/:key/status", (req, res) => {
  const { key } = req.params;
  const db = getDb();

  const latestCrawl = db.prepare(
    "SELECT id, status, score, pages_found, error_message, started_at, finished_at FROM crawl_runs WHERE site_key = ? ORDER BY id DESC LIMIT 1"
  ).get(key) as {
    id: number; status: string; score: number; pages_found: number; error_message: string | null;
    started_at: string; finished_at: string;
  } | undefined;

  if (!latestCrawl) {
    res.json({ status: "never_crawled", isRunning: runningCrawls.has(key) });
    return;
  }

  res.json({
    ...latestCrawl,
    isRunning: runningCrawls.has(key),
  });
});

export { runningCrawls };
export default router;
