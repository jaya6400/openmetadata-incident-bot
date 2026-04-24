import { motion } from 'framer-motion';

interface Props { isFiltered: boolean; }

export default function EmptyState({ isFiltered }: Props) {
  return (
    <motion.div
      className="empty-state"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="empty-icon">{isFiltered ? '🔍' : '✅'}</div>
      <div className="empty-title">
        {isFiltered ? 'No failures detected' : 'No incidents yet'}
      </div>
      <div className="empty-sub">
        {isFiltered
          ? 'All DQ tests are passing'
          : 'Fire a test webhook to see incidents here'}
      </div>
    </motion.div>
  );
}