const stripTrailingSlashes = (value) => value.replace(/\/+$/, "");

export const getBackendUrl = () => {
  const fallback = `http://localhost:${process.env.PORT || 5001}`;
  const raw = process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || fallback;
  return stripTrailingSlashes(raw);
};

export const getFrontendUrl = () =>
  stripTrailingSlashes(process.env.FRONTEND_URL || "http://localhost:5173");
