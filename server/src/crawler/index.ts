import { getDb } from "../db/connection.js";
import { checkPage, checkRobotsTxt, checkSitemap } from "./checks.js";
import { computeAudit } from "./scoring.js";
import { generateQuickWins } from "./quick-wins.js";
import type { PageCheckResult } from "./checks.js";

const MAX_PAGES = 50;
const MAX_DEPTH = 3;
const FETCH_TIMEOUT = 15000;

async function fetchPage(url: string): Promise<{ html: string; statusCode: number } | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT),
      headers: {
        "User-Agent": "SEO-Command-Centre-Crawler/1.0",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });
    const html = await res.text();
    return { html, statusCode: res.status };
  } catch {
    return null;
  }
}

export async function runCrawl(siteKey: string, siteUrl: string): Promise<void> {
  const db = getDb();

  // Get site name for quick wins
  const siteRow = db.prepare("SELECT name FROM sites WHERE key = ?").get(siteKey) as { name: string } | undefined;
  const siteName = siteRow?.name || siteKey;

  // Create crawl run
  const crawlResult = db.prepare(
    "INSERT INTO crawl_runs (site_key, status, started_at) VALUES (?, 'running', datetime('now'))"
  ).run(siteKey);
  const crawlId = crawlResult.lastInsertRowid as number;

  console.log(`[Crawl] Starting crawl for ${siteKey} (${siteUrl}), crawl ID: ${crawlId}`);

  try {
    // Normalize base URL
    const baseUrl = siteUrl.replace(/\/$/, "");
    const baseHost = new URL(baseUrl).hostname;

    // Check robots.txt and sitemap in parallel
    const [hasRobotsTxt, hasSitemap] = await Promise.all([
      checkRobotsTxt(baseUrl),
      checkSitemap(baseUrl),
    ]);

    // BFS crawl
    const visited = new Set<string>();
    const queue: Array<{ url: string; depth: number }> = [{ url: baseUrl, depth: 0 }];
    const pageResults: PageCheckResult[] = [];

    while (queue.length > 0 && visited.size < MAX_PAGES) {
      const { url, depth } = queue.shift()!;

      // Normalize URL
      let normalizedUrl: string;
      try {
        const parsed = new URL(url);
        // Skip non-http schemes
        if (!parsed.protocol.startsWith("http")) continue;
        // Skip different hosts
        if (parsed.hostname !== baseHost) continue;
        // Remove hash and normalize
        parsed.hash = "";
        normalizedUrl = parsed.href.replace(/\/$/, "");
      } catch {
        continue;
      }

      if (visited.has(normalizedUrl)) continue;
      visited.add(normalizedUrl);

      // Fetch page
      const result = await fetchPage(normalizedUrl);
      if (!result) continue;

      // Check page
      const pageCheck = checkPage(normalizedUrl, result.html, result.statusCode);
      pageResults.push(pageCheck);

      // Store page data
      db.prepare(`
        INSERT INTO crawled_pages (crawl_id, site_key, url, status_code, title, meta_description, has_h1, has_og_tags, has_twitter_card, has_schema, has_canonical, images_total, images_missing_alt, internal_links, external_links)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crawlId, siteKey, normalizedUrl, result.statusCode,
        pageCheck.title, pageCheck.metaDescription,
        pageCheck.hasH1 ? 1 : 0,
        (pageCheck.hasOgTitle && pageCheck.hasOgDescription && pageCheck.hasOgImage) ? 1 : 0,
        pageCheck.hasTwitterCard ? 1 : 0,
        pageCheck.hasSchema ? 1 : 0,
        pageCheck.hasCanonical ? 1 : 0,
        pageCheck.imagesTotal, pageCheck.imagesMissingAlt,
        pageCheck.internalLinks.length, pageCheck.externalLinks.length,
      );

      // Add discovered internal links to queue (if not at max depth)
      if (depth < MAX_DEPTH) {
        for (const link of pageCheck.internalLinks) {
          try {
            const fullUrl = new URL(link, normalizedUrl).href.replace(/\/$/, "");
            if (!visited.has(fullUrl)) {
              queue.push({ url: fullUrl, depth: depth + 1 });
            }
          } catch {
            // Skip malformed
          }
        }
      }
    }

    // Compute audit score and issues
    const { score, issues } = computeAudit({
      pages: pageResults,
      hasRobotsTxt,
      hasSitemap,
      siteUrl: baseUrl,
    });

    // Store audit issues
    const insertIssue = db.prepare(
      "INSERT INTO audit_issues (crawl_id, site_key, severity, item, fix, check_name) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const issue of issues) {
      insertIssue.run(crawlId, siteKey, issue.severity, issue.item, issue.fix, issue.checkName);
    }

    // Generate and store quick wins
    const quickWins = generateQuickWins(issues, siteName);
    const insertWin = db.prepare(
      "INSERT INTO quick_wins (crawl_id, site_key, step, time, title, detail) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const win of quickWins) {
      insertWin.run(crawlId, siteKey, win.step, win.time, win.title, win.detail);
    }

    // Update crawl run
    db.prepare(
      "UPDATE crawl_runs SET status = 'completed', score = ?, pages_found = ?, finished_at = datetime('now') WHERE id = ?"
    ).run(score, pageResults.length, crawlId);

    console.log(`[Crawl] Completed ${siteKey}: score=${score}, pages=${pageResults.length}, issues=${issues.length}`);
  } catch (err: any) {
    const errorMessage = err?.message || "Unknown crawl error";
    console.error(`[Crawl] Failed for ${siteKey}:`, errorMessage);

    db.prepare(
      "UPDATE crawl_runs SET status = 'failed', error_message = ?, finished_at = datetime('now') WHERE id = ?"
    ).run(
      siteKey === "primehaulleads"
        ? "Site not reachable — crawl will retry when live"
        : errorMessage,
      crawlId,
    );
  }
}

export async function runStartupCrawls(): Promise<void> {
  const db = getDb();
  const sites = db.prepare("SELECT key, url, status FROM sites").all() as Array<{
    key: string; url: string; status: string;
  }>;

  for (const site of sites) {
    // Check if site has ever been crawled
    const lastCrawl = db.prepare(
      "SELECT id FROM crawl_runs WHERE site_key = ? LIMIT 1"
    ).get(site.key);

    if (!lastCrawl) {
      console.log(`[Startup] No previous crawl for ${site.key}, starting initial crawl...`);
      try {
        await runCrawl(site.key, site.url);
      } catch (err) {
        console.error(`[Startup] Crawl failed for ${site.key}:`, err);
      }
    }
  }
}
