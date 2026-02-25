import { memo } from "react";
import type { Site } from "../data/types";
import styles from "./SEODashboard.module.css";

interface ContentTabProps {
  site: Site;
}

function ContentTabComponent({ site }: ContentTabProps) {
  return (
    <div className={styles.contentList}>
      {site.contentPlan.map((post, i) => (
        <article key={i} className={styles.contentCard}>
          <div className={styles.contentCardHeader}>
            <h3 className={styles.contentCardTitle}>{post.title}</h3>
            <div className={styles.contentCardTags}>
              <span className={styles.tagType}>{post.type}</span>
              <span className={styles.tagMuted}>{post.priority}</span>
              <span className={styles.tagMuted}>{post.wordCount} words</span>
            </div>
          </div>
          <p className={styles.contentCardMeta}>
            <strong className={styles.contentCardMetaLabel}>Meta: </strong>
            {post.meta}
          </p>
          <span className={styles.contentCardKeyword}>
            Target: {post.keyword}
          </span>
        </article>
      ))}
    </div>
  );
}

export const ContentTab = memo(ContentTabComponent);
