import { motion } from 'framer-motion';

interface Props {
  filter: 'all' | 'failed' | 'passed';
}

export default function EmptyState({ filter }: Props) {
  const isFailedFilter = filter === 'failed';
  const isPassedFilter = filter === 'passed';

  return (
    <motion.div
      className="empty-state"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="empty-icon">{isFailedFilter ? '🔍' : '✅'}</div>
      <div className="empty-title">
        {isFailedFilter ? 'No failures detected' : isPassedFilter ? 'No passed results yet' : 'No results yet'}
      </div>
      <div className="empty-sub">
        {isFailedFilter
          ? 'All DQ tests are passing'
          : isPassedFilter
            ? 'Pull or simulate a healthy OpenMetadata test result to see it here'
            : 'Fire a test webhook to see results here'}
      </div>
    </motion.div>
  );
}
