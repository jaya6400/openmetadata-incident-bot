import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import StatCard from './components/StatCard';
import IncidentRow from './components/IncidentRow';
import EmptyState from './components/EmptyState';
import LineageView from './components/LineageView';
import OwnersView from './components/OwnersView';
import type { Incident } from './types/incident';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const buildSimulatePayload = () => ({
  id: crypto.randomUUID(),
  eventType: 'entityUpdated',
  entityType: 'testCase',
  entityId: crypto.randomUUID(),
  entityFullyQualifiedName:
    'acme_nexus_analytics.ANALYTICS.STAGING.stg_orders.stg_orders_row_count_to_be_between',
  timestamp: Date.now(),
  userName: 'ingestion-bot',
  entity: {
    id: crypto.randomUUID(),
    name: 'stg_orders_row_count_to_be_between',
    fullyQualifiedName:
      'acme_nexus_analytics.ANALYTICS.STAGING.stg_orders.stg_orders_row_count_to_be_between',
    entityLink: '<#E::table::acme_nexus_analytics.ANALYTICS.STAGING.stg_orders>',
    entityFQN: 'acme_nexus_analytics.ANALYTICS.STAGING.stg_orders',
    testSuite: {
      id: crypto.randomUUID(),
      name: 'acme_nexus_analytics_test_suite',
      type: 'testSuite',
    },
    testCaseResult: {
      result: 'Row count 42 is not between expected range 100 and 500.',
      testResultValue: [{ value: '42', name: 'rowCount' }],
      testCaseStatus: 'Failed',
      testCaseFailureReason: 'RowCountNotInRange',
      testCaseFailureComment: 'Row count 42 is not between expected range 100 and 500.',
      timestamp: Date.now(),
    },
  },
  changeDescription: {
    fieldsAdded: [
      {
        name: 'testCaseResult',
        newValue: JSON.stringify({
          result: 'Row count 42 is not between expected range 100 and 500.',
          testResultValue: [{ value: '42', name: 'rowCount' }],
          testCaseStatus: 'Failed',
          testCaseFailureReason: 'RowCountNotInRange',
          testCaseFailureComment: 'Row count 42 is not between expected range 100 and 500.',
          timestamp: Date.now(),
        }),
      },
    ],
    fieldsUpdated: [],
    fieldsDeleted: [],
  },
});

export default function App() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'failed'>('all');
  const [activeTab, setActiveTab] = useState('incidents');
  const [simulating, setSimulating] = useState(false);
  const [fetchingOM, setFetchingOM] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchIncidents = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/incidents`);
      const data = await res.json();
      setIncidents(data.incidents || []);
    } catch {
      // Silently fail on background refresh.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIncidents();
    const interval = setInterval(fetchIncidents, 5000);
    return () => clearInterval(interval);
  }, [fetchIncidents]);

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      const res = await fetch(`${API_URL}/api/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildSimulatePayload()),
      });
      if (!res.ok) throw new Error(`Webhook returned ${res.status}`);
      showToast('Incident simulated and Slack alert sent.', 'success');
      setTimeout(fetchIncidents, 1000);
    } catch (err) {
      console.error('Simulate error:', err);
      showToast('Simulation failed. Check backend logs.', 'error');
    } finally {
      setSimulating(false);
    }
  };

  const handleFetchOM = async () => {
    setFetchingOM(true);
    try {
      const res = await fetch(`${API_URL}/api/om-incidents`);
      if (!res.ok) throw new Error(`OM fetch returned ${res.status}`);
      const data = await res.json();
      const pulledIncidents = (Array.isArray(data.incidents) ? data.incidents : []) as Incident[];
      const count = data.total ?? pulledIncidents.length ?? 0;

      setIncidents((current) => {
        const merged = [...pulledIncidents, ...current];
        const deduped = merged.filter(
          (incident, index, array) => array.findIndex((candidate) => candidate.id === incident.id) === index
        );
        return deduped
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
          .slice(0, 50);
      });

      showToast(
        count > 0
          ? `Pulled ${count} result(s) from OpenMetadata.`
          : 'No recent test results found in the OpenMetadata sandbox.',
        'success'
      );
    } catch (err) {
      console.error('Fetch OM error:', err);
      showToast('Failed to fetch from OpenMetadata.', 'error');
    } finally {
      setFetchingOM(false);
    }
  };

  const total = incidents.length;
  const failed = incidents.filter((incident) => incident.status === 'Failed').length;
  const slackSent = incidents.filter((incident) => incident.slackSent).length;
  const healthy = total - failed;
  const filtered =
    filter === 'failed'
      ? incidents.filter((incident) => incident.status === 'Failed')
      : incidents;

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const topbarContent = {
    incidents: {
      title: 'Incident Feed',
      subtitle: 'Data Quality Failures · OpenMetadata',
    },
    lineage: {
      title: 'Lineage',
      subtitle: 'Upstream and downstream dependencies for incident tables',
    },
    owners: {
      title: 'Owners',
      subtitle: 'Ownership view for tables involved in recent test results',
    },
  } as const;

  const activeTopbar = topbarContent[activeTab as keyof typeof topbarContent] ?? topbarContent.incidents;

  return (
    <div className={`app-shell${sidebarOpen ? ' sidebar-open' : ''}`}>
      <div className="layout">
        <Sidebar
          total={total}
          failed={failed}
          healthy={healthy}
          activeTab={activeTab}
          onTabChange={handleTabChange}
        />

        <button
          type="button"
          className={`sidebar-scrim${sidebarOpen ? ' visible' : ''}`}
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />

        <div className="main-content">
          <div className="topbar">
            <div className="topbar-main">
              <button
                type="button"
                className="mobile-menu-btn"
                aria-label="Open navigation"
                onClick={() => setSidebarOpen(true)}
              >
                Menu
              </button>
              <div>
                <div className="topbar-title">{activeTopbar.title}</div>
                <div className="topbar-sub">{activeTopbar.subtitle}</div>
              </div>
            </div>

            {activeTab === 'incidents' && (
              <div className="topbar-actions">
                <div className="filter-group">
                  {(['all', 'failed'] as const).map((value) => (
                    <button
                      key={value}
                      className={`filter-btn ${filter === value ? 'active' : ''}`}
                      onClick={() => setFilter(value)}
                    >
                      {value.toUpperCase()}
                    </button>
                  ))}
                </div>

                <button
                  className="topbar-btn fetch"
                  onClick={handleFetchOM}
                  disabled={fetchingOM}
                  title="Pull latest incidents from OpenMetadata sandbox"
                >
                  {fetchingOM ? 'Fetching Incident...' : 'Fetch Incident'}
                </button>

                <button
                  className="topbar-btn simulate"
                  onClick={handleSimulate}
                  disabled={simulating}
                  title="Simulate a DQ failure webhook event"
                >
                  {simulating ? 'Simulating Incident...' : 'Simulate Incident'}
                </button>
              </div>
            )}
          </div>

          {activeTab === 'incidents' && (
            <main className="page-main">
                <div className="stats-grid">
                  <StatCard
                    label="Total Incidents"
                    value={total}
                    sub="All time recorded"
                    color="var(--blue)"
                    icon="📊"
                    index={0}
                  />
                  <StatCard
                    label="DQ Failures"
                    value={failed}
                    sub="Require attention"
                    color="var(--red)"
                    icon="🔴"
                    index={1}
                  />
                  <StatCard
                    label="Slack Alerts Sent"
                    value={slackSent}
                    sub="Teams notified"
                    color="var(--accent)"
                    icon="💬"
                    index={2}
                  />
                </div>

                <div className="feed-header">
                  <div className="feed-title-group">
                    <span className="feed-title">Recent Incidents</span>
                    <span className="feed-count">{filtered.length}</span>
                  </div>
                  <span className="feed-refresh-note">Auto-refresh: 5s</span>
                </div>

                {filtered.length > 0 && (
                  <div className="table-header">
                    {['Test / Table', 'Owner', 'Status', 'Time'].map((heading, index) => (
                      <div
                        key={heading}
                        className={`table-header-cell ${index === 3 ? 'right' : ''}`}
                      >
                        {heading}
                      </div>
                    ))}
                  </div>
                )}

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
                      {filtered.map((incident, index) => (
                        <IncidentRow key={incident.id} incident={incident} index={index} />
                      ))}
                    </div>
                  </AnimatePresence>
                )}
            </main>
          )}

          {activeTab === 'lineage' && (
            <main className="page-main">
              <LineageView />
            </main>
          )}

          {activeTab === 'owners' && (
            <main className="page-main">
              <OwnersView />
            </main>
          )}

          <Footer />
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast"
            className={`toast toast-${toast.type}`}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.25 }}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
