"use client";

import { cn } from "cn";
import { Pencil, Target, Trash2 } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RowMenu } from "@/components/shared/row-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { PriorityLabel } from "@/features/goals/goal-bits";
import { useAction } from "@/hooks/use-action";
import { type DateString, relativeDay } from "@/lib/dates";
import type { Option, TaskWithGoal } from "@/types";
import { completeTask, deleteTask } from "./actions";
import { TaskDialog } from "./task-dialog";

export function TaskList({ tasks, goals, today }: { tasks: TaskWithGoal[]; goals: Option[]; today: DateString }) {
  return (
    <ul className="divide-y">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} goals={goals} today={today} />
      ))}
    </ul>
  );
}

function TaskRow({ task, goals, today }: { task: TaskWithGoal; goals: Option[]; today: DateString }) {
  const { run } = useAction();
  const [, startTransition] = useTransition();
  const [done, setDone] = useOptimistic(task.completed_at !== null);
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const overdue = !done && task.due_date !== null && task.due_date < today;
  // Keep the linked goal selectable even when it falls outside the option list.
  const options = task.goals && !goals.some((g) => g.id === task.goal_id) ? [task.goals, ...goals] : goals;

  return (
    <li className="flex items-start gap-3 py-3.5">
      <Checkbox
        id={`t-${task.id}`}
        checked={done}
        className="mt-0.5 size-5 rounded-full"
        onCheckedChange={(checked) =>
          startTransition(async () => {
            setDone(checked === true);
            const result = await completeTask({ id: task.id, done: checked === true });
            if (!result.ok) toast.error(result.error);
          })
        }
      />
      <div className="min-w-0 flex-1">
        <label htmlFor={`t-${task.id}`} className={cn("break-words", done ? "text-muted-foreground line-through" : "font-medium")}>
          {task.title}
        </label>
        {task.description && <p className="text-muted-foreground mt-0.5 line-clamp-2 text-sm">{task.description}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs empty:hidden">
          {task.due_date && (
            <span className={overdue ? "text-destructive" : "text-muted-foreground"}>
              {overdue && "Overdue: "}
              {relativeDay(task.due_date, today)}
            </span>
          )}
          <PriorityLabel priority={task.priority} />
          {task.goals && (
            <Link href={`/goals/${task.goals.id}`} className="text-muted-foreground hover:text-foreground inline-flex max-w-56 items-center gap-1">
              <Target className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{task.goals.title}</span>
            </Link>
          )}
        </div>
      </div>
      <RowMenu label={`Options for ${task.title}`}>
        <DropdownMenuItem onSelect={() => setDialog("edit")}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
          <Trash2 /> Delete
        </DropdownMenuItem>
      </RowMenu>
      <TaskDialog task={task} goals={options} open={dialog === "edit"} onOpenChange={() => setDialog(null)} />
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={() => setDialog(null)}
        title={`Delete “${task.title}”?`}
        description="This task will be permanently removed."
        onConfirm={() => run(() => deleteTask({ id: task.id }), { success: "Task deleted." })}
      />
    </li>
  );
}
