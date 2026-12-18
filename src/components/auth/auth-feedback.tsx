import { AlertCircle, CheckCircle2, Info } from "lucide-react";

interface AuthFeedbackProps {
  status: "idle" | "error" | "success" | "info";
  message: string;
}

export function AuthFeedback({ status, message }: AuthFeedbackProps) {
  if (status === "idle" || !message) {
    return null;
  }

  const styles =
    status === "error"
      ? "border-red-400/35 bg-red-500/10 text-red-100"
      : status === "success"
        ? "border-teal-400/35 bg-teal-500/10 text-teal-100"
        : "border-cyan-400/30 bg-cyan-500/10 text-cyan-100";

  const Icon =
    status === "error"
      ? AlertCircle
      : status === "success"
        ? CheckCircle2
        : Info;

  return (
    <div
      role={status === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed ${styles}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
