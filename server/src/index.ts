import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import 'dotenv/config';
import router from './routes/index.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(router);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'openmetadata-incident-bot' });
});

app.listen(PORT, () => {
  console.log(`🚀 Incident Bot running on http://localhost:${PORT}`);
});