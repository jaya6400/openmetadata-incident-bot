import { Router } from 'express';
import { handleWebhook } from '../controllers/webhookController.js';
import { handleSlashCommand } from '../controllers/slashController.js';
import { listIncidents, getOMIncidents, getLineage, getOwners } from '../controllers/incidentController.js';

const router = Router();

router.post('/api/webhook',       handleWebhook);
router.post('/api/slack/commands', handleSlashCommand);
router.get('/api/incidents',      listIncidents);
router.get('/api/om-incidents',   getOMIncidents);
router.get('/api/lineage',        getLineage);
router.get('/api/owners',         getOwners);

export default router;