import Joi from 'joi';

export const sendMessageSchema = Joi.object({
  body: Joi.string().trim().min(1).max(2000).required()
});

export const beforeMessageQuerySchema = Joi.object({
  before: Joi.string().isoDate().optional()
});
