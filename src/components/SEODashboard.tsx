import { useState, useCallback, useRef, type KeyboardEvent } from "react";
import type { SiteKey, TabId, Tab } from "../data/types";
import { sites } from "../data/sites";
import { AuditTab } from "./AuditTab";
import { KeywordsTab } from "./KeywordsTab";
import { ContentTab } from "./ContentTab";
import { CompetitorsTab } from "./CompetitorsTab";
import { QuickWinsTab } from "./QuickWinsTab";
import styles from "./SEODashboard.module.css";

const tabs: Tab[] = [
  { id: "audit", label: "SEO Audit", icon: "🔍" },
  { id: "keywords", label: "Keywords", icon: "🎯" },
  { id: "content", label: "Content Plan", icon: "📝" },
  { id: "competitors", label: "Competitors", icon: "⚔️" },
  { id: "quickwins", label: "Quick Wins", icon: "⚡" },
];

const siteKeys = Object.keys(sites) as SiteKey[];

export default function SEODashboard() {
  const [activeSite, setActiveSite] = useState<SiteKey>("primehaul");
  const [activeTab, setActiveTab] = useState<TabId>("audit");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const site = sites[activeSite];

  const handleSiteSwitch = useCallback((key: SiteKey) => {
    setActiveSite(key);
    setActiveTab("audit");
  }, []);

  const handleTabKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>) => {
      const currentIndex = tabs.findIndex(t => t.id === activeTab);
      let nextIndex = currentIndex;

      if (e.key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (e.key === "ArrowLeft") {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (e.key === "Home") {
        nextIndex = 0;
      } else if (e.key === "End") {
        nextIndex = tabs.length - 1;
      } else {
        return;
      }

      e.preventDefault();
      setActiveTab(tabs[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    },
    [activeTab],
  );

  return (
    <div className={styles.root} style={{ "--site-color": site.color } as React.CSSProperties}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
              <span className={styles.headerTitle}>SEO Command Centre</span>
              <span className={styles.headerBadge}>RICK.AI</span>
            </div>
            <p className={styles.headerSubtitle}>
              Audit &bull; Keywords &bull; Content Strategy &bull; Competitor Analysis
            </p>
          </div>

          <div className={styles.siteSwitcher} role="group" aria-label="Select site">
            {siteKeys.map((key) => {
              const s = sites[key];
              const isActive = activeSite === key;
              return (
                <button
                  key={key}
                  onClick={() => handleSiteSwitch(key)}
                  className={isActive ? styles.siteButtonActive : styles.siteButton}
                  style={isActive ? { "--site-color": s.color } as React.CSSProperties : undefined}
                  aria-pressed={isActive}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className={styles.tabNav} role="tablist" aria-label="Dashboard sections">
        {tabs.map((tab, i) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => { tabRefs.current[i] = el; }}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={handleTabKeyDown}
              className={isActive ? styles.tabButtonActive : styles.tabButton}
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
            >
              <span className={styles.tabIcon} aria-hidden="true">{tab.icon}</span>
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Content Area */}
      <main className={styles.content}>
        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
        >
          {activeTab === "audit" && <AuditTab site={site} />}
          {activeTab === "keywords" && <KeywordsTab site={site} />}
          {activeTab === "content" && <ContentTab site={site} />}
          {activeTab === "competitors" && <CompetitorsTab site={site} />}
          {activeTab === "quickwins" && <QuickWinsTab site={site} />}
        </div>
      </main>
    </div>
  );
}
