import Joi from 'joi';
import sanitizeHtml from 'sanitize-html';

// Passwords must be stored exactly as the user typed them. Sanitizing or trimming
// them would silently change the credential and break login/reset flows.
const PASSWORD_FIELDS = new Set(['password', 'newPassword', 'currentPassword', 'confirmPassword']);

const sanitizeValue = (value, key) => {
  if (PASSWORD_FIELDS.has(key)) {
    return value;
  }

  if (typeof value === 'string') {
    return sanitizeHtml(value, {
      allowedTags: [],
      allowedAttributes: {}
    }).trim();
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([childKey, val]) => [childKey, sanitizeValue(val, childKey)])
    );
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
  // Keep the rule intentionally simple: any characters are allowed as long as
  // the password has at least 6 characters. Do not require uppercase letters,
  // numbers, or special characters.
  strongPassword: Joi.string()
    .min(6)
    .max(128)
    .messages({
      'string.min': 'Password must be at least 6 characters',
      'string.max': 'Password must be at most 128 characters'
    })
};

// Validate query string parameters without touching req.body.
export const validateQuery = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.query, {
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

  const sanitized = sanitizeValue(value);
  req.validatedQuery = sanitized;

  // Express 5 exposes req.query via a getter; redefine it safely for consumers
  // that still read req.query directly.
  try {
    Object.defineProperty(req, 'query', {
      value: sanitized,
      writable: true,
      configurable: true,
      enumerable: true
    });
  } catch {
    // Controllers also read req.validatedQuery as a fallback.
  }

  next();
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const uuidParam = (paramName = 'id') => (req, res, next) => {
  const rawValue = req.params?.[paramName];
  if (!UUID_REGEX.test(String(rawValue || ''))) {
    return res.status(400).json({
      success: false,
      message: `Invalid ${paramName}`
    });
  }
  next();
};

export const validateParams = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.params, {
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

  req.params = value;
  next();
};
