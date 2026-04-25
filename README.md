# OM Incident Bot

OM Incident Bot is an AI-assisted incident response layer built on top of OpenMetadata. It converts data quality failures into owner-aware Slack alerts, lineage-based impact context, and a clean incident dashboard for faster triage.

## 1. About The Project

Data quality incidents often create a chain reaction across analytics, data engineering, and business teams. A failed test is not enough information by itself. Teams still need to answer:

- What exactly failed?
- Who owns it?
- Which downstream assets are affected?
- What should be done first?

OM Incident Bot solves that by using OpenMetadata as the system of context and combining it with Slack and AI to create a practical incident response workflow.

The project has two main parts:

- A React dashboard for incident triage, lineage inspection, and owner visibility
- An Express backend that receives OpenMetadata events, enriches them with metadata context, and sends Slack alerts

## 2. Live Links

- Frontend (Vercel): [Website Link](https://openmetadata-incident-bot-jd.vercel.app/)
- Demo Video (YouTube): [Video Link](https://youtu.be/M84QhdeTKWc?si=0faRELARzTOCbNHU)

## 3. Problem It Solves

This project solves one focused problem:

**OpenMetadata can detect data quality issues, but teams still lose time manually collecting ownership, lineage, and action context before they can respond.**

OM Incident Bot reduces that gap by:

- receiving test case failure events from OpenMetadata
- identifying the table owner
- fetching lineage to understand blast radius
- generating a short AI summary for triage
- sending a rich Slack alert
- showing incidents in a responsive UI for follow-up

In short, it turns a failed data quality signal into an actionable incident workflow.

## 4. Tech Stack Used

### Frontend

- React 19
- TypeScript
- Vite
- Framer Motion
- CSS

### Backend

- Node.js
- Express
- TypeScript
- Axios
- body-parser
- cors

### Integrations

- OpenMetadata APIs
- Slack API
- Google Gemini API

## 5. Project Architecture

## High-Level Flow

1. OpenMetadata emits a test case event.
2. The backend receives the webhook.
3. The backend fetches metadata context from OpenMetadata.
4. Lineage and ownership are resolved.
5. Gemini generates a short triage summary.
6. Slack alert is sent to the right channel and owner context is attached.
7. The frontend dashboard shows incidents, lineage, and owners.
8. Users can also pull recent OpenMetadata incident/result records into the dashboard.

## Repository Structure

```text
openmetadata-incident-bot/
├─ client/
│  ├─ public/
│  ├─ src/
│  │  ├─ components/
│  │  ├─ styles/
│  │  ├─ types/
│  │  ├─ utils/
│  │  └─ App.tsx
│  └─ package.json
├─ server/
│  ├─ src/
│  │  ├─ controllers/
│  │  ├─ models/
│  │  ├─ routes/
│  │  ├─ services/
│  │  └─ index.ts
│  └─ package.json
└─ README.md
```

The backend follows a clean MVC-inspired structure:

- `routes/` defines API endpoints
- `controllers/` handles request/response logic
- `models/` manages incident data structure and storage logic
- `services/` contains integration logic for OpenMetadata, Slack, and Gemini

This makes the project modular, readable, and easier to maintain.

## Frontend Architecture

The frontend is a Vite + React dashboard with three main views:

- Incident Feed
- Lineage
- Owners

The UI is optimized for operational use:

- sticky topbar actions
- mobile sidebar menu
- status-filtered incident feed
- owner and lineage context
- responsive layout for desktop and mobile

## Backend Architecture

The backend exposes REST endpoints and integration handlers:

- `POST /api/webhook`
- `POST /api/slack/commands`
- `GET /api/incidents`
- `GET /api/om-incidents`
- `GET /api/lineage`
- `GET /api/owners`
- `GET /health`

The backend is responsible for:

- receiving webhook events
- enriching incidents with OpenMetadata data
- sending Slack alerts
- generating Gemini summaries
- serving normalized incident data to the frontend

## OpenMetadata Authentication And API Usage

This project uses an OpenMetadata Personal Access Token through:

- `OPMD_JWT_TOKEN`

That token is sent from the backend in the Authorization header:

```http
Authorization: Bearer <OPMD_JWT_TOKEN>
```

### OpenMetadata APIs used

#### 1. Test Case Incident Status API

Used for pull-based incident/result sync from OpenMetadata:

```js
GET /api/v1/dataQuality/testCases/testCaseIncidentStatus
```

Purpose:

- fetch recent OpenMetadata incident status records
- show failed and resolved/passed records in the dashboard

#### 2. Test Case Details API

Used to enrich webhook events with owner and entity details:

```js
GET /api/v1/testCases/name/:fqn?fields=owner,testDefinition,entityLink
```

Purpose:

- resolve owner details for the test case
- map the failing test case back to its metadata context

#### 3. Table Details API

Used in multiple places:

```js
GET /api/v1/tables/name/:tableFqn?fields=owners
GET /api/v1/tables/name/:tableFqn?fields=owners,tags,description,testSuite
```

Purpose:

- fallback owner lookup when test case lookup is unavailable
- Slack slash command responses
- table description, tags, and test suite enrichment

#### 4. Table Lineage API

Used for impact analysis:

```js
GET /api/v1/lineage/table/name/:tableFqn
```

Purpose:

- find upstream dependencies
- find downstream impacted tables
- support dashboard lineage view
- support Slack lineage command

## How PAT flows through the system

1. You generate a PAT in OpenMetadata.
2. The PAT is stored as `OPMD_JWT_TOKEN` in backend environment variables.
3. The backend calls OpenMetadata APIs using Axios.
4. The frontend never directly stores or exposes the PAT.
5. The frontend only talks to your backend through `VITE_API_URL`.

This keeps OpenMetadata access controlled on the server side.

## 6. Local Setup

### Clone the repository

```bash
git clone https://github.com/jaya6400/openmetadata-incident-bot.git
cd openmetadata-incident-bot
```

### Start the backend

```bash
cd server
npm install
npm run dev
```

### Start the frontend

```bash
cd client
npm install
npm run dev
```

### Backend environment variables

Create `server/.env`:

```env
PORT=3001
OPMD_URL=https://sandbox.open-metadata.org
OPMD_JWT_TOKEN=YOUR_OPENMETADATA_PAT
OWNER_EMAIL=owner@example.com
SLACK_BOT_TOKEN=YOUR_SLACK_BOT_TOKEN
SLACK_CHANNEL_ID=YOUR_SLACK_CHANNEL_ID
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

### Frontend environment variables

Create `client/.env`:

```env
VITE_API_URL=http://localhost:3001
VITE_OM_URL=https://sandbox.open-metadata.org
```

### Useful local URLs

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`
- Health Check: `http://localhost:3001/health`

## 7. Deployment

## Frontend Deployment

The frontend is intended to be deployed on Vercel.

Steps:

1. Import the `client` app into Vercel.
2. Set `VITE_API_URL` to your deployed backend URL.
3. Set `VITE_OM_URL` if needed.
4. Deploy and add the final link in the README.

Frontend link:

`ADD_VERCEL_LINK_HERE`

## Backend Deployment

The backend is deployed on Railway hosting platform.

Required environment variables:

- `PORT`
- `OPMD_URL`
- `OPMD_JWT_TOKEN`
- `OWNER_EMAIL`
- `SLACK_BOT_TOKEN`
- `SLACK_CHANNEL_ID`
- `GEMINI_API_KEY`

Important deployment note:

- Keep the OpenMetadata PAT only on the backend
- Never expose `OPMD_JWT_TOKEN` in the frontend

## 8. Screenshots

### Frontend UI

- Incident Feed desktop view
> ![Incident Feed](docs/screenshots/dashboard.PNG)
- Mobile responsive view
> ![Mobile View](docs/screenshots/mobile-responsive.png)
- Lineage page
> ![Lineage View](docs/screenshots/lineage-page.png)
- Owners page
> ![Owners View](docs/screenshots/owner-page.PNG)

### Slack App

- Slack incident alert message
> ![Slack Incident Alert](docs/screenshots/slack-data-quality-incident.png)
- Slack `/om-status` command output
> ![Slack Status Command](docs/screenshots/slack-command-om-status.png)
- Slack `/om-lineage` command output
> ![Slack Status Command](docs/screenshots/slack-command-om-lineage.png)
- Slack `/om-owner` command output
> ![Slack Status Command](docs/screenshots/slack-command-om-owner.png)

## 9. Coding Assistant used:
- Claude Code, VS code copilot
  
## 10. Author

**Jaya Dubey**

- Portfolio: [Link](https://jaya-dubey-resume.netlify.app/)
- LinkedIn: [Link](https://www.linkedin.com/in/jaya6400)

<div align="center">

Built for the [OpenMetadata Hackathon](https://www.wemakedevs.org/hackathons/openmetadata).

</div>
