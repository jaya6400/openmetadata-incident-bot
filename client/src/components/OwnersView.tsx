import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const OM_URL = import.meta.env.VITE_OM_URL || 'https://sandbox.open-metadata.org';

interface Owner {
  id: string;
  name: string;
  email: string;
  type: string;
  tableFqn: string;
  incidentCount: number;
}

export default function OwnersView() {
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/owners`)
      .then(r => r.json())
      .then(d => { setOwners(d.owners || []); setLoading(false); })
      .catch(() => { setError('Failed to fetch owners'); setLoading(false); });
  }, []);

  if (loading) return (
    <div className="loading-state">
      <div className="loading-spinner">⟳</div>
      <div>Fetching owners...</div>
    </div>
  );

  if (error) return (
    <div className="empty-state">
      <div className="empty-icon">⚠️</div>
      <div className="empty-title">Could not load owners</div>
      <div className="empty-sub">{error}</div>
    </div>
  );

  if (owners.length === 0) return (
    <div className="empty-state">
      <div className="empty-icon">👥</div>
      <div className="empty-title">No owners found</div>
      <div className="empty-sub">Owner data is derived from incident tables</div>
    </div>
  );

  return (
    <div className="tab-view">
      <div className="tab-view-header">
        <span className="tab-view-title">Table Owners</span>
        <span className="tab-view-sub">Owners responsible for tables with incidents</span>
      </div>
      <div className="owners-grid">
        {owners.map((owner, i) => (
          <motion.div
            key={owner.id || i}
            className="owner-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
          >
            <div className="owner-card-avatar">
              {owner.name.charAt(0).toUpperCase()}
            </div>
            <div className="owner-card-info">
              <div className="owner-card-name">{owner.name}</div>
              <div className="owner-card-email">{owner.email}</div>
              <div className="owner-card-table">{owner.tableFqn}</div>
              <a
                className="owner-card-link"
                href={`${OM_URL}/table/${encodeURIComponent(owner.tableFqn)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                View in OpenMetadata ↗
              </a>
            </div>
            <div className="owner-card-badge">
              <span className={`owner-incident-count ${owner.incidentCount > 0 ? 'has-incidents' : ''}`}>
                {owner.incidentCount} incident{owner.incidentCount !== 1 ? 's' : ''}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
