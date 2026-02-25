import { getDb } from "./connection.js";
import { SITES } from "../config.js";

export function initSchema() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS sites (
      key TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      tagline TEXT NOT NULL,
      color TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'live'
    );

    CREATE TABLE IF NOT EXISTS crawl_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_key TEXT NOT NULL REFERENCES sites(key),
      status TEXT NOT NULL DEFAULT 'running',
      score INTEGER,
      pages_found INTEGER DEFAULT 0,
      error_message TEXT,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      finished_at TEXT
    );

    CREATE TABLE IF NOT EXISTS audit_issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crawl_id INTEGER NOT NULL REFERENCES crawl_runs(id),
      site_key TEXT NOT NULL REFERENCES sites(key),
      severity TEXT NOT NULL,
      item TEXT NOT NULL,
      fix TEXT NOT NULL,
      check_name TEXT
    );

    CREATE TABLE IF NOT EXISTS crawled_pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crawl_id INTEGER NOT NULL REFERENCES crawl_runs(id),
      site_key TEXT NOT NULL REFERENCES sites(key),
      url TEXT NOT NULL,
      status_code INTEGER,
      title TEXT,
      meta_description TEXT,
      has_h1 INTEGER DEFAULT 0,
      has_og_tags INTEGER DEFAULT 0,
      has_twitter_card INTEGER DEFAULT 0,
      has_schema INTEGER DEFAULT 0,
      has_canonical INTEGER DEFAULT 0,
      images_total INTEGER DEFAULT 0,
      images_missing_alt INTEGER DEFAULT 0,
      internal_links INTEGER DEFAULT 0,
      external_links INTEGER DEFAULT 0,
      crawled_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS keywords (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_key TEXT NOT NULL REFERENCES sites(key),
      term TEXT NOT NULL,
      volume TEXT,
      difficulty TEXT,
      intent TEXT,
      priority TEXT,
      status TEXT DEFAULT 'Not ranking',
      source TEXT DEFAULT 'manual'
    );

    CREATE TABLE IF NOT EXISTS keyword_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      keyword_id INTEGER NOT NULL REFERENCES keywords(id),
      date TEXT NOT NULL,
      impressions INTEGER DEFAULT 0,
      clicks INTEGER DEFAULT 0,
      ctr REAL DEFAULT 0,
      position REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS content_plan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_key TEXT NOT NULL REFERENCES sites(key),
      title TEXT NOT NULL,
      meta TEXT,
      keyword TEXT,
      type TEXT,
      word_count TEXT,
      priority TEXT,
      status TEXT DEFAULT 'planned'
    );

    CREATE TABLE IF NOT EXISTS competitors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_key TEXT NOT NULL REFERENCES sites(key),
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      indexed_pages TEXT,
      strength TEXT,
      weakness TEXT
    );

    CREATE TABLE IF NOT EXISTS competitor_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      competitor_id INTEGER NOT NULL REFERENCES competitors(id),
      pages_found INTEGER DEFAULT 0,
      has_sitemap INTEGER DEFAULT 0,
      has_robots INTEGER DEFAULT 0,
      has_ssl INTEGER DEFAULT 0,
      snapshot_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gsc_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_key TEXT NOT NULL REFERENCES sites(key),
      access_token TEXT NOT NULL,
      refresh_token TEXT NOT NULL,
      expiry_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quick_wins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crawl_id INTEGER NOT NULL REFERENCES crawl_runs(id),
      site_key TEXT NOT NULL REFERENCES sites(key),
      step INTEGER NOT NULL,
      time TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL
    );
  `);
}

export function seedData() {
  const db = getDb();

  const existingSites = db.prepare("SELECT COUNT(*) as count FROM sites").get() as { count: number };
  if (existingSites.count > 0) return;

  const insertSite = db.prepare(
    "INSERT OR IGNORE INTO sites (key, name, url, tagline, color, status) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const insertKeyword = db.prepare(
    "INSERT INTO keywords (site_key, term, volume, difficulty, intent, priority, status, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const insertContent = db.prepare(
    "INSERT INTO content_plan (site_key, title, meta, keyword, type, word_count, priority, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const insertCompetitor = db.prepare(
    "INSERT INTO competitors (site_key, name, url, indexed_pages, strength, weakness) VALUES (?, ?, ?, ?, ?, ?)"
  );

  const seedTransaction = db.transaction(() => {
    // Insert sites
    for (const site of SITES) {
      insertSite.run(site.key, site.name, site.url, site.tagline, site.color, site.status);
    }

    // Prime Haul keywords
    const phKeywords = [
      ["removal quote software", "390/mo", "Medium", "Commercial", "★★★", "Not ranking"],
      ["AI removal quotes", "170/mo", "Low", "Commercial", "★★★", "Not ranking"],
      ["removal company quoting system", "260/mo", "Medium", "Commercial", "★★★", "Not ranking"],
      ["photo survey removals", "90/mo", "Low", "Informational", "★★☆", "Not ranking"],
      ["how to quote removal jobs", "720/mo", "Low", "Informational", "★★★", "Not ranking"],
      ["removal company software UK", "480/mo", "High", "Commercial", "★★☆", "Not ranking"],
      ["instant removal quote system", "110/mo", "Low", "Commercial", "★★★", "Not ranking"],
      ["virtual survey removals", "210/mo", "Low", "Informational", "★★☆", "Not ranking"],
      ["removal business tips", "590/mo", "Low", "Informational", "★★☆", "Not ranking"],
      ["how to grow a removal company", "320/mo", "Low", "Informational", "★★☆", "Not ranking"],
      ["CBM calculator removals", "440/mo", "Low", "Informational", "★★★", "Not ranking"],
      ["removal company conversion rate", "70/mo", "Low", "Informational", "★☆☆", "Not ranking"],
    ];
    for (const kw of phKeywords) {
      insertKeyword.run("primehaul", ...kw, "manual");
    }

    // CoachMentor keywords
    const cmKeywords = [
      ["football session plan creator", "480/mo", "Medium", "Commercial", "★★★", "Not ranking"],
      ["grassroots coaching drills", "1,300/mo", "High", "Informational", "★★★", "Not ranking"],
      ["FA coaching session plan template", "720/mo", "Medium", "Informational", "★★★", "Not ranking"],
      ["AI football coaching app", "210/mo", "Low", "Commercial", "★★★", "Not ranking"],
      ["football coaching session ideas", "1,900/mo", "High", "Informational", "★★☆", "Not ranking"],
      ["under 10 football drills", "2,400/mo", "Medium", "Informational", "★★☆", "Not ranking"],
      ["grassroots football coaching resources", "590/mo", "Medium", "Informational", "★★☆", "Not ranking"],
      ["football session plan app", "320/mo", "Low", "Commercial", "★★★", "Not ranking"],
      ["coaching badges FA pathway", "880/mo", "Medium", "Informational", "★☆☆", "Not ranking"],
      ["how to plan a football training session", "1,100/mo", "Low", "Informational", "★★★", "Not ranking"],
      ["small sided games football", "1,600/mo", "Medium", "Informational", "★★☆", "Not ranking"],
      ["youth football coaching plans", "680/mo", "Medium", "Informational", "★★☆", "Not ranking"],
    ];
    for (const kw of cmKeywords) {
      insertKeyword.run("coachmentor", ...kw, "manual");
    }

    // Prime Haul content plan
    const phContent = [
      ["How to Quote a Removal Job Accurately (Without Site Visits)", "Learn how modern removal companies are ditching site visits and using AI photo surveys to generate accurate, consistent quotes in minutes.", "how to quote removal jobs", "Blog Post", "1,500", "Week 1"],
      ["The True Cost of Site Visits for Removal Companies", "Site visits cost UK removal companies £75+ each. Discover why leading firms are switching to virtual surveys and saving thousands per month.", "removal company costs", "Blog Post", "1,200", "Week 1"],
      ["CBM Calculator for Removals: The Complete Guide", "Free guide to calculating cubic metres for house removals. Understand CBM pricing, volume estimation and how AI is making it effortless.", "CBM calculator removals", "Tool/Guide", "2,000", "Week 2"],
      ["5 Ways AI is Transforming the UK Removals Industry", "From photo-based surveys to instant quoting, discover how artificial intelligence is helping removal companies win more jobs and waste less time.", "AI removal quotes", "Blog Post", "1,500", "Week 2"],
      ["How to Grow Your Removal Company in 2026", "Practical strategies for UK removal company owners to increase bookings, improve conversion rates and scale operations efficiently.", "how to grow a removal company", "Blog Post", "2,000", "Week 3"],
      ["Virtual Surveys vs Site Visits: Which Wins?", "We compare traditional home visits with virtual photo surveys for removal quoting. The data might surprise you.", "virtual survey removals", "Comparison", "1,500", "Week 3"],
      ["Removal Quote Software: The Complete Buyer's Guide", "Compare the best removal quoting software in the UK. Features, pricing and real user reviews to help you choose the right system.", "removal quote software", "Pillar Page", "3,000", "Week 4"],
      ["Why Your Removal Quotes Are Losing You Money", "Inconsistent pricing, slow response times and guesswork are costing removal companies thousands. Here's how to fix your quoting process.", "removal business tips", "Blog Post", "1,200", "Week 4"],
    ];
    for (const c of phContent) {
      insertContent.run("primehaul", ...c, "planned");
    }

    // CoachMentor content plan
    const cmContent = [
      ["How to Plan a Football Training Session (Step-by-Step Guide)", "Complete guide to planning effective grassroots football sessions. From warm-ups to match play, learn the structure that FA coaches recommend.", "how to plan a football training session", "Pillar Page", "2,500", "Week 1"],
      ["20 Grassroots Coaching Drills for Every Age Group", "Ready-to-use football drills for U7 through to U16. Each drill includes setup diagrams, coaching points and progressions.", "grassroots coaching drills", "Resource Hub", "3,000", "Week 1"],
      ["The Best Football Session Plan Templates (Free Downloads)", "Download free FA-aligned session plan templates. Includes warm-up, skill development, small-sided games and cool-down sections.", "FA coaching session plan template", "Lead Magnet", "1,500", "Week 2"],
      ["Under 10 Football Drills: Fun Practices That Develop Skills", "Age-appropriate U10 football drills focusing on dribbling, passing and small-sided games. Keep sessions fun while building technique.", "under 10 football drills", "Blog Post", "2,000", "Week 2"],
      ["How AI is Helping Grassroots Coaches Plan Better Sessions", "Discover how artificial intelligence tools are giving volunteer coaches access to professional-level session planning and feedback.", "AI football coaching app", "Blog Post", "1,500", "Week 3"],
      ["Small Sided Games: The Complete Guide for Grassroots Coaches", "Why small sided games are the most effective way to develop young players. Includes 15 game variations with full setups.", "small sided games football", "Guide", "2,500", "Week 3"],
      ["Football Coaching Session Ideas: Never Run Out of Inspiration", "Stuck for ideas? Browse our collection of themed sessions covering passing, defending, attacking play, transitions and more.", "football coaching session ideas", "Resource Hub", "2,000", "Week 4"],
      ["FA Coaching Pathway Explained: From Playmaker to UEFA A", "Everything you need to know about the FA coaching badges pathway. Costs, requirements, time commitment and tips for each level.", "coaching badges FA pathway", "Guide", "2,000", "Week 4"],
    ];
    for (const c of cmContent) {
      insertContent.run("coachmentor", ...c, "planned");
    }

    // Prime Haul competitors
    insertCompetitor.run("primehaul", "MoveMan Pro", "movemanpro.com", "~50", "Established since 1995, BAR affiliated", "Legacy software, no AI features, dated website");
    insertCompetitor.run("primehaul", "Flobot", "freshmilksoftware.com", "~30", "Good SEO content, Xero integration", "Generic field service tool, not removal-specific AI");
    insertCompetitor.run("primehaul", "Removals Manager", "removalsmanager.co.uk", "~20", "Lead provider integrations", "Minimal content, poor SEO");

    // CoachMentor competitors
    insertCompetitor.run("coachmentor", "Plan It Coach", "planitcoach.co.uk", "~120", "Large session library, FA Level 2 support", "No AI features, subscription model, dated UX");
    insertCompetitor.run("coachmentor", "Academy Soccer Coach", "academysoccercoach.co.uk", "~200+", "Industry standard, used by pros", "Expensive, complex, not grassroots-focused");
    insertCompetitor.run("coachmentor", "Football DNA", "footballdna.co.uk", "~80", "Video-based content, professional coaches", "Premium pricing, limited free content");
    insertCompetitor.run("coachmentor", "Grassroots Football UK", "grassrootsfootballuk.com", "~150+", "Huge free content library, strong SEO", "No AI, no session evaluation, just drills");
  });

  seedTransaction();
  console.log("Database seeded with initial data.");
}
