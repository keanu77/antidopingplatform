import { useEffect, useState } from 'react';
import { calendarDate, nextContentDateBoundary, rulesDateFor } from '../../../shared/content-date.mjs';

// Taiwan calendar date that follows midnight and tab resumption, so a page left
// open across a rule-year boundary does not keep showing the old edition.
export function useToday() {
  const [today, setToday] = useState(() => calendarDate());
  useEffect(() => {
    const refresh = () => setToday(calendarDate());
    const timer = window.setTimeout(refresh, nextContentDateBoundary(new Date()).getTime() - Date.now() + 50);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearTimeout(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [today]);
  return today;
}

/** Date the page picks its rules for; see RULES_OPEN_FROM. */
export default function useContentDate() {
  return rulesDateFor(useToday());
}
