import { motion } from 'framer-motion';
import type { Incident } from '../types/incident';
import { timeAgo, shortTable, schemaPath } from '../utils/format';

const OM_URL = import.meta.env.VITE_OM_URL || 'https://sandbox.open-metadata.org';

interface Props { incident: Incident; index: number; }

export default function IncidentRow({ incident, index }: Props) {
  const isFailed = incident.status === 'Failed';

  return (
    <motion.div
      className={`incident-row ${isFailed ? 'failed' : 'success'}`}
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35, ease: 'easeOut' }}
      whileHover={{ y: -1 }}
    >
      {/* Test info */}
      <div>
        <div className="incident-test-name" title={incident.testName}>
          {incident.testName}
        </div>
        <div className="incident-fqn">
          <span className="incident-fqn-path">{schemaPath(incident.tableFqn)}</span>
          <span className="incident-fqn-sep">/</span>
          <span className="incident-fqn-table">{shortTable(incident.tableFqn)}</span>
        </div>
        {incident.result && (
          <div className={`incident-result ${isFailed ? 'failed' : 'success'}`}>
            {incident.result}
          </div>
        )}
      </div>

      {/* Owner */}
      <div className="incident-owner">
        <div className="owner-avatar">
          {incident.ownerName.charAt(0).toUpperCase()}
        </div>
        <div>
          <div className="owner-name">{incident.ownerName}</div>
          <div className={`owner-slack ${incident.slackSent ? 'sent' : 'failed'}`}>
            {incident.slackSent ? '✓ Notified' : '✗ Not sent'}
          </div>
        </div>
      </div>

      {/* Status */}
      <div>
        <div className={`status-badge ${isFailed ? 'failed' : 'success'}`}>
          <span className="status-badge-dot">●</span>
          {incident.status}
        </div>
      </div>

      {/* Time */}
      <div className="incident-time">
        <div className="incident-time-value">{timeAgo(incident.timestamp)}</div>
          <a href={`${OM_URL}/table/${encodeURIComponent(incident.tableFqn)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          View ↗
        </a>
      </div>
    </motion.div>
  );
}