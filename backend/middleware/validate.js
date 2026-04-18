import Joi from 'joi';
import sanitizeHtml from 'sanitize-html';

const sanitizeValue = (value) => {
  if (typeof value === 'string') {
    return sanitizeHtml(value, {
      allowedTags: [],
      allowedAttributes: {}
    }).trim();
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, val]) => [key, sanitizeValue(val)]));
  }

  return value;
};

export const validateBody = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
    convert: true
  });

  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: error.details.map((detail) => detail.message)
    });
  }

  req.body = sanitizeValue(value);
  next();
};

export const commonRules = {
  trimmedString: Joi.string().trim(),
  cleanEmail: Joi.string().trim().lowercase().email(),
  strongPassword: Joi.string()
    .min(8)
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d\s])[\S]+$/, 'strong password')
    .messages({
      'string.pattern.name':
        'Password must include uppercase, lowercase, number, special character, and no spaces'
    })
};
