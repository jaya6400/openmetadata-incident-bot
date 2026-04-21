import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './components/Sidebar';
import StatCard from './components/StatCard';
import IncidentRow from './components/IncidentRow';
import EmptyState from './components/EmptyState';
import type { Incident } from './types/incident';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default function App() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [live, setLive] = useState(true);
  const [filter, setFilter] = useState<'all' | 'failed'>('all');

  const fetchIncidents = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/incidents`);
      const data = await res.json();
      setIncidents(data.incidents || []);
      setLastUpdated(new Date());
      setLive(true);
    } catch {
      setLive(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIncidents();
    const interval = setInterval(fetchIncidents, 30000);
    return () => clearInterval(interval);
  }, [fetchIncidents]);

  const total = incidents.length;
  const failed = incidents.filter(i => i.status === 'Failed').length;
  const slackSent = incidents.filter(i => i.slackSent).length;
  const healthy = total - failed;
  const filtered = filter === 'failed' ? incidents.filter(i => i.status === 'Failed') : incidents;

  return (
    <div className="layout">
      <Sidebar total={total} failed={failed} healthy={healthy} />

      <div className="main-content">
        {/* Topbar */}
        <header className="topbar">
          <div>
            <div className="topbar-title">Incident Feed</div>
            <div className="topbar-sub">Data Quality Failures · OpenMetadata</div>
          </div>
          <div className="topbar-actions">
            <div className={`live-badge ${live ? 'online' : 'offline'}`}>
              <div className="live-dot" />
              {live ? 'Live' : 'Offline'} · {lastUpdated.toLocaleTimeString()}
            </div>
            <div className="filter-group">
              {(['all', 'failed'] as const).map(f => (
                <button
                  key={f}
                  className={`filter-btn ${filter === f ? 'active' : ''}`}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <button className="refresh-btn" onClick={fetchIncidents}>↻ Refresh</button>
          </div>
        </header>

        <main className="page-main">
          {/* Stats */}
          <div className="stats-grid">
            <StatCard label="Total Incidents" value={total} sub="All time recorded" color="var(--blue)" icon="📊" index={0} />
            <StatCard label="DQ Failures" value={failed} sub="Require attention" color="var(--red)" icon="🔴" index={1} />
            <StatCard label="Slack Alerts Sent" value={slackSent} sub="Teams notified" color="var(--accent)" icon="💬" index={2} />
          </div>

          {/* Feed header */}
          <div className="feed-header">
            <div className="feed-title-group">
              <span className="feed-title">Recent Incidents</span>
              <span className="feed-count">{filtered.length}</span>
            </div>
            <span className="feed-refresh-note">Auto-refresh: 30s</span>
          </div>

          {/* Table header */}
          {filtered.length > 0 && (
            <div className="table-header">
              {['Test / Table', 'Owner', 'Status', 'Time'].map((h, i) => (
                <div key={h} className={`table-header-cell ${i === 3 ? 'right' : ''}`}>{h}</div>
              ))}
            </div>
          )}

          {/* Content */}
          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner">⟳</div>
              <div>Fetching incidents...</div>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState isFiltered={filter === 'failed'} />
          ) : (
            <AnimatePresence>
              <div className="incident-list">
                {filtered.map((incident, i) => (
                  <IncidentRow key={incident.id} incident={incident} index={i} />
                ))}
              </div>
            </AnimatePresence>
          )}
        </main>
      </div>
    </div>
  );
}