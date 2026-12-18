"use client";

import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Glasses,
  QrCode,
  Smartphone,
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface VrLaunchModalProps {
  open: boolean;
  configuredVrUrl: string | null;
  onClose: () => void;
}

/**
 * QR launch and Irusu smartphone headset setup modal.
 * Only renders a QR code for a validated public HTTPS URL (never localhost or session credentials).
 */
export function VrLaunchModal({
  open,
  configuredVrUrl,
  onClose,
}: VrLaunchModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) {
    return null;
  }

  async function handleCopy() {
    if (!configuredVrUrl || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(configuredVrUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vr-modal-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-cyan-400/25 bg-[#0F1E32] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
              <Glasses className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="vr-modal-heading"
                className="text-base font-semibold text-slate-50"
              >
                View in VR
              </h2>
              <p className="text-xs text-slate-400">
                Optional Irusu smartphone stereoscopic anatomy viewer
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close View in VR modal"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="mt-4 space-y-4 text-xs text-slate-300">
          {configuredVrUrl ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-cyan-400/25 bg-[#060D1B] p-4">
              <div className="rounded-xl bg-white p-3 shadow-md">
                <QRCodeSVG
                  value={configuredVrUrl}
                  size={176}
                  level="M"
                  includeMargin={false}
                  title="QR code for standalone BioScope mobile VR viewer"
                />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-cyan-200">
                <QrCode className="size-3.5" aria-hidden="true" />
                <span>Scan with your smartphone camera to launch VR mode</span>
              </div>
              <code className="max-w-full truncate rounded-lg border border-slate-700 bg-[#0B1728] px-2.5 py-1 font-mono text-[11px] text-slate-200">
                {configuredVrUrl}
              </code>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopy}
                >
                  {copied ? (
                    <>
                      <Check className="size-3.5 text-teal-300" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" aria-hidden="true" />
                      Copy viewer link
                    </>
                  )}
                </Button>
                <a
                  href={configuredVrUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-cyan-400 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  Open viewer
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : (
            <div
              role="status"
              className="space-y-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-amber-100"
            >
              <div className="flex items-center gap-2 font-semibold text-amber-200">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                Standalone VR URL Not Configured
              </div>
              <p className="leading-relaxed text-amber-100/90">
                Set{" "}
                <code className="rounded bg-[#060D1B] px-1.5 py-0.5 font-mono text-[11px] text-cyan-200">
                  NEXT_PUBLIC_VR_URL
                </code>{" "}
                to your deployed HTTPS standalone VR viewer (for example,{" "}
                <span className="font-mono">vr-viewer/</span> deployed on
                Vercel). Localhost URLs, authentication cookies, and private
                research data are never embedded in QR codes.
              </p>
            </div>
          )}

          {/* Setup Instructions */}
          <div className="space-y-2 rounded-xl border border-cyan-400/15 bg-[#081224] p-3.5">
            <p className="flex items-center gap-1.5 font-semibold text-slate-100">
              <Smartphone className="size-3.5 text-cyan-300" aria-hidden="true" />
              Irusu Smartphone Setup Steps
            </p>
            <ol className="list-decimal space-y-1 pl-4 text-slate-300">
              <li>Scan the QR code above or open the HTTPS viewer link on your phone.</li>
              <li>Rotate the phone horizontally into landscape orientation.</li>
              <li>Tap Enable Motion Tracking if your browser prompts for sensor access.</li>
              <li>Tap Start VR, adjust eye separation if needed, and insert into headset.</li>
              <li>Remove headset and tap Exit VR anytime if you feel discomfort.</li>
            </ol>
          </div>

          {/* Compatibility */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#060D1B] px-3.5 py-2.5 text-[11px] text-slate-400">
            <span>
              Public educational models only. Touch-drag orbit works automatically
              when gyroscope sensors are unavailable.
            </span>
            <Badge variant="slate" className="text-[10px]">
              HTTPS Required for Motion Sensors
            </Badge>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
