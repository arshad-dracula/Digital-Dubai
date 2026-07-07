import { useEffect, useState } from "react";

/** True when `?debug` is present in the URL (shows lighting debug controls). */
export function isDebugMode(): boolean {
  return typeof window !== "undefined" && window.location.search.includes("debug");
}

export function useDebugMode(): boolean {
  const [debug, setDebug] = useState(isDebugMode);
  useEffect(() => {
    setDebug(isDebugMode());
    const onPop = () => setDebug(isDebugMode());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  return debug;
}

/** Call once at startup to enable debug-hidden elements via body class. */
export function initDebugModeClass() {
  if (isDebugMode()) document.body.classList.add("debug-mode");
}
