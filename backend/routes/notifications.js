import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { communityWriteLimiter } from '../middleware/communityRateLimit.js';
import { validateQuery, uuidParam } from '../middleware/validate.js';
import { notificationsQuerySchema } from '../middleware/schemas/communitySchemas.js';
import * as notificationController from '../controllers/notificationController.js';

const router = express.Router();

router.use(authMiddleware);
router.use(communityWriteLimiter);

router.get('/', validateQuery(notificationsQuerySchema), notificationController.listNotifications);
router.get('/unread-count', notificationController.getUnreadCount);
router.post('/read-all', notificationController.markAllNotificationsRead);
router.post('/:id/read', uuidParam('id'), notificationController.markNotificationRead);

export default router;
