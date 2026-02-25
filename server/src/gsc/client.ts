import { google } from "googleapis";
import { getAuthenticatedClient } from "./auth.js";
import { getDb } from "../db/connection.js";

export async function pullGscData(siteKey: string): Promise<void> {
  const auth = getAuthenticatedClient(siteKey);
  if (!auth) {
    throw new Error(`No GSC tokens found for site: ${siteKey}. Connect GSC first.`);
  }

  const db = getDb();

  // Get site URL
  const site = db.prepare("SELECT url FROM sites WHERE key = ?").get(siteKey) as { url: string } | undefined;
  if (!site) throw new Error(`Site not found: ${siteKey}`);

  const webmasters = google.searchconsole({ version: "v1", auth });

  // Pull last 28 days of search analytics data
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 28);

  const formatDate = (d: Date) => d.toISOString().split("T")[0];

  try {
    const response = await webmasters.searchanalytics.query({
      siteUrl: site.url,
      requestBody: {
        startDate: formatDate(startDate),
        endDate: formatDate(endDate),
        dimensions: ["query"],
        rowLimit: 100,
      },
    });

    const rows = response.data.rows || [];
    console.log(`[GSC] Pulled ${rows.length} keyword rows for ${siteKey}`);

    const today = formatDate(new Date());

    for (const row of rows) {
      const term = row.keys?.[0];
      if (!term) continue;

      // Find or create keyword
      let keyword = db.prepare(
        "SELECT id FROM keywords WHERE site_key = ? AND term = ?"
      ).get(siteKey, term) as { id: number } | undefined;

      if (!keyword) {
        const result = db.prepare(
          "INSERT INTO keywords (site_key, term, volume, difficulty, intent, priority, status, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        ).run(siteKey, term, "", "Medium", "Informational", "★☆☆", "GSC data", "gsc");
        keyword = { id: result.lastInsertRowid as number };
      }

      // Update keyword status based on position
      const position = row.position || 0;
      let status = "Not ranking";
      if (position > 0 && position <= 3) status = `#${Math.round(position)}`;
      else if (position <= 10) status = "Page 1";
      else if (position <= 20) status = "Page 2";
      else if (position > 20) status = `Position ~${Math.round(position)}`;

      db.prepare("UPDATE keywords SET status = ? WHERE id = ?").run(status, keyword.id);

      // Store daily metrics
      db.prepare(`
        INSERT OR REPLACE INTO keyword_metrics (keyword_id, date, impressions, clicks, ctr, position)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        keyword.id,
        today,
        row.impressions || 0,
        row.clicks || 0,
        row.ctr || 0,
        position,
      );
    }

    console.log(`[GSC] Data stored for ${siteKey}`);
  } catch (err: any) {
    console.error(`[GSC] API error for ${siteKey}:`, err.message);
    throw err;
  }
}

export async function pullAllGscData(): Promise<void> {
  const db = getDb();
  const connectedSites = db.prepare(
    "SELECT DISTINCT site_key FROM gsc_tokens"
  ).all() as Array<{ site_key: string }>;

  for (const { site_key } of connectedSites) {
    try {
      await pullGscData(site_key);
    } catch (err) {
      console.error(`[GSC] Failed to pull data for ${site_key}:`, err);
    }
  }
}
