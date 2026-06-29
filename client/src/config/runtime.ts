/** True when the widget should use bundled mock data (no /api server). */
export function useMockDataOnly(): boolean {
  if (import.meta.env.VITE_USE_API === "true") return false;
  if (import.meta.env.VITE_USE_API === "false") return true;
  // Production builds are packaged for UE5 / offline file:// use.
  if (import.meta.env.PROD) return true;
  if (typeof window !== "undefined" && window.location.protocol === "file:") return true;
  return false;
}
