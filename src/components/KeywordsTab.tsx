import { memo } from "react";
import type { Site, Difficulty, Intent } from "../data/types";
import styles from "./SEODashboard.module.css";

interface KeywordsTabProps {
  site: Site;
}

const difficultyClassMap: Record<Difficulty, string> = {
  Low: styles.difficultyLow,
  Medium: styles.difficultyMedium,
  High: styles.difficultyHigh,
};

const intentClassMap: Record<Intent, string> = {
  Commercial: styles.intentCommercial,
  Informational: styles.intentInformational,
};

function KeywordsTabComponent({ site }: KeywordsTabProps) {
  return (
    <div>
      <div className={styles.keywordsTable} role="table" aria-label="Keyword research data">
        <div className={styles.keywordsHeader} role="row">
          <span role="columnheader">Keyword</span>
          <span role="columnheader">Volume</span>
          <span role="columnheader">Difficulty</span>
          <span role="columnheader">Intent</span>
          <span role="columnheader">Priority</span>
          <span role="columnheader">Status</span>
        </div>
        {site.keywords.map((kw, i) => (
          <div key={i} className={styles.keywordsRow} role="row">
            <span className={styles.keywordTerm} role="cell">{kw.term}</span>
            <span role="cell">{kw.volume}</span>
            <span className={difficultyClassMap[kw.difficulty]} role="cell">
              {kw.difficulty}
            </span>
            <span className={intentClassMap[kw.intent]} role="cell">
              {kw.intent}
            </span>
            <span role="cell">{kw.priority}</span>
            <span className={styles.statusBadge} role="cell">{kw.status}</span>
          </div>
        ))}
      </div>

      <div className={styles.keywordsNote}>
        <p className={styles.keywordsNoteText}>
          <strong className={styles.keywordsNoteStrong}>Strategy note:</strong> Target low-difficulty, high-intent keywords first for quick wins.
          Commercial intent keywords (people searching to buy/use a tool) convert at 3-5x the rate of informational ones.
          Informational content builds authority and drives top-of-funnel traffic that you can convert via CTAs to {site.name}.
        </p>
      </div>
    </div>
  );
}

export const KeywordsTab = memo(KeywordsTabComponent);
