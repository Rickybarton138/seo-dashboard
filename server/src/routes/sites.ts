import { Router } from "express";
import { getDb } from "../db/connection.js";

const router = Router();

// GET /api/sites — All sites with latest score + last crawl time
router.get("/", (_req, res) => {
  const db = getDb();

  const sites = db.prepare("SELECT * FROM sites").all() as Array<{
    key: string; name: string; url: string; tagline: string; color: string; status: string;
  }>;

  const result = sites.map((site) => {
    const latestCrawl = db.prepare(
      "SELECT id, score, pages_found, status, finished_at FROM crawl_runs WHERE site_key = ? ORDER BY id DESC LIMIT 1"
    ).get(site.key) as { id: number; score: number; pages_found: number; status: string; finished_at: string } | undefined;

    return {
      key: site.key,
      name: site.name,
      url: site.url,
      tagline: site.tagline,
      color: site.color,
      siteStatus: site.status,
      lastCrawledAt: latestCrawl?.finished_at || null,
      crawlStatus: latestCrawl?.status || null,
      audit: {
        score: latestCrawl?.score ?? 0,
      },
    };
  });

  res.json(result);
});

// GET /api/sites/:key — Full site data matching the frontend Site interface
router.get("/:key", (req, res) => {
  const db = getDb();
  const { key } = req.params;

  const site = db.prepare("SELECT * FROM sites WHERE key = ?").get(key) as {
    key: string; name: string; url: string; tagline: string; color: string; status: string;
  } | undefined;

  if (!site) {
    res.status(404).json({ error: "Site not found" });
    return;
  }

  // Latest crawl
  const latestCrawl = db.prepare(
    "SELECT id, score, pages_found, status, error_message, finished_at FROM crawl_runs WHERE site_key = ? ORDER BY id DESC LIMIT 1"
  ).get(key) as { id: number; score: number; pages_found: number; status: string; error_message: string | null; finished_at: string } | undefined;

  // Audit issues from latest crawl
  let auditIssues: Array<{ severity: string; item: string; fix: string }> = [];
  if (latestCrawl) {
    auditIssues = db.prepare(
      "SELECT severity, item, fix FROM audit_issues WHERE crawl_id = ? ORDER BY CASE severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END"
    ).all(latestCrawl.id) as typeof auditIssues;
  }

  // Keywords with optional GSC metrics
  const keywords = db.prepare(
    "SELECT id, term, volume, difficulty, intent, priority, status FROM keywords WHERE site_key = ?"
  ).all(key) as Array<{
    id: number; term: string; volume: string; difficulty: string; intent: string; priority: string; status: string;
  }>;

  const keywordsWithMetrics = keywords.map((kw) => {
    const latestMetric = db.prepare(
      "SELECT impressions, clicks, ctr, position FROM keyword_metrics WHERE keyword_id = ? ORDER BY date DESC LIMIT 1"
    ).get(kw.id) as { impressions: number; clicks: number; ctr: number; position: number } | undefined;

    return {
      term: kw.term,
      volume: kw.volume,
      difficulty: kw.difficulty,
      intent: kw.intent,
      priority: kw.priority,
      status: kw.status,
      ...(latestMetric ? {
        impressions: latestMetric.impressions,
        clicks: latestMetric.clicks,
        ctr: latestMetric.ctr,
        position: latestMetric.position,
      } : {}),
    };
  });

  // Content plan
  const contentPlan = db.prepare(
    "SELECT id, title, meta, keyword, type, word_count, priority, status FROM content_plan WHERE site_key = ?"
  ).all(key) as Array<{
    id: number; title: string; meta: string; keyword: string; type: string; word_count: string; priority: string; status: string;
  }>;

  // Competitors with latest snapshot
  const competitors = db.prepare(
    "SELECT id, name, url, indexed_pages, strength, weakness FROM competitors WHERE site_key = ?"
  ).all(key) as Array<{
    id: number; name: string; url: string; indexed_pages: string; strength: string; weakness: string;
  }>;

  const competitorsWithSnapshots = competitors.map((comp) => {
    const snapshot = db.prepare(
      "SELECT pages_found, has_sitemap, has_robots, has_ssl, snapshot_at FROM competitor_snapshots WHERE competitor_id = ? ORDER BY id DESC LIMIT 1"
    ).get(comp.id) as { pages_found: number; has_sitemap: number; has_robots: number; has_ssl: number; snapshot_at: string } | undefined;

    return {
      name: comp.name,
      url: comp.url,
      indexedPages: snapshot ? String(snapshot.pages_found) : comp.indexed_pages,
      strength: comp.strength,
      weakness: comp.weakness,
      ...(snapshot ? {
        hasSitemap: !!snapshot.has_sitemap,
        hasRobots: !!snapshot.has_robots,
        hasSsl: !!snapshot.has_ssl,
        lastChecked: snapshot.snapshot_at,
      } : {}),
    };
  });

  // Quick wins from latest crawl
  let quickWins: Array<{ step: number; time: string; title: string; detail: string }> = [];
  if (latestCrawl) {
    quickWins = db.prepare(
      "SELECT step, time, title, detail FROM quick_wins WHERE crawl_id = ? ORDER BY step"
    ).all(latestCrawl.id) as typeof quickWins;
  }

  // Build response matching the frontend Site interface
  const response = {
    name: site.name,
    url: site.url,
    tagline: site.tagline,
    color: site.color,
    siteStatus: site.status,
    lastCrawledAt: latestCrawl?.finished_at || null,
    crawlStatus: latestCrawl?.status || null,
    crawlError: latestCrawl?.error_message || null,
    audit: {
      score: latestCrawl?.score ?? 0,
      issues: auditIssues,
    },
    keywords: keywordsWithMetrics,
    contentPlan: contentPlan.map((c) => ({
      id: c.id,
      title: c.title,
      meta: c.meta,
      keyword: c.keyword,
      type: c.type,
      wordCount: c.word_count,
      priority: c.priority,
      status: c.status,
    })),
    competitors: competitorsWithSnapshots,
    quickWins,
  };

  res.json(response);
});

export default router;
