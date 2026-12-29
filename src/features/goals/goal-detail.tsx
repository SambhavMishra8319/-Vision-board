"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormDialog } from "@/components/shared/dialog-form";
import { FormField } from "@/components/shared/form-field";
import { RowMenu } from "@/components/shared/row-menu";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { formatDate } from "@/lib/dates";
import type { Goal, Milestone, Option } from "@/types";
import {
  createMilestone,
  deleteGoal,
  deleteMilestone,
  setAutoProgress,
  setGoalProgress,
  toggleMilestone,
  updateMilestone,
} from "./actions";
import { ProgressBar } from "./goal-bits";
import { GoalDialog } from "./goal-dialog";
import { milestoneProgress } from "./progress";
import { type MilestoneInput, type MilestoneOutput, milestoneSchema } from "./schema";

export function GoalActions({ goal, boards }: { goal: Goal; boards: Option[] }) {
  const router = useRouter();
  const { run } = useAction();
  return (
    <>
      <GoalDialog
        goal={goal}
        boards={boards}
        trigger={
          <Button variant="outline">
            <Pencil /> Edit
          </Button>
        }
      />
      <ConfirmDialog
        trigger={
          <Button variant="outline" size="icon" aria-label="Delete goal">
            <Trash2 />
          </Button>
        }
        title={`Delete “${goal.title}”?`}
        description="Its milestones are removed too. Linked tasks are kept without a goal."
        onConfirm={() =>
          run(() => deleteGoal({ id: goal.id }), { success: "Goal deleted.", onSuccess: () => router.push("/goals") })
        }
      />
    </>
  );
}

/** Progress and milestones share optimistic state, so ticking one moves the bar at once. */
export function GoalProgress({ goal, milestones: saved, today }: { goal: Goal; milestones: Milestone[]; today: string }) {
  const [, startTransition] = useTransition();
  const [milestones, setOptimistic] = useOptimistic(saved, (list, change: { id: string; is_completed: boolean }) =>
    list.map((m) => (m.id === change.id ? { ...m, ...change } : m)),
  );
  const derived = goal.auto_progress ? milestoneProgress(milestones) : null;
  const progress = derived ?? goal.progress;

  const toggle = (id: string, is_completed: boolean) =>
    startTransition(async () => {
      setOptimistic({ id, is_completed });
      const result = await toggleMilestone({ id, is_completed });
      if (!result.ok) toast.error(result.error);
    });

  return (
    <div className="space-y-6">
      <section className="bg-card rounded-2xl border p-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Progress</h2>
          <span className="font-heading text-3xl font-semibold tabular-nums" data-testid="goal-progress">
            {progress}%
          </span>
        </div>
        <ProgressBar value={progress} label="Goal progress" className="mt-4 h-2" />
        <ManualProgress key={`${goal.progress}-${goal.auto_progress}`} goal={goal} hasMilestones={milestones.length > 0} />
      </section>

      <section className="bg-card rounded-2xl border p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Milestones</h2>
          <MilestoneDialog
            goalId={goal.id}
            trigger={
              <Button variant="outline" size="sm">
                <Plus /> Add milestone
              </Button>
            }
          />
        </div>
        {milestones.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Break this goal into a few checkpoints and progress will update itself as you finish them.
          </p>
        ) : (
          <ul className="divide-y">
            {milestones.map((m) => (
              <MilestoneRow key={m.id} milestone={m} goalId={goal.id} today={today} onToggle={toggle} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ManualProgress({ goal, hasMilestones }: { goal: Goal; hasMilestones: boolean }) {
  const { pending, run } = useAction();
  const [value, setValue] = useState(goal.progress);
  const automatic = goal.auto_progress && hasMilestones;
  return (
    <div className="mt-6 grid gap-4">
      {hasMilestones && (
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="auto-progress" className="font-normal">
            Update from milestones
          </Label>
          <Switch
            id="auto-progress"
            checked={goal.auto_progress}
            disabled={pending}
            onCheckedChange={(auto_progress) => void run(() => setAutoProgress({ id: goal.id, auto_progress }))}
          />
        </div>
      )}
      {!automatic && (
        <div className="flex items-center gap-4">
          <Slider
            aria-label="Set progress"
            value={[value]}
            max={100}
            step={5}
            disabled={pending}
            onValueChange={([v]) => setValue(v)}
            onValueCommit={([progress]) =>
              void run(() => setGoalProgress({ id: goal.id, progress }), {
                success: `Progress set to ${progress}%.`,
                onError: () => setValue(goal.progress),
              })
            }
          />
          <span className="w-10 text-right text-sm tabular-nums">{value}%</span>
        </div>
      )}
    </div>
  );
}

function MilestoneRow({
  milestone: m,
  goalId,
  today,
  onToggle,
}: {
  milestone: Milestone;
  goalId: string;
  today: string;
  onToggle: (id: string, done: boolean) => void;
}) {
  const { run } = useAction();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const late = !m.is_completed && m.due_date && m.due_date < today;
  return (
    <li className="flex items-start gap-3 py-3.5">
      <Checkbox
        id={`m-${m.id}`}
        checked={m.is_completed}
        onCheckedChange={(v) => onToggle(m.id, v === true)}
        className="mt-0.5 size-5 rounded-full"
      />
      <div className="min-w-0 flex-1">
        <label htmlFor={`m-${m.id}`} className={m.is_completed ? "text-muted-foreground line-through" : "font-medium"}>
          {m.title}
        </label>
        {m.description && <p className="text-muted-foreground mt-0.5 text-sm">{m.description}</p>}
        {m.is_completed && m.completed_at ? (
          <p className="text-muted-foreground mt-1 text-xs">Completed {formatDate(m.completed_at.slice(0, 10))}</p>
        ) : (
          m.due_date && (
            <p className={`mt-1 text-xs ${late ? "text-destructive" : "text-muted-foreground"}`}>
              {late ? "Was due" : "Due"} {formatDate(m.due_date)}
            </p>
          )
        )}
      </div>
      <RowMenu label={`Options for ${m.title}`}>
        <DropdownMenuItem onSelect={() => setDialog("edit")}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
          <Trash2 /> Delete
        </DropdownMenuItem>
      </RowMenu>
      <MilestoneDialog goalId={goalId} milestone={m} open={dialog === "edit"} onOpenChange={() => setDialog(null)} />
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={() => setDialog(null)}
        title={`Delete “${m.title}”?`}
        description="This milestone will be permanently removed."
        onConfirm={() => run(() => deleteMilestone({ id: m.id }), { success: "Milestone deleted." })}
      />
    </li>
  );
}

function MilestoneDialog({
  goalId,
  milestone,
  ...dialog
}: {
  goalId: string;
  milestone?: Milestone;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <FormDialog title={milestone ? "Edit milestone" : "New milestone"} {...dialog}>
      {(close) => <MilestoneForm goalId={goalId} milestone={milestone} onDone={close} />}
    </FormDialog>
  );
}

function MilestoneForm({ goalId, milestone, onDone }: { goalId: string; milestone?: Milestone; onDone: () => void }) {
  const { pending, run } = useAction();
  const form = useForm<MilestoneInput, unknown, MilestoneOutput>({
    resolver: zodResolver(milestoneSchema),
    defaultValues: {
      title: milestone?.title ?? "",
      description: milestone?.description ?? "",
      due_date: milestone?.due_date ?? "",
    },
  });
  const { errors } = form.formState;
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={form.handleSubmit((v) =>
        run(() => (milestone ? updateMilestone({ ...v, id: milestone.id }) : createMilestone({ ...v, goal_id: goalId })), {
          success: milestone ? "Milestone updated." : "Milestone added.",
          onSuccess: onDone,
        }),
      )}
    >
      <FormField label="Title" error={errors.title?.message}>
        {(p) => <Input {...p} {...form.register("title")} />}
      </FormField>
      <FormField label="Notes" error={errors.description?.message}>
        {(p) => <Textarea {...p} rows={2} {...form.register("description")} />}
      </FormField>
      <FormField label="Due date" error={errors.due_date?.message}>
        {(p) => <Input type="date" {...p} {...form.register("due_date")} />}
      </FormField>
      <Button type="submit" disabled={pending} className="justify-self-end">
        {pending ? "Saving…" : milestone ? "Save changes" : "Add milestone"}
      </Button>
    </form>
  );
}
