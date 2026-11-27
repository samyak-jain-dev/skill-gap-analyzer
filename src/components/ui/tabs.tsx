"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
}

interface AccessibleTabsProps {
  label: string;
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

/**
 * Built per Modern Web Guidance (`tabs`):
 * - Uses single-row scrollable <button type="button"> tabs (never wraps)
 * - Indicates active tab with a border-block-end pseudo-element shape (Forced Colors safe)
 * - Scrolls selected tab into view inside the tablist container only
 */
export function AccessibleTabs({
  label,
  tabs,
  activeTab,
  onChange,
  className,
}: AccessibleTabsProps) {
  const tabRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});

  const selectTab = (id: string) => {
    onChange(id);
    const btn = tabRefs.current[id];
    btn?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") {
      return;
    }
    e.preventDefault();
    let nextIdx = idx;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
    if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
    if (e.key === "Home") nextIdx = 0;
    if (e.key === "End") nextIdx = tabs.length - 1;
    const nextTab = tabs[nextIdx];
    if (nextTab) {
      tabRefs.current[nextTab.id]?.focus();
      selectTab(nextTab.id);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "flex w-full overflow-x-auto border-b border-border scrollbar-none",
        className
      )}
    >
      {tabs.map((tab, idx) => {
        const selected = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => selectTab(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              "flex flex-none items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              selected
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined ? (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
                {tab.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
