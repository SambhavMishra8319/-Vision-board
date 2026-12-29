import { cn } from "cn";
import { CircleCheck, CircleDashed, CirclePause, CirclePlay } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { GOAL_STATUSES, PRIORITIES } from "@/lib/constants";
import type { GoalStatus, Priority } from "@/types";

const ICONS = { not_started: CircleDashed, in_progress: CirclePlay, completed: CircleCheck, paused: CirclePause };

export function StatusBadge({ status }: { status: GoalStatus }) {
  const Icon = ICONS[status];
  return (
    <Badge variant="outline" className={cn("gap-1 font-normal", status === "completed" && "text-success")}>
      <Icon className="size-3" aria-hidden="true" />
      {GOAL_STATUSES[status]}
    </Badge>
  );
}

export function PriorityLabel({ priority }: { priority: Priority }) {
  if (priority === "medium") return null;
  return (
    <span className={cn("text-xs", priority === "high" ? "text-destructive font-medium" : "text-muted-foreground")}>
      {PRIORITIES[priority]} priority
    </span>
  );
}

export function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("bg-brand-soft h-1.5 overflow-hidden rounded-full", className)}
    >
      <div className="bg-brand h-full rounded-full transition-[width] duration-500" style={{ width: `${value}%` }} />
    </div>
  );
}
