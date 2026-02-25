import "dotenv/config";

export interface SiteConfig {
  key: string;
  name: string;
  url: string;
  tagline: string;
  color: string;
  status: "live" | "pending";
}

export const SITES: SiteConfig[] = [
  {
    key: "primehaul",
    name: "Prime Haul",
    url: "https://primehaul.co.uk",
    tagline: "AI-Powered Removal Quotes",
    color: "#0ea5e9",
    status: "live",
  },
  {
    key: "coachmentor",
    name: "CoachMentor",
    url: "https://coachmentor.co.uk",
    tagline: "AI-Powered Grassroots Coaching",
    color: "#22c55e",
    status: "live",
  },
  {
    key: "primehaulleads",
    name: "PrimeHaul Leads",
    url: "https://primehaulleads.co.uk",
    tagline: "B2C2B Lead Generation for Removals",
    color: "#a855f7",
    status: "pending",
  },
];

export const PORT = parseInt(process.env.PORT || "3001", 10);
export const GSC_CLIENT_ID = process.env.GSC_CLIENT_ID || "";
export const GSC_CLIENT_SECRET = process.env.GSC_CLIENT_SECRET || "";
export const GSC_REDIRECT_URI =
  process.env.GSC_REDIRECT_URI || `http://localhost:${PORT}/api/gsc/callback`;
