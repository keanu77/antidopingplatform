import { useEffect, useState } from 'react';
import { calendarDate, nextContentDateBoundary } from '../../../shared/content-date.mjs';

// Taiwan calendar date that follows midnight and tab resumption, so a page left
// open across a rule-year boundary does not keep showing the old edition.
export default function useContentDate() {
  const [asOf, setAsOf] = useState(() => calendarDate());
  useEffect(() => {
    const refresh = () => setAsOf(calendarDate());
    const timer = window.setTimeout(refresh, nextContentDateBoundary(new Date()).getTime() - Date.now() + 50);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearTimeout(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [asOf]);
  return asOf;
}
