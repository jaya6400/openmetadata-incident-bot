interface HeaderProps {
  onSimulate: () => void;
  onFetchOM: () => void;
  simulating: boolean;
  fetchingOM: boolean;
}

export default function Header({ onSimulate, onFetchOM, simulating, fetchingOM }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="app-header-logo">
        <span className="app-header-logo-icon">
          <img src="/bot.png" alt="OM Incident Bot" />
        </span>
        <div className="app-header-logo-text">
          <span className="app-header-logo-name">OM Incident Bot</span>
          <span className="app-header-logo-tag">OpenMetadata · Data Quality Monitor</span>
        </div>
      </div>

      <div className="app-header-actions">
        <button
          className="header-action-btn fetch"
          onClick={onFetchOM}
          disabled={fetchingOM}
          title="Pull latest incidents from OpenMetadata sandbox"
        >
          {fetchingOM ? <span className="btn-spinner">⟳</span> : '↓'}
          {fetchingOM ? 'Fetching...' : 'Fetch OM Incidents'}
        </button>

        <button
          className="header-action-btn simulate"
          onClick={onSimulate}
          disabled={simulating}
          title="Simulate a DQ failure webhook event"
        >
          {simulating ? <span className="btn-spinner">⟳</span> : '▶'}
          {simulating ? 'Triggering...' : 'Simulate Incident'}
        </button>
      </div>
    </header>
  );
}