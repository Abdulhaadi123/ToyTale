"use client";

import { Component, type ReactNode } from "react";

interface Props {
  fallback: ReactNode;
  children: ReactNode;
}

/** If WebGL or a 3D scene fails for any reason, fall back to the 2D version. */
export class Boundary3D extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  private tries = 0;
  private timer = 0;

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentWillUnmount() {
    window.clearTimeout(this.timer);
  }

  componentDidCatch(error: unknown) {
    // a scene that failed once (often a graphics context the browser took back) gets two more tries before the flat tiles stay
    if (this.tries < 2) {
      this.tries += 1;
      this.timer = window.setTimeout(() => this.setState({ failed: false }), this.tries * 2500);
    }
    if (process.env.NODE_ENV !== "production") {
      console.warn("[3D] scene failed, showing fallback", error);
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
