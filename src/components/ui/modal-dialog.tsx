"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  lightDismiss?: boolean;
}

/**
 * Native <dialog> modal built per Modern Web Guidance (`dialog`):
 * - Uses native showModal() (no redundant role="dialog" or aria-modal)
 * - Labels with aria-labelledby pointing to a level-1 heading inside the dialog scope
 * - Resets dialog.returnValue on close
 * - Implements pointerdown + pointerup outside-rect check fallback for Safari where closedby="any" is unsupported
 */
export function ModalDialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
  lightDismiss = true,
}: ModalDialogProps) {
  const dialogRef = React.useRef<HTMLDialogElement | null>(null);
  const titleId = React.useId();
  const descId = React.useId();

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    // Fallback for browsers without native closedby="any" support (e.g. Safari)
    let cleanupLightDismiss: (() => void) | undefined;
    if (lightDismiss && typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupLightDismiss = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupLightDismiss?.();
    };
  }, [lightDismiss, onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      {...({ closedby: lightDismiss ? "any" : "closerequest" } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      className={cn(
        "m-auto w-[min(94vw,42rem)] rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-2xl open:block",
        className
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
        <div>
          <h1 id={titleId} className="text-lg font-semibold tracking-tight">
            {title}
          </h1>
          {description ? (
            <p id={descId} className="mt-1 text-sm text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[78vh] overflow-y-auto p-6">{children}</div>
    </dialog>
  );
}
