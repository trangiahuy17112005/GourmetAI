import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { communityWriteLimiter } from '../middleware/communityRateLimit.js';
import { validateBody, validateQuery, uuidParam } from '../middleware/validate.js';
import {
  createPostSchema,
  updatePostSchema,
  feedQuerySchema,
  createCommentSchema,
  updateCommentSchema,
  connectRequestSchema,
  respondConnectionSchema,
  connectionsQuerySchema,
  cooksQuerySchema,
  paginationQuerySchema
} from '../middleware/schemas/communitySchemas.js';
import * as communityController from '../controllers/communityController.js';
import * as commentController from '../controllers/communityCommentController.js';
import * as cookController from '../controllers/cookController.js';
import * as connectionController from '../controllers/connectionController.js';
import { blockUser, unblockUser } from '../controllers/messageController.js';

const router = express.Router();

router.use(authMiddleware);
router.use(communityWriteLimiter);

// Feed & posts
router.get('/feed', validateQuery(feedQuerySchema), communityController.getFeed);
router.post('/posts', validateBody(createPostSchema), communityController.createPost);
router.get('/posts/:id', uuidParam('id'), communityController.getPostById);
router.put('/posts/:id', uuidParam('id'), validateBody(updatePostSchema), communityController.updatePost);
router.delete('/posts/:id', uuidParam('id'), communityController.deletePost);
router.post('/posts/:id/like', uuidParam('id'), communityController.likePost);
router.post('/posts/:id/save', uuidParam('id'), communityController.savePost);
router.post('/posts/:id/import', uuidParam('id'), communityController.importPost);

// Comments
router.get('/posts/:id/comments', uuidParam('id'), validateQuery(paginationQuerySchema), commentController.listComments);
router.post('/posts/:id/comments', uuidParam('id'), validateBody(createCommentSchema), commentController.createComment);
router.put('/comments/:id', uuidParam('id'), validateBody(updateCommentSchema), commentController.updateComment);
router.delete('/comments/:id', uuidParam('id'), commentController.deleteComment);

// Cooks & connections
router.get('/cooks', validateQuery(cooksQuerySchema), cookController.listCooks);
router.get('/cooks/:id', uuidParam('id'), cookController.getCookById);
router.post('/cooks/:id/connect', uuidParam('id'), validateBody(connectRequestSchema), connectionController.sendConnectionRequest);
router.get('/connections', validateQuery(connectionsQuerySchema), connectionController.listConnections);
router.patch('/connections/:id/respond', uuidParam('id'), validateBody(respondConnectionSchema), connectionController.respondToConnection);
router.delete('/connections/:id', uuidParam('id'), connectionController.removeConnection);
router.post('/cooks/:id/block', uuidParam('id'), blockUser);
router.delete('/cooks/:id/block', uuidParam('id'), unblockUser);

export default router;
