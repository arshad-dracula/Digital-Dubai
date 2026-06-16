import { Component, type ReactNode } from "react";

interface State { hasError: boolean }

/**
 * Catches synchronous render errors from Cesium sub-components (most commonly
 * HMR cascade errors when the viewer is destroyed mid-render). On next render
 * cycle (or module hot-update) the boundary resets automatically.
 */
export class CesiumErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State { return { hasError: true }; }

  componentDidCatch(err: unknown) {
    // Log only in dev so HMR errors are visible but don't crash the app
    if (import.meta.env.DEV) console.warn("[CesiumErrorBoundary]", err);
  }

  componentDidUpdate(_: unknown, prev: State) {
    // Auto-reset after catching so HMR recovery works without a full reload
    if (prev.hasError) this.setState({ hasError: false });
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}
