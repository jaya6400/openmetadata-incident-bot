export const timeAgo = (iso: string): string => {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

export const shortTable = (fqn: string): string => {
  const parts = fqn.split('.');
  return parts[parts.length - 1] || fqn;
};

export const schemaPath = (fqn: string): string => {
  const parts = fqn.split('.');
  return parts.slice(0, -1).join(' / ') || fqn;
};