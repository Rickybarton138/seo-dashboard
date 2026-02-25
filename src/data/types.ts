export type Severity = "critical" | "high" | "medium" | "low";

export type Difficulty = "Low" | "Medium" | "High";

export type Intent = "Commercial" | "Informational";

export interface AuditIssue {
  severity: Severity;
  item: string;
  fix: string;
}

export interface Audit {
  score: number;
  issues: AuditIssue[];
}

export interface Keyword {
  term: string;
  volume: string;
  difficulty: Difficulty;
  intent: Intent;
  priority: string;
  status: string;
}

export interface ContentPlanItem {
  title: string;
  meta: string;
  keyword: string;
  type: string;
  wordCount: string;
  priority: string;
}

export interface Competitor {
  name: string;
  url: string;
  indexedPages: string;
  strength: string;
  weakness: string;
}

export interface Site {
  name: string;
  url: string;
  tagline: string;
  color: string;
  audit: Audit;
  keywords: Keyword[];
  contentPlan: ContentPlanItem[];
  competitors: Competitor[];
}

export type SiteKey = "primehaul" | "coachmentor";

export type TabId = "audit" | "keywords" | "content" | "competitors" | "quickwins";

export interface Tab {
  id: TabId;
  label: string;
  icon: string;
}

export interface QuickWin {
  step: number;
  time: string;
  title: string;
  detail: string;
}
