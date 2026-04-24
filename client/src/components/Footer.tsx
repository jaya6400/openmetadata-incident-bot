export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <span className="app-footer-left">OM Incident Bot</span>
        <span className="app-footer-center">
          <span className="app-footer-status-dot" />
          OpenMetadata · Slack · Incident Monitoring
        </span>
        <span className="app-footer-right">Updated for daily incident review workflows</span>
      </div>
    </footer>
  );
}
