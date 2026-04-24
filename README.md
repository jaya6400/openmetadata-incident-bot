# OM Incident Bot

An AI-assisted incident response copilot for OpenMetadata that turns data quality failures into actionable alerts, ownership context, lineage impact analysis, and a polished triage dashboard.

Built for the [OpenMetadata Hackathon](https://www.wemakedevs.org/hackathons/openmetadata).

## Live Links

- Frontend (Vercel): `ADD_VERCEL_LINK_HERE`
- Demo Video (YouTube): `ADD_YOUTUBE_DEMO_LINK_HERE`

## Why This Project Exists

Data quality failures are rarely just a failed test. They create confusion across teams:

- Who owns the broken asset?
- Which downstream tables are impacted?
- What should be done first?
- How can the right person be notified fast enough?

OpenMetadata already provides the foundation for metadata, lineage, observability, and governance. OM Incident Bot builds on top of that foundation to make data quality issues operationally actionable.

Instead of forcing teams to manually inspect metadata, lineage, and ownership after every failed test, this project creates a workflow where a failure can immediately become:

- a Slack alert to the right owner,
- an AI-assisted root cause summary,
- a visual incident dashboard,
- a lineage-aware impact view,
- and an ownership-centric triage surface.

## What It Does

OM Incident Bot listens to OpenMetadata data quality events and helps teams respond faster.

### Core capabilities

- Receives OpenMetadata test case webhook events
- Detects failed data quality checks
- Resolves table ownership from OpenMetadata APIs
- Fetches lineage to estimate downstream blast radius
- Generates concise AI analysis using Gemini
- Sends rich Slack alerts with direct action links
- Displays incidents in a premium React dashboard
- Supports OpenMetadata pull-based fetch for recent failed and passed/resolved results
- Exposes lineage and owner views for quick triage
- Supports Slack slash command workflows for metadata lookup

## Key Features

### 1. Real-time incident detection

When a test case fails in OpenMetadata, the backend processes the webhook and creates a normalized incident record.

### 2. Ownership-aware alerting

The bot uses OpenMetadata metadata to identify the owner and can map that owner to Slack for direct escalation.

### 3. Lineage-powered impact analysis

For each failed table, the system fetches lineage from OpenMetadata to understand upstream dependencies and downstream risk.

### 4. AI-assisted triage

Gemini generates a short 3-point analysis:

- most likely root cause,
- immediate next action,
- downstream risk summary.

This helps reduce time-to-understanding for on-call engineers, analytics teams, and data owners.

### 5. Incident dashboard

The frontend provides:

- incident feed,
- status filters,
- stat cards,
- owner summary,
- lineage view,
- mobile-friendly navigation,
- and a premium, readable UI built for daily use.

### 6. Slack workflows

The project supports Slack slash commands for fast operational metadata access:

- `/om-owner <table-fqn>`
- `/om-status <table-fqn>`
- `/om-lineage <table-fqn>`

## Architecture

### Frontend

- React 19
- TypeScript
- Vite
- Framer Motion

### Backend

- Node.js
- Express
- TypeScript
- Axios

### AI + Integrations

- OpenMetadata APIs
- Slack API
- Google Gemini API

## How It Uses OpenMetadata

This project is intentionally built to demonstrate deep OpenMetadata integration, not just superficial branding.

### OpenMetadata features used

- Test case webhooks for failure-driven automation
- Data quality incident status API for pull-based incident/result sync
- Table metadata APIs for ownership and enrichment
- Lineage APIs for downstream impact analysis
- OpenMetadata UI deep links for quick investigation
- Test case and table FQN resolution for entity-level context

### Why that matters

OM Incident Bot uses OpenMetadata as the source of truth for metadata context. It does not treat incidents as isolated app-level events. Every alert and dashboard view is enriched using metadata already managed by OpenMetadata.

That makes the project a strong example of how OpenMetadata can power real operational workflows across observability, discovery, and governance.

## User Experience

The dashboard is designed to feel operational, fast, and trustworthy.

### UX highlights

- sticky topbar with quick actions
- responsive sidebar navigation
- mobile-friendly menu behavior across all views
- readable incident cards with status color coding
- clean separation of incidents, lineage, and owners
- high-contrast footer and interface text
- minimal-friction flow from alert to diagnosis

This matters because a metadata tool only becomes useful if teams actually want to use it during real incidents.

## Why This Is Valuable

### Potential impact

This project reduces the gap between detection and action. Instead of requiring a data engineer or analyst to manually jump between multiple tools, the system brings together:

- what failed,
- who owns it,
- what is affected,
- and what to do next.

That can reduce alert fatigue, improve accountability, and shorten incident response time for data teams.

### Creativity and innovation

The interesting part is not just “showing incidents.” The project combines:

- metadata context,
- lineage blast radius,
- AI triage,
- Slack workflows,
- and a live dashboard

into one coherent operator experience built on OpenMetadata.

### Technical excellence

The codebase is split into a clear client/server architecture with typed models, modular services, API routes, and reusable UI components. The dashboard has also been refactored for cleaner responsiveness, sticky layout behavior, and maintainable styling.

## Project Flow

1. OpenMetadata emits a test case event.
2. The backend receives the webhook.
3. The bot resolves ownership and table context.
4. Lineage is fetched to understand impact.
5. Gemini generates a short triage summary.
6. Slack alert is sent with actionable links.
7. The frontend dashboard displays incidents, ownership, and lineage views.
8. Users can also pull recent OpenMetadata incident/result data into the feed.

## Screens and Workflows

### Incident Feed

- View recent incidents and pulled OpenMetadata results
- Filter between all and failed records
- Inspect Slack notification state
- Expand AI analysis for additional context

### Lineage View

- See upstream and downstream metadata relationships
- Understand the likely blast radius of a failure

### Owners View

- Identify responsible owners across impacted assets
- Prioritize follow-up based on incident count

### Slack Commands

- Query owner, status, and lineage without opening the dashboard

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/jaya6400/openmetadata-incident-bot.git
cd openmetadata-incident-bot
```

### 2. Start the backend

```bash
cd server
npm install
npm run dev
```

### 3. Start the frontend

```bash
cd client
npm install
npm run dev
```

### 4. Configure environment variables

Create a `.env` file in `server/` with the required values:

```env
PORT=3001
OPMD_URL=https://sandbox.open-metadata.org
OPMD_JWT_TOKEN=YOUR_OPENMETADATA_TOKEN
OWNER_EMAIL=owner@example.com
SLACK_BOT_TOKEN=YOUR_SLACK_BOT_TOKEN
SLACK_CHANNEL_ID=YOUR_SLACK_CHANNEL_ID
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

The frontend can also use:

```env
VITE_API_URL=http://localhost:3001
VITE_OM_URL=https://sandbox.open-metadata.org
```

## Deployment

### Frontend

The frontend is deployed on Vercel.

- Add your deployed URL here: `ADD_VERCEL_LINK_HERE`
- Configure `VITE_API_URL` to point to your deployed backend

### Backend

The backend can be deployed on any Node-compatible platform such as Railway, Render, or a VPS.

Make sure the deployed backend has access to:

- OpenMetadata token
- Slack bot credentials
- Gemini API key

## Future Improvements

- Pull full healthy test execution history, not only resolved incident states
- Persist incidents in a database instead of in-memory storage
- Add authentication and multi-tenant workspaces
- Add richer analytics for MTTR, failure frequency, and owner trends
- Add acknowledgement and resolution workflows from Slack
- Add policy/governance-aware enrichment using more OpenMetadata metadata fields

## Repository Structure

```text
openmetadata-incident-bot/
├─ client/   # React dashboard
└─ server/   # Express API, webhook handlers, Slack + OpenMetadata integration
```

## Submission Notes

This project is being submitted as part of the OpenMetadata Hackathon.

## Author

Jaya Dubey
