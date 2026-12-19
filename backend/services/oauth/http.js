const REQUEST_TIMEOUT_MS = 10_000;

export const fetchJson = async (url, options, label) => {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail =
      data?.error_description || data?.error || data?.message || `HTTP ${response.status}`;
    throw new Error(`${label} failed: ${detail}`);
  }

  return data;
};
