import { motion } from "framer-motion";

interface Props {
  total: number;
  failed: number;
  healthy: number;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const navItems = [
  { icon: "📋", label: "Incidents", id: "incidents" },
  { icon: "🔍", label: "Lineage",   id: "lineage"   },
  { icon: "👥", label: "Owners",    id: "owners"    },
];

export default function Sidebar({ total, failed, healthy, activeTab, onTabChange }: Props) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const healthPct = total > 0 ? Math.round((healthy / total) * 100) : 100;

  return (
    <aside className="sidebar">
      {/* Logo */}
      <motion.div
        className="sidebar-logo"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="sidebar-logo-icon">
          <img src="/bot.png" alt="Bot Logo" style={{ width: 36, height: 36, objectFit: "contain" }} />
        </div>
        <div className="sidebar-logo-text">
          <div className="sidebar-logo-name">OM Incident</div>
          <div className="sidebar-logo-tag">BOT</div>
        </div>
      </motion.div>

      {/* Greeting */}
      <motion.div
        className="sidebar-greeting"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
      >
        <div className="sidebar-greeting-sub">{greeting},</div>
        <div className="sidebar-greeting-name">Data Team 👋</div>
      </motion.div>

      {/* Nav — drives tab in App */}
      <div style={{ marginBottom: "24px" }}>
        <div className="sidebar-section-label">Monitor</div>
        {navItems.map((item, i) => (
          <motion.div
            key={item.id}
            className={`nav-item ${activeTab === item.id ? "active" : ""}`}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + i * 0.07 }}
            onClick={() => onTabChange(item.id)}
            style={{ cursor: "pointer" }}
          >
            <span className="nav-item-icon">{item.icon}</span>
            <span className="nav-item-label">{item.label}</span>
            {activeTab === item.id && <div className="nav-item-dot" />}
          </motion.div>
        ))}
      </div>

      {/* Health bar — compact, no redundant rows */}
      <motion.div
        className="sidebar-health"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
      >
        <div className="health-label">System Health</div>
        <div className="health-bar-track">
          <motion.div
            className="health-bar-fill"
            initial={{ width: 0 }}
            animate={{ width: `${healthPct}%` }}
            transition={{ delay: 0.6, duration: 0.8, ease: "easeOut" }}
          />
        </div>
        <div className="health-bar-pct">
          {healthPct}% healthy · {failed} failure{failed !== 1 ? "s" : ""} / {total} total
        </div>
      </motion.div>

      <div style={{ flex: 1 }} />

      {/* Footer */}
      <div className="sidebar-footer">
        <a
          href="https://sandbox.open-metadata.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>🔗</span> OpenMetadata Sandbox
        </a>
      </div>
    </aside>
  );
}