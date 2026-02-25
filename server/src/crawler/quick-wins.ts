import type { AuditIssue } from "./scoring.js";

export interface QuickWin {
  step: number;
  time: string;
  title: string;
  detail: string;
}

const issueToQuickWin: Record<string, { title: string; time: string; detailFn: (siteName: string) => string }> = {
  robots_txt: {
    title: "Create robots.txt",
    time: "10 min",
    detailFn: () => "Create a robots.txt file in your site root allowing all crawlers access. This is basic SEO hygiene that signals professionalism to Google.",
  },
  sitemap: {
    title: "Generate and submit XML sitemap",
    time: "15 min",
    detailFn: () => "Generate a sitemap.xml listing all your pages and submit it to Google Search Console. This tells Google every page on your site.",
  },
  content_depth: {
    title: "Add content pages to build site depth",
    time: "45 min",
    detailFn: (name) => `${name} needs more indexable content. Create a /blog route and publish your first keyword-targeted article. Each new article is a new doorway for organic traffic.`,
  },
  meta_title: {
    title: "Add meta titles to all pages",
    time: "20 min",
    detailFn: () => "Add unique, descriptive title tags under 60 characters to every page, including your primary keyword for that page.",
  },
  meta_description: {
    title: "Add meta descriptions to all pages",
    time: "20 min",
    detailFn: () => "Write compelling meta descriptions under 155 characters for every page. Include target keywords and a call-to-action.",
  },
  schema: {
    title: "Add structured data markup",
    time: "30 min",
    detailFn: () => "Add Schema.org JSON-LD structured data to your pages. Start with SoftwareApplication and FAQPage schemas for rich search results.",
  },
  open_graph: {
    title: "Add Open Graph meta tags",
    time: "15 min",
    detailFn: () => "Add og:title, og:description, and og:image tags so your pages display properly when shared on social media.",
  },
  h1: {
    title: "Add H1 headings to all pages",
    time: "10 min",
    detailFn: () => "Ensure every page has exactly one H1 heading containing your primary keyword for that page.",
  },
  twitter_card: {
    title: "Add Twitter Card meta tags",
    time: "10 min",
    detailFn: () => "Add twitter:card, twitter:title, and twitter:description meta tags for better appearance when shared on Twitter/X.",
  },
  alt_text: {
    title: "Add alt text to all images",
    time: "15 min",
    detailFn: () => "Add descriptive alt attributes to every image. This helps with accessibility and image search visibility.",
  },
  canonical: {
    title: "Add canonical tags",
    time: "10 min",
    detailFn: () => 'Add rel="canonical" link tags to prevent duplicate content issues and consolidate ranking signals.',
  },
  https: {
    title: "Enable HTTPS",
    time: "15 min",
    detailFn: () => "Ensure all pages are served over HTTPS. Google considers HTTPS a ranking signal.",
  },
  internal_links: {
    title: "Improve internal linking",
    time: "20 min",
    detailFn: () => "Add more internal links between your pages. Blog posts should interlink and link back to your homepage and key landing pages.",
  },
};

export function generateQuickWins(issues: AuditIssue[], siteName: string): QuickWin[] {
  const seen = new Set<string>();
  const wins: QuickWin[] = [];

  for (const issue of issues) {
    if (seen.has(issue.checkName)) continue;
    seen.add(issue.checkName);

    const mapping = issueToQuickWin[issue.checkName];
    if (!mapping) continue;

    wins.push({
      step: wins.length + 1,
      time: mapping.time,
      title: mapping.title,
      detail: mapping.detailFn(siteName),
    });

    if (wins.length >= 10) break;
  }

  return wins;
}
