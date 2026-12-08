/**
 * Generate a concise conversation title from the first user message.
 */
export const generateTitleFromMessage = (text) => {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return 'New Chat';
  if (normalized.length <= 48) return normalized;
  const truncated = normalized.slice(0, 48);
  const lastSpace = truncated.lastIndexOf(' ');
  return `${(lastSpace > 24 ? truncated.slice(0, lastSpace) : truncated).trim()}...`;
};

/**
 * Redact potential API key strings from error messages before logging or sending to client.
 */
export const redactSecrets = (text) => {
  return String(text || '').replace(/\b(sk-|gsk_|AIza)[A-Za-z0-9_-]+/g, '[REDACTED]');
};

/**
 * Escape special regex characters for safe MongoDB regex search queries.
 */
export const escapeRegex = (str) => {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};
