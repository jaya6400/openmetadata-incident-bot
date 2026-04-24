import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const OM_URL = import.meta.env.VITE_OM_URL || 'https://sandbox.open-metadata.org';

interface LineageNode {
  id: string;
  name: string;
  fqn: string;
  type: string;
}

interface LineageEdge {
  fromEntity: string;
  toEntity: string;
}

interface LineageData {
  entity: LineageNode;
  nodes: LineageNode[];
  edges: LineageEdge[];
}

export default function LineageView() {
  const [data, setData] = useState<LineageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/lineage`)
      .then(r => r.json())
      .then(d => { setData(d.lineage || []); setLoading(false); })
      .catch(() => { setError('Failed to fetch lineage data'); setLoading(false); });
  }, []);

  if (loading) return (
    <div className="loading-state">
      <div className="loading-spinner">⟳</div>
      <div>Fetching lineage...</div>
    </div>
  );

  if (error) return (
    <div className="empty-state">
      <div className="empty-icon">⚠️</div>
      <div className="empty-title">Could not load lineage</div>
      <div className="empty-sub">{error}</div>
    </div>
  );

  if (data.length === 0) return (
    <div className="empty-state">
      <div className="empty-icon">🔍</div>
      <div className="empty-title">No lineage data</div>
      <div className="empty-sub">Lineage is fetched for tables involved in incidents</div>
    </div>
  );

  return (
    <div className="tab-view">
      <div className="tab-view-header">
        <span className="tab-view-title">Table Lineage</span>
        <span className="tab-view-sub">Upstream / downstream dependencies for incident tables</span>
      </div>
      <div className="lineage-list">
        {data.map((item, i) => (
          <motion.div
            key={item.entity.id || i}
            className="lineage-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
          >
            <div className="lineage-card-header">
              <span className="lineage-entity-name">{item.entity.name}</span>
              <span className="lineage-entity-type">{item.entity.type}</span>
            </div>
            <div className="lineage-fqn">{item.entity.fqn}</div>
            <a
              className="lineage-card-link"
              href={`${OM_URL}/table/${encodeURIComponent(item.entity.fqn)}/lineage`}
              target="_blank"
              rel="noopener noreferrer"
            >
              View lineage ↗
            </a>

            {item.nodes.length > 0 && (
              <div className="lineage-nodes">
                {item.edges.map((edge, j) => {
                  const from = item.nodes.find(n => n.id === edge.fromEntity);
                  const to   = item.nodes.find(n => n.id === edge.toEntity);
                  return (
                    <div key={j} className="lineage-edge">
                      <span className="lineage-node upstream">{from?.name || edge.fromEntity}</span>
                      <span className="lineage-arrow">→</span>
                      <span className="lineage-node downstream">{to?.name || edge.toEntity}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {item.nodes.length === 0 && (
              <div className="lineage-empty-sub">No upstream/downstream nodes found</div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
