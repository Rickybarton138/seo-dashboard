import { memo } from "react";
import type { Site } from "../data/types";
import styles from "./SEODashboard.module.css";

interface CompetitorsTabProps {
  site: Site;
}

function CompetitorsTabComponent({ site }: CompetitorsTabProps) {
  return (
    <div className={styles.competitorsList}>
      <div className={styles.competitorBanner}>
        <p className={styles.competitorBannerText}>
          {site.name} — <span className={styles.competitorBannerDim}>Currently ~1 indexed page</span>
        </p>
      </div>

      {site.competitors.map((comp, i) => (
        <div key={i} className={styles.competitorCard}>
          <div className={styles.competitorHeader}>
            <div>
              <h3 className={styles.competitorName}>{comp.name}</h3>
              <span className={styles.competitorUrl}>{comp.url}</span>
            </div>
            <span className={styles.competitorPages}>
              {comp.indexedPages} pages indexed
            </span>
          </div>
          <div className={styles.competitorGrid}>
            <div className={styles.strengthBox}>
              <p className={styles.strengthLabel}>Their Strength</p>
              <p className={styles.competitorDetail}>{comp.strength}</p>
            </div>
            <div className={styles.weaknessBox}>
              <p className={styles.weaknessLabel}>Their Weakness</p>
              <p className={styles.competitorDetail}>{comp.weakness}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export const CompetitorsTab = memo(CompetitorsTabComponent);
