// Small formatting and masking helpers. Privacy rules: mask phone numbers and UPI IDs,
// never show a full Aadhaar number.

/** Mask a UPI ID: "sample***@upi". Already masked input stays as it is. */
export function maskUpi(upi = '') {
  const [name, bank] = String(upi).split('@');
  if (!bank) return '*****';
  const head = name.slice(0, 3);
  return `${head}***@${bank}`;
}

/** Mask a phone number: keep at most the last 2 digits. */
export function maskPhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length < 4) return '*****';
  return `+91 ***** ${digits.slice(-2)}`;
}

/** Show only the last 4 digits of an Aadhaar number, never the full number. */
export function maskAadhaarLast4(aadhaar = '') {
  const digits = String(aadhaar).replace(/\D/g, '');
  return digits.length >= 4 ? `XXXX XXXX ${digits.slice(-4)}` : 'XXXX XXXX XXXX';
}

/** Format rupees as "Rs 4,200" (no rupee symbol so text stays simple). */
export function formatRs(amount) {
  const n = Number(amount) || 0;
  return `Rs ${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

/** Short relative time like "2h", "3d". Uses a fixed "now" for stable mocks. */
export function timeAgo(iso, now = new Date()) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diff = Math.max(0, now.getTime() - then);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return `${Math.floor(days / 30)}mo`;
}

/** Title for report statuses. */
export const REPORT_STATUS_LABELS = {
  submitted: 'Submitted',
  notice_sent: 'Notice sent',
  awaiting_reply: 'Awaiting reply',
  in_review: 'In review',
  dismissed: 'Dismissed',
  resolved: 'Resolved',
  confirmed: 'Confirmed',
};

/** Format a date like "12 Dec 2026". */
export function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Format a date and time like "12 Dec, 10:15". */
export function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${day}, ${time}`;
}

/** Title for seller tiers. */
export const TIER_LABELS = {
  unverified: 'Unverified',
  verified: 'Verified',
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
};
