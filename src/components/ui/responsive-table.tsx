import * as React from "react";
import { cn } from "@/lib/utils";

interface ResponsiveTableProps {
  caption: string;
  hideCaptionVisually?: boolean;
  headers: string[];
  rows: Array<{
    key: string;
    rowHeader: React.ReactNode;
    cells: React.ReactNode[];
  }>;
  className?: string;
}

/**
 * Built per Modern Web Guidance (`responsive-table`):
 * - Scrollable region with tabindex="0" and aria-labelledby referencing caption
 * - Sticky thead + sticky row header (tbody th)
 * - Uses @container (width < 600px) to stack into accessible labeled cards
 */
export function ResponsiveTable({
  caption,
  hideCaptionVisually = true,
  headers,
  rows,
  className,
}: ResponsiveTableProps) {
  const captionId = React.useId();

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className={cn(
        "mwg-table-wrapper rounded-xl border border-border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <table className="mwg-table text-left text-sm">
        <caption
          id={captionId}
          className={cn(
            hideCaptionVisually
              ? "sr-only"
              : "px-4 py-3 text-left text-sm font-medium text-muted-foreground"
          )}
        >
          {caption}
        </caption>
        <thead className="bg-muted/90 text-xs uppercase tracking-wider text-muted-foreground backdrop-blur">
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col" className="border-b border-border px-4 py-3 font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.key} className="transition-colors hover:bg-muted/40">
              <th scope="row" className="px-4 py-3 font-medium text-foreground">
                {row.rowHeader}
              </th>
              {row.cells.map((cell, idx) => (
                <td
                  key={idx}
                  data-col-label={headers[idx + 1] || ""}
                  className="px-4 py-3 text-foreground/90"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
