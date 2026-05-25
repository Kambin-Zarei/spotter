import axios from 'axios';

function collectStrings(v: unknown): string[] {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v))
    return v.filter((x): x is string => typeof x === 'string');
  if (typeof v === 'object' && v)
    return Object.values(v).flatMap(collectStrings);
  return [];
}
export function extractErrorMessage(e: unknown): string[] {
  if (!axios.isAxiosError(e)) {
    return ['A problem has occurred, please try again later.'];
  }
  const data = e.response?.data as Record<string, unknown> | undefined;
  if (!data) {
    return ['A problem has occurred, please try again later.'];
  }
  if (typeof data.message === 'string') {
    return [data.message];
  }
  if (typeof data.msg === 'string') {
    return [data.msg];
  }
  if (typeof data.errors === 'object' && data.errors) {
    const msgs = collectStrings(data.errors);
    if (msgs.length > 0) return msgs;
  }
  return ['A problem has occurred, please try again later.'];
}
