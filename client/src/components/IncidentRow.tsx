import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Incident } from '../types/incident';
import { timeAgo, shortTable, schemaPath } from '../utils/format';

const OM_URL = import.meta.env.VITE_OM_URL || 'https://sandbox.open-metadata.org';

interface Props { incident: Incident; index: number; }

export default function IncidentRow({ incident, index }: Props) {
  const [expanded, setExpanded] = useState(false);
  const isFailed = incident.status === 'Failed';

  // Parse AI analysis string from backend
  // Expected format: "Root Cause: ...\nAction: ...\nRisk: ..."
  const parseAI = (raw: string | undefined | null) => {
    if (!raw) return null;
    const rootCause = raw.match(/root cause[:\s]+([^\n]+)/i)?.[1]?.trim();
    const action    = raw.match(/action[:\s]+([^\n]+)/i)?.[1]?.trim();
    const risk      = raw.match(/risk[:\s]+([^\n]+)/i)?.[1]?.trim();
    if (!rootCause && !action && !risk) return { raw };
    return { rootCause, action, risk };
  };

  const ai = parseAI((incident as any).aiAnalysis);

  return (
    <motion.div
      className={`incident-row ${isFailed ? 'failed' : 'success'}${expanded ? ' expanded' : ''}`}
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35, ease: 'easeOut' }}
      style={{ display: 'block', cursor: ai ? 'pointer' : 'default' }}
      onClick={() => ai && setExpanded(e => !e)}
    >
      {/* Main row grid */}
      <div className="incident-row-grid">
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
          {ai && (
            <div className="ai-expand-hint">
              {expanded ? '▲ Hide AI analysis' : '▼ Show AI analysis'}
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
          <a
            className="incident-time-link"
            href={`${OM_URL}/table/${encodeURIComponent(incident.tableFqn)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
          >
            View ↗
          </a>
        </div>
      </div>

      {/* AI Analysis — expands on click */}
      <AnimatePresence>
        {expanded && ai && (
          <motion.div
            className="ai-analysis"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="ai-analysis-inner">
              <div className="ai-analysis-title">🤖 Gemini AI Analysis</div>
              {ai.raw ? (
                <p className="ai-raw">{ai.raw}</p>
              ) : (
                <div className="ai-grid">
                  {ai.rootCause && (
                    <div className="ai-item">
                      <span className="ai-item-label ai-root">Root Cause</span>
                      <span className="ai-item-value">{ai.rootCause}</span>
                    </div>
                  )}
                  {ai.action && (
                    <div className="ai-item">
                      <span className="ai-item-label ai-action">Action</span>
                      <span className="ai-item-value">{ai.action}</span>
                    </div>
                  )}
                  {ai.risk && (
                    <div className="ai-item">
                      <span className="ai-item-label ai-risk">Risk</span>
                      <span className="ai-item-value">{ai.risk}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}