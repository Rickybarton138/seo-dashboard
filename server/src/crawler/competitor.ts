import { getDb } from "../db/connection.js";

const FETCH_TIMEOUT = 15000;

interface CompetitorCheckResult {
  pagesFound: number;
  hasSitemap: boolean;
  hasRobots: boolean;
  hasSsl: boolean;
}

async function checkCompetitor(url: string): Promise<CompetitorCheckResult> {
  const baseUrl = url.startsWith("http") ? url : `https://${url}`;
  const result: CompetitorCheckResult = {
    pagesFound: 0,
    hasSitemap: false,
    hasRobots: false,
    hasSsl: baseUrl.startsWith("https"),
  };

  // Check robots.txt
  try {
    const robotsRes = await fetch(`${baseUrl}/robots.txt`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT),
    });
    if (robotsRes.ok) {
      const text = await robotsRes.text();
      result.hasRobots = text.toLowerCase().includes("user-agent");
    }
  } catch {
    // Ignore
  }

  // Check sitemap and count URLs
  try {
    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT),
    });
    if (sitemapRes.ok) {
      const text = await sitemapRes.text();
      result.hasSitemap = text.includes("<urlset") || text.includes("<sitemapindex");
      // Count <loc> entries as a rough page count
      const locMatches = text.match(/<loc>/g);
      if (locMatches) {
        result.pagesFound = locMatches.length;
      }
    }
  } catch {
    // Ignore
  }

  // If no sitemap page count, do a quick homepage check
  if (result.pagesFound === 0) {
    try {
      const homeRes = await fetch(baseUrl, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT),
        headers: { "User-Agent": "SEO-Command-Centre-Crawler/1.0" },
      });
      if (homeRes.ok) {
        result.pagesFound = 1; // At least the homepage works
      }
    } catch {
      // Ignore
    }
  }

  return result;
}

export async function crawlAllCompetitors(): Promise<void> {
  const db = getDb();

  const competitors = db.prepare(
    "SELECT id, url FROM competitors"
  ).all() as Array<{ id: number; url: string }>;

  console.log(`[Competitors] Checking ${competitors.length} competitors...`);

  for (const comp of competitors) {
    try {
      const result = await checkCompetitor(comp.url);

      db.prepare(`
        INSERT INTO competitor_snapshots (competitor_id, pages_found, has_sitemap, has_robots, has_ssl)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        comp.id,
        result.pagesFound,
        result.hasSitemap ? 1 : 0,
        result.hasRobots ? 1 : 0,
        result.hasSsl ? 1 : 0,
      );

      // Update the indexed_pages on competitors table with real count
      if (result.pagesFound > 0) {
        db.prepare("UPDATE competitors SET indexed_pages = ? WHERE id = ?")
          .run(String(result.pagesFound), comp.id);
      }

      console.log(`[Competitors] ${comp.url}: ${result.pagesFound} pages, sitemap=${result.hasSitemap}`);
    } catch (err) {
      console.error(`[Competitors] Failed to check ${comp.url}:`, err);
    }
  }

  console.log("[Competitors] Check complete.");
}
