// Content filter for community posts and replies.
// Blocks phone numbers, UPI IDs and address-like text.

const PATTERNS = [
  { name: 'phone', regex: /(?:\+?91[\s-]?)?[6-9]\d{9}/ },
  { name: 'upi', regex: /[a-zA-Z0-9._-]+@[a-zA-Z]{2,}/ },
  { name: 'address', regex: /\b\d{1,5}\b[^.]{0,40}\b(road|street|lane|nagar|colony|sector|block|phase|flat|house|apartment|apt|building)\b/i },
];

export function findBlockedContent(text = '') {
  const found = [];
  for (const pattern of PATTERNS) {
    if (pattern.regex.test(text)) found.push(pattern.name);
  }
  // reset regex lastIndex for global? none global, but safe
  return found;
}

export function isAllowedPost(text = '') {
  return findBlockedContent(text).length === 0;
}