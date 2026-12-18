"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface WebGlErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface WebGlErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Error boundary isolating WebGL / GLTF rendering errors from the rest of the workspace.
 */
export class WebGlErrorBoundary extends Component<
  WebGlErrorBoundaryProps,
  WebGlErrorBoundaryState
> {
  state: WebGlErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): WebGlErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Unable to initialise the 3D anatomy renderer.",
    };
  }

  componentDidCatch() {
    // Error UI provides safe fallback recovery without logging sensitive context.
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: "" });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex h-full min-h-[360px] flex-col items-center justify-center gap-3 rounded-xl border border-amber-400/25 bg-[#081224]/90 p-6 text-center"
        >
          <AlertTriangle className="size-8 text-amber-300" aria-hidden="true" />
          <div className="max-w-md space-y-1">
            <p className="text-sm font-semibold text-slate-100">
              3D Anatomy Renderer Unavailable
            </p>
            <p className="text-xs text-slate-300">
              {this.state.message}. Educational organ notes remain accessible in
              the right reference panel.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={this.handleRetry}>
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Retry 3D Viewer
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
