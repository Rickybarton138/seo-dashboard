import type { QuickWin, Site } from "./types";

export function getQuickWins(site: Site): QuickWin[] {
  return [
    {
      step: 1,
      time: "15 min",
      title: "Set up Google Search Console",
      detail: `Verify ${site.url} in Google Search Console. This lets you see what Google is indexing, submit sitemaps, and monitor search performance. Go to search.google.com/search-console and add your property.`,
    },
    {
      step: 2,
      time: "15 min",
      title: "Generate and submit XML sitemap",
      detail: "If using Netlify/React, use a sitemap generator plugin. Submit sitemap.xml to Search Console. This tells Google every page on your site.",
    },
    {
      step: 3,
      time: "30 min",
      title: "Add meta tags and structured data",
      detail: "Add unique title tags (60 chars), meta descriptions (155 chars) with target keywords. Add Schema.org JSON-LD for SoftwareApplication and FAQPage.",
    },
    {
      step: 4,
      time: "30 min",
      title: "Create a /blog route with first article",
      detail: `Add a blog section. Write your first post targeting your highest-priority keyword. For ${site.name === "Prime Haul" ? '"how to quote removal jobs"' : '"how to plan a football training session"'} — this single article could drive 500+ visits/month.`,
    },
    {
      step: 5,
      time: "20 min",
      title: "Add robots.txt and canonical tags",
      detail: "Create a robots.txt allowing all crawlers. Add canonical tags to prevent duplicate content issues. Both are basic hygiene that signal professionalism to Google.",
    },
    {
      step: 6,
      time: "45 min",
      title: "Write and publish 2 more blog posts",
      detail: "Use the content plan above. Target one commercial keyword and one informational keyword. Interlink between posts and back to your homepage.",
    },
    {
      step: 7,
      time: "30 min",
      title: "Set up Google Business Profile (if applicable)",
      detail: `For ${site.name === "Prime Haul" ? "Prime Haul as a B2B SaaS, this is less critical but still helps with brand searches" : "CoachMentor, register as a software/technology company to appear in brand searches"}.`,
    },
  ];
}
