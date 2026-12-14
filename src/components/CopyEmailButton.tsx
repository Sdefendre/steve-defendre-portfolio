"use client";

import {
  CheckCircleIcon,
  ClipboardDocumentIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useId, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { useHydrated } from "@/lib/useHydrated";

interface CopyEmailButtonProps {
  email: string;
  className?: string;
}

export function CopyEmailButton({ email, className }: CopyEmailButtonProps) {
  const hydrated = useHydrated();
  const statusId = useId();
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const consecutiveFailures = useRef(0);
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const [failureAnnouncement, setFailureAnnouncement] = useState(0);

  useEffect(() => {
    return () => {
      if (resetTimer.current) {
        clearTimeout(resetTimer.current);
      }
    };
  }, []);

  async function handleCopy() {
    if (resetTimer.current) {
      clearTimeout(resetTimer.current);
    }

    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      announceFailure();
      return;
    }

    try {
      await navigator.clipboard.writeText(email);
      consecutiveFailures.current = 0;
      setStatus("copied");
      resetTimer.current = setTimeout(() => setStatus("idle"), 2500);
    } catch {
      announceFailure();
    }
  }

  function announceFailure() {
    consecutiveFailures.current += 1;
    setFailureAnnouncement(consecutiveFailures.current);
    setStatus("error");
  }

  const isCopied = status === "copied";
  const isError = status === "error";
  const statusMessage = isCopied
    ? `${email} copied to clipboard.`
    : isError
      ? `Copy attempt ${failureAnnouncement} failed. Select the address above and copy it manually.`
      : "Copy the email address to keep it handy.";

  return (
    <div className="flex min-w-0 flex-col items-stretch gap-2 sm:items-center">
      <button
        type="button"
        disabled={!hydrated}
        onClick={handleCopy}
        aria-describedby={statusId}
        className={`focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-6 text-sm font-bold text-[var(--foreground)] transition-[transform,background-color] duration-300 enabled:hover:-translate-y-1 enabled:hover:bg-[var(--surface-elevated)] active:translate-y-0 disabled:opacity-60 ${className ?? ""}`}
      >
        {isCopied ? (
          <CheckCircleIcon aria-hidden="true" className="h-5 w-5 text-emerald-400" />
        ) : isError ? (
          <ExclamationCircleIcon aria-hidden="true" className="h-5 w-5 text-amber-400" />
        ) : (
          <ClipboardDocumentIcon aria-hidden="true" className="h-5 w-5" />
        )}
        <span>{isCopied ? "Copied" : isError ? "Try copy again" : "Copy email"}</span>
      </button>
      <p
        id={statusId}
        role={isError ? "alert" : "status"}
        aria-live={isError ? "assertive" : "polite"}
        className={cx(
          "max-w-xs text-center text-xs leading-5",
          isCopied && "text-emerald-300",
          isError && "text-amber-300",
          status === "idle" && "text-[var(--muted)]",
        )}
      >
        {statusMessage}
      </p>
    </div>
  );
}
