/**
 * Shared "broadcast to Unreal" transport, used by every bridge module
 * (navigation, filters, layers, scenario planner, UI panels).
 */
export function emitToUnreal(event: string, payload: unknown) {
  const json = JSON.stringify(payload);
  const w = window as any;

  if (w.ue?.interface?.broadcast) {
    try {
      w.ue.interface.broadcast(event, json);
    } catch {
      /* UE plugin not present */
    }
  }

  if (w.ue?.interface?.call) {
    try {
      w.ue.interface.call(event, json);
    } catch {
      /* alternate UE binding */
    }
  }

  if (w.chrome?.webview?.postMessage) {
    w.chrome.webview.postMessage({ event, ...(payload as object) });
  }

  window.dispatchEvent(new CustomEvent(`dd-event:${event}`, { detail: payload }));
}
