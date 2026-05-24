import axios from 'axios';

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
  if (typeof data.errors === 'object' && data.errors) {
    const json = (data.errors as Record<string, unknown>).json;
    if (typeof json === 'object' && json) {
      const msgs = Object.values(json as Record<string, unknown>)
        .flat()
        .filter((m): m is string => typeof m === 'string');
      if (msgs.length > 0) {
        return msgs;
      }
    }
  }
  return ['A problem has occurred, please try again later.'];
}
