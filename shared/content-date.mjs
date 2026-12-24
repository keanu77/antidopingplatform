export const CONTENT_TIME_ZONE = 'Asia/Taipei';
const contentDateFormatter = new Intl.DateTimeFormat('en', {
  timeZone: CONTENT_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});

// Content validity and review deadlines use Taiwan time in both browser and API.
// This is separate from an event's in-/out-of-competition timing.
export function calendarDate(now = new Date()) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) return null;
  const parts = Object.fromEntries(contentDateFormatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

// The site opened on the 2027 edition ahead of its start date (editor's decision,
// 2026-12-25), so rules are never picked for an earlier day unless a reader enters
// one. From 2027-01-01 this is simply today. Reminders, licence expiry and
// "in force" labels must keep using calendarDate.
export const RULES_OPEN_FROM = '2027-01-01';
export const rulesDateFor = (date) => (date && date < RULES_OPEN_FROM ? RULES_OPEN_FROM : date);
export const rulesDate = (now = new Date()) => rulesDateFor(calendarDate(now));

// Taiwan's platform date boundary is midnight UTC+08:00, regardless of host TZ.
export function nextContentDateBoundary(now = new Date()) {
  const date = calendarDate(now);
  return date ? new Date(Date.parse(`${date}T00:00:00+08:00`) + 24 * 60 * 60 * 1000) : null;
}
