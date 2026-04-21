import { motion } from 'framer-motion';

interface Props {
  label: string;
  value: number;
  sub: string;
  color: string;
  icon: string;
  index: number;
}

export default function StatCard({ label, value, sub, color, icon, index }: Props) {
  return (
    <motion.div
      className="stat-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4, ease: 'easeOut' }}
    >
      <div className="stat-card-bar" style={{ background: color }} />
      <div className="stat-card-icon">{icon}</div>
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-sub">{sub}</div>
    </motion.div>
  );
}