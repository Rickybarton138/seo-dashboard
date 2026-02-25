import { Router } from "express";
import { getAuthUrl, handleCallback } from "../gsc/auth.js";
import { pullGscData } from "../gsc/client.js";
import { getDb } from "../db/connection.js";

const router = Router();

// GET /api/gsc/auth-url — Get OAuth consent URL
router.get("/auth-url", (req, res) => {
  const siteKey = req.query.siteKey as string;
  if (!siteKey) {
    res.status(400).json({ error: "siteKey query parameter required" });
    return;
  }

  const url = getAuthUrl(siteKey);
  if (!url) {
    res.status(503).json({ error: "GSC credentials not configured. Set GSC_CLIENT_ID and GSC_CLIENT_SECRET in .env" });
    return;
  }

  res.json({ url });
});

// GET /api/gsc/callback — OAuth callback
router.get("/callback", async (req, res) => {
  const { code, state } = req.query;
  if (!code || !state) {
    res.status(400).send("Missing code or state parameter");
    return;
  }

  try {
    await handleCallback(code as string, state as string);
    res.send("<html><body><h1>GSC Connected!</h1><p>You can close this window.</p><script>window.close()</script></body></html>");
  } catch (err) {
    console.error("GSC callback error:", err);
    res.status(500).send("Failed to complete OAuth flow");
  }
});

// GET /api/gsc/status/:key — Check if GSC is connected for a site
router.get("/status/:key", (req, res) => {
  const db = getDb();
  const token = db.prepare(
    "SELECT id FROM gsc_tokens WHERE site_key = ? LIMIT 1"
  ).get(req.params.key);

  res.json({ connected: !!token });
});

// POST /api/gsc/pull/:key — Manually trigger GSC data pull
router.post("/pull/:key", async (req, res) => {
  try {
    await pullGscData(req.params.key);
    res.json({ message: "GSC data pulled successfully" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
