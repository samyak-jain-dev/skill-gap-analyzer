"use client";

import * as React from "react";
import { Bell, CheckCheck, ArrowRight } from "lucide-react";
import { DashboardPayload, DashboardSectionId, NotificationDTO } from "@/types/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface NotificationsSectionProps {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
  onNavigate: (section: DashboardSectionId) => void;
}

export function NotificationsSection({
  data,
  onRefresh,
  onNavigate,
}: NotificationsSectionProps) {
  const [filter, setFilter] = React.useState<"ALL" | "UNREAD">("ALL");

  const markRead = async (notificationId?: string) => {
    await fetch("/api/v1/automations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        notificationId ? { notificationId } : { markAllRead: true }
      ),
    });
    await onRefresh();
  };

  const handleActionJump = async (n: NotificationDTO) => {
    if (!n.isRead) {
      await markRead(n.id);
    }
    if (n.actionUrl?.includes("section=")) {
      const sec = n.actionUrl.split("section=")[1] as DashboardSectionId;
      if (sec) onNavigate(sec);
    }
  };

  const items =
    filter === "UNREAD"
      ? data.notifications.filter((n) => !n.isRead)
      : data.notifications;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              <span>Automation 6: Career Readiness & Trend Alerts</span>
            </CardTitle>
            <CardDescription>
              Proactive alerts when readiness crosses milestones, new job skills emerge, or weekly
              reports complete
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={filter === "ALL" ? "default" : "outline"}
              onClick={() => setFilter("ALL")}
            >
              All ({data.notifications.length})
            </Button>
            <Button
              size="sm"
              variant={filter === "UNREAD" ? "default" : "outline"}
              onClick={() => setFilter("UNREAD")}
            >
              Unread ({data.unreadNotificationCount})
            </Button>
            {data.unreadNotificationCount > 0 ? (
              <Button size="sm" variant="ghost" onClick={() => void markRead()}>
                <CheckCheck className="h-4 w-4" />
                <span>Mark All Read</span>
              </Button>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No notifications in this view.
            </p>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                  n.isRead
                    ? "border-border bg-card opacity-80"
                    : "border-primary/40 bg-primary/5"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        n.severity === "SUCCESS"
                          ? "success"
                          : n.severity === "WARNING"
                          ? "warning"
                          : n.severity === "CRITICAL"
                          ? "destructive"
                          : "default"
                      }
                    >
                      {n.type.replace(/_/g, " ")}
                    </Badge>
                    {!n.isRead ? <Badge variant="outline">New</Badge> : null}
                    <span className="text-xs text-muted-foreground">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-foreground">{n.title}</div>
                  <p className="text-xs text-muted-foreground">{n.message}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {n.actionLabel ? (
                    <Button size="sm" variant="outline" onClick={() => void handleActionJump(n)}>
                      <span>{n.actionLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                  {!n.isRead ? (
                    <Button size="sm" variant="ghost" onClick={() => void markRead(n.id)}>
                      Mark Read
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
