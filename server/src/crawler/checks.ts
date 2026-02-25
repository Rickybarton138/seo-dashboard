import * as cheerio from "cheerio";

export interface PageCheckResult {
  url: string;
  statusCode: number;
  title: string;
  titleLength: number;
  metaDescription: string;
  metaDescriptionLength: number;
  hasH1: boolean;
  h1Text: string;
  hasOgTitle: boolean;
  hasOgDescription: boolean;
  hasOgImage: boolean;
  hasTwitterCard: boolean;
  hasSchema: boolean;
  hasCanonical: boolean;
  isHttps: boolean;
  imagesTotal: number;
  imagesMissingAlt: number;
  internalLinks: string[];
  externalLinks: string[];
}

export function checkPage(url: string, html: string, statusCode: number): PageCheckResult {
  const $ = cheerio.load(html);

  // Title
  const title = $("title").first().text().trim();

  // Meta description
  const metaDescription =
    $('meta[name="description"]').attr("content")?.trim() || "";

  // H1
  const h1Text = $("h1").first().text().trim();

  // Open Graph
  const hasOgTitle = !!$('meta[property="og:title"]').attr("content");
  const hasOgDescription = !!$('meta[property="og:description"]').attr("content");
  const hasOgImage = !!$('meta[property="og:image"]').attr("content");

  // Twitter Card
  const hasTwitterCard = !!$('meta[name="twitter:card"]').attr("content");

  // Schema.org JSON-LD
  const hasSchema = $('script[type="application/ld+json"]').length > 0;

  // Canonical
  const hasCanonical = !!$('link[rel="canonical"]').attr("href");

  // HTTPS
  const isHttps = url.startsWith("https://");

  // Images
  const images = $("img");
  const imagesTotal = images.length;
  let imagesMissingAlt = 0;
  images.each((_, el) => {
    const alt = $(el).attr("alt");
    if (!alt || alt.trim() === "") {
      imagesMissingAlt++;
    }
  });

  // Links
  const baseHost = new URL(url).hostname;
  const internalLinks: string[] = [];
  const externalLinks: string[] = [];

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;

    try {
      const resolved = new URL(href, url);
      if (resolved.hostname === baseHost) {
        const path = resolved.pathname + resolved.search;
        if (!internalLinks.includes(path)) {
          internalLinks.push(path);
        }
      } else {
        if (!externalLinks.includes(resolved.href)) {
          externalLinks.push(resolved.href);
        }
      }
    } catch {
      // Ignore malformed hrefs
    }
  });

  return {
    url,
    statusCode,
    title,
    titleLength: title.length,
    metaDescription,
    metaDescriptionLength: metaDescription.length,
    hasH1: !!h1Text,
    h1Text,
    hasOgTitle,
    hasOgDescription,
    hasOgImage,
    hasTwitterCard,
    hasSchema,
    hasCanonical,
    isHttps,
    imagesTotal,
    imagesMissingAlt,
    internalLinks,
    externalLinks,
  };
}

export async function checkRobotsTxt(baseUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}/robots.txt`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return false;
    const text = await res.text();
    return text.toLowerCase().includes("user-agent");
  } catch {
    return false;
  }
}

export async function checkSitemap(baseUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}/sitemap.xml`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return false;
    const text = await res.text();
    return text.includes("<urlset") || text.includes("<sitemapindex");
  } catch {
    return false;
  }
}
