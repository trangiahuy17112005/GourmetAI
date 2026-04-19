const JSON_METHODS = new Set(['POST', 'PUT', 'PATCH']);

export const requireJsonContentType = (req, res, next) => {
  if (!JSON_METHODS.has(req.method)) {
    return next();
  }

  if (req.path === '/api/auth/refresh') {
    return next();
  }

  const contentType = req.headers['content-type'] || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return res.status(415).json({
      success: false,
      message: 'Content-Type must be application/json'
    });
  }

  return next();
};
