import { memo, useMemo } from "react";
import type { Site, Severity } from "../data/types";
import { ScoreRing } from "./ScoreRing";
import styles from "./SEODashboard.module.css";

interface AuditTabProps {
  site: Site;
}

const severityIcons: Record<Severity, string> = {
  critical: "\u26D4",
  high: "\u26A0",
  medium: "\u25CF",
  low: "\u25CB",
};

const severityClassMap: Record<Severity, string> = {
  critical: styles.severityCritical,
  high: styles.severityHigh,
  medium: styles.severityMedium,
  low: styles.severityLow,
};

function AuditTabComponent({ site }: AuditTabProps) {
  const { criticalCount, highCount, mediumCount } = useMemo(() => ({
    criticalCount: site.audit.issues.filter(i => i.severity === "critical").length,
    highCount: site.audit.issues.filter(i => i.severity === "high").length,
    mediumCount: site.audit.issues.filter(i => i.severity === "medium").length,
  }), [site.audit.issues]);

  return (
    <div>
      <div className={styles.scoreCard}>
        <ScoreRing score={site.audit.score} />
        <div>
          <h2 className={styles.scoreCardTitle}>
            {site.name} <span className={styles.scoreCardUrl}>— {site.url}</span>
          </h2>
          <p className={styles.scoreCardTagline}>{site.tagline}</p>
          <div className={styles.severityBadges}>
            <span className={styles.severityCountCritical}>
              {criticalCount} Critical
            </span>
            <span className={styles.severityCountHigh}>
              {highCount} High Priority
            </span>
            <span className={styles.severityCountMedium}>
              {mediumCount} Medium
            </span>
          </div>
        </div>
      </div>

      <div className={styles.issuesList} role="list" aria-label="SEO audit issues">
        {site.audit.issues.map((issue, i) => (
          <div key={i} className={styles.issueCard} role="listitem">
            <span className={severityClassMap[issue.severity]}>
              <span aria-hidden="true">{severityIcons[issue.severity]}</span>
              {" "}{issue.severity}
            </span>
            <div>
              <p className={styles.issueItem}>{issue.item}</p>
              <p className={styles.issueFix}>Fix: {issue.fix}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const AuditTab = memo(AuditTabComponent);
