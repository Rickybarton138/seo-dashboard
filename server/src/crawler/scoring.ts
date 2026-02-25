import type { PageCheckResult } from "./checks.js";

export interface AuditIssue {
  severity: "critical" | "high" | "medium" | "low";
  item: string;
  fix: string;
  checkName: string;
}

interface ScoringInput {
  pages: PageCheckResult[];
  hasRobotsTxt: boolean;
  hasSitemap: boolean;
  siteUrl: string;
}

export function computeAudit(input: ScoringInput): { score: number; issues: AuditIssue[] } {
  const { pages, hasRobotsTxt, hasSitemap, siteUrl } = input;
  const issues: AuditIssue[] = [];

  // robots.txt
  if (!hasRobotsTxt) {
    issues.push({
      severity: "critical",
      item: "No robots.txt file detected",
      fix: "Create robots.txt allowing crawlers access to all public pages",
      checkName: "robots_txt",
    });
  }

  // sitemap.xml
  if (!hasSitemap) {
    issues.push({
      severity: "critical",
      item: "No XML sitemap submitted",
      fix: "Generate sitemap.xml and submit to Google Search Console",
      checkName: "sitemap",
    });
  }

  // Content depth
  if (pages.length < 5) {
    issues.push({
      severity: "critical",
      item: `Only ${pages.length} page${pages.length === 1 ? "" : "s"} found — very thin content`,
      fix: "Add blog section with 15-20 keyword-targeted articles to build content depth",
      checkName: "content_depth",
    });
  } else if (pages.length < 15) {
    issues.push({
      severity: "high",
      item: `Only ${pages.length} pages found — content needs expansion`,
      fix: "Continue publishing keyword-targeted content to reach 30+ indexed pages",
      checkName: "content_depth",
    });
  }

  // Per-page checks — deduplicate by check name
  const titleMissing = pages.filter((p) => !p.title || p.titleLength === 0);
  const titleTooLong = pages.filter((p) => p.titleLength > 60);
  const metaMissing = pages.filter((p) => !p.metaDescription || p.metaDescriptionLength === 0);
  const metaTooLong = pages.filter((p) => p.metaDescriptionLength > 155);
  const h1Missing = pages.filter((p) => !p.hasH1);
  const ogMissing = pages.filter((p) => !p.hasOgTitle || !p.hasOgDescription || !p.hasOgImage);
  const twitterMissing = pages.filter((p) => !p.hasTwitterCard);
  const schemaMissing = pages.filter((p) => !p.hasSchema);
  const canonicalMissing = pages.filter((p) => !p.hasCanonical);
  const httpsMissing = pages.filter((p) => !p.isHttps);
  const altTextMissing = pages.filter((p) => p.imagesMissingAlt > 0);

  if (titleMissing.length > 0) {
    issues.push({
      severity: "high",
      item: `${titleMissing.length} page${titleMissing.length > 1 ? "s" : ""} missing meta title`,
      fix: "Add unique title tags under 60 characters with target keywords",
      checkName: "meta_title",
    });
  }

  if (titleTooLong.length > 0) {
    issues.push({
      severity: "medium",
      item: `${titleTooLong.length} page${titleTooLong.length > 1 ? "s have" : " has"} title tags over 60 characters`,
      fix: "Shorten title tags to under 60 characters so they display fully in search results",
      checkName: "meta_title_length",
    });
  }

  if (metaMissing.length > 0) {
    issues.push({
      severity: "high",
      item: `${metaMissing.length} page${metaMissing.length > 1 ? "s" : ""} missing meta description`,
      fix: "Add unique meta descriptions under 155 characters with compelling CTAs",
      checkName: "meta_description",
    });
  }

  if (metaTooLong.length > 0) {
    issues.push({
      severity: "low",
      item: `${metaTooLong.length} page${metaTooLong.length > 1 ? "s have" : " has"} meta descriptions over 155 characters`,
      fix: "Trim meta descriptions to under 155 characters to avoid truncation in SERPs",
      checkName: "meta_description_length",
    });
  }

  if (h1Missing.length > 0) {
    issues.push({
      severity: "medium",
      item: `${h1Missing.length} page${h1Missing.length > 1 ? "s" : ""} missing H1 heading`,
      fix: "Add a keyword-rich H1 heading to every page",
      checkName: "h1",
    });
  }

  if (ogMissing.length > 0) {
    issues.push({
      severity: "high",
      item: `${ogMissing.length} page${ogMissing.length > 1 ? "s" : ""} missing Open Graph meta tags`,
      fix: "Add og:title, og:description, and og:image for proper social media sharing",
      checkName: "open_graph",
    });
  }

  if (twitterMissing.length > 0) {
    issues.push({
      severity: "medium",
      item: `${twitterMissing.length} page${twitterMissing.length > 1 ? "s" : ""} missing Twitter Card meta tags`,
      fix: "Add twitter:card meta tags for better Twitter/X sharing appearance",
      checkName: "twitter_card",
    });
  }

  if (schemaMissing.length > 0) {
    issues.push({
      severity: "critical",
      item: `${schemaMissing.length} page${schemaMissing.length > 1 ? "s" : ""} without structured data (Schema.org)`,
      fix: "Add JSON-LD structured data markup for rich search results",
      checkName: "schema",
    });
  }

  if (canonicalMissing.length > 0) {
    issues.push({
      severity: "low",
      item: `${canonicalMissing.length} page${canonicalMissing.length > 1 ? "s" : ""} missing canonical tag`,
      fix: 'Add rel="canonical" to prevent duplicate content issues',
      checkName: "canonical",
    });
  }

  if (httpsMissing.length > 0) {
    issues.push({
      severity: "high",
      item: `${httpsMissing.length} page${httpsMissing.length > 1 ? "s" : ""} not served over HTTPS`,
      fix: "Enable HTTPS across all pages — required by Google for ranking",
      checkName: "https",
    });
  }

  if (altTextMissing.length > 0) {
    const totalMissing = altTextMissing.reduce((sum, p) => sum + p.imagesMissingAlt, 0);
    issues.push({
      severity: "medium",
      item: `${totalMissing} image${totalMissing > 1 ? "s" : ""} missing alt text across ${altTextMissing.length} page${altTextMissing.length > 1 ? "s" : ""}`,
      fix: "Add descriptive alt attributes to all images for accessibility and image SEO",
      checkName: "alt_text",
    });
  }

  // Check internal linking
  const avgInternalLinks = pages.reduce((sum, p) => sum + p.internalLinks.length, 0) / Math.max(pages.length, 1);
  if (avgInternalLinks < 3 && pages.length > 1) {
    issues.push({
      severity: "medium",
      item: `Low internal linking — average ${avgInternalLinks.toFixed(1)} internal links per page`,
      fix: "Improve internal linking between pages to help search engines discover and rank content",
      checkName: "internal_links",
    });
  }

  // Compute score
  let score = 100;
  for (const issue of issues) {
    switch (issue.severity) {
      case "critical": score -= 15; break;
      case "high": score -= 8; break;
      case "medium": score -= 4; break;
      case "low": score -= 1; break;
    }
  }

  // Bonus deduction for very thin sites
  if (pages.length < 5) {
    score -= 10;
  }

  score = Math.max(0, Math.min(100, score));

  // Sort by severity
  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return { score, issues };
}
