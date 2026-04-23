// client/src/components/Footer.tsx

export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <span className="app-footer-left">
          Built for{' '}
          <a
            href="https://wemakedevs.org"
            target="_blank"
            rel="noopener noreferrer"
            className="app-footer-link"
          >
            WeMakeDevs × OpenMetadata Hackathon
          </a>
          {' '}· April 2026
        </span>
        <span className="app-footer-center">
          <span className="app-footer-status-dot" />
          Powered by OpenMetadata · Slack · Gemini AI
        </span>
        <span className="app-footer-right">
          Made by{' '}
          <a
            href="https://linkedin.com/in/jaya6400"
            target="_blank"
            rel="noopener noreferrer"
            className="app-footer-link"
          >
            Jaya Dubey
          </a>
        </span>
      </div>
    </footer>
  );
}