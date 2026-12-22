import Joi from 'joi';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidSchema = Joi.string().pattern(UUID_REGEX).messages({ 'string.pattern.base': '{{#label}} must be a valid UUID' });

const clamp = (min, max) => (value) => Math.min(Math.max(value, min), max);
const pageSchema = Joi.number().integer().custom(clamp(1, 1000000)).default(1);
const limitSchema = (fallback, max = 30) =>
  Joi.number().integer().custom(clamp(1, max)).default(fallback);
const sortString = (values, fallback) =>
  Joi.string().custom((value) => (values.includes(value) ? value : fallback)).default(fallback);

const visibilitySchema = Joi.string().valid('public', 'connections').default('public');

const tagsSchema = Joi.array()
  .items(Joi.string().trim().lowercase().min(1).max(30))
  .max(5)
  .default([])
  .custom((arr) => [...new Set(arr)]);

export const createPostSchema = Joi.object({
  recipe_id: uuidSchema.required(),
  caption: Joi.string().trim().allow('').max(200).default('').optional(),
  body: Joi.string().allow('').max(2000).optional(),
  tags: tagsSchema,
  visibility: visibilitySchema
});

export const updatePostSchema = Joi.object({
  caption: Joi.string().trim().allow('').max(200).optional(),
  body: Joi.string().allow('').max(2000).optional(),
  tags: Joi.array()
    .items(Joi.string().trim().lowercase().min(1).max(30))
    .max(5)
    .optional()
    .custom((arr) => [...new Set(arr)]),
  visibility: Joi.string().valid('public', 'connections').optional(),
  refresh_snapshot: Joi.boolean().optional()
}).or('caption', 'body', 'tags', 'visibility', 'refresh_snapshot')
  .messages({
    'object.missing': 'At least one field must be provided'
  });

export const feedQuerySchema = Joi.object({
  tab: Joi.string().valid('discover', 'connections', 'saved').default('discover'),
  search: Joi.string().trim().allow('').max(100).optional(),
  cuisine_type: Joi.string().trim().allow('').max(100).optional(),
  difficulty: Joi.string().valid('easy', 'medium', 'hard').optional(),
  dietary_tag: Joi.string().trim().allow('').max(60).optional(),
  max_total_time: Joi.number().integer().min(0).max(1000).optional(),
  sort: sortString(['recent', 'popular'], 'recent'),
  page: pageSchema,
  limit: limitSchema(9, 30)
});

export const createCommentSchema = Joi.object({
  body: Joi.string().trim().min(1).max(1000).required(),
  parent_id: uuidSchema.optional()
});

export const updateCommentSchema = Joi.object({
  body: Joi.string().trim().min(1).max(1000).required()
});

export const connectRequestSchema = Joi.object({
  note: Joi.string().trim().allow('').max(300).optional()
});

export const respondConnectionSchema = Joi.object({
  action: Joi.string().valid('accepted', 'rejected').required()
});

export const connectionsQuerySchema = Joi.object({
  type: Joi.string().valid('incoming', 'outgoing', 'accepted').default('accepted'),
  page: pageSchema,
  limit: limitSchema(20, 30)
});

export const cooksQuerySchema = Joi.object({
  search: Joi.string().trim().allow('').max(100).optional(),
  sort: sortString(['popular', 'new'], 'popular'),
  page: pageSchema,
  limit: limitSchema(12, 30)
});

export const paginationQuerySchema = Joi.object({
  page: pageSchema,
  limit: limitSchema(20, 30)
});

export const notificationsQuerySchema = Joi.object({
  unread: Joi.boolean().default(false),
  page: pageSchema,
  limit: limitSchema(20, 30)
});
