export let navigateFn: ((path: string) => void) | null = null;
export function setNavigate(fn: typeof navigateFn) {
  navigateFn = fn;
}
export function redirect(path: string) {
  navigateFn?.(path);
}
