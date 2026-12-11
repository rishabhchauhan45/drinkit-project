import express from 'express';
import { ghlWebhookController } from '../controllers/ghlWebhookController';

const router = express.Router();

router.post('/ghl', ghlWebhookController.handleGhlWebhook);

export default router;
