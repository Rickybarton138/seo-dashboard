import { memo, useMemo } from "react";
import type { Site } from "../data/types";
import { getQuickWins } from "../data/quick-wins";
import styles from "./SEODashboard.module.css";

interface QuickWinsTabProps {
  site: Site;
}

function QuickWinsTabComponent({ site }: QuickWinsTabProps) {
  const wins = useMemo(() => getQuickWins(site), [site]);

  return (
    <div>
      <div className={styles.quickWinsHeader}>
        <h2 className={styles.quickWinsTitle}>
          {site.name} — Do These This Week
        </h2>
        <p className={styles.quickWinsSubtitle}>
          Ordered by impact. Each task takes 15-60 minutes.
        </p>
      </div>

      {wins.map((win) => (
        <div key={win.step} className={styles.quickWinCard}>
          <div className={styles.quickWinStep} aria-hidden="true">
            {win.step}
          </div>
          <div>
            <h3 className={styles.quickWinTitle}>
              <span className="sr-only">Step {win.step}: </span>
              {win.title}
            </h3>
            <p className={styles.quickWinDetail}>{win.detail}</p>
          </div>
          <span className={styles.quickWinTime}>~{win.time}</span>
        </div>
      ))}

      <div className={styles.quickWinsSummary}>
        <p className={styles.quickWinsSummaryText}>
          <strong className={styles.quickWinsSummaryStrong}>The big picture: </strong>
          Your sites currently have ~1 indexed page each.
          Your competitors have 50-200+ pages. Google rewards sites with depth and authority.
          Publishing 2 articles per week for 8 weeks gives you 16 new indexed pages — each one a new doorway
          for organic traffic. Combined with the technical fixes above, you should start seeing Search Console
          impressions within 2-3 weeks and meaningful traffic within 6-8 weeks.
        </p>
      </div>
    </div>
  );
}

export const QuickWinsTab = memo(QuickWinsTabComponent);
