import { motion } from "framer-motion";

interface Props {
  total: number;
  failed: number;
  healthy: number;
}

const navItems = [
  { icon: "📋", label: "Incidents", active: true },
  { icon: "🔍", label: "Lineage", active: false },
  { icon: "👥", label: "Owners", active: false },
];

export default function Sidebar({ total, failed, healthy }: Props) {
  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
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
          <a href="/">
            <img src="/bot.png" alt="Bot Logo" style={{ width: "40px", height: "auto" }} />
          </a>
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

      {/* Nav */}
      <div style={{ marginBottom: "24px" }}>
        <div className="sidebar-section-label">Monitor</div>
        {navItems.map((item, i) => (
          <motion.div
            key={item.label}
            className={`nav-item ${item.active ? "active" : ""}`}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + i * 0.07 }}
          >
            <span className="nav-item-icon">{item.icon}</span>
            <span className="nav-item-label">{item.label}</span>
            {item.active && <div className="nav-item-dot" />}
          </motion.div>
        ))}
      </div>

      {/* Health */}
      <motion.div
        className="sidebar-health"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
      >
        <div className="health-label">System Health</div>
        {[
          { label: "Total", value: total, color: "#4d9fff" },
          { label: "Failures", value: failed, color: "#C0392B" },
          { label: "Healthy", value: healthy, color: "#8B7355" },
        ].map((item) => (
          <div className="health-row" key={item.label}>
            <span className="health-row-label">{item.label}</span>
            <span className="health-row-value" style={{ color: item.color }}>
              {item.value}
            </span>
          </div>
        ))}
        <div className="health-bar-track">
          <motion.div
            className="health-bar-fill"
            initial={{ width: 0 }}
            animate={{ width: `${healthPct}%` }}
            transition={{ delay: 0.6, duration: 0.8, ease: "easeOut" }}
          />
        </div>
        <div className="health-bar-pct">{healthPct}% healthy</div>
      </motion.div>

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
