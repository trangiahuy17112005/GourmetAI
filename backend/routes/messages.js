import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { validateBody, validateQuery, uuidParam } from '../middleware/validate.js';
import { sendMessageSchema, beforeMessageQuerySchema } from '../middleware/schemas/messageSchemas.js';
import * as messageController from '../controllers/messageController.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/conversations', messageController.listConversations);
router.get('/:conversationId', uuidParam('conversationId'), validateQuery(beforeMessageQuerySchema), messageController.listMessages);
router.post('/:userId', uuidParam('userId'), validateBody(sendMessageSchema), messageController.sendMessage);
router.post('/:conversationId/read', uuidParam('conversationId'), messageController.markRead);

export default router;
