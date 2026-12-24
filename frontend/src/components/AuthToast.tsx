"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useState } from "react";

interface AuthToastProps {
  message: string;
  variant: "error" | "success";
}

export function AuthToast({ message, variant }: AuthToastProps) {
  const [dismissed, setDismissed] = useState(false);
  const isError = variant === "error";
  const Icon = isError ? CircleAlert : CircleCheck;

  if (dismissed) {
    return null;
  }

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`fixed right-4 top-20 z-[60] flex w-[calc(100%-2rem)] max-w-sm items-start gap-3 rounded-xl border bg-surface p-4 shadow-xl ${
        isError
          ? "border-rose-brand/40 text-rose-brand"
          : "border-emerald-brand/40 text-emerald-brand"
      }`}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <p className="flex-1 text-sm font-medium text-foreground">{message}</p>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => setDismissed(true)}
        className="rounded-md p-1 text-muted transition hover:bg-elevated hover:text-foreground"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
