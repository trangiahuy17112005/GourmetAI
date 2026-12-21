import Joi from 'joi';
import { commonRules } from '../validate.js';

const preferenceArray = Joi.array().items(commonRules.trimmedString.max(60)).max(50).default([]);

export const updateProfileSchema = Joi.object({
  name: commonRules.trimmedString.min(2).max(100).optional(),
  email: commonRules.cleanEmail.optional(),
  bio: Joi.string().trim().allow('').max(280).optional()
}).or('name', 'email', 'bio');

export const updatePreferencesSchema = Joi.object({
  dietary_restrictions: preferenceArray,
  allergies: preferenceArray,
  preferred_cuisines: preferenceArray,
  default_servings: Joi.number().integer().min(1).max(20).optional(),
  measurement_unit: Joi.string().valid('metric', 'imperial').optional()
});
