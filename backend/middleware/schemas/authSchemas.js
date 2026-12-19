import Joi from 'joi';
import { commonRules } from '../validate.js';

export const registerSchema = Joi.object({
  name: commonRules.trimmedString.min(2).max(100).required(),
  email: commonRules.cleanEmail.required(),
  password: commonRules.strongPassword.required()
});

export const loginSchema = Joi.object({
  email: commonRules.cleanEmail.required(),
  password: Joi.string().min(1).required()
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().min(1).required(),
  newPassword: commonRules.strongPassword.required()
});

export const requestResetSchema = Joi.object({
  email: commonRules.cleanEmail.required()
});

export const confirmResetSchema = Joi.object({
  token: Joi.string().trim().hex().length(64).required(),
  newPassword: commonRules.strongPassword.required()
});
